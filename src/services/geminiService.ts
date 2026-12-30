/**
 * Gemini AI Fashion Stylist & Cultural Copilot Service
 * Uses shared deterministic stylingRuleEngine + unified vietnameseNlu for intent/constraints,
 * and calls server-side Gemini proxy routes with AbortController & clean metadata.
 */

import { getStudioLayerEntry } from '../data/studioLayerRegistry';
import {
  evaluateOutfitDeterministic,
  filterRuleCompliantSuggestedIds,
  postValidateAiEvaluation,
} from '../shared/stylingRuleEngine';
import {
  getVietnameseColorName,
  handleLocalHybridChat,
} from '../shared/vietnameseNlu';
import { useCatalogStore } from '../store/useCatalogStore';
import {
  AiResponseSource,
  ChatMemoryState,
  ContextAnalysisResult,
  CopilotFeedback,
  GarmentType,
  Gender,
  OccasionType,
  Outfit,
  QuickStylistAnswer,
  StructuredOutfitContext,
} from '../types';

export type { QuickStylistAnswer };

export interface OutfitAdvice {
  stylingTitle: string;
  recommendationReason: string;
  culturalTip: string;
  suggestedItemIds: string[];
  auspiciousColors: string[];
  source: AiResponseSource;
  modelUsed?: string | null;
}

export interface QuickStylistContext {
  occasion?: OccasionType;
  gender?: Gender;
  garmentId?: string;
  garmentType?: GarmentType;
  outfitContext?: StructuredOutfitContext;
  memory?: Partial<ChatMemoryState>;
}

export interface AnalyzeContextOptions {
  gender?: Gender;
  currentOutfit?: Partial<Outfit>;
  excludeSignatures?: string[];
  signal?: AbortSignal;
}

// ================= 1. CONTEXT & PROMPT ANALYSIS =================

export async function analyzeContextAndPrompt(
  textPrompt?: string,
  imageBase64?: string,
  options?: AnalyzeContextOptions
): Promise<ContextAnalysisResult> {
  const promptText = (textPrompt || '').trim();
  if (!promptText && !imageBase64) {
    throw new Error('Vui lòng tải ảnh không gian hoặc nhập mô tả nhu cầu của bạn.');
  }

  let res: Response;
  try {
    res = await fetch('/api/gemini/analyze-context', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: options?.signal,
      body: JSON.stringify({
        textPrompt: promptText,
        imageBase64,
        gender: options?.gender,
        currentOutfit: options?.currentOutfit,
        excludeSignatures: options?.excludeSignatures,
      }),
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Không thể kết nối máy chủ để quét bối cảnh. Vui lòng thử lại.');
  }

  let payload: any = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.success || !payload?.data) {
    throw new Error(payload?.error || 'Không thể phân tích ngữ cảnh lúc này. Vui lòng thử lại.');
  }

  const data = payload.data as ContextAnalysisResult;
  if (!data.analysisSource && payload.source) {
    data.analysisSource = payload.source as AiResponseSource;
  }
  if (!data.meta && payload.meta) {
    data.meta = payload.meta;
  }
  return data;
}

// ================= 2. REALTIME OUTFIT EVALUATION =================

export function computeInstantHeuristic(outfit: Outfit): CopilotFeedback {
  const { garments, bottoms, footwear, accessories, culturalRules } = useCatalogStore.getState();
  const gender: 'nam' | 'nu' = outfit.gender === 'nam' ? 'nam' : 'nu';
  const layerEntry = outfit.garment?.id ? getStudioLayerEntry(outfit.garment.id, gender) : undefined;
  const activeGarmentColorHex =
    outfit.colorHex || layerEntry?.defaultColorHex || outfit.garment?.colorHex;

  return evaluateOutfitDeterministic(outfit, {
    catalog: { garments, bottoms, footwear, accessories },
    extraRules: culturalRules,
    activeGarmentColorHex,
  });
}

export async function evaluateOutfitRealtime(
  outfit: Outfit,
  context: string = 'Du xuân'
): Promise<CopilotFeedback> {
  const deterministicBaseline = computeInstantHeuristic(outfit);

  if (!deterministicBaseline.isComplete) {
    return deterministicBaseline;
  }

  try {
    const res = await fetch('/api/gemini/evaluate-outfit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outfit, context }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return postValidateAiEvaluation(data.data, outfit, deterministicBaseline);
      }
    }
  } catch {
    // Fall back seamlessly to deterministic evaluation
  }

  return deterministicBaseline;
}

