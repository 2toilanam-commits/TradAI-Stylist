import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  type CatalogSubset,
  buildRuleCompliantOutfit,
  buildVerifiedRulesPromptContext,
  evaluateOutfitDeterministic,
  filterRuleCompliantSuggestedIds,
  postValidateAiEvaluation,
  postValidateContextAnalysis,
  textViolatesVerifiedRules,
} from './src/shared/stylingRuleEngine.ts';
import {
  buildVerifiedHandbookPromptContext,
  formatStaticHandbookStory,
  getHandbookEntry,
  getHandbookEntryByGarmentType,
} from './src/shared/culturalHandbookData.ts';
import {
  GARMENT_TYPE_LABELS_VI,
  OCCASION_LABELS_VI_MAP,
  STYLE_LABELS_VI_MAP,
  buildCatalogSummaryForPrompt,
  buildCompactMemoryPrompt,
  buildStructuredOutfitPromptText,
  classifyChatIntent,
  getVietnameseColorName,
  handleLocalHybridChat,
  intentAllowsTryOn,
  isLocalFirstIntent,
  parseVietnameseConstraints,
  validateSuggestedItemForChat,
} from './src/shared/vietnameseNlu.ts';
import type {
  AiResponseMeta,
  AiResponseSource,
  ChatMemoryState,
  ContextAnalysisResult,
  FashionItem,
  GarmentType,
  Gender,
  OccasionType,
  Outfit,
  ParsedUserConstraints,
  ResolvedScannerOutfit,
  StructuredOutfitContext,
  StyleVibe,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '16mb' }));
app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      success: false,
      code: 'VALIDATION_ERROR',
      error: 'Dung lượng ảnh hoặc dữ liệu gửi lên vượt quá giới hạn cho phép.',
    });
  }
  return next(err);
});

// ================= PART 1: GEMINI CLIENT, MODEL HEALTH & QUOTA GOVERNANCE =================

/**
 * Valid free-tier Gemini models (ZERO paid models).
 * - 'gemini-helium': primary free-tier Flash model (verified working in environment & SDK docs)
 * - 'gemini-3.5-flash-lite': free-tier lightweight model
 * - 'gemini-4-hydrogen': legacy primary free-tier model (retained for recovery when its quota resets)
 */
const FREE_TIER_MODELS = ['gemini-3.5-flash-lite', 'gemini-helium', 'gemini-4-hydrogen'] as const;
const MAX_CONCURRENT_GEMINI = 4;
const DEFAULT_TEXT_TIMEOUT_MS = 25_000;
const DEFAULT_VISION_TIMEOUT_MS = 28_000;

type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'PERMISSION_DENIED'
  | 'QUOTA_EXHAUSTED'
  | 'RESOURCE_EXHAUSTED'
  | 'MODEL_NOT_FOUND'
  | 'MODEL_OVERLOADED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'JSON_PARSE_ERROR'
  | 'EMPTY_RESPONSE'
  | 'COOLDOWN_ACTIVE'
  | 'CONCURRENCY_LIMIT'
  | 'UNKNOWN_ERROR';

interface ModelHealthEntry {
  status: 'healthy' | 'quota_cooldown' | 'not_found' | 'overloaded';
  until: number;
  reason?: GeminiErrorCode;
}

const modelHealthMap = new Map<string, ModelHealthEntry>();
const recoveryProbeInFlight = new Set<string>();
const inFlightDedupeMap = new Map<string, Promise<any>>();
let projectQuotaCooldownUntil = 0;
let lastSuccessfulModel: string | null = null;
let activeGeminiCalls = 0;

// Shared singleton client (lazy-created when API key exists)
let sharedGeminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
    return null;
  }
  if (!sharedGeminiClient) {
    sharedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedGeminiClient;
}

/**
 * Structured, privacy-safe server logging (NEVER logs API keys, tokens, base64 images, or user text).
 */
function logAiEvent(event: {
  feature: string;
  attemptedModels: string[];
  modelUsed: string | null;
  errorCode: GeminiErrorCode | null;
  latencyMs: number;
  attempts: number;
  source: AiResponseSource;
  fallbackReason: string | null;
  cooldownRemainingSec: number;
}) {
  console.info(
    JSON.stringify({
      tag: 'TradAI_Gemini',
      ts: new Date().toISOString(),
      ...event,
    })
  );
}

function parseProviderRetrySeconds(message: string): number | null {
  const matchRetryIn = message.match(/retry\s+in\s+(\d+(?:\.\d+)?)\s*s/i);
  if (matchRetryIn) {
    const val = Math.ceil(parseFloat(matchRetryIn[1]));
    if (Number.isFinite(val) && val > 0) return Math.min(600, Math.max(15, val));
  }
  const matchRetryDelay = message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (matchRetryDelay) {
    const val = Math.ceil(parseFloat(matchRetryDelay[1]));
    if (Number.isFinite(val) && val > 0) return Math.min(600, Math.max(15, val));
  }
  return null;
}

function classifyGeminiError(err: any): {
  code: GeminiErrorCode;
  retryAfterSec: number;
  scope: 'model' | 'project' | 'none';
  canTryNextModel: boolean;
} {
  const status = typeof err?.status === 'number' ? err.status : undefined;
  const rawMsg = String(err?.message || err || '');
  const lower = rawMsg.toLowerCase();

  if (err?.name === 'AbortError' || lower.includes('timeout') || lower.includes('timed out')) {
    return { code: 'TIMEOUT', retryAfterSec: 0, scope: 'none', canTryNextModel: false };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    (status === 400 && lower.includes('api key'))
  ) {
    return { code: 'INVALID_API_KEY', retryAfterSec: 300, scope: 'project', canTryNextModel: false };
  }
  if (status === 403 || lower.includes('permission_denied') || lower.includes('permission denied')) {
    return { code: 'PERMISSION_DENIED', retryAfterSec: 300, scope: 'project', canTryNextModel: false };
  }
  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    const providerSec = parseProviderRetrySeconds(rawMsg);
    const isPerModel = /model\s*:\s*[a-z0-9._-]+/i.test(rawMsg) || lower.includes('per_model');
    const code: GeminiErrorCode = lower.includes('resource_exhausted')
      ? 'RESOURCE_EXHAUSTED'
      : 'QUOTA_EXHAUSTED';
    return {
      code,
      retryAfterSec: providerSec ?? (isPerModel ? 180 : 120),
      scope: isPerModel ? 'model' : 'project',
      // Part 1 item 5: NEVER loop through all models on 429/RESOURCE_EXHAUSTED to evade quota!
      canTryNextModel: false,
    };
  }
  if (
    status === 404 ||
    lower.includes('not_found') ||
    lower.includes('not found') ||
    lower.includes('no longer available') ||
    lower.includes('is not supported')
  ) {
    return { code: 'MODEL_NOT_FOUND', retryAfterSec: 1800, scope: 'model', canTryNextModel: true };
  }
  if (
    status === 503 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return { code: 'MODEL_OVERLOADED', retryAfterSec: 90, scope: 'model', canTryNextModel: true };
  }
  if (
    lower.includes('fetch failed') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('network')
  ) {
    return { code: 'NETWORK_ERROR', retryAfterSec: 0, scope: 'none', canTryNextModel: false };
  }
  return { code: 'UNKNOWN_ERROR', retryAfterSec: 0, scope: 'none', canTryNextModel: false };
}

function getCooldownRemainingSec(): number {
  const now = Date.now();
  if (now < projectQuotaCooldownUntil) {
    return Math.ceil((projectQuotaCooldownUntil - now) / 1000);
  }
  let minModelRemaining = Infinity;
  let hasAvailableModel = false;
  for (const m of FREE_TIER_MODELS) {
    const health = modelHealthMap.get(m);
    if (!health || now >= health.until) {
      hasAvailableModel = true;
      break;
    }
    minModelRemaining = Math.min(minModelRemaining, Math.ceil((health.until - now) / 1000));
  }
  if (hasAvailableModel) return 0;
  return Number.isFinite(minModelRemaining) ? Math.max(0, minModelRemaining) : 0;
}

function getRuntimeGeminiStatus() {
  const hasKey = Boolean(getGeminiClient());
  const cooldownRemainingSec = getCooldownRemainingSec();
  return {
    geminiAvailable: hasKey && cooldownRemainingSec === 0,
    activeModel: lastSuccessfulModel || (hasKey && cooldownRemainingSec === 0 ? FREE_TIER_MODELS[0] : null),
    cooldownRemainingSec,
    fallbackReason: !hasKey
      ? 'MISSING_API_KEY'
      : cooldownRemainingSec > 0
      ? 'COOLDOWN_ACTIVE'
      : null,
  };
}

function selectHealthyCandidateModels(): { models: string[]; probingModel: string | null } {
  const now = Date.now();
  if (now < projectQuotaCooldownUntil) {
    return { models: [], probingModel: null };
  }
  const models: string[] = [];
  let probingModel: string | null = null;

  for (const model of FREE_TIER_MODELS) {
    const entry = modelHealthMap.get(model);
    if (!entry) {
      models.push(model);
      continue;
    }
    if (now < entry.until) {
      continue;
    }
    // Cooldown expired: allow ONLY a single recovery probe at a time (anti-stampede lock)
    if (recoveryProbeInFlight.has(model)) {
      continue;
    }
    if (!probingModel) {
      probingModel = model;
      models.push(model);
    }
  }
  return { models, probingModel };
}

interface GeminiCallResult {
  ok: boolean;
  text: string;
  modelUsed: string | null;
  attemptedModels: string[];
  attempts: number;
  errorCode: GeminiErrorCode | null;
  latencyMs: number;
  cooldownRemainingSec: number;
}