// ================= 3. GARMENT STORYTELLING =================

export async function fetchGarmentStory(
  garmentName: string,
  garmentId?: string
): Promise<string> {
  const cleanName = garmentName.trim();
  if (!cleanName) {
    throw new Error('Chưa có tên trang phục để tải câu chuyện.');
  }

  let res: Response;
  try {
    res = await fetch('/api/gemini/garment-story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ garmentName: cleanName, garmentId }),
    });
  } catch {
    throw new Error('Không thể kết nối máy chủ để tải câu chuyện trang phục. Vui lòng thử lại.');
  }

  let payload: any = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.success || typeof payload?.story !== 'string' || !payload.story.trim()) {
    throw new Error(
      payload?.error || 'Không thể tải câu chuyện trang phục lúc này. Vui lòng thử lại.'
    );
  }

  return payload.story as string;
}

// ================= 4. STYLING ADVICE =================

export async function generateOutfitAdvice(
  occasion: string,
  style: string,
  garmentType: string,
  outfitName?: string,
  gender?: Gender
): Promise<OutfitAdvice> {
  const { allItems, culturalRules } = useCatalogStore.getState();
  const safeOccasion: OccasionType =
    occasion === 'le_chua' || occasion === 'chup_anh_tet' || occasion === 'gap_ban_be' || occasion === 'du_xuan'
      ? occasion
      : 'du_xuan';
  const matchingGarment = allItems.find(
    (it) => it.category === 'garment' && it.garmentType === garmentType
  );

  try {
    const res = await fetch('/api/gemini/advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ occasion: safeOccasion, style, garmentType, outfitName, gender }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        const rawIds: string[] = Array.isArray(data.data.suggestedItemIds)
          ? data.data.suggestedItemIds
          : [];
        const safeIds = filterRuleCompliantSuggestedIds(rawIds, {
          occasion: safeOccasion,
          garment: matchingGarment,
          gender,
          allItems,
          extraRules: culturalRules,
        });

        return {
          stylingTitle: data.data.stylingTitle || 'Tư Vấn Giám Tuyển TradAI Stylist',
          recommendationReason: data.data.recommendationReason,
          culturalTip: data.data.culturalTip,
          suggestedItemIds: safeIds,
          auspiciousColors: Array.isArray(data.data.auspiciousColors)
            ? data.data.auspiciousColors
            : ['#9E2A2B', '#1E3A5F'],
          source: (data.source as AiResponseSource) || 'curated_fallback',
          modelUsed: data.meta?.modelUsed || null,
        };
      }
    }
  } catch {
    // Use rule-compliant curated fallback below when backend is unreachable
  }

  const gType = (garmentType || 'ao_dai').toLowerCase();
  const st = (style || 'vintage').toLowerCase();
  const isTemple = safeOccasion === 'le_chua';
  const isMale = gender === 'nam';

  let stylingTitle = 'Việt Phục Di Sản • Cân Bằng Hài Hòa';
  let recommendationReason =
    'Sự cân đối giữa cấu trúc áo truyền thống và quần dáng suông cùng giày phù hợp giúp tôn vóc dáng thanh nhã và dễ ứng dụng.';
  let culturalTip =
    'Giữ cấu trúc tà áo buông phẳng tự nhiên, cài khuy chỉnh tề khi dâng hương hoặc xuất hiện tại không gian trang trọng.';
  let auspiciousColors = ['Đỏ Chu Sa (#9E2A2B)', 'Xanh Chàm Cổ (#1E3A5F)', 'Trắng Ngà (#F4F1EA)'];
  let suggestedItemIds = isMale
    ? ['garment_aodai_truc_nam_01', 'bottom_silk_02', 'footwear_loafer_01']
    : ['garment_aodai_01', 'bottom_silk_01', 'footwear_guoc_01'];

  if (gType.includes('ngu_than') || gType.includes('ngũ thân')) {
    stylingTitle = 'Ngũ Thân Phong Nhã • Đoan Chính & Thanh Lịch';
    recommendationReason =
      'Phom Áo Ngũ Thân suông đứng tạo tư thế lưng thẳng đĩnh đạc, kết hợp quần lụa suông hoặc quần tây cạp cao tạo tổng thể gọn gàng, lịch thiệp.';
    culturalTip =
      'Hệ 5 cúc khuy cài lệch bên phải tượng trưng cho Ngũ Thường, nên cài đủ khuy để giữ đúng phom dáng đoan chính.';
    suggestedItemIds = isMale
      ? ['garment_nguthan_nam_01', 'bottom_silk_02', 'footwear_loafer_01', 'headwear_khanvan_01']
      : ['garment_nguthan_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_khanvan_01'];
  } else if (gType.includes('nhat_binh') || gType.includes('nhật bình')) {
    stylingTitle = 'Nhật Bình Cung Đình • Trang Trọng & Đài Các';
    recommendationReason =
      'Cổ áo viền ngũ sắc bản to tạo vẻ đẹp trang trọng; nên phối cùng quần lụa trắng ngà hoặc đen tuyền dáng suông để giữ trục đứng thanh thoát.';
    culturalTip =
      'Áo Nhật Bình nên phối cùng Khăn Vấn gọn gàng hoặc quạt nan tre, tránh ghép với Nón Quai Thao dân gian vùng Kinh Bắc.';
    suggestedItemIds = ['garment_nhatbinh_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_khanvan_01'];
  } else if (gType.includes('ba_ba') || gType.includes('bà ba')) {
    stylingTitle = 'Bà Ba Nam Bộ • Duyên Dáng & Phóng Khoáng';
    recommendationReason =
      'Áo Bà Ba xẻ tà hai bên hông tạo cảm giác nhẹ nhàng, linh hoạt, rất thích hợp cho các buổi dạo phố hay chợ hoa xuân.';
    culturalTip =
      'Có thể phối cùng Nón Lá hoặc Túi Cói thủ công để đồng bộ tinh thần Nam Bộ, tránh phối cùng Nón Quai Thao Kinh Bắc.';
    suggestedItemIds = isMale
      ? ['garment_baba_01', 'bottom_silk_02', 'footwear_loafer_01']
      : ['garment_baba_01', 'bottom_silk_01', 'footwear_guoc_01', 'headwear_nonla_01'];
  } else if (gType.includes('tu_than') || gType.includes('tứ thân')) {
    stylingTitle = 'Tứ Thân Dân Gian • Nét Duyên Kinh Bắc';
    recommendationReason =
      'Bốn vạt áo rủ mềm kết hợp quần lụa đen hoặc chân váy xếp ly dài mang lại nét duyên dáng Kinh Bắc truyền thống.';
    culturalTip = 'Áo Tứ Thân đặc biệt hài hòa khi phối cùng Nón Quai Thao và guốc mộc.';
    suggestedItemIds = ['garment_tuthan_01', 'bottom_silk_02', 'footwear_guoc_01', 'headwear_nonquaithao_01'];
  }

  if (isTemple) {
    stylingTitle += ' (Chuẩn Lễ Chùa)';
    recommendationReason +=
      ' Bối cảnh đền chùa ưu tiên trang phục kín cổ, kín gối, sắc thái nền nã và không đeo kính râm khi vào nội điện.';
    auspiciousColors = ['Xanh Chàm Cổ (#1E3A5F)', 'Trắng Ngà (#F4F1EA)', 'Đen Tuyền (#1A1A1A)'];
  } else if (st.includes('y2k') || st.includes('street')) {
    stylingTitle += ' (Remix Đương Đại)';
    recommendationReason +=
      ' Có thể điểm xuyết thêm sneaker trắng tối giản hoặc quần jeans ống suông để tăng độ năng động khi dạo phố.';
  }

  const safeIds = filterRuleCompliantSuggestedIds(suggestedItemIds, {
    occasion: safeOccasion,
    garment: matchingGarment,
    gender,
    allItems,
    extraRules: culturalRules,
  });

  return {
    stylingTitle,
    recommendationReason,
    culturalTip,
    suggestedItemIds: safeIds,
    auspiciousColors,
    source: 'curated_fallback',
    modelUsed: null,
  };
}