async function callGeminiWithGovernance(params: {
  feature: string;
  prompt: string;
  systemInstruction?: string;
  imageBase64?: string;
  jsonOutput?: boolean;
  timeoutMs?: number;
  dedupeKey?: string;
}): Promise<GeminiCallResult> {
  const start = Date.now();
  const {
    feature,
    prompt,
    systemInstruction,
    imageBase64,
    jsonOutput = true,
    timeoutMs = imageBase64 ? DEFAULT_VISION_TIMEOUT_MS : DEFAULT_TEXT_TIMEOUT_MS,
    dedupeKey,
  } = params;

  if (dedupeKey && inFlightDedupeMap.has(dedupeKey)) {
    return inFlightDedupeMap.get(dedupeKey)!;
  }

  const run = async (): Promise<GeminiCallResult> => {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        ok: false,
        text: '',
        modelUsed: null,
        attemptedModels: [],
        attempts: 0,
        errorCode: 'MISSING_API_KEY',
        latencyMs: Date.now() - start,
        cooldownRemainingSec: 0,
      };
    }

    const cooldownSec = getCooldownRemainingSec();
    if (cooldownSec > 0) {
      return {
        ok: false,
        text: '',
        modelUsed: null,
        attemptedModels: [],
        attempts: 0,
        errorCode: 'COOLDOWN_ACTIVE',
        latencyMs: Date.now() - start,
        cooldownRemainingSec: cooldownSec,
      };
    }

    if (activeGeminiCalls >= MAX_CONCURRENT_GEMINI) {
      return {
        ok: false,
        text: '',
        modelUsed: null,
        attemptedModels: [],
        attempts: 0,
        errorCode: 'CONCURRENCY_LIMIT',
        latencyMs: Date.now() - start,
        cooldownRemainingSec: 0,
      };
    }

    const { models: candidateModels, probingModel } = selectHealthyCandidateModels();
    if (candidateModels.length === 0) {
      return {
        ok: false,
        text: '',
        modelUsed: null,
        attemptedModels: [],
        attempts: 0,
        errorCode: 'COOLDOWN_ACTIVE',
        latencyMs: Date.now() - start,
        cooldownRemainingSec: Math.max(5, getCooldownRemainingSec()),
      };
    }

    // Max 2 attempts per request (only retries on 404/503, NEVER on 429/quota)
    const maxAttempts = Math.min(2, candidateModels.length);
    const attemptedModels: string[] = [];
    let lastErrorCode: GeminiErrorCode = 'UNKNOWN_ERROR';

    activeGeminiCalls += 1;
    if (probingModel) recoveryProbeInFlight.add(probingModel);

    try {
      for (let i = 0; i < maxAttempts; i++) {
        const model = candidateModels[i];
        attemptedModels.push(model);

        const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

        // Build Interactions API input (supports both text and properly-typed image)
        let input: any = prompt;
        if (imageBase64) {
          const mimeMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
          const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
          const cleanData = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
          input = [
            { type: 'image', mime_type: mimeType, data: cleanData },
            { type: 'text', text: prompt },
          ];
        }

        const interactionReq: any = {
          model,
          input,
          store: false,
          generation_config: {
            thinking_level: thinkingLevel,
          },
        };
        if (systemInstruction) {
          interactionReq.system_instruction = systemInstruction;
        }
        if (jsonOutput) {
          interactionReq.response_format = {
            type: 'text',
            mime_type: 'application/json',
          };
        }

        let timer: NodeJS.Timeout | undefined;
        try {
          const responsePromise = (ai as any).interactions
            ? (ai as any).interactions.create(interactionReq)
            : ai.models.generateContent({
                model,
                contents: imageBase64
                  ? [
                      {
                        inlineData: {
                          mimeType:
                            imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/)?.[1] ||
                            'image/jpeg',
                          data: imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, ''),
                        },
                      },
                      { text: prompt },
                    ]
                  : prompt,
                config: {
                  ...(jsonOutput ? { responseMimeType: 'application/json' } : {}),
                  ...(systemInstruction ? { systemInstruction } : {}),
                },
              });

          const timeoutPromise = new Promise<never>((_resolve, reject) => {
            timer = setTimeout(() => {
              const abortErr = new Error(`Gemini request timed out after ${timeoutMs}ms`);
              abortErr.name = 'AbortError';
              reject(abortErr);
            }, timeoutMs);
          });

          const resp: any = await Promise.race([responsePromise, timeoutPromise]);
          if (timer) clearTimeout(timer);

          const outputsFallbackText = Array.isArray(resp?.outputs)
            ? resp.outputs
                .filter((o: any) => o?.type === 'text' && typeof o?.text === 'string')
                .map((o: any) => o.text)
                .join('\n')
            : '';
          const text = String(resp?.output_text ?? resp?.text ?? outputsFallbackText ?? '').trim();
          if (!text) {
            lastErrorCode = 'EMPTY_RESPONSE';
            break;
          }

          // Mark model healthy & record actual model that responded
          modelHealthMap.delete(model);
          lastSuccessfulModel = model;

          return {
            ok: true,
            text,
            modelUsed: model,
            attemptedModels,
            attempts: attemptedModels.length,
            errorCode: null,
            latencyMs: Date.now() - start,
            cooldownRemainingSec: 0,
          };
        } catch (err: any) {
          if (timer) clearTimeout(timer);
          const classified = classifyGeminiError(err);
          lastErrorCode = classified.code;

          if (classified.scope === 'project' && classified.retryAfterSec > 0) {
            projectQuotaCooldownUntil = Date.now() + classified.retryAfterSec * 1000;
          } else if (classified.scope === 'model' && classified.retryAfterSec > 0) {
            modelHealthMap.set(model, {
              status:
                classified.code === 'MODEL_NOT_FOUND'
                  ? 'not_found'
                  : classified.code === 'MODEL_OVERLOADED'
                  ? 'overloaded'
                  : 'quota_cooldown',
              until: Date.now() + classified.retryAfterSec * 1000,
              reason: classified.code,
            });
          }

          // Stop immediately unless error is specifically 404/503 (never evade 429 across models!)
          if (!classified.canTryNextModel) {
            break;
          }
        }
      }

      return {
        ok: false,
        text: '',
        modelUsed: null,
        attemptedModels,
        attempts: attemptedModels.length,
        errorCode: lastErrorCode,
        latencyMs: Date.now() - start,
        cooldownRemainingSec: getCooldownRemainingSec(),
      };
    } finally {
      activeGeminiCalls = Math.max(0, activeGeminiCalls - 1);
      if (probingModel) recoveryProbeInFlight.delete(probingModel);
    }
  };

  const promise = run();
  if (dedupeKey) {
    inFlightDedupeMap.set(dedupeKey, promise);
    promise.finally(() => {
      inFlightDedupeMap.delete(dedupeKey);
    });
  }
  return promise;
}

function parseJsonSafely(raw: string): { ok: boolean; value: any } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { ok: false, value: null };
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return { ok: true, value: JSON.parse(match[0]) };
      } catch {
        return { ok: false, value: null };
      }
    }
    return { ok: false, value: null };
  }
}