// ================= 5. QUICK ASK STYLIST AI (UNIFIED WITH vietnameseNlu) =================

export async function askStylistQuickQuestion(
  question: string,
  outfitSummary?: string,
  context?: QuickStylistContext,
  signal?: AbortSignal
): Promise<QuickStylistAnswer> {
  const trimmedQ = question.trim();
  if (!trimmedQ) {
    return {
      answer:
        'Bạn muốn hỏi về bản phối hiện tại, cách chọn màu sắc/giày dép, hay tìm hiểu nguồn gốc một dòng Việt phục cụ thể?',
      suggestedItemId: null,
      suggestedItemName: null,
      suggestedItems: [],
      shouldShowTryOn: false,
      source: 'local_context',
      modelUsed: null,
    };
  }

  try {
    const res = await fetch('/api/gemini/quick-ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        question: trimmedQ,
        outfitSummary,
        outfitContext: context?.outfitContext,
        memory: context?.memory,
        occasion: context?.occasion || context?.outfitContext?.occasion,
        gender: context?.gender || context?.outfitContext?.gender,
        garmentId: context?.garmentId || context?.outfitContext?.garment?.id,
        garmentType: context?.garmentType || context?.outfitContext?.garment?.garmentType,
      }),
    });
    if (res.ok) {
      const payload = await res.json();
      if (payload.success && payload.data?.answer) {
        const d = payload.data as QuickStylistAnswer;
        return {
          ...d,
          source: (d.source || payload.source || 'rule_engine') as AiResponseSource,
          modelUsed: d.modelUsed ?? payload.meta?.modelUsed ?? null,
          fallbackReason: d.fallbackReason ?? payload.meta?.fallbackReason ?? null,
          meta: d.meta || payload.meta,
        };
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    // Seamless offline fallback using the exact same unified NLU engine as server.ts
  }

  return getContextualOfflineAnswer(trimmedQ, outfitSummary, context);
}