// Public non-personalized knowledge cache (TTL 10 min, max 50 entries; NEVER stores user-specific outfit responses)
const publicKnowledgeCache = new Map<string, { value: any; expiresAt: number }>();
function getPublicCache(key: string): any | null {
  const entry = publicKnowledgeCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    publicKnowledgeCache.delete(key);
    return null;
  }
  return entry.value;
}
function setPublicCache(key: string, value: any, ttlMs = 10 * 60_000) {
  if (publicKnowledgeCache.size >= 50) {
    const firstKey = publicKnowledgeCache.keys().next().value;
    if (firstKey) publicKnowledgeCache.delete(firstKey);
  }
  publicKnowledgeCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// ================= CACHED CATALOG FOR RULE ENGINE =================

let cachedServerCatalog: { data: any; loadedAt: number } | null = null;

async function getServerCatalogForRules(): Promise<{
  catalog?: CatalogSubset;
  allItems: FashionItem[];
  culturalRules: any[];
}> {
  const now = Date.now();
  if (!cachedServerCatalog || now - cachedServerCatalog.loadedAt > 60_000) {
    const loaded = await loadServerCatalog();
    if (loaded?.data) {
      cachedServerCatalog = { data: loaded.data, loadedAt: now };
    }
  }
  const data = cachedServerCatalog?.data;
  if (!data) {
    return { allItems: [], culturalRules: [] };
  }
  const catalog: CatalogSubset = {
    garments: Array.isArray(data.garments) ? data.garments : [],
    bottoms: Array.isArray(data.bottoms) ? data.bottoms : [],
    footwear: Array.isArray(data.footwear) ? data.footwear : [],
    accessories: Array.isArray(data.accessories) ? data.accessories : [],
  };
  return {
    catalog,
    allItems: [
      ...catalog.garments,
      ...catalog.bottoms,
      ...catalog.footwear,
      ...catalog.accessories,
    ],
    culturalRules: Array.isArray(data.culturalRules) ? data.culturalRules : [],
  };
}

// ================= CURATED ADVICE & CONSTRAINT-DRIVEN SCANNER BUILDERS =================

function getCuratedAdvice(
  occasion?: string,
  style?: string,
  garmentType?: string,
  _outfitName?: string,
  gender?: Gender
) {
  const gType = (garmentType || 'ao_dai').toLowerCase();
  const st = (style || 'vintage').toLowerCase();
  const occ = (occasion || 'du_xuan').toLowerCase();
  const isTemple = occ === 'le_chua';
  const isMale = gender === 'nam';

  let stylingTitle = 'Việt Phục Di Sản • Cân Bằng Hài Hòa';
  let recommendationReason =
    'Sự hài hòa giữa cấu trúc áo truyền thống và quần dáng suông cùng giày phù hợp giúp tôn vóc dáng thanh nhã và dễ ứng dụng theo đúng hoàn cảnh.';
  let culturalTip =
    'Giữ cấu trúc tà áo buông phẳng tự nhiên, cài khuy chỉnh tề khi dâng hương hoặc xuất hiện tại không gian trang trọng.';
  let auspiciousColors = ['Đỏ Chu Sa (#9E2A2B)', 'Xanh Chàm Cổ (#1E3A5F)', 'Trắng Ngà (#F4F1EA)'];
  let suggestedItemIds = isMale
    ? ['garment_aodai_truc_nam_01', 'bottom_silk_02', 'footwear_loafer_01']
    : ['garment_aodai_01', 'bottom_silk_01', 'footwear_guoc_01'];

  if (gType.includes('ngu_than') || gType.includes('ngũ thân')) {
    stylingTitle = 'Ngũ Thân Phong Nhã • Đoan Chính & Thanh Lịch';
    recommendationReason =
      'Phom Áo Ngũ Thân suông đứng tạo dáng lưng thẳng đĩnh đạc, kết hợp quần lụa suông hoặc quần tây cạp cao tạo tỷ lệ gọn gàng và trang trọng.';
    culturalTip =
      'Áo Ngũ Thân có cổ đứng lập lĩnh và hàng 5 khuy cài lệch bên phải; nên cài đủ khuy chỉnh tề để giữ trọn phom dáng đoan chính.';
    suggestedItemIds = isMale
      ? ['garment_nguthan_nam_01', 'bottom_silk_02', 'footwear_loafer_01', 'headwear_khanvan_01']
      : ['garment_nguthan_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_khanvan_01'];
  } else if (gType.includes('nhat_binh') || gType.includes('nhật bình')) {
    stylingTitle = 'Nhật Bình Cung Đình • Trang Trọng & Đài Các';
    recommendationReason =
      'Cổ áo hình chữ nhật đối khâm cùng dải viền màu ở tay áo tạo điểm nhấn nổi bật, hợp phối cùng quần lụa trắng ngà hoặc đen tuyền dáng suông để giữ trục đứng thanh thoát.';
    culturalTip =
      'Áo Nhật Bình là trang phục cung đình triều Nguyễn; nên mặc cùng lớp trong kín cổ, phối Khăn Vấn gọn gàng hoặc quạt nan tre, tránh ghép với Nón Quai Thao dân gian Bắc Bộ.';
    suggestedItemIds = ['garment_nhatbinh_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_khanvan_01'];
  } else if (gType.includes('ba_ba') || gType.includes('bà ba')) {
    stylingTitle = 'Bà Ba Nam Bộ • Duyên Dáng & Phóng Khoáng';
    recommendationReason =
      'Áo Bà Ba dáng gọn xẻ tà hai bên hông tạo cảm giác nhẹ nhàng, thoáng mát và dễ di chuyển khi dạo phố hoặc chợ hoa xuân.';
    culturalTip =
      'Áo Bà Ba mang tinh thần sông nước Nam Bộ; có thể phối cùng Nón Lá hoặc Túi Cói thủ công, không phối cùng Nón Quai Thao Bắc Bộ.';
    suggestedItemIds = isMale
      ? ['garment_baba_01', 'bottom_silk_02', 'footwear_loafer_01']
      : ['garment_baba_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_nonla_01'];
  } else if (gType.includes('tu_than') || gType.includes('tứ thân')) {
    stylingTitle = 'Tứ Thân Dân Gian • Nét Duyên Bắc Bộ';
    recommendationReason =
      'Bốn vạt áo rủ mềm cùng dải thắt lưng tạo nét duyên dáng truyền thống, kết hợp quần lụa đen hoặc chân váy xếp ly dài rất hài hòa.';
    culturalTip =
      'Áo Tứ Thân gắn với trang phục dân gian đồng bằng Bắc Bộ và lễ hội Quan họ, rất đồng bộ khi đi cùng Nón Quai Thao và guốc mộc.';
    suggestedItemIds = ['garment_tuthan_01', 'bottom_silk_02', 'footwear_guoc_01', 'headwear_nonquaithao_01'];
  } else if (gType.includes('giao_linh') || gType.includes('giao lĩnh')) {
    stylingTitle = 'Giao Lĩnh Cổ Chéo • Thanh Thoát & Trang Nghiêm';
    recommendationReason =
      'Hai vạt cổ chéo với tay áo rộng buông rủ mang lại khí chất khoáng đạt, phù hợp phối quần lụa suông và giày kín gọn gàng.';
    culturalTip =
      'Lưu ý giữ vạt cổ chéo vạt trái đè vạt phải (hữu nhậm) ngay ngắn và thắt đai lưng gọn ngang eo.';
    suggestedItemIds = isMale
      ? ['garment_giaolinh_nam_01', 'bottom_silk_02', 'footwear_loafer_01']
      : ['garment_giaolinh_nu_01', 'bottom_silk_01', 'footwear_guoc_01'];
  }

  if (isTemple) {
    stylingTitle = `${stylingTitle} (Chuẩn Lễ Chùa)`;
    recommendationReason +=
      ' Bối cảnh đền chùa ưu tiên trang phục kín cổ, kín gối, sắc thái nền nã và không đeo kính râm khi vào nội điện.';
    auspiciousColors = ['Xanh Chàm Cổ (#1E3A5F)', 'Trắng Ngà (#F4F1EA)', 'Đen Tuyền (#1A1A1A)'];
  } else if (st.includes('y2k') || st.includes('street')) {
    stylingTitle += ' (Remix Đương Đại)';
    recommendationReason +=
      ' Có thể phối giao thoa cùng quần jeans ống suông và sneaker trắng tối giản để tăng tính ứng dụng dạo phố mà vẫn tôn phom áo.';
    auspiciousColors = ['Đỏ Chu Sa (#9E2A2B)', 'Trắng Ngà (#F4F1EA)', 'Xanh Chàm Cổ (#1E3A5F)'];
  }

  return {
    stylingTitle,
    recommendationReason,
    culturalTip,
    auspiciousColors,
    suggestedItemIds,
  };
}

/**
 * Constraint-driven context analysis (Parts 7, 8, 9, 10):
 * - NEVER uses hash(imageBase64) % 4.
 * - NEVER overrides user constraints with fixed presets.
 * - Resolves concrete Vietnamese items from the real catalog so preview matches Studio 1:1.
 */
function buildConstraintDrivenContextAnalysis(params: {
  textPrompt: string;
  constraints: ParsedUserConstraints;
  requestedGender?: Gender;
  currentOutfit?: Partial<Outfit>;
  catalog?: CatalogSubset;
  culturalRules: any[];
  excludeSignatures?: string[];
  source: AiResponseSource;
}): ContextAnalysisResult {
  const {
    textPrompt,
    constraints,
    requestedGender,
    currentOutfit,
    catalog,
    culturalRules,
    excludeSignatures = [],
    source,
  } = params;

  const resolvedGender: 'nam' | 'nu' =
    constraints.explicitGender === 'nam'
      ? 'nam'
      : constraints.explicitGender === 'nu'
      ? 'nu'
      : requestedGender === 'nam'
      ? 'nam'
      : requestedGender === 'nu'
      ? 'nu'
      : currentOutfit?.gender === 'nam'
      ? 'nam'
      : 'nu';

  const occasion: OccasionType =
    constraints.occasion ||
    (constraints.prefersModest ? 'le_chua' : undefined) ||
    currentOutfit?.occasion ||
    'du_xuan';

  let style: StyleVibe =
    constraints.preferredVibe ||
    (occasion === 'le_chua'
      ? 'minimal'
      : constraints.requiredBottoms.includes('jeans') || constraints.requiredFootwear.includes('sneaker')
      ? 'streetwear'
      : occasion === 'chup_anh_tet'
      ? 'vintage'
      : 'vintage');

  if (occasion === 'le_chua' && (style === 'y2k' || style === 'streetwear')) {
    style = 'minimal';
  }

  // Reference baseline environments (used strictly as contextual framing, NEVER overriding garments/colors/exclusions!)
  const envFrame: Record<OccasionType, { environment: string; culturalBoundary: string; baseGarments: GarmentType[] }> = {
    le_chua: {
      environment: 'Không gian đền chùa, di tích lịch sử & chốn tâm linh',
      culturalBoundary:
        'Ưu tiên áo kín cổ, kín vai, quần hoặc váy dài quá gối, cài khuy chỉnh tề và tháo kính râm khi vào nội điện.',
      baseGarments: ['ngu_than', 'ao_dai', 'giao_linh'],
    },
    chup_anh_tet: {
      environment: 'Không gian chụp ảnh Tết, vườn hoa xuân hoặc di sản kiến trúc',
      culturalBoundary:
        'Giữ phom tà áo gọn gàng, đồng bộ phụ kiện theo đúng dòng trang phục và vùng miền.',
      baseGarments: ['ao_dai', 'ngu_than', 'nhat_binh', 'giao_linh'],
    },
    gap_ban_be: {
      environment: 'Tiệc gặp mặt, đám cưới hoặc không gian cà phê cùng bạn bè',
      culturalBoundary:
        'Linh hoạt phối truyền thống hoặc giao thoa đương đại, vẫn đảm bảo hài hòa phom dáng và đúng chuẩn phụ kiện.',
      baseGarments: ['ao_dai', 'ngu_than', 'nhat_binh', 'giao_linh'],
    },
    du_xuan: {
      environment: 'Dạo phố du xuân, phố cổ hoặc không gian văn hóa ngoài trời',
      culturalBoundary:
        'Thoải mái kết hợp Việt phục với trang phục ứng dụng hiện đại, ưu tiên gọn gàng và đúng vùng miền.',
      baseGarments: ['ao_dai', 'ngu_than', 'giao_linh', 'ba_ba'],
    },
  };

  const frame = envFrame[occasion];
  const excludedSet = new Set(constraints.excludedGarments);
  const prioritizedGarments: GarmentType[] = [];
  for (const g of [...constraints.requiredGarments, ...constraints.preferredGarments, ...frame.baseGarments]) {
    if (!excludedSet.has(g) && !prioritizedGarments.includes(g)) {
      prioritizedGarments.push(g);
    }
  }
  if (prioritizedGarments.length === 0) {
    prioritizedGarments.push('ao_dai', 'ngu_than');
  }

  // Build intent summary reflecting actual parsed requirements & exclusions
  const intentNotes: string[] = [];
  if (constraints.changeOnlySlots.includes('color') && constraints.changeOnlySlots.length === 1) {
    intentNotes.push('Giữ nguyên toàn bộ món đồ vừa phối, chỉ đổi màu sắc áo.');
  } else {
    if (constraints.requiredGarments.length > 0) {
      intentNotes.push(
        `Ưu tiên ${constraints.requiredGarments.map((g) => GARMENT_TYPE_LABELS_VI[g]).join(', ')}`
      );
    }
    if (constraints.requiredColors.length > 0) {
      intentNotes.push(`tông ${constraints.requiredColors.map((c) => c.name).join(', ')}`);
    }
    if (constraints.requiredBottoms.length > 0) {
      intentNotes.push(`phối quần/váy theo yêu cầu (${constraints.requiredBottoms.join(', ')})`);
    }
    if (constraints.prefersWalkingComfort) {
      intentNotes.push('ưu tiên giày êm chân để đi bộ nhiều');
    }
    if (constraints.prefersModest) {
      intentNotes.push('kín đáo, đoan trang');
    }
    if (constraints.noAccessories) {
      intentNotes.push('không dùng phụ kiện');
    }
    if (constraints.excludedGarments.length > 0) {
      intentNotes.push(
        `loại trừ ${constraints.excludedGarments.map((g) => GARMENT_TYPE_LABELS_VI[g]).join(', ')}`
      );
    }
    if (constraints.excludedAccessories.includes('glasses')) {
      intentNotes.push('không đeo kính');
    }
    if (constraints.excludedFootwear.includes('guoc')) {
      intentNotes.push('không đi guốc');
    }
    if (constraints.excludedColors.length > 0) {
      intentNotes.push(`tránh màu ${constraints.excludedColors.map((c) => c.name).join(', ')}`);
    }
  }

  const userIntent =
    intentNotes.length > 0
      ? `${intentNotes.join('; ')}.`
      : textPrompt.trim()
      ? `Phối Việt phục phù hợp yêu cầu: "${textPrompt.trim().slice(0, 120)}".`
      : `Phối Việt phục phong cách ${STYLE_LABELS_VI_MAP[style]} cho dịp ${OCCASION_LABELS_VI_MAP[occasion]}.`;

  let resolvedOutfit: ResolvedScannerOutfit | null = null;
  let unresolvedConstraints: string[] = [];

  if (catalog) {
    const built = buildRuleCompliantOutfit({
      occasion,
      style,
      gender: resolvedGender,
      garmentType: prioritizedGarments[0],
      preferredColorHex: constraints.requiredColors[0]?.hex,
      catalog,
      extraRules: culturalRules,
      constraints,
      currentOutfit,
      excludeSignatures,
    });
    unresolvedConstraints = built.unresolvedConstraints;
    const signature = [
      built.garment.id,
      built.colorHex,
      built.bottom.id,
      built.footwear.id,
      built.headwear?.id || '',
      built.accessories.map((a) => a.id).join(','),
    ].join('|');

    resolvedOutfit = {
      gender: resolvedGender,
      occasion,
      style,
      garmentId: built.garment.id,
      garmentName: built.garment.name,
      colorHex: built.colorHex,
      colorName: getVietnameseColorName(built.colorHex),
      bottomId: built.bottom.id,
      bottomName: built.bottom.name,
      footwearId: built.footwear.id,
      footwearName: built.footwear.name,
      headwearId: built.headwear?.id || null,
      headwearName: built.headwear?.name || null,
      accessoryIds: built.accessories.map((a) => a.id),
      accessoryNames: built.accessories.map((a) => a.name),
      signature,
    };
  }

  return {
    environment: frame.environment,
    culturalBoundary: frame.culturalBoundary,
    userIntent,
    recommendedGarments: prioritizedGarments,
    recommendedVibe: style,
    occasion,
    gender: resolvedGender,
    requiredGarments: constraints.requiredGarments,
    preferredGarments: constraints.preferredGarments,
    excludedGarments: constraints.excludedGarments,
    requiredColors: constraints.requiredColors,
    excludedColors: constraints.excludedColors,
    requiredBottoms: constraints.requiredBottoms,
    excludedBottoms: constraints.excludedBottoms,
    requiredFootwear: constraints.requiredFootwear,
    excludedFootwear: constraints.excludedFootwear,
    requiredAccessories: constraints.requiredAccessories,
    excludedAccessories: constraints.excludedAccessories,
    noAccessories: constraints.noAccessories,
    noHeadwear: constraints.noHeadwear,
    keepSlots: constraints.keepSlots,
    changeOnlySlots: constraints.changeOnlySlots,
    unresolvedConstraints,
    analysisSource: source,
    imageAnalysisStatus: 'none',
    resolvedOutfit,
  };
}

function getCuratedStory(garmentName = 'Áo Cổ Phục', garmentId?: string) {
  if (garmentId) {
    const entry = getHandbookEntry(garmentId);
    if (entry) {
      return formatStaticHandbookStory(entry.itemId);
    }
  }
  const lower = garmentName.toLowerCase();
  const byType =
    lower.includes('ngũ thân')
      ? getHandbookEntryByGarmentType('ngu_than')
      : lower.includes('nhật bình')
      ? getHandbookEntryByGarmentType('nhat_binh')
      : lower.includes('giao lĩnh')
      ? getHandbookEntryByGarmentType('giao_linh')
      : lower.includes('viên lĩnh')
      ? getHandbookEntryByGarmentType('vien_linh')
      : lower.includes('tứ thân')
      ? getHandbookEntryByGarmentType('tu_than')
      : lower.includes('bà ba')
      ? getHandbookEntryByGarmentType('ba_ba')
      : lower.includes('áo dài')
      ? getHandbookEntryByGarmentType('ao_dai')
      : undefined;

  if (byType) {
    return formatStaticHandbookStory(byType.itemId);
  }

  return `"${garmentName}" nằm trong danh mục phối đồ của TradAI Stylist. Mở Cẩm nang văn hóa để tra cứu đầy đủ phân loại, đặc điểm nhận diện, gợi ý phối đồ và nguồn tham khảo trực tiếp cho từng hạng mục.`;
}

// ================= EXTERNAL / SERVER-MANAGED CATALOG SOURCE =================

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasValidFashionItems(arr: unknown): boolean {
  return (
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every(
      (item: any) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        item.id.trim().length > 0 &&
        typeof item.name === 'string' &&
        item.name.trim().length > 0
    )
  );
}

function isValidCatalogPayload(raw: any): boolean {
  if (!raw || typeof raw !== 'object') return false;
  return (
    hasValidFashionItems(raw.garments) &&
    hasValidFashionItems(raw.bottoms) &&
    hasValidFashionItems(raw.footwear) &&
    hasValidFashionItems(raw.accessories) &&
    Array.isArray(raw.culturalInsights) &&
    Array.isArray(raw.culturalRules) &&
    raw.occasionsMeta &&
    typeof raw.occasionsMeta === 'object' &&
    raw.stylesMeta &&
    typeof raw.stylesMeta === 'object' &&
    Array.isArray(raw.presets)
  );
}

async function loadServerCatalog(): Promise<{
  data: any;
  source: 'remote_url' | 'local_json_file';
  updatedAt: string;
} | null> {
  const remoteUrl = process.env.CATALOG_SOURCE_URL?.trim();
  if (isValidHttpUrl(remoteUrl)) {
    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      const token = process.env.CATALOG_SOURCE_TOKEN?.trim();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const response = await fetch(remoteUrl, {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      });
      if (response.ok) {
        const parsed = await response.json();
        const candidate = parsed?.data && isValidCatalogPayload(parsed.data) ? parsed.data : parsed;
        if (isValidCatalogPayload(candidate)) {
          return {
            data: candidate,
            source: 'remote_url',
            updatedAt:
              (typeof candidate.updatedAt === 'string' && candidate.updatedAt) ||
              new Date().toISOString(),
          };
        }
      }
      console.warn('[Catalog] Remote CATALOG_SOURCE_URL returned invalid status or schema; falling back to local JSON file.');
    } catch {
      console.warn('[Catalog] Failed to fetch remote CATALOG_SOURCE_URL; falling back to local JSON file.');
    }
  }

  const configuredPath = process.env.CATALOG_FILE_PATH?.trim();
  const catalogPath = configuredPath
    ? path.resolve(__dirname, configuredPath)
    : path.join(__dirname, 'data', 'catalog.json');

  try {
    if (!fs.existsSync(catalogPath)) return null;
    const rawText = fs.readFileSync(catalogPath, 'utf-8');
    const parsed = JSON.parse(rawText);
    if (!isValidCatalogPayload(parsed)) {
      console.warn('[Catalog] Local catalog JSON failed schema validation.');
      return null;
    }
    const stats = fs.statSync(catalogPath);
    return {
      data: parsed,
      source: 'local_json_file',
      updatedAt:
        (typeof parsed.updatedAt === 'string' && parsed.updatedAt) ||
        stats.mtime.toISOString(),
    };
  } catch {
    console.warn('[Catalog] Unable to read local catalog JSON file.');
    return null;
  }
}

// ================= SERVER API PROXY ROUTES =================

// 0. Unified Catalog Endpoint
app.get('/api/catalog', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const loaded = await loadServerCatalog();
  if (!loaded) {
    return res.status(503).json({
      success: false,
      code: 'CATALOG_UNAVAILABLE',
      error: 'Không tìm thấy nguồn dữ liệu danh mục hợp lệ trên máy chủ.',
    });
  }

  return res.status(200).json({
    success: true,
    source: loaded.source,
    updatedAt: loaded.updatedAt,
    data: loaded.data,
  });
});

// 1. Outfit Advice Endpoint (Grounded + Post-Validated)
app.post('/api/gemini/advice', async (req, res) => {
  const start = Date.now();
  const { occasion, style, garmentType, outfitName, gender } = req.body || {};
  const { allItems, culturalRules } = await getServerCatalogForRules();
  const safeOccasion: OccasionType =
    occasion === 'le_chua' || occasion === 'chup_anh_tet' || occasion === 'gap_ban_be' || occasion === 'du_xuan'
      ? occasion
      : 'du_xuan';
  const safeGender: Gender | undefined =
    gender === 'nam' || gender === 'nu' || gender === 'unisex' ? gender : undefined;

  const curated = getCuratedAdvice(safeOccasion, style, garmentType, outfitName, safeGender);
  const matchingGarment = allItems.find(
    (it) => it.category === 'garment' && it.garmentType === garmentType
  );
  curated.suggestedItemIds = filterRuleCompliantSuggestedIds(curated.suggestedItemIds, {
    occasion: safeOccasion,
    garment: matchingGarment,
    gender: safeGender,
    allItems,
    extraRules: culturalRules,
  });

  // Safe non-personalized cache for identical (occasion, style, garmentType, gender) advice
  const cacheKey = `advice:${safeOccasion}:${style || 'vintage'}:${garmentType || 'ao_dai'}:${safeGender || 'any'}`;
  const cached = getPublicCache(cacheKey);
  if (cached) {
    const meta: AiResponseMeta = {
      source: 'cached_response',
      modelUsed: cached.modelUsed || null,
      fallbackReason: null,
      cooldownRemainingSec: getCooldownRemainingSec(),
      latencyMs: Date.now() - start,
      attempts: 0,
      cached: true,
    };
    return res.status(200).json({ success: true, data: cached.data, source: 'cached_response', meta });
  }

  const rulesContext = buildVerifiedRulesPromptContext({
    occasion: safeOccasion,
    garment: matchingGarment,
  });
  const prompt = `Bạn là Cố vấn thời trang Việt phục cho ứng dụng TradAI Stylist.
${rulesContext}

Phân tích cách phối giữa:
- Dòng áo: ${garmentType || 'Áo Cổ Phục'}
- Dịp mặc: ${safeOccasion}
- Phong cách mong muốn: ${style || 'vintage'}
- Giới tính người mẫu: ${safeGender || 'chưa chỉ định'}
${outfitName ? `- Tên bản phối: ${outfitName}` : ''}

Yêu cầu bắt buộc:
- Không đề xuất món đồ vi phạm quy tắc văn hóa ở trên.
- Không tự bịa niên đại hoặc kiến thức lịch sử chưa xác minh.
- Trân trọng cả phối truyền thống lẫn phối giao thoa hiện đại (remix) khi phù hợp hoàn cảnh.

Trả về JSON đúng cấu trúc:
{
  "stylingTitle": "Tiêu đề tư vấn ngắn gọn",
  "recommendationReason": "Phân tích hòa hợp cụ thể (2-3 câu).",
  "culturalTip": "Lời khuyên văn hóa đã xác minh (1-2 câu).",
  "auspiciousColors": ["Màu 1", "Màu 2"],
  "suggestedItemIds": ["mã món đồ có trong danh mục"]
}`;

  const gemRes = await callGeminiWithGovernance({
    feature: 'advice',
    prompt,
    jsonOutput: true,
    dedupeKey: cacheKey,
  });

  if (gemRes.ok) {
    const parsedWrap = parseJsonSafely(gemRes.text);
    const parsed = parsedWrap.value;
    if (parsedWrap.ok && parsed?.stylingTitle && parsed?.recommendationReason) {
      const ruleCtx = {
        occasion: safeOccasion,
        garmentType: (garmentType || undefined) as GarmentType | undefined,
      };
      const reasonUnsafe = textViolatesVerifiedRules(String(parsed.recommendationReason), ruleCtx);
      const tipUnsafe = textViolatesVerifiedRules(String(parsed.culturalTip || ''), ruleCtx);
      const filteredIds = Array.isArray(parsed.suggestedItemIds)
        ? filterRuleCompliantSuggestedIds(parsed.suggestedItemIds, {
            occasion: safeOccasion,
            garment: matchingGarment,
            gender: safeGender,
            allItems,
            extraRules: culturalRules,
          })
        : [];

      const finalData = {
        stylingTitle: String(parsed.stylingTitle).trim() || curated.stylingTitle,
        recommendationReason: reasonUnsafe
          ? curated.recommendationReason
          : String(parsed.recommendationReason).trim(),
        culturalTip:
          !parsed.culturalTip || tipUnsafe
            ? curated.culturalTip
            : String(parsed.culturalTip).trim(),
        auspiciousColors:
          Array.isArray(parsed.auspiciousColors) && parsed.auspiciousColors.length > 0
            ? parsed.auspiciousColors
            : curated.auspiciousColors,
        suggestedItemIds: filteredIds.length > 0 ? filteredIds : curated.suggestedItemIds,
      };

      setPublicCache(cacheKey, { data: finalData, modelUsed: gemRes.modelUsed });
      const meta: AiResponseMeta = {
        source: 'gemini_api',
        modelUsed: gemRes.modelUsed,
        fallbackReason: null,
        cooldownRemainingSec: 0,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
      };
      logAiEvent({
        feature: 'advice',
        attemptedModels: gemRes.attemptedModels,
        modelUsed: gemRes.modelUsed,
        errorCode: null,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
        source: 'gemini_api',
        fallbackReason: null,
        cooldownRemainingSec: 0,
      });
      return res.status(200).json({ success: true, data: finalData, source: 'gemini_api', meta });
    }
  }

  const fallbackReason = gemRes.ok ? 'JSON_PARSE_ERROR' : gemRes.errorCode || 'UNKNOWN_ERROR';
  const meta: AiResponseMeta = {
    source: 'curated_fallback',
    modelUsed: null,
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
    latencyMs: Date.now() - start,
    attempts: gemRes.attempts,
  };
  logAiEvent({
    feature: 'advice',
    attemptedModels: gemRes.attemptedModels,
    modelUsed: null,
    errorCode: fallbackReason as GeminiErrorCode,
    latencyMs: meta.latencyMs || 0,
    attempts: gemRes.attempts,
    source: 'curated_fallback',
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
  });
  return res.status(200).json({ success: true, data: curated, source: 'curated_fallback', meta });
});