export const askQuickStylistQuestion = askStylistQuickQuestion;

/**
 * Single shared offline fallback — delegates directly to `handleLocalHybridChat` in `src/shared/vietnameseNlu.ts`
 * so server & client ALWAYS produce consistent, accurate Vietnamese responses.
 */
export function getContextualOfflineAnswer(
  question: string,
  _outfitSummary?: string,
  context?: QuickStylistContext
): QuickStylistAnswer {
  const { allItems, culturalRules } = useCatalogStore.getState();

  const fallbackGender: 'nam' | 'nu' =
    context?.outfitContext?.gender === 'nam' || context?.gender === 'nam' ? 'nam' : 'nu';
  const fallbackOccasion: OccasionType =
    context?.outfitContext?.occasion || context?.occasion || 'du_xuan';
  const fallbackGarment =
    (context?.outfitContext?.garment?.id
      ? allItems.find((i) => i.id === context.outfitContext!.garment!.id)
      : undefined) ||
    (context?.garmentId ? allItems.find((i) => i.id === context.garmentId) : undefined);

  const normalizedContext: StructuredOutfitContext = context?.outfitContext || {
    gender: fallbackGender,
    occasion: fallbackOccasion,
    style: 'vintage',
    garment: fallbackGarment
      ? {
          id: fallbackGarment.id,
          name: fallbackGarment.name,
          category: fallbackGarment.category,
          garmentType: fallbackGarment.garmentType,
          colorHex: fallbackGarment.colorHex,
        }
      : null,
    colorHex: fallbackGarment?.colorHex,
    colorName: getVietnameseColorName(fallbackGarment?.colorHex),
    bottom: null,
    footwear: null,
    headwear: null,
    accessories: [],
    equippedItems: fallbackGarment
      ? [{ slot: 'garment', slotLabel: 'Áo chính', id: fallbackGarment.id, name: fallbackGarment.name }]
      : [],
    missingParts: [],
    isUserCustomized: true,
    culturalWarnings: [],
  };

  return handleLocalHybridChat({
    question,
    outfitContext: normalizedContext,
    memory: context?.memory,
    allItems,
    culturalRules,
    runtimeStatus: {
      geminiAvailable: false,
      activeModel: null,
      fallbackReason: 'NETWORK_ERROR',
    },
  });
}