// 2. Context Analysis Endpoint — AI Context Scanner (Parts 7, 8, 9, 10)
app.post('/api/gemini/analyze-context', async (req, res) => {
  const start = Date.now();
  const { textPrompt, imageBase64, gender, currentOutfit, excludeSignatures } = req.body || {};
  const cleanText = typeof textPrompt === 'string' ? textPrompt.trim() : '';
  const hasImage = typeof imageBase64 === 'string' && imageBase64.trim().length > 20;
  const hasText = cleanText.length > 0;

  if (!hasText && !hasImage) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng tải ảnh không gian hoặc nhập mô tả nhu cầu của bạn.',
    });
  }

  const { catalog, culturalRules } = await getServerCatalogForRules();
  const safeGender: Gender | undefined =
    gender === 'nam' || gender === 'nu' || gender === 'unisex' ? gender : undefined;
  const safeExcludeSigs = Array.isArray(excludeSignatures)
    ? excludeSignatures.filter((x: unknown): x is string => typeof x === 'string')
    : [];

  // Always extract Vietnamese positive & negative constraints first
  const constraints = parseVietnameseConstraints(cleanText, { fallbackGender: safeGender });

  // Fast deterministic path for pure single-slot color-change requests ("Chỉ đổi màu áo của bộ vừa rồi") without image
  if (
    !hasImage &&
    constraints.changeOnlySlots.includes('color') &&
    constraints.changeOnlySlots.length === 1 &&
    currentOutfit?.garment
  ) {
    const localResult = buildConstraintDrivenContextAnalysis({
      textPrompt: cleanText,
      constraints,
      requestedGender: safeGender,
      currentOutfit,
      catalog,
      culturalRules,
      excludeSignatures: safeExcludeSigs,
      source: 'rule_engine',
    });
    const meta: AiResponseMeta = {
      source: 'rule_engine',
      modelUsed: null,
      fallbackReason: null,
      cooldownRemainingSec: getCooldownRemainingSec(),
      latencyMs: Date.now() - start,
      attempts: 0,
    };
    localResult.meta = meta;
    logAiEvent({
      feature: 'analyze-context',
      attemptedModels: [],
      modelUsed: null,
      errorCode: null,
      latencyMs: meta.latencyMs || 0,
      attempts: 0,
      source: 'rule_engine',
      fallbackReason: null,
      cooldownRemainingSec: meta.cooldownRemainingSec || 0,
    });
    return res.status(200).json({ success: true, data: localResult, source: 'rule_engine', meta });
  }

  // Build baseline constraint-respecting analysis (ONLY used when text is provided; NEVER fabricates image analysis!)
  const localTextBaseline = hasText
    ? buildConstraintDrivenContextAnalysis({
        textPrompt: cleanText,
        constraints,
        requestedGender: safeGender,
        currentOutfit,
        catalog,
        culturalRules,
        excludeSignatures: safeExcludeSigs,
        source: 'rule_engine',
      })
    : null;

  const rulesSummary = buildVerifiedRulesPromptContext();
  const promptForGemini = hasImage
    ? `Bạn là Chuyên gia Cố vấn Việt phục & Giám tuyển thị giác cho TradAI Stylist.
${rulesSummary}
Hãy quan sát kỹ bức ảnh đính kèm và kết hợp yêu cầu bằng chữ nếu có: "${cleanText || 'Chỉ có ảnh bối cảnh'}".
- Nếu người dùng có yêu cầu cụ thể (màu sắc, loại áo, loại quần, loại trừ món đồ như không đeo kính / không mặc áo bà ba / không phụ kiện), BẮT BUỘC tôn trọng tuyệt đối.
- Nếu không gian là đền chùa/tâm linh, TUYỆT ĐỐI không gợi ý corset/baby_tee/tanktop hay vibe Y2K/Streetwear.

Trả về JSON đúng cấu trúc:
{
  "environment": "Mô tả cụ thể không gian thực tế nhìn thấy trong ảnh",
  "culturalBoundary": "Ranh giới văn hóa hoặc phép tắc trang phục cần lưu ý",
  "userIntent": "Tóm tắt mục đích diện đồ và sở thích của người dùng",
  "recommendedGarments": ["ao_dai", "ngu_than", "giao_linh"],
  "recommendedVibe": "y2k | streetwear | minimal | vintage | feminine",
  "excludedGarments": []
}`
    : `Phân tích bối cảnh và ràng buộc phối Việt phục theo đúng quy tắc văn hóa nội bộ:
${rulesSummary}
Yêu cầu người dùng: "${cleanText}".
Giới tính người mẫu đang chọn: ${safeGender || 'chưa chỉ định'}.
Ràng buộc đã nhận diện từ câu chữ (PHẢI tuân thủ tuyệt đối, không gợi ý món bị loại trừ):
- Áo yêu cầu: ${constraints.requiredGarments.join(', ') || 'chưa chỉ định'}
- Áo loại trừ: ${constraints.excludedGarments.join(', ') || 'không có'}
- Màu yêu cầu: ${constraints.requiredColors.map((c) => c.name).join(', ') || 'chưa chỉ định'}
- Màu loại trừ: ${constraints.excludedColors.map((c) => c.name).join(', ') || 'không có'}
- Quần/váy yêu cầu: ${constraints.requiredBottoms.join(', ') || 'chưa chỉ định'}
- Giày loại trừ: ${constraints.excludedFootwear.join(', ') || 'không có'}
- Phụ kiện loại trừ: ${constraints.noAccessories ? 'KHÔNG PHỤ KIỆN' : constraints.excludedAccessories.join(', ') || 'không có'}

Trả về JSON đúng cấu trúc:
{
  "environment": "string",
  "culturalBoundary": "string",
  "userIntent": "string",
  "recommendedGarments": ["ao_dai", "ngu_than", "ba_ba", "tu_than", "nhat_binh", "giao_linh"],
  "recommendedVibe": "y2k | streetwear | minimal | vintage | feminine",
  "excludedGarments": []
}`;

  const gemRes = await callGeminiWithGovernance({
    feature: hasImage ? 'analyze-context-vision' : 'analyze-context-text',
    prompt: promptForGemini,
    imageBase64: hasImage ? imageBase64 : undefined,
    jsonOutput: true,
  });

  if (gemRes.ok) {
    const parsedWrap = parseJsonSafely(gemRes.text);
    const parsed = parsedWrap.value;
    if (parsedWrap.ok && parsed?.environment) {
      const baseFallback =
        localTextBaseline ||
        buildConstraintDrivenContextAnalysis({
          textPrompt: parsed.environment,
          constraints,
          requestedGender: safeGender,
          currentOutfit,
          catalog,
          culturalRules,
          excludeSignatures: safeExcludeSigs,
          source: 'gemini_api',
        });

      const validated = postValidateContextAnalysis(parsed, cleanText, baseFallback, constraints);
      const resolvedGender: 'nam' | 'nu' =
        validated.gender === 'nam'
          ? 'nam'
          : validated.gender === 'nu'
          ? 'nu'
          : safeGender === 'nam'
          ? 'nam'
          : 'nu';

      const vibeStr = (validated.recommendedVibe || 'vintage').toLowerCase();
      const resolvedVibe: StyleVibe = vibeStr.includes('y2k')
        ? 'y2k'
        : vibeStr.includes('street')
        ? 'streetwear'
        : vibeStr.includes('mini')
        ? 'minimal'
        : vibeStr.includes('femi')
        ? 'feminine'
        : 'vintage';

      if (catalog) {
        const built = buildRuleCompliantOutfit({
          occasion: validated.occasion || 'du_xuan',
          style: resolvedVibe,
          gender: resolvedGender,
          garmentType: validated.recommendedGarments[0],
          preferredColorHex: constraints.requiredColors[0]?.hex,
          catalog,
          extraRules: culturalRules,
          constraints,
          currentOutfit,
          excludeSignatures: safeExcludeSigs,
        });

        const signature = [
          built.garment.id,
          built.colorHex,
          built.bottom.id,
          built.footwear.id,
          built.headwear?.id || '',
          built.accessories.map((a) => a.id).join(','),
        ].join('|');

        validated.resolvedOutfit = {
          gender: resolvedGender,
          occasion: validated.occasion || 'du_xuan',
          style: resolvedVibe,
          garmentId: built.garment.id,
          garmentName: built.garment.name,
          colorHex: built.colorHex,
          colorName: getVietnameseColorName(built.colorHex),
          bottomId: built.bottom.id,
          bottomName: built.bottom.name,
          footwearId: built.footwear.id,
          footwearName: built.footwear.name,
          headwearId: built.headwear?.id || null,
          headwearName: built.headwear?.name || null,
          accessoryIds: built.accessories.map((a) => a.id),
          accessoryNames: built.accessories.map((a) => a.name),
          signature,
        };
        validated.unresolvedConstraints = built.unresolvedConstraints;
      }

      const meta: AiResponseMeta = {
        source: 'gemini_api',
        modelUsed: gemRes.modelUsed,
        fallbackReason: null,
        cooldownRemainingSec: 0,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
      };
      validated.analysisSource = 'gemini_api';
      validated.modelUsed = gemRes.modelUsed;
      validated.imageAnalysisStatus = hasImage ? 'analyzed' : 'none';
      validated.meta = meta;

      logAiEvent({
        feature: hasImage ? 'analyze-context-vision' : 'analyze-context-text',
        attemptedModels: gemRes.attemptedModels,
        modelUsed: gemRes.modelUsed,
        errorCode: null,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
        source: 'gemini_api',
        fallbackReason: null,
        cooldownRemainingSec: 0,
      });

      return res.status(200).json({ success: true, data: validated, source: 'gemini_api', meta });
    }
  }

  // ---- Gemini failed / unavailable / cooldown ----
  const fallbackReason = gemRes.ok ? 'JSON_PARSE_ERROR' : gemRes.errorCode || 'UNKNOWN_ERROR';

  // PART 10: Image-ONLY without Gemini Vision -> NEVER fabricate fake image analysis or hash(imageBase64)%4!
  if (hasImage && !hasText) {
    const unavailableResult: ContextAnalysisResult = {
      environment: '',
      culturalBoundary: '',
      userIntent: '',
      recommendedGarments: [],
      recommendedVibe: '',
      analysisSource: 'unavailable',
      modelUsed: null,
      imageAnalysisStatus: 'unavailable_image_only',
      noticeMessage:
        'Hiện tại mình chưa thể phân tích hình ảnh. Bạn có thể mô tả địa điểm và phong cách mong muốn để mình tiếp tục gợi ý trang phục nhé.',
      resolvedOutfit: null,
    };
    const meta: AiResponseMeta = {
      source: 'unavailable',
      modelUsed: null,
      fallbackReason,
      cooldownRemainingSec: gemRes.cooldownRemainingSec,
      latencyMs: Date.now() - start,
      attempts: gemRes.attempts,
    };
    unavailableResult.meta = meta;

    logAiEvent({
      feature: 'analyze-context-vision',
      attemptedModels: gemRes.attemptedModels,
      modelUsed: null,
      errorCode: fallbackReason as GeminiErrorCode,
      latencyMs: meta.latencyMs || 0,
      attempts: gemRes.attempts,
      source: 'unavailable',
      fallbackReason,
      cooldownRemainingSec: gemRes.cooldownRemainingSec,
    });
    return res.status(200).json({ success: true, data: unavailableResult, source: 'unavailable', meta });
  }

  // Text (or Image + Text where Vision failed): use honest rule_engine analysis of text description
  const textResult = localTextBaseline!;
  textResult.analysisSource = 'rule_engine';
  textResult.modelUsed = null;
  textResult.imageAnalysisStatus = hasImage ? 'unavailable_used_text' : 'none';
  if (hasImage) {
    textResult.noticeMessage =
      'Hiện tại chưa thể phân tích nội dung hình ảnh, hệ thống đã xử lý trực tiếp phần mô tả bằng văn bản của bạn.';
  }
  const meta: AiResponseMeta = {
    source: 'rule_engine',
    modelUsed: null,
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
    latencyMs: Date.now() - start,
    attempts: gemRes.attempts,
  };
  textResult.meta = meta;

  logAiEvent({
    feature: hasImage ? 'analyze-context-vision' : 'analyze-context-text',
    attemptedModels: gemRes.attemptedModels,
    modelUsed: null,
    errorCode: fallbackReason as GeminiErrorCode,
    latencyMs: meta.latencyMs || 0,
    attempts: gemRes.attempts,
    source: 'rule_engine',
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
  });

  return res.status(200).json({ success: true, data: textResult, source: 'rule_engine', meta });
});

// 3. Evaluate Outfit Realtime Endpoint (Deterministic Gate + Grounded Gemini + Post-Validation)
app.post('/api/gemini/evaluate-outfit', async (req, res) => {
  const start = Date.now();
  const { outfit, context } = req.body || {};
  const { catalog, culturalRules } = await getServerCatalogForRules();

  const deterministicEvaluation = evaluateOutfitDeterministic(outfit, {
    catalog,
    extraRules: culturalRules,
  });

  if (!deterministicEvaluation.isComplete) {
    const meta: AiResponseMeta = {
      source: 'rule_engine',
      modelUsed: null,
      fallbackReason: null,
      cooldownRemainingSec: getCooldownRemainingSec(),
      latencyMs: Date.now() - start,
      attempts: 0,
    };
    return res.status(200).json({
      success: true,
      data: deterministicEvaluation,
      source: 'rule_engine',
      meta,
    });
  }

  const rulesContext = buildVerifiedRulesPromptContext(outfit);
  const ruleIssueSummary =
    (deterministicEvaluation.ruleIssues || []).length > 0
      ? (deterministicEvaluation.ruleIssues || [])
          .map((r) => `- [${r.severity}] ${r.reason} (Gợi ý: ${r.suggestion})`)
          .join('\n')
      : 'Không có vi phạm quy tắc văn hóa nội bộ.';

  const prompt = `Bạn là Cố vấn thời trang khách quan cho ứng dụng TradAI Stylist.
${rulesContext}

Thông tin bản phối hoàn chỉnh cần đánh giá:
- Áo: ${outfit?.garment?.name || 'Không có'} (loại: ${outfit?.garment?.garmentType || 'n/a'}, màu: ${outfit?.colorHex || outfit?.garment?.colorHex || 'n/a'})
- Quần/Váy: ${outfit?.bottom?.name || 'Không có'} (màu: ${outfit?.bottom?.colorHex || 'n/a'})
- Giày/Dép: ${outfit?.footwear?.name || 'Không có'}
- Mũ/Nón: ${outfit?.headwear?.name || 'Không có (không bắt buộc)'}
- Phụ kiện: ${(outfit?.accessories || []).map((a: any) => a.name).join(', ') || 'Không có (không bắt buộc)'}
- Phong cách mục tiêu: ${outfit?.style || 'vintage'}
- Bối cảnh: ${context || outfit?.occasion || 'Du xuân'}
- Chế độ phối: ${deterministicEvaluation.outfitMode}

Kết quả đối chiếu quy tắc xác minh (BẮT BUỘC tôn trọng):
- Điểm chuẩn hệ thống: ${deterministicEvaluation.matchScore}/100
- Vấn đề quy tắc:
${ruleIssueSummary}

Hướng dẫn phản hồi:
- Phản hồi trung thực, cụ thể, có cả điểm mạnh lẫn hạn chế/gợi ý cải thiện nếu có; tránh khen chung chung.
- Không phạt điểm chỉ vì phối giao thoa truyền thống + hiện đại nếu phù hợp hoàn cảnh.
- Không đánh đồng tỷ lệ truyền thống cao là đẹp hơn.
- Nếu có vi phạm quy tắc ở trên, tuyệt đối không khen "hoàn hảo" hoặc "xuất sắc".

Trả về JSON:
{
  "matchScore": number (gần sát ${deterministicEvaluation.matchScore}, 0-100),
  "stylistComment": "Nhận xét tổng hợp 2 câu cụ thể, khách quan",
  "strengths": ["Điểm mạnh cụ thể 1", "Điểm mạnh cụ thể 2"],
  "limitations": ["Hạn chế cụ thể nếu có"],
  "suggestions": ["Gợi ý cải thiện khả thi"]
}`;

  const gemRes = await callGeminiWithGovernance({
    feature: 'evaluate-outfit',
    prompt,
    jsonOutput: true,
  });

  if (gemRes.ok) {
    const parsedWrap = parseJsonSafely(gemRes.text);
    if (parsedWrap.ok && parsedWrap.value) {
      const validated = postValidateAiEvaluation(parsedWrap.value, outfit || {}, deterministicEvaluation);
      const meta: AiResponseMeta = {
        source: 'gemini_api',
        modelUsed: gemRes.modelUsed,
        fallbackReason: null,
        cooldownRemainingSec: 0,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
      };
      logAiEvent({
        feature: 'evaluate-outfit',
        attemptedModels: gemRes.attemptedModels,
        modelUsed: gemRes.modelUsed,
        errorCode: null,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
        source: 'gemini_api',
        fallbackReason: null,
        cooldownRemainingSec: 0,
      });
      return res.status(200).json({ success: true, data: validated, source: 'gemini_api', meta });
    }
  }

  const fallbackReason = gemRes.ok ? 'JSON_PARSE_ERROR' : gemRes.errorCode || 'UNKNOWN_ERROR';
  const meta: AiResponseMeta = {
    source: 'rule_engine',
    modelUsed: null,
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
    latencyMs: Date.now() - start,
    attempts: gemRes.attempts,
  };
  logAiEvent({
    feature: 'evaluate-outfit',
    attemptedModels: gemRes.attemptedModels,
    modelUsed: null,
    errorCode: fallbackReason as GeminiErrorCode,
    latencyMs: meta.latencyMs || 0,
    attempts: gemRes.attempts,
    source: 'rule_engine',
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
  });
  return res.status(200).json({
    success: true,
    data: deterministicEvaluation,
    source: 'rule_engine',
    meta,
  });
});

// 4. Garment Story Endpoint (100% Static Verified Handbook — ZERO runtime Gemini API calls)
app.post('/api/gemini/garment-story', async (req, res) => {
  const { garmentName, garmentId } = req.body || {};
  if (!garmentName || typeof garmentName !== 'string' || !garmentName.trim()) {
    return res.status(400).json({
      success: false,
      error: 'Thiếu tên món trang phục để tra cứu câu chuyện.',
    });
  }

  const cleanName = garmentName.trim();
  const staticStory = getCuratedStory(
    cleanName,
    typeof garmentId === 'string' ? garmentId.trim() : undefined
  );

  return res.status(200).json({
    success: true,
    story: staticStory,
    source: 'knowledge_base',
  });
});

// 5. Quick Ask Stylist Endpoint — Hybrid NLU + Session Memory + Strict Try-On Gate (Parts 2, 3, 4, 5, 6, 12)
app.post('/api/gemini/quick-ask', async (req, res) => {
  const start = Date.now();
  const {
    question,
    outfitSummary,
    outfitContext,
    memory,
    occasion,
    gender,
    garmentId,
    garmentType,
  } = req.body || {};

  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ success: false, error: 'Thiếu câu hỏi' });
  }

  const cleanQuestion = question.trim();
  const { allItems, culturalRules } = await getServerCatalogForRules();

  // Build normalized structured outfit context (supports both new outfitContext and legacy callers)
  const safeOccasion: OccasionType =
    outfitContext?.occasion ||
    (occasion === 'le_chua' || occasion === 'chup_anh_tet' || occasion === 'gap_ban_be' || occasion === 'du_xuan'
      ? occasion
      : 'du_xuan');
  const safeGender: 'nam' | 'nu' =
    outfitContext?.gender === 'nam' || gender === 'nam' ? 'nam' : 'nu';

  const activeGarment =
    (outfitContext?.garment?.id ? allItems.find((it) => it.id === outfitContext.garment.id) : undefined) ||
    (garmentId ? allItems.find((it) => it.id === garmentId) : undefined) ||
    (garmentType ? allItems.find((it) => it.category === 'garment' && it.garmentType === garmentType) : undefined);

  const normalizedContext: StructuredOutfitContext = outfitContext || {
    gender: safeGender,
    occasion: safeOccasion,
    style: 'vintage',
    garment: activeGarment
      ? {
          id: activeGarment.id,
          name: activeGarment.name,
          category: activeGarment.category,
          garmentType: activeGarment.garmentType,
          colorHex: activeGarment.colorHex,
        }
      : null,
    colorHex: activeGarment?.colorHex,
    colorName: getVietnameseColorName(activeGarment?.colorHex),
    bottom: null,
    footwear: null,
    headwear: null,
    accessories: [],
    equippedItems: activeGarment
      ? [{ slot: 'garment', slotLabel: 'Áo chính', id: activeGarment.id, name: activeGarment.name }]
      : [],
    missingParts: [],
    isUserCustomized: true,
    culturalWarnings: [],
  };

  const safeMemory: Partial<ChatMemoryState> | null =
    memory && typeof memory === 'object' ? memory : null;

  const runtimeStatus = getRuntimeGeminiStatus();
  const { intent, constraints } = classifyChatIntent(cleanQuestion, normalizedContext, safeMemory);

  // Always compute the smart local hybrid answer (also serves as authoritative handler for local-first intents)
  const localAnswer = handleLocalHybridChat({
    question: cleanQuestion,
    outfitContext: normalizedContext,
    memory: safeMemory,
    allItems,
    culturalRules,
    runtimeStatus,
  });

  // PART 12: Local-first intents resolve with ZERO Gemini calls (instant + 0 cost + 100% factual!)
  // Also handle verified handbook history/culture questions directly from knowledge_base when matched!
  const shouldShortCircuitLocal =
    isLocalFirstIntent(intent, constraints) ||
    ((intent === 'history_knowledge' || intent === 'culture_knowledge') &&
      localAnswer.source === 'knowledge_base');

  if (shouldShortCircuitLocal) {
    const meta: AiResponseMeta = {
      source: localAnswer.source,
      modelUsed: null,
      fallbackReason: null,
      cooldownRemainingSec: runtimeStatus.cooldownRemainingSec,
      latencyMs: Date.now() - start,
      attempts: 0,
    };
    localAnswer.meta = meta;
    logAiEvent({
      feature: `quick-ask:${intent}`,
      attemptedModels: [],
      modelUsed: null,
      errorCode: null,
      latencyMs: meta.latencyMs || 0,
      attempts: 0,
      source: localAnswer.source,
      fallbackReason: null,
      cooldownRemainingSec: runtimeStatus.cooldownRemainingSec,
    });
    return res.status(200).json({
      success: true,
      data: localAnswer,
      source: localAnswer.source,
      meta,
    });
  }

  // ---- Complex advisory / comparison / creative / multi-turn intent -> Try Gemini API ----
  const rulesContext = buildVerifiedRulesPromptContext({
    occasion: normalizedContext.occasion,
    garment: activeGarment,
  });
  const catalogListText = buildCatalogSummaryForPrompt(allItems, normalizedContext.gender);
  const outfitBlock = buildStructuredOutfitPromptText(normalizedContext);
  const memoryBlock = buildCompactMemoryPrompt(safeMemory);
  const allowsTryOn = intentAllowsTryOn(intent, constraints);

  const systemInstruction = `Bạn là Trợ lý TradAI — một stylist cá nhân am hiểu sâu về Việt phục và phối đồ giao thoa đương đại.
Phong cách giao tiếp:
- Tự nhiên, gần gũi, có chính kiến thẩm mỹ rõ ràng, đi thẳng vào câu hỏi bằng tiếng Việt dễ hiểu (2-4 câu súc tích).
- Dựa trực tiếp vào bản phối thực tế người dùng đang mặc trên Studio; không khen chung chung hoặc tâng bốc quá mức.
- Khi so sánh 2 lựa chọn (ví dụ nón lá hay khăn vấn): nêu rõ lựa chọn bạn ưu tiên cho bộ đồ hiện tại, giải thích ngắn gọn vì sao, và nêu hoàn cảnh lựa chọn còn lại phù hợp hơn.
- Khi nói về kiến thức văn hóa/lịch sử: bám sát quy tắc đã cung cấp, tuyệt đối không bịa nguồn, tách bạch rõ kiến thức lịch sử với gợi ý thẩm mỹ cá nhân.
- KHÔNG ép đề xuất sản phẩm trong mọi câu trả lời. Chỉ điền suggestedItemId khi người dùng thực sự cần gợi ý món đồ để thử và ID đó PHẢI nằm đúng trong danh sách tủ đồ được cung cấp bên dưới.
- TUYỆT ĐỐI không gợi ý lại món/nhóm đồ mà người dùng đã từ chối.`;

  const prompt = `${rulesContext}

TRẠNG THÁI BẢN PHỐI HIỆN TẠI TRONG STUDIO:
${outfitBlock}
${outfitSummary ? `(Tóm tắt bổ sung: ${outfitSummary})` : ''}

NGỮ CẢNH HỘI THOẠI PHIÊN HIỆN TẠI:
${memoryBlock}

DANH SÁCH MÃ SẢN PHẨM HỢP LỆ TRONG TỦ ĐỒ (${normalizedContext.gender === 'nam' ? 'NAM' : 'NỮ'}):
${catalogListText}

CÂU HỎI CỦA NGƯỜI DÙNG: "${cleanQuestion}"
Ý định nhận diện: ${intent}${constraints.infoOnly ? ' (CHỈ HỎI THÔNG TIN — KHÔNG ĐỀ XUẤT SẢN PHẨM)' : ''}

Trả về JSON đúng cấu trúc:
{
  "answer": "câu trả lời tự nhiên, đi thẳng trọng tâm (2-4 câu)",
  "suggestedItemId": ${allowsTryOn ? '"mã id CHÍNH XÁC trong danh sách trên hoặc null nếu không cần gợi ý"' : 'null'},
  "suggestedColorHex": "mã màu hex nếu người dùng muốn đổi màu áo, hoặc null"
}`;

  const gemRes = await callGeminiWithGovernance({
    feature: `quick-ask:${intent}`,
    prompt,
    systemInstruction,
    jsonOutput: true,
  });

  if (gemRes.ok) {
    const parsedWrap = parseJsonSafely(gemRes.text);
    const parsed = parsedWrap.value;
    const answerText =
      parsedWrap.ok && typeof parsed?.answer === 'string' && parsed.answer.trim()
        ? parsed.answer.trim()
        : null;

    const ruleCheckCtx = {
      occasion: normalizedContext.occasion,
      garmentType: activeGarment?.garmentType,
      garmentId: activeGarment?.id,
    };

    if (answerText && !textViolatesVerifiedRules(answerText, ruleCheckCtx)) {
      // PART 5: NEVER force fallback product when Gemini intentionally omits or returns invalid ID!
      const rawSuggestedId =
        typeof parsed.suggestedItemId === 'string' && parsed.suggestedItemId.trim()
          ? parsed.suggestedItemId.trim()
          : null;

      const validatedItem = validateSuggestedItemForChat({
        itemId: rawSuggestedId,
        intent,
        constraints,
        outfitContext: normalizedContext,
        memory: safeMemory,
        allItems,
        culturalRules,
      });

      const rawColorHex =
        typeof parsed.suggestedColorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.suggestedColorHex.trim())
          ? parsed.suggestedColorHex.trim()
          : null;

      const meta: AiResponseMeta = {
        source: 'gemini_api',
        modelUsed: gemRes.modelUsed,
        fallbackReason: null,
        cooldownRemainingSec: 0,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
      };

      const responseData = {
        answer: answerText,
        suggestedItemId: validatedItem ? validatedItem.id : null,
        suggestedItemName: validatedItem ? validatedItem.name : null,
        suggestedColorHex: allowsTryOn ? rawColorHex : null,
        suggestedColorName: allowsTryOn && rawColorHex ? getVietnameseColorName(rawColorHex) : null,
        suggestedItems: validatedItem
          ? [{ id: validatedItem.id, name: validatedItem.name, category: validatedItem.category }]
          : [],
        shouldShowTryOn: Boolean(validatedItem || (allowsTryOn && rawColorHex && activeGarment)),
        keepSlots: constraints.keepSlots.length > 0 ? constraints.keepSlots : undefined,
        changeOnlySlot: constraints.changeOnlySlots[0] || null,
        intent,
        source: 'gemini_api' as AiResponseSource,
        modelUsed: gemRes.modelUsed,
        fallbackReason: null,
        meta,
        updatedMemory: validatedItem
          ? {
              lastSuggestedItems: [
                { id: validatedItem.id, name: validatedItem.name, category: validatedItem.category },
              ],
            }
          : localAnswer.updatedMemory,
      };

      logAiEvent({
        feature: `quick-ask:${intent}`,
        attemptedModels: gemRes.attemptedModels,
        modelUsed: gemRes.modelUsed,
        errorCode: null,
        latencyMs: gemRes.latencyMs,
        attempts: gemRes.attempts,
        source: 'gemini_api',
        fallbackReason: null,
        cooldownRemainingSec: 0,
      });

      return res.status(200).json({
        success: true,
        data: responseData,
        source: 'gemini_api',
        meta,
      });
    }
  }

  // ---- Graceful Hybrid Offline Fallback ----
  const fallbackReason = gemRes.ok ? 'JSON_PARSE_ERROR' : gemRes.errorCode || 'UNKNOWN_ERROR';
  const meta: AiResponseMeta = {
    source: localAnswer.source,
    modelUsed: null,
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
    latencyMs: Date.now() - start,
    attempts: gemRes.attempts,
  };
  localAnswer.fallbackReason = fallbackReason;
  localAnswer.meta = meta;

  logAiEvent({
    feature: `quick-ask:${intent}`,
    attemptedModels: gemRes.attemptedModels,
    modelUsed: null,
    errorCode: fallbackReason as GeminiErrorCode,
    latencyMs: meta.latencyMs || 0,
    attempts: gemRes.attempts,
    source: localAnswer.source,
    fallbackReason,
    cooldownRemainingSec: gemRes.cooldownRemainingSec,
  });

  return res.status(200).json({
    success: true,
    data: localAnswer,
    source: localAnswer.source,
    meta,
  });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Việt Phục Remix server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
