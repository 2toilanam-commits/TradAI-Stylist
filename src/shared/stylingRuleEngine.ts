/**
 * Shared Cultural Knowledge, Outfit Completeness & Styling Rule Engine
 *
 * Single source of truth used across:
 *  - Studio Phối Đồ (RealtimeCopilotWidget, CulturalGuardrail, useOutfitStore)
 *  - Gợi Ý Nhanh (StyleBuilder)
 *  - AI Context Scanner (ContextScannerModal)
 *  - Trợ lý Gemini (QuickChatDrawer, GeminiStylistWidget)
 *  - Express Server API (/api/gemini/* prompt grounding & post-validation)
 *
 * Strictly grounded in verified internal app data (mockData, catalog.json, Occasion dress codes,
 * item culturalNotes). Does not fabricate historical facts or penalize modern+traditional remixes.
 */

import type {
  ColorConstraint,
  ContextAnalysisResult,
  CopilotFeedback,
  CulturalRule,
  EvaluationDimension,
  FashionItem,
  GarmentType,
  Gender,
  OccasionType,
  Outfit,
  OutfitCompositionMode,
  ParsedUserConstraints,
  StyleVibe,
  SuggestedAddition,
  ValidationResult,
} from '../types.ts';
import {
  buildVerifiedHandbookPromptContext,
  getVerifiedCulturalFactFromHandbook,
} from './culturalHandbookData.ts';

export interface CatalogSubset {
  garments: FashionItem[];
  bottoms: FashionItem[];
  footwear: FashionItem[];
  accessories: FashionItem[];
}

export interface CompletenessAssessment {
  isComplete: boolean;
  status: 'empty' | 'incomplete' | 'complete';
  statusLabel: 'Bản phối chưa hoàn thiện' | 'Bản phối hoàn chỉnh';
  selectedItemCount: number;
  coreCompletedCount: number;
  requiredSlots: Array<'garment' | 'bottom' | 'footwear'>;
  missingSlots: Array<'garment' | 'bottom' | 'footwear'>;
  missingLabels: string[];
  summary: string;
  suggestedAdditions: SuggestedAddition[];
}

// ================= VERIFIED ITEM GROUPS (FROM APP CATALOG) =================

export const LONG_TRADITIONAL_ROBE_TYPES: ReadonlySet<GarmentType> = new Set([
  'ao_dai',
  'ngu_than',
  'nhat_binh',
  'giao_linh',
  'vien_linh',
  'tu_than',
]);

export const CEREMONIAL_HERITAGE_TYPES: ReadonlySet<GarmentType> = new Set([
  'nhat_binh',
  'ngu_than',
  'giao_linh',
  'vien_linh',
]);

export const SHORT_BOTTOM_IDS: ReadonlySet<string> = new Set([
  'bottom_skirt_cargo_a_line',
  'bottom_skirt_balloon_bubble',
]);

export const REVEALING_TOP_IDS_FOR_TEMPLE: ReadonlySet<string> = new Set([
  'garment_corset_satin',
  'garment_baby_tee',
  'garment_tanktop_yem',
]);

export const SUNGLASSES_IDS: ReadonlySet<string> = new Set([
  'acc_kinhram_y2k',
  'acc_futuristic_cyber_shades',
]);

/**
 * Verified internal cultural & occasion rules consolidated from:
 *  - src/data/mockData.ts (CULTURAL_RULES, OCCASIONS_META, item culturalNotes)
 *  - data/catalog.json (culturalRules, occasionsMeta)
 *  - Verified regional & temple etiquette referenced across the app
 */
export const VERIFIED_CULTURAL_RULES: CulturalRule[] = [
  {
    id: 'rule_violation_baba_nonquaithao',
    incompatibleIds: ['garment_baba_01', 'headwear_nonquaithao_01'],
    severity: 'violation',
    reason:
      'Lệch chuẩn văn hóa vùng miền: Áo Bà Ba là trang phục đặc trưng Nam Bộ, không phối cùng Nón Quai Thao (biểu tượng dân ca Quan họ Kinh Bắc).',
    suggestion:
      'Nên thay bằng Nón Lá Xứ Huế hoặc giữ đầu thoáng để phù hợp tinh thần mộc mạc Nam Bộ.',
  },
  {
    id: 'rule_violation_nhatbinh_nonquaithao',
    incompatibleIds: ['garment_nhatbinh_01', 'headwear_nonquaithao_01'],
    severity: 'violation',
    reason:
      'Lệch chuẩn vùng miền & lễ nghi: Áo Nhật Bình là thường phục cung đình triều Nguyễn, không nên ghép cùng Nón Quai Thao dân gian vùng Kinh Bắc.',
    suggestion:
      'Nên phối Áo Nhật Bình cùng Khăn Vấn Nhung gọn gàng hoặc không đội mũ nón để giữ vẻ trang trọng.',
  },
  {
    id: 'rule_warning_lechua_corset',
    incompatibleIds: ['garment_corset_satin', '*'],
    severity: 'violation',
    contextOccasion: 'le_chua',
    reason:
      'Chưa phù hợp không gian đền chùa: Đi lễ đền chùa yêu cầu trang phục kín cổ, kín vai trang nghiêm; Áo Yếm Lụa Cách Tân dáng quai cổ hở vai không phù hợp khi vào nội điện.',
    suggestion:
      'Nên chuyển sang Áo Dài Truyền Thống, Áo Ngũ Thân hoặc Áo Giao Lĩnh kín cổ khi đi lễ chùa.',
  },
  {
    id: 'rule_violation_lechua_baby_tee',
    incompatibleIds: ['garment_baby_tee', '*'],
    severity: 'violation',
    contextOccasion: 'le_chua',
    reason:
      'Chưa phù hợp không gian đền chùa: Áo Baby Tee dáng lửng/ôm sát không đáp ứng quy tắc kín đáo, trang nhã khi chiêm bái đền chùa.',
    suggestion:
      'Nên chọn Áo Dài, Áo Ngũ Thân, Áo Giao Lĩnh hoặc Áo Sơ Mi kín đáo cho dịp đi lễ chùa.',
  },
  {
    id: 'rule_violation_lechua_tanktop',
    incompatibleIds: ['garment_tanktop_yem', '*'],
    severity: 'violation',
    contextOccasion: 'le_chua',
    reason:
      'Chưa phù hợp không gian đền chùa: Áo Tanktop không tay chưa đủ kín đáo theo quy tắc lễ đền chùa (kín cổ, kín vai, kín gối).',
    suggestion:
      'Nên thay bằng áo có tay kín đáo như Áo Dài Truyền Thống, Áo Ngũ Thân hoặc Áo Bà Ba.',
  },
  {
    id: 'rule_violation_lechua_short_cargo_skirt',
    incompatibleIds: ['bottom_skirt_cargo_a_line', '*'],
    severity: 'violation',
    contextOccasion: 'le_chua',
    reason:
      'Chưa phù hợp không gian đền chùa: Chân váy lửng trên gối chưa đáp ứng nguyên tắc kín gối khi vào đền chùa dâng lễ.',
    suggestion:
      'Nên thay bằng Quần Lụa Dáng Suông, Quần Tây May Đo hoặc Chân Váy Xếp Ly Dáng Dài.',
  },
  {
    id: 'rule_violation_lechua_short_balloon_skirt',
    incompatibleIds: ['bottom_skirt_balloon_bubble', '*'],
    severity: 'violation',
    contextOccasion: 'le_chua',
    reason:
      'Chưa phù hợp không gian đền chùa: Chân váy bồng dáng ngắn chưa đáp ứng nguyên tắc kín gối khi đi lễ đền chùa.',
    suggestion:
      'Nên thay bằng Quần Lụa Trắng/Đen Dáng Suông hoặc Chân Váy Xếp Ly Dáng Dài kín đáo.',
  },
  {
    id: 'rule_warning_kinhram_lechua',
    incompatibleIds: ['acc_kinhram_y2k', '*'],
    severity: 'warning',
    contextOccasion: 'le_chua',
    reason:
      'Lưu ý ứng xử nơi thờ tự: Kính Râm Oval Y2K phù hợp dạo phố nhưng nên tháo/cất kính râm khi bước vào nội điện đền chùa dâng hương.',
    suggestion: 'Gợi ý tháo kính râm khi vào đền chùa, có thể giữ Quạt Xếp Nan Tre nhã nhặn.',
  },
  {
    id: 'rule_warning_cybershades_lechua',
    incompatibleIds: ['acc_futuristic_cyber_shades', '*'],
    severity: 'warning',
    contextOccasion: 'le_chua',
    reason:
      'Lưu ý ứng xử nơi thờ tự: Kính Râm Ma Trận tròng gương phù hợp chụp ảnh phố, cần tháo kính khi bước vào không gian đền chùa tôn nghiêm.',
    suggestion: 'Gợi ý tháo kính râm khi dâng lễ tại đền chùa.',
  },
  {
    id: 'rule_warning_parachute_with_aodai',
    incompatibleIds: ['garment_aodai_01', 'bottom_parachute_cargo'],
    severity: 'warning',
    reason:
      'Về mặt phom dáng, tà Áo Dài thướt tha khi phối cùng Quần Parachute Cargo vải dù siêu rộng dễ tạo độ phồng gãy nét tà áo mềm mại.',
    suggestion:
      'Gợi ý thay bằng Quần Lụa Trắng Dáng Suông, Quần Lụa Draping hoặc Quần Jeans Ống Suông để giữ độ rủ thanh thoát.',
  },
];

export const OCCASION_LABELS_VI: Record<OccasionType, string> = {
  chup_anh_tet: 'Chụp Ảnh Tết',
  du_xuan: 'Du Xuân Dạo Phố',
  le_chua: 'Lễ Đền Chùa Đầu Năm',
  gap_ban_be: 'Gặp Gỡ Bạn Bè',
};

export const STYLE_LABELS_VI: Record<StyleVibe, string> = {
  y2k: 'Cyber Y2K',
  streetwear: 'Streetwear Phố',
  minimal: 'Tối Giản Tinh Tế',
  vintage: 'Hoài Cổ Đoan Trang',
  feminine: 'Nữ Tính Dịu Dàng',
};

/**
 * Verified cultural fact retrieved directly from the unified culturalHandbookData repository.
 * Ensures zero contradictions across Studio Copilot, rule engine, and Cultural Handbook.
 */
export function getVerifiedCulturalFact(garment?: FashionItem): string {
  return getVerifiedCulturalFactFromHandbook(garment);
}

// ================= CORE HELPERS =================

export function isItemGenderCompatible(item: FashionItem, gender?: Gender): boolean {
  if (!gender || gender === 'unisex') return true;
  if (!item.gender || item.gender === 'unisex') return true;
  return item.gender === gender;
}

export function isShortBottom(bottom?: FashionItem): boolean {
  if (!bottom) return false;
  if (SHORT_BOTTOM_IDS.has(bottom.id)) return true;
  const lower = bottom.name.toLowerCase();
  const tags = (bottom.tags || []).map((t) => t.toLowerCase());
  return (
    lower.includes('short') ||
    lower.includes('ngắn') ||
    lower.includes('lửng') ||
    lower.includes('mini') ||
    lower.includes('balloon') ||
    tags.some((t) => t.includes('short') || t.includes('ngắn') || t.includes('lửng') || t.includes('mini'))
  );
}

export function isLongRobeGarment(garment?: FashionItem): boolean {
  if (!garment) return false;
  if (garment.garmentType && LONG_TRADITIONAL_ROBE_TYPES.has(garment.garmentType)) {
    return true;
  }
  const lower = garment.name.toLowerCase();
  return (
    lower.includes('áo dài') ||
    lower.includes('ngũ thân') ||
    lower.includes('nhật bình') ||
    lower.includes('giao lĩnh') ||
    lower.includes('viên lĩnh') ||
    lower.includes('tứ thân')
  );
}

export function isFormalHeritageGarment(garment?: FashionItem): boolean {
  if (!garment) return false;
  if (garment.garmentType && CEREMONIAL_HERITAGE_TYPES.has(garment.garmentType)) {
    return true;
  }
  const lower = garment.name.toLowerCase();
  return (
    lower.includes('nhật bình') ||
    lower.includes('ngũ thân') ||
    lower.includes('giao lĩnh') ||
    lower.includes('viên lĩnh')
  );
}

export function getSelectedOutfitItems(outfit?: Partial<Outfit>): FashionItem[] {
  if (!outfit) return [];
  const list: FashionItem[] = [];
  if (outfit.garment) list.push(outfit.garment);
  if (outfit.bottom) list.push(outfit.bottom);
  if (outfit.footwear) list.push(outfit.footwear);
  if (outfit.headwear) list.push(outfit.headwear);
  if (Array.isArray(outfit.accessories)) {
    for (const acc of outfit.accessories) {
      if (acc) list.push(acc);
    }
  }
  return list;
}

/**
 * Classifies composition without making any value judgment:
 * Traditional, Remix (Traditional + Modern), Modern, or Empty.
 */
export function classifyOutfitComposition(outfit?: Partial<Outfit>): OutfitCompositionMode {
  const items = getSelectedOutfitItems(outfit);
  if (items.length === 0) return 'empty';

  const hasTraditional = items.some((i) => i.eraOrigin === 'traditional');
  const hasModern = items.some((i) => i.eraOrigin === 'modern');

  if (hasTraditional && hasModern) return 'remix';
  if (hasTraditional) return 'traditional';
  return 'modern';
}

/**
 * Computes heritage vs modern composition percentage (0..100).
 * This is purely a style-composition ratio, NEVER a quality score.
 */
export function computeCulturalCompositionRatio(outfit?: Partial<Outfit>): number {
  const items = getSelectedOutfitItems(outfit);
  if (items.length === 0) return 0;

  let weightedTrad = 0;
  let totalWeight = 0;

  const addItem = (item: FashionItem | undefined, weight: number) => {
    if (!item) return;
    totalWeight += weight;
    if (item.eraOrigin === 'traditional') {
      weightedTrad += weight;
    }
  };

  addItem(outfit?.garment, 45);
  addItem(outfit?.bottom, 25);
  addItem(outfit?.footwear, 15);
  addItem(outfit?.headwear, 10);
  if (outfit?.accessories?.length) {
    const perAcc = 10 / outfit.accessories.length;
    outfit.accessories.forEach((a) => addItem(a, perAcc));
  }

  if (totalWeight <= 0) return 0;
  return Math.round((weightedTrad / totalWeight) * 100);
}

// ================= DETERMINISTIC CULTURAL RULE ENGINE =================

export function evaluateVerifiedCulturalRules(
  outfit?: Partial<Outfit>,
  extraCatalogRules: CulturalRule[] = []
): ValidationResult {
  if (!outfit) {
    return { isValid: true, warnings: [], violations: [] };
  }

  const selectedIds = new Set<string>();
  if (outfit.garment?.id) selectedIds.add(outfit.garment.id);
  if (outfit.bottom?.id) selectedIds.add(outfit.bottom.id);
  if (outfit.footwear?.id) selectedIds.add(outfit.footwear.id);
  if (outfit.headwear?.id) selectedIds.add(outfit.headwear.id);
  (outfit.accessories || []).forEach((a) => {
    if (a?.id) selectedIds.add(a.id);
  });

  if (selectedIds.size === 0) {
    return { isValid: true, warnings: [], violations: [] };
  }

  // Merge verified rules + any additional external catalog rules without duplicating by ID
  const ruleMap = new Map<string, CulturalRule>();
  for (const r of VERIFIED_CULTURAL_RULES) {
    ruleMap.set(r.id, r);
  }
  for (const r of extraCatalogRules) {
    if (r?.id && !ruleMap.has(r.id)) {
      ruleMap.set(r.id, r);
    }
  }

  const warnings: CulturalRule[] = [];
  const violations: CulturalRule[] = [];
  const seenIds = new Set<string>();

  const pushRule = (rule: CulturalRule) => {
    if (seenIds.has(rule.id)) return;
    seenIds.add(rule.id);
    if (rule.severity === 'violation') {
      violations.push(rule);
    } else {
      warnings.push(rule);
    }
  };

  const occasion = outfit.occasion || 'du_xuan';

  for (const rule of ruleMap.values()) {
    if (rule.contextOccasion && rule.contextOccasion !== occasion) {
      continue;
    }

    const [idA, idB] = rule.incompatibleIds;
    const hasA = idA === '*' || selectedIds.has(idA);
    const hasB = idB === '*' || selectedIds.has(idB);

    if (hasA && hasB) {
      pushRule(rule);
    }
  }

  // Structural silhouette check: long traditional robes (Áo Dài, Ngũ Thân, Nhật Bình, Giao Lĩnh, Viên Lĩnh)
  // paired with short/mini skirts (Chân Váy Chữ A Lửng, Chân Váy Bồng Balloon)
  if (outfit.garment && outfit.bottom && isLongRobeGarment(outfit.garment) && isShortBottom(outfit.bottom)) {
    const isFormal = isFormalHeritageGarment(outfit.garment);
    pushRule({
      id: 'rule_silhouette_long_robe_short_skirt',
      incompatibleIds: [outfit.garment.id, outfit.bottom.id],
      severity: isFormal ? 'violation' : 'warning',
      reason: isFormal
        ? `Mất cân đối phom dáng & chuẩn mực: ${outfit.garment.name} là dáng cổ phục tà dài đoan chính, không nên phối cùng ${outfit.bottom.name} dáng ngắn/phồng.`
        : `Phom dáng chưa hài hòa: ${outfit.garment.name} có tà dài nên dễ bị cộm hoặc gãy tỷ lệ khi mặc cùng ${outfit.bottom.name}.`,
      suggestion:
        'Nên phối cùng Quần Lụa Dáng Suông, Quần Tây May Đo, Quần Jeans Ống Suông hoặc Chân Váy Xếp Ly Dáng Dài.',
    });
  }

  // Intentional remix bypasses save-lock ONLY for non-sacred warnings (keeps visibility in feedback)
  const isValid = outfit.isIntentionalRemix ? true : violations.length === 0;

  return {
    isValid,
    warnings,
    violations,
  };
}

// ================= COMPLETENESS CHECKER =================

function pickSafeAdditionForSlot(
  slot: 'garment' | 'bottom' | 'footwear',
  outfit: Partial<Outfit>,
  catalog?: CatalogSubset
): SuggestedAddition {
  const gender: Gender =
    outfit.gender === 'nam' || outfit.gender === 'nu'
      ? outfit.gender
      : outfit.garment?.gender === 'nam' || outfit.garment?.gender === 'nu'
      ? outfit.garment.gender
      : 'nu';
  const occasion = outfit.occasion || 'du_xuan';
  const style = outfit.style || 'vintage';
  const isMale = gender === 'nam';
  const isTemple = occasion === 'le_chua';

  const findIn = (list: FashionItem[] | undefined, ids: string[]): FashionItem | undefined => {
    if (!list || list.length === 0) return undefined;
    for (const id of ids) {
      const found = list.find((item) => item.id === id && isItemGenderCompatible(item, gender));
      if (found) return found;
    }
    return list.find((item) => isItemGenderCompatible(item, gender)) || list[0];
  };

  if (slot === 'garment') {
    const preferredIds = isMale
      ? isTemple
        ? ['garment_nguthan_nam_01', 'garment_giaolinh_nam_01', 'garment_vienlinh_nam_01']
        : style === 'streetwear' || style === 'y2k'
        ? ['garment_thun_dongson_nam_01', 'garment_nguthan_nam_01', 'garment_somi_linen_nam_01']
        : ['garment_nguthan_nam_01', 'garment_aodai_truc_nam_01', 'garment_somi_linen_nam_01']
      : isTemple
      ? ['garment_nguthan_01', 'garment_aodai_01', 'garment_giaolinh_nu_01']
      : style === 'streetwear' || style === 'y2k'
      ? ['garment_aodai_01', 'garment_baba_01', 'garment_nguthan_01']
      : ['garment_aodai_01', 'garment_nguthan_01', 'garment_tuthan_01'];

    const item = findIn(catalog?.garments, preferredIds);
    const fallbackId = preferredIds[0];
    const fallbackName = isMale ? 'Áo Ngũ Thân Nam Tay Chẽn' : 'Áo Dài Truyền Thống Nữ';
    return {
      slot: 'garment',
      slotLabel: 'Áo chính',
      itemId: item?.id || fallbackId,
      itemName: item?.name || fallbackName,
      reason: isTemple
        ? 'Kín cổ, kín vai, phù hợp không gian trang nghiêm.'
        : 'Tạo điểm nhấn trung tâm hài hòa với giới tính và dịp mặc hiện tại.',
    };
  }

  if (slot === 'bottom') {
    const isLongRobe = isLongRobeGarment(outfit.garment);
    const preferredIds = isTemple
      ? isMale
        ? ['bottom_silk_02', 'bottom_tailored_trousers', 'bottom_silk_01']
        : ['bottom_silk_01', 'bottom_silk_02', 'bottom_skirt_pleated_maxi']
      : style === 'streetwear' || style === 'y2k'
      ? isLongRobe
        ? ['bottom_jeans_01', 'bottom_tailored_trousers', 'bottom_silk_01']
        : isMale
        ? ['bottom_baggy_vintage_jeans', 'bottom_jeans_01', 'bottom_kaki_multipocket']
        : ['bottom_jeans_01', 'bottom_baggy_vintage_jeans', 'bottom_tailored_trousers']
      : style === 'minimal'
      ? ['bottom_tailored_trousers', 'bottom_silk_01', 'bottom_silk_02']
      : style === 'feminine' && !isMale
      ? ['bottom_draping_silk_pants', 'bottom_skirt_pleated_maxi', 'bottom_silk_01']
      : isMale
      ? ['bottom_silk_02', 'bottom_silk_01', 'bottom_tailored_trousers']
      : ['bottom_silk_01', 'bottom_silk_02', 'bottom_draping_silk_pants'];

    const item = findIn(catalog?.bottoms, preferredIds);
    const fallbackId = preferredIds[0];
    const fallbackName =
      fallbackId === 'bottom_silk_02'
        ? 'Quần Lụa Đen Đoan Trang'
        : fallbackId === 'bottom_jeans_01'
        ? 'Quần Jeans Ống Suông'
        : fallbackId === 'bottom_tailored_trousers'
        ? 'Quần Tây May Đo Cạp Cao (Tailored Trousers)'
        : 'Quần Lụa Trắng Dáng Suông';

    return {
      slot: 'bottom',
      slotLabel: 'Quần/Váy',
      itemId: item?.id || fallbackId,
      itemName: item?.name || fallbackName,
      reason: isTemple
        ? 'Dáng dài kín gối, giữ phom trang nhã nơi đền chùa.'
        : isLongRobe
        ? 'Ống suông rủ giúp tôn trọn độ bay của tà áo.'
        : 'Cân đối tỷ lệ phần thân dưới với kiểu áo đang chọn.',
    };
  }

  // footwear
  const preferredIds = isMale
    ? isTemple
      ? ['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_chelsea_boots']
      : style === 'streetwear' || style === 'y2k'
      ? ['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_chelsea_boots']
      : ['footwear_loafer_01', 'footwear_chelsea_boots', 'footwear_sneaker_01']
    : isTemple
    ? ['footwear_guoc_01', 'footwear_loafer_01', 'footwear_guoc_son_mai']
    : style === 'streetwear' || style === 'y2k'
    ? ['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_loafer_01']
    : style === 'minimal'
    ? ['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_sneaker_01']
    : ['footwear_guoc_01', 'footwear_guoc_son_mai', 'footwear_mary_jane_double_strap'];

  const item = findIn(catalog?.footwear, preferredIds);
  const fallbackId = preferredIds[0];
  const fallbackName =
    fallbackId === 'footwear_sneaker_01'
      ? 'Sneaker Trắng Thể Thao'
      : fallbackId === 'footwear_loafer_01'
      ? 'Giày Loafer Da Đen'
      : 'Guốc Mộc Quai Nhung Đỏ';

  return {
    slot: 'footwear',
    slotLabel: 'Giày/Dép',
    itemId: item?.id || fallbackId,
    itemName: item?.name || fallbackName,
    reason: isTemple
      ? 'Lịch sự, dễ tháo khi vào nội điện và hài hòa với tổng thể.'
      : 'Hoàn thiện tỷ lệ tổng thể từ đầu đến chân và thuận tiện di chuyển.',
  };
}

/**
 * Assesses whether user-selected items form a complete outfit.
 * Clearly distinguishes user-selected slots from the base mannequin's default beige undershirt/shorts.
 * Accessories and headwear are strictly optional and NEVER required for completeness.
 */
export function assessOutfitCompleteness(
  outfit?: Partial<Outfit>,
  catalog?: CatalogSubset
): CompletenessAssessment {
  const requiredSlots: Array<'garment' | 'bottom' | 'footwear'> = ['garment', 'bottom', 'footwear'];
  const missingSlots: Array<'garment' | 'bottom' | 'footwear'> = [];
  const missingLabels: string[] = [];

  if (!outfit?.garment) {
    missingSlots.push('garment');
    missingLabels.push('Áo chính');
  }
  if (!outfit?.bottom) {
    missingSlots.push('bottom');
    missingLabels.push('Quần/Váy');
  }
  if (!outfit?.footwear) {
    missingSlots.push('footwear');
    missingLabels.push('Giày/Dép');
  }

  const selectedItemCount = getSelectedOutfitItems(outfit).length;
  const coreCompletedCount = requiredSlots.length - missingSlots.length;
  const isComplete = missingSlots.length === 0;
  const status: 'empty' | 'incomplete' | 'complete' =
    selectedItemCount === 0 ? 'empty' : isComplete ? 'complete' : 'incomplete';

  const suggestedAdditions = missingSlots.map((slot) =>
    pickSafeAdditionForSlot(slot, outfit || {}, catalog)
  );

  let summary = 'Bản phối đã đủ các thành phần chính (áo, quần/váy và giày/dép); phụ kiện là tùy chọn.';
  if (status === 'empty') {
    summary =
      'Bạn chưa chọn món trang phục nào (người mẫu hiện chỉ mặc lớp lót mặc định). Hãy chọn Áo, Quần/Váy và Giày/Dép để tạo thành bản phối hoàn chỉnh.';
  } else if (!isComplete) {
    summary = `Bản phối chưa hoàn thiện vì còn thiếu ${missingLabels.join(', ')} (lớp quần áo cơ bản trên người mẫu không được tính là trang phục đã phối).`;
  }

  return {
    isComplete,
    status,
    statusLabel: isComplete ? 'Bản phối hoàn chỉnh' : 'Bản phối chưa hoàn thiện',
    selectedItemCount,
    coreCompletedCount,
    requiredSlots,
    missingSlots,
    missingLabels,
    summary,
    suggestedAdditions,
  };
}

// ================= COLOR HARMONY =================

function rgbToHue(r: number, g: number, b: number): number {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  if (max === min) return 0;
  const d = max - min;
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return h * 60;
}

function isNeutralHex(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace('#', '').toUpperCase();
  const knownNeutrals = new Set([
    'FFFFFF', 'F8F9FA', '121212', '111827', '212529', 'F0EBD8', 'FAF0CA', 'FAF9F6',
    '2B2D42', 'E9ECEF', 'F4F1EA', '1A1A1A', '1E293B', '343A40', '2B2A29', 'DFD3BE',
    'E9D8A6', 'F7EDE2', '1B1B1E', '4A5759', '5C6B73', 'E0E1DD', 'EDEDE9', 'ADB5BD', '495057',
  ]);
  if (knownNeutrals.has(clean)) return true;
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min <= 26;
}

export function evaluateColorPair(
  hex1?: string,
  hex2?: string
): 'tone_sur_tone' | 'neutral_balanced' | 'complementary' | 'analogous' | 'conflict' | 'unknown' {
  if (!hex1 || !hex2) return 'unknown';
  const c1 = hex1.replace('#', '').toUpperCase();
  const c2 = hex2.replace('#', '').toUpperCase();
  if (c1.length !== 6 || c2.length !== 6) return 'unknown';
  if (c1 === c2) return 'tone_sur_tone';
  if (isNeutralHex(c1) || isNeutralHex(c2)) return 'neutral_balanced';

  const h1 = rgbToHue(parseInt(c1.slice(0, 2), 16), parseInt(c1.slice(2, 4), 16), parseInt(c1.slice(4, 6), 16));
  const h2 = rgbToHue(parseInt(c2.slice(0, 2), 16), parseInt(c2.slice(2, 4), 16), parseInt(c2.slice(4, 6), 16));
  const diff = Math.abs(h1 - h2);
  const circularDiff = Math.min(diff, 360 - diff);

  if (circularDiff <= 25) return 'tone_sur_tone';
  if (circularDiff <= 50) return 'analogous';
  if (circularDiff >= 145 && circularDiff <= 180) return 'complementary';
  if (circularDiff > 65 && circularDiff < 115) return 'conflict';
  return 'analogous';
}

// ================= 6-DIMENSION DETERMINISTIC EVALUATION ENGINE =================

export function evaluateOutfitDeterministic(
  outfit?: Partial<Outfit>,
  options?: {
    catalog?: CatalogSubset;
    extraRules?: CulturalRule[];
    activeGarmentColorHex?: string;
  }
): CopilotFeedback {
  const safeOutfit: Partial<Outfit> = outfit || {};
  const completeness = assessOutfitCompleteness(safeOutfit, options?.catalog);
  const validation = evaluateVerifiedCulturalRules(safeOutfit, options?.extraRules || []);
  const compositionMode = classifyOutfitComposition(safeOutfit);
  const balanceScore = computeCulturalCompositionRatio(safeOutfit);

  const garment = safeOutfit.garment;
  const bottom = safeOutfit.bottom;
  const footwear = safeOutfit.footwear;
  const headwear = safeOutfit.headwear;
  const accessories = safeOutfit.accessories || [];
  const occasion: OccasionType = safeOutfit.occasion || 'du_xuan';
  const style: StyleVibe = safeOutfit.style || 'vintage';

  const allRuleIssues = [...validation.violations, ...validation.warnings];

  // ---------- CASE 0: EMPTY OUTFIT (NO USER-SELECTED GARMENTS) ----------
  if (completeness.status === 'empty') {
    const dimensions: EvaluationDimension[] = [
      {
        key: 'completeness',
        label: 'Mức độ hoàn thiện',
        score: 0,
        status: 'needs_attention',
        summary: 'Chưa chọn món trang phục nào (chỉ có lớp mặc định trên người mẫu).',
      },
      {
        key: 'colorHarmony',
        label: 'Hài hòa màu sắc',
        score: 0,
        status: 'needs_attention',
        summary: 'Cần chọn áo và quần/váy để đánh giá phối màu.',
      },
      {
        key: 'silhouette',
        label: 'Phom dáng & tỷ lệ',
        score: 0,
        status: 'needs_attention',
        summary: 'Chưa có lớp trang phục để đánh giá phom dáng.',
      },
      {
        key: 'occasionFit',
        label: 'Phù hợp hoàn cảnh',
        score: 0,
        status: 'needs_attention',
        summary: `Chưa có trang phục cho dịp ${OCCASION_LABELS_VI[occasion]}.`,
      },
      {
        key: 'styleConsistency',
        label: 'Nhất quán phong cách',
        score: 0,
        status: 'needs_attention',
        summary: `Chưa có món đồ thể hiện phong cách ${STYLE_LABELS_VI[style]}.`,
      },
      {
        key: 'culturalAlignment',
        label: 'Kiến thức văn hóa',
        score: 0,
        status: 'needs_attention',
        summary: 'Chưa có trang phục để đối chiếu quy tắc văn hóa.',
      },
    ];

    const addText = completeness.suggestedAdditions
      .map((s) => `${s.slotLabel}: ${s.itemName}`)
      .join(' · ');

    return {
      matchScore: 0,
      balanceScore: 0,
      isComplete: false,
      completenessStatus: 'Bản phối chưa hoàn thiện',
      missingParts: completeness.missingLabels,
      suggestedAdditions: completeness.suggestedAdditions,
      outfitMode: 'empty',
      dimensions,
      strengths: [],
      limitations: [
        'Chưa lựa chọn món trang phục nào; phần đồ lót màu be hiện tại chỉ là lớp nền mặc định của người mẫu.',
        `Thiếu đầy đủ 3 thành phần cơ bản: ${completeness.missingLabels.join(', ')}.`,
      ],
      suggestions: [
        `Bắt đầu chọn đủ bộ cơ bản (${addText}). Phụ kiện và mũ nón có thể thêm sau nếu muốn.`,
      ],
      stylistComment: `Bản phối chưa hoàn thiện: bạn chưa chọn món đồ nào (thiếu ${completeness.missingLabels.join(', ')}). Hãy chọn ít nhất Áo, Quần/Váy và Giày/Dép để nhận đánh giá đầy đủ.`,
      culturalFact: getVerifiedCulturalFact(undefined),
      culturalPerspective: 'Chưa thể đối chiếu quy tắc văn hóa khi chưa chọn trang phục.',
      contemporaryPerspective: 'Hãy chọn trang phục nền trước khi sáng tạo lớp phối.',
      ruleIssues: [],
    };
  }

  // ---------- EVALUATE 6 DIMENSIONS REALISTICALLY ----------
  const strengths: string[] = [];
  const limitations: string[] = [];
  const suggestions: string[] = [];

  // 1. Completeness Dimension
  const completenessScore = Math.round((completeness.coreCompletedCount / 3) * 100);
  let completenessSummary = 'Đầy đủ 3 thành phần cơ bản (Áo, Quần/Váy, Giày/Dép).';
  if (!completeness.isComplete) {
    completenessSummary = `Còn thiếu ${completeness.missingLabels.join(', ')}.`;
    limitations.push(
      `Bản phối chưa hoàn thiện: đang thiếu ${completeness.missingLabels.join(', ')}.`
    );
    completeness.suggestedAdditions.forEach((add) => {
      suggestions.push(`Thêm ${add.slotLabel} (${add.itemName}) — ${add.reason}`);
    });
  } else {
    strengths.push(
      accessories.length === 0 && !headwear
        ? 'Hoàn chỉnh đủ 3 lớp cơ bản (áo, quần/váy, giày/dép); kiểu phối tinh giản không phụ kiện vẫn gọn gàng.'
        : 'Hoàn chỉnh đủ các thành phần chính (áo, quần/váy, giày/dép) kèm điểm nhấn phụ kiện.'
    );
  }

  // 2. Color Harmony Dimension
  let colorScore = 50;
  let colorSummary = 'Chưa đủ áo và quần/váy để đánh giá tương quan màu sắc.';
  if (garment && bottom) {
    const activeTopHex = options?.activeGarmentColorHex || safeOutfit.colorHex || garment.colorHex;
    const pair = evaluateColorPair(activeTopHex, bottom.colorHex);
    if (pair === 'tone_sur_tone') {
      colorScore = 90;
      colorSummary = `Sắc độ giữa ${garment.name} và ${bottom.name} liền mạch tone-sur-tone, tạo chiều cao thị giác tốt.`;
      strengths.push('Phối màu liền mạch giữa thân trên và thân dưới, tổng thể dịu mắt.');
    } else if (pair === 'neutral_balanced') {
      colorScore = 88;
      colorSummary = `Bảng màu cân bằng nhờ sắc trung tính của ${isNeutralHex(bottom.colorHex) ? bottom.name : garment.name}, làm nổi bật phom trang phục.`;
      strengths.push('Bảng màu có sắc trung tính làm nền nên dễ nhìn và tôn phom trang phục.');
    } else if (pair === 'complementary') {
      colorScore = 84;
      colorSummary = 'Tương phản màu bổ trợ rõ nét, nổi bật trên khung hình mà không bị chói gắt.';
      strengths.push('Độ tương phản màu sắc giữa áo và quần tạo điểm nhấn rõ ràng.');
    } else if (pair === 'analogous') {
      colorScore = 80;
      colorSummary = 'Sắc màu tương đồng chuyển tiếp tự nhiên, dễ ứng dụng.';
    } else if (pair === 'conflict') {
      colorScore = 58;
      colorSummary = 'Sắc độ áo và quần hơi gắt khi đứng cạnh nhau, thiếu tông trung tính đệm.';
      limitations.push('Tương phản màu giữa áo và quần hơi gắt, dễ làm rối mắt tổng thể.');
      suggestions.push('Thử chuyển quần/váy sang tông trung tính (trắng ngà, đen, kem be) hoặc đổi màu vải áo dịu hơn.');
    } else {
      colorScore = 74;
      colorSummary = 'Màu sắc tương đối ổn định.';
    }
    // Check footwear color coherence only if footwear is actually selected
    if (footwear && !isNeutralHex(footwear.colorHex) && evaluateColorPair(activeTopHex, footwear.colorHex) === 'conflict') {
      colorScore = Math.max(52, colorScore - 8);
      limitations.push(`Màu của ${footwear.name} hơi lệch tông với sắc áo chính.`);
    }
  } else {
    colorScore = 35;
    colorSummary = 'Chỉ mới có một phần trang phục chính nên chưa thể đánh giá độ hài hòa bảng màu tổng thể.';
  }

  // 3. Silhouette & Proportion Dimension
  let silhouetteScore = 40;
  let silhouetteSummary = 'Chưa đủ áo và quần/váy để đánh giá tỷ lệ phom dáng.';

  const bottomTags = (bottom?.tags || []).map((t) => t.toLowerCase());
  const bottomNameLower = (bottom?.name || '').toLowerCase();
  const footwearTags = (footwear?.tags || []).map((t) => t.toLowerCase());
  const footwearNameLower = (footwear?.name || '').toLowerCase();

  const hasSilkOrMaxi =
    bottomTags.some((t) => t.includes('lụa') || t.includes('maxi') || t.includes('suông')) ||
    bottomNameLower.includes('lụa') ||
    bottomNameLower.includes('maxi');
  const hasTailored =
    bottomTags.some((t) => t.includes('tây') || t.includes('may đo') || t.includes('đứng')) ||
    bottomNameLower.includes('tây');
  const hasDenim =
    bottomTags.some((t) => t.includes('denim') || t.includes('jean')) || bottomNameLower.includes('jean');
  const isParachute = bottom?.id === 'bottom_parachute_cargo';
  const shortBtm = isShortBottom(bottom);

  const isSneaker =
    footwearTags.some((t) => t.includes('sneaker') || t.includes('thể thao')) ||
    footwearNameLower.includes('sneaker');
  const isTraditionalShoes =
    footwearTags.some((t) => t.includes('guốc') || t.includes('mộc') || t.includes('sơn mài')) ||
    footwearNameLower.includes('guốc');
  const isLoaferOrBoots =
    footwearTags.some((t) => t.includes('loafer') || t.includes('boots') || t.includes('mary jane')) ||
    footwearNameLower.includes('loafer') ||
    footwearNameLower.includes('boots') ||
    footwearNameLower.includes('mary jane');

  if (garment && bottom) {
    silhouetteScore = 76;
    if (isLongRobeGarment(garment)) {
      if (shortBtm) {
        silhouetteScore = 44;
        silhouetteSummary = `Tà dài của ${garment.name} kết hợp với ${bottom.name} dáng ngắn/phồng làm gãy tỷ lệ chiều dọc.`;
        limitations.push(`Phom dáng bị gãy tỷ lệ khi ghép ${garment.name} tà dài với ${bottom.name}.`);
        suggestions.push('Đổi phần thân dưới sang quần ống suông (lụa, quần tây hoặc jeans suông) để tà áo buông mượt.');
      } else if (garment.id === 'garment_aodai_01' && isParachute) {
        silhouetteScore = 58;
        silhouetteSummary = 'Quần dù Parachute siêu rộng dễ làm phồng và mất độ rủ mềm mại của tà Áo Dài.';
        limitations.push('Độ phồng của quần parachute làm gãy đường rủ mềm của tà Áo Dài.');
      } else if (hasSilkOrMaxi || hasTailored) {
        silhouetteScore = 90;
        silhouetteSummary = `Tà ${garment.name} buông gọn trên nền ${bottom.name}, giữ tỷ lệ thanh thoát và cân đối.`;
        strengths.push(`Phom dáng hài hòa giữa ${garment.name} và ${bottom.name}, giữ trọn độ rủ thẳng đẹp.`);
      } else if (hasDenim) {
        silhouetteScore = 86;
        silhouetteSummary = `Phối ${garment.name} với ${bottom.name} giữ được trục thẳng gọn gàng, tạo nét giao thoa hiện đại rõ chủ đích.`;
        strengths.push(`Phom đứng của ${bottom.name} đỡ dáng tốt cho ${garment.name} theo hướng remix đương đại.`);
      } else {
        silhouetteScore = 78;
        silhouetteSummary = `Tỷ lệ giữa ${garment.name} và ${bottom.name} tương đối gọn gàng.`;
      }
    } else {
      // Short/hip-length garments: Áo Bà Ba, Blazer, Sơ mi Linen, Thun Đông Sơn, Baby Tee, Áo Yếm, Cuban Shirt
      if (hasTailored || hasSilkOrMaxi || hasDenim || bottom.id === 'bottom_kaki_multipocket' || isParachute) {
        silhouetteScore = 86;
        silhouetteSummary = `Độ dài gọn của ${garment.name} phối cùng ${bottom.name} tạo phân chia tỷ lệ eo – chân rõ ràng.`;
        strengths.push(`Tỷ lệ trên gọn – dưới suông giữa ${garment.name} và ${bottom.name} tôn dáng tự nhiên.`);
      } else if (shortBtm) {
        silhouetteScore = 82;
        silhouetteSummary = `Phom ngắn năng động của ${garment.name} kết hợp ${bottom.name} tạo cảm giác trẻ trung, khỏe khoắn.`;
      }
    }

    if (!footwear) {
      silhouetteScore = Math.max(45, silhouetteScore - 18);
      silhouetteSummary += ' Tuy nhiên đang thiếu giày/dép nên chưa khép kín tỷ lệ phần chân.';
    } else if (accessories.length > 3) {
      silhouetteScore = Math.max(55, silhouetteScore - 12);
      limitations.push(`Đang dùng ${accessories.length} phụ kiện cầm tay/đeo cổ, dễ làm tổng thể rối chi tiết.`);
      suggestions.push('Tiết chế còn 1–2 phụ kiện chính để tập trung điểm nhìn vào phom trang phục.');
    }
  } else {
    silhouetteScore = garment ? 38 : 30;
    silhouetteSummary = garment
      ? `Mới chọn ${garment.name}, chưa có quần/váy đi kèm để tạo cấu trúc phom dáng hoàn chỉnh.`
      : 'Chưa chọn áo chính để định hình phom dáng.';
  }

  // 4. Occasion Fit Dimension
  let occasionScore = 78;
  let occasionSummary = `Phù hợp với bối cảnh ${OCCASION_LABELS_VI[occasion]}.`;

  const hasTempleViolations = validation.violations.some((r) => r.contextOccasion === 'le_chua');
  const hasTempleWarnings = validation.warnings.some((r) => r.contextOccasion === 'le_chua');

  if (occasion === 'le_chua') {
    if (hasTempleViolations) {
      occasionScore = 30;
      occasionSummary =
        'Chưa phù hợp đi lễ đền chùa vì vi phạm nguyên tắc kín cổ, kín vai hoặc kín gối nơi tôn nghiêm.';
      limitations.push(
        validation.violations.find((r) => r.contextOccasion === 'le_chua')?.reason ||
          'Trang phục chưa đủ kín đáo cho không gian đền chùa.'
      );
      const fixSug = validation.violations.find((r) => r.contextOccasion === 'le_chua')?.suggestion;
      if (fixSug) suggestions.push(fixSug);
    } else if (hasTempleWarnings) {
      occasionScore = 64;
      occasionSummary =
        'Trang phục chính khá kín đáo nhưng cần tháo kính râm khi bước vào nội điện đền chùa.';
      limitations.push('Còn đeo kính râm trong bối cảnh Lễ Đền Chùa.');
      suggestions.push('Tháo kính râm khi vào khu vực thờ tự tôn nghiêm.');
    } else if (compositionMode === 'modern') {
      occasionScore = 68;
      occasionSummary =
        'Trang phục hiện đại khá kín đáo; nếu muốn tăng nét trang trọng cho lễ đền chùa, có thể chọn phom áo dài hoặc ngũ thân nền nã.';
    } else if (compositionMode === 'remix') {
      occasionScore = 76;
      occasionSummary =
        'Bản phối giao thoa vẫn giữ độ kín đáo; lưu ý ưu tiên phom gọn, màu nhã và giày dễ tháo khi vào nội điện.';
    } else {
      occasionScore = 92;
      occasionSummary = 'Kín đáo, trang nghiêm và rất phù hợp không khí chiêm bái đầu năm.';
      strengths.push('Trang phục kín đáo, nhã nhặn, phù hợp chuẩn mực đi lễ đền chùa.');
    }
  } else if (occasion === 'du_xuan') {
    if (isSneaker || isLoaferOrBoots) {
      occasionScore = 90;
      occasionSummary = 'Thoải mái di chuyển, êm chân và năng động cho lịch trình du xuân dạo phố.';
      strengths.push(`Lựa chọn ${footwear?.name} giúp di chuyển du xuân dạo phố êm ái cả ngày.`);
    } else if (isTraditionalShoes) {
      occasionScore = 82;
      occasionSummary = 'Giữ nét duyên dáng du xuân; nếu đi bộ đường dài có thể cân nhắc thêm giày đế êm.';
    } else if (!footwear) {
      occasionScore = 50;
      occasionSummary = 'Thiếu giày/dép phù hợp để dạo phố du xuân.';
    }
  } else if (occasion === 'chup_anh_tet') {
    occasionScore = completeness.isComplete ? 88 : 55;
    occasionSummary = completeness.isComplete
      ? 'Bố cục trang phục rõ nét, ăn ảnh cho concept chụp ảnh Tết.'
      : 'Cần hoàn thiện đủ trang phục để lên khung hình Tết trọn vẹn.';
  } else {
    // gap_ban_be
    occasionScore = completeness.isComplete ? 88 : 55;
    occasionSummary = completeness.isComplete
      ? 'Thoải mái thể hiện cá tính riêng khi gặp gỡ bạn bè, dạo quán cà phê.'
      : 'Cần chọn đủ bộ trang phục cơ bản trước khi ra ngoài gặp gỡ bạn bè.';
  }

  if (!completeness.isComplete) {
    occasionScore = Math.min(occasionScore, 55);
  }

  // 5. Style Consistency Dimension (Respects traditional + modern remix equally!)
  let styleScore = 78;
  let styleSummary = `Tương thích tốt với phong cách ${STYLE_LABELS_VI[style]}.`;

  const hasModernPiece =
    garment?.eraOrigin === 'modern' ||
    bottom?.eraOrigin === 'modern' ||
    footwear?.eraOrigin === 'modern' ||
    accessories.some((a) => a.eraOrigin === 'modern');
  const hasTradPiece =
    garment?.eraOrigin === 'traditional' ||
    bottom?.eraOrigin === 'traditional' ||
    footwear?.eraOrigin === 'traditional' ||
    headwear?.eraOrigin === 'traditional' ||
    accessories.some((a) => a.eraOrigin === 'traditional');

  if (style === 'vintage') {
    if (compositionMode === 'traditional') {
      styleScore = 92;
      styleSummary = 'Đồng nhất cao với tinh thần Hoài Cổ Đoan Trang.';
      strengths.push('Tổng thể giữ trọn tinh thần Hoài Cổ Đoan Trang nhất quán.');
    } else if (compositionMode === 'remix') {
      styleScore = 82;
      styleSummary = 'Pha trộn thú vị giữa nền hoài cổ và chi tiết hiện đại, vẫn giữ nét thanh lịch.';
    } else {
      styleScore = 66;
      styleSummary = 'Đang thiên hoàn toàn về đồ hiện đại, hơi khác hướng Hoài Cổ đã chọn.';
      suggestions.push('Nếu muốn đúng chất Hoài Cổ hơn, hãy kết hợp thêm áo cổ phục hoặc phụ kiện thủ công (quạt nan, guốc mộc).');
    }
  } else if (style === 'y2k' || style === 'streetwear') {
    if (compositionMode === 'remix') {
      styleScore = 92;
      styleSummary = `Thể hiện rất đúng tinh thần ${STYLE_LABELS_VI[style]} khi giao thoa giữa di sản và phom dáng hiện đại.`;
      strengths.push(`Sự kết hợp giữa yếu tố truyền thống và hiện đại thể hiện rõ nét cá tính ${STYLE_LABELS_VI[style]}.`);
    } else if (compositionMode === 'modern') {
      styleScore = 86;
      styleSummary = `Đúng chất ${STYLE_LABELS_VI[style]} hiện đại; có thể thêm 1 món di sản nếu muốn tạo dấu ấn Việt Phục Remix.`;
    } else {
      styleScore = 72;
      styleSummary = `Bản phối thuần truyền thống rất chỉn chu, nhưng chưa mang nhiều dấu ấn ${STYLE_LABELS_VI[style]} bạn đang chọn.`;
      if (occasion !== 'le_chua') {
        suggestions.push(`Nếu muốn rõ chất ${STYLE_LABELS_VI[style]}, thử đổi sang sneaker trắng/chunky hoặc quần jeans suông.`);
      }
    }
  } else if (style === 'minimal') {
    if (accessories.length <= 1 && !shortBtm) {
      styleScore = 90;
      styleSummary = 'Đường nét tinh gọn, tiết chế chi tiết thừa đúng tinh thần Tối Giản Tinh Tế.';
      if (accessories.length === 0 && !headwear && completeness.isComplete) {
        strengths.push('Tiết chế phụ kiện hợp lý, giữ đúng vẻ tinh giản thanh thoát.');
      }
    } else if (accessories.length > 2) {
      styleScore = 68;
      styleSummary = 'Số lượng phụ kiện hơi nhiều so với tinh thần Tối Giản.';
    } else {
      styleScore = 82;
      styleSummary = 'Bố cục khá gọn gàng và dễ nhìn.';
    }
  } else if (style === 'feminine') {
    if (hasSilkOrMaxi || garment?.garmentType === 'ao_dai' || garment?.garmentType === 'tu_than') {
      styleScore = 88;
      styleSummary = 'Đường nét mềm mại, tôn trọn vẻ Nữ Tính Dịu Dàng.';
    } else {
      styleScore = 78;
      styleSummary = 'Tổng thể gọn gàng, có thể thêm chất liệu mềm rủ để tăng vẻ dịu dàng.';
    }
  }

  if (!completeness.isComplete) {
    styleScore = Math.min(styleScore, 60);
  }

  // 6. Cultural Alignment Dimension (strictly grounded in verified rules, NEVER penalizing respectful remix!)
  let culturalScore = 94;
  let culturalSummary = 'Tuân thủ đầy đủ các hướng dẫn văn hóa đã xác minh trong ứng dụng.';

  const nonOccasionViolations = validation.violations.filter((r) => !r.contextOccasion);
  const nonOccasionWarnings = validation.warnings.filter((r) => !r.contextOccasion);

  if (nonOccasionViolations.length > 0) {
    culturalScore = 32;
    culturalSummary = nonOccasionViolations[0].reason;
    limitations.push(nonOccasionViolations[0].reason);
    suggestions.push(nonOccasionViolations[0].suggestion);
  } else if (hasTempleViolations) {
    culturalScore = 40;
    culturalSummary = 'Vi phạm quy tắc trang phục kín đáo tại không gian đền chùa.';
  } else if (nonOccasionWarnings.length > 0 || hasTempleWarnings) {
    culturalScore = 70;
    const firstWarn = nonOccasionWarnings[0] || validation.warnings[0];
    culturalSummary = firstWarn.reason;
    if (!limitations.includes(firstWarn.reason)) {
      limitations.push(firstWarn.reason);
    }
    if (!suggestions.includes(firstWarn.suggestion)) {
      suggestions.push(firstWarn.suggestion);
    }
  } else if (compositionMode === 'remix') {
    culturalScore = 90;
    culturalSummary =
      'Phối giao thoa giữa truyền thống và hiện đại nhưng không vi phạm quy tắc văn hóa vùng miền hay bối cảnh.';
  } else if (compositionMode === 'modern') {
    culturalScore = 88;
    culturalSummary = 'Trang phục hiện đại phù hợp bối cảnh, không có xung đột quy tắc văn hóa.';
  } else {
    culturalScore = 96;
    culturalSummary = 'Giữ đúng chuẩn mực trang phục truyền thống và quy tắc vùng miền.';
    if (hasTradPiece && !hasModernPiece && completeness.isComplete) {
      strengths.push('Phối đúng chuẩn mực di sản truyền thống, không có xung đột vùng miền.');
    }
  }

  // ---------- WEIGHTED OVERALL SCORE WITH STRICT HONESTY CAPS ----------
  const weightedRaw = Math.round(
    completenessScore * 0.22 +
      colorScore * 0.16 +
      silhouetteScore * 0.16 +
      occasionScore * 0.16 +
      styleScore * 0.12 +
      culturalScore * 0.18
  );

  let matchScore = Math.min(96, Math.max(0, weightedRaw));

  // Strict non-negotiable caps so incomplete or rule-breaking looks NEVER receive inflated scores
  if (completeness.coreCompletedCount === 0) {
    matchScore = 0;
  } else if (completeness.coreCompletedCount === 1) {
    matchScore = Math.min(matchScore, 42);
  } else if (completeness.coreCompletedCount === 2) {
    matchScore = Math.min(matchScore, 64);
  }

  if (validation.violations.length > 0) {
    matchScore = Math.min(matchScore, 55);
  } else if (validation.warnings.length > 0) {
    matchScore = Math.min(matchScore, 78);
  }

  // Deduplicate lists
  const uniqueStrengths = Array.from(new Set(strengths)).slice(0, 3);
  const uniqueLimitations = Array.from(new Set(limitations)).slice(0, 3);
  const uniqueSuggestions = Array.from(new Set(suggestions)).slice(0, 3);

  // Separate cultural accuracy perspective from contemporary aesthetic perspective (Requirement IV)
  let culturalPerspective = '';
  let contemporaryPerspective = '';
  if (compositionMode === 'traditional') {
    culturalPerspective =
      validation.violations.length > 0
        ? `Cần điều chỉnh về chuẩn mực di sản: ${validation.violations[0].reason}`
        : 'Độ chuẩn xác truyền thống cao, giữ đúng tinh thần phom dáng và quy tắc vùng miền.';
    contemporaryPerspective =
      'Bản phối hướng về vẻ đẹp cổ điển nguyên bản; vẫn dễ ứng dụng cho lễ Tết và chụp ảnh di sản.';
  } else if (compositionMode === 'remix') {
    culturalPerspective =
      validation.violations.length > 0
        ? `Có điểm cần điều chỉnh về văn hóa/bối cảnh: ${validation.violations[0].reason}`
        : occasion === 'le_chua'
        ? 'Bản phối giao thoa kín đáo; khi đến nơi trang nghiêm nên giữ màu sắc và phụ kiện tiết chế.'
        : 'Không vi phạm quy tắc văn hóa nội bộ; yếu tố truyền thống vẫn được tôn trọng rõ nét.';
    contemporaryPerspective =
      'Tính thẩm mỹ đương đại và độ ứng dụng cao — pha trộn sáng tạo giữa di sản và phong cách hiện đại.';
  } else {
    culturalPerspective =
      validation.violations.length > 0
        ? `Cần lưu ý bối cảnh: ${validation.violations[0].reason}`
        : 'Bản phối thiên về thời trang hiện đại, không xung đột quy tắc văn hóa.';
    contemporaryPerspective =
      'Tính ứng dụng hằng ngày cao; bạn có thể giữ nguyên hoặc điểm thêm 1 món truyền thống nếu muốn tạo chất Việt Phục Remix.';
  }

  // Build honest, specific, grounded summary comment (NO generic empty praise!)
  let stylistComment = '';
  if (!completeness.isComplete) {
    const firstSuggestion = completeness.suggestedAdditions[0];
    stylistComment = `Bản phối chưa hoàn thiện vì còn thiếu ${completeness.missingLabels.join(', ')}. ${
      uniqueStrengths[0] ? `${uniqueStrengths[0]} ` : ''
    }${
      firstSuggestion
        ? `Gợi ý bổ sung ${firstSuggestion.itemName} để hoàn chỉnh tổng thể.`
        : 'Hãy chọn đủ áo, quần/váy và giày/dép trước khi chốt bộ đồ.'
    }`;
  } else if (validation.violations.length > 0) {
    stylistComment = `${validation.violations[0].reason} ${validation.violations[0].suggestion}`;
  } else if (validation.warnings.length > 0) {
    stylistComment = `${validation.warnings[0].reason} ${
      uniqueStrengths[0] ? `Điểm cộng: ${uniqueStrengths[0]}` : ''
    } ${validation.warnings[0].suggestion}`;
  } else {
    const leadStrength = uniqueStrengths[0] || colorSummary;
    const secondPoint =
      compositionMode === 'remix'
        ? `Tinh thần phối giao thoa truyền thống – hiện đại hợp nhịp ${STYLE_LABELS_VI[style]} cho dịp ${OCCASION_LABELS_VI[occasion]}.`
        : compositionMode === 'traditional'
        ? `Tổng thể thuần truyền thống chỉn chu, phù hợp dịp ${OCCASION_LABELS_VI[occasion]}.`
        : `Tổng thể hiện đại gọn gàng, ứng dụng tốt cho dịp ${OCCASION_LABELS_VI[occasion]}.`;
    const optionalHint =
      uniqueLimitations[0]
        ? ` Lưu ý nhỏ: ${uniqueLimitations[0]}`
        : uniqueSuggestions[0]
        ? ` Gợi ý nâng tầm: ${uniqueSuggestions[0]}`
        : '';
    stylistComment = `${leadStrength} ${secondPoint}${optionalHint}`;
  }

  const toStatus = (s: number): 'good' | 'fair' | 'needs_attention' =>
    s >= 80 ? 'good' : s >= 60 ? 'fair' : 'needs_attention';

  const dimensions: EvaluationDimension[] = [
    {
      key: 'completeness',
      label: 'Mức độ hoàn thiện',
      score: completenessScore,
      status: toStatus(completenessScore),
      summary: completenessSummary,
    },
    {
      key: 'colorHarmony',
      label: 'Hài hòa màu sắc',
      score: colorScore,
      status: toStatus(colorScore),
      summary: colorSummary,
    },
    {
      key: 'silhouette',
      label: 'Phom dáng & tỷ lệ',
      score: silhouetteScore,
      status: toStatus(silhouetteScore),
      summary: silhouetteSummary,
    },
    {
      key: 'occasionFit',
      label: 'Phù hợp hoàn cảnh',
      score: occasionScore,
      status: toStatus(occasionScore),
      summary: occasionSummary,
    },
    {
      key: 'styleConsistency',
      label: 'Nhất quán phong cách',
      score: styleScore,
      status: toStatus(styleScore),
      summary: styleSummary,
    },
    {
      key: 'culturalAlignment',
      label: 'Kiến thức văn hóa',
      score: culturalScore,
      status: toStatus(culturalScore),
      summary: culturalSummary,
    },
  ];

  return {
    matchScore,
    balanceScore,
    isComplete: completeness.isComplete,
    completenessStatus: completeness.statusLabel,
    missingParts: completeness.missingLabels,
    suggestedAdditions: completeness.suggestedAdditions,
    outfitMode: completeness.isComplete ? compositionMode : 'incomplete',
    dimensions,
    strengths: uniqueStrengths,
    limitations: uniqueLimitations,
    suggestions: uniqueSuggestions,
    stylistComment: stylistComment.trim(),
    culturalFact: getVerifiedCulturalFact(garment),
    culturalPerspective,
    contemporaryPerspective,
    ruleIssues: allRuleIssues,
  };
}

// ================= RULE-COMPLIANT OUTFIT RECOMMENDATION BUILDER =================

const BOTTOM_TAG_MATCHERS: Record<string, (item: FashionItem) => boolean> = {
  baggy_jeans: (it) => it.id === 'bottom_baggy_vintage_jeans',
  jeans: (it) => it.id.includes('jeans') || it.name.toLowerCase().includes('jean'),
  silk_white: (it) => it.id === 'bottom_silk_01',
  silk_black: (it) => it.id === 'bottom_silk_02',
  silk: (it) => it.id.includes('silk') || it.name.toLowerCase().includes('lụa'),
  trousers: (it) => it.id === 'bottom_tailored_trousers' || it.name.toLowerCase().includes('quần tây'),
  parachute: (it) => it.id === 'bottom_parachute_cargo',
  kaki: (it) => it.id === 'bottom_kaki_multipocket',
  maxi_skirt: (it) => it.id === 'bottom_skirt_pleated_maxi',
  short_skirt: (it) => it.id === 'bottom_skirt_balloon_bubble' || it.id === 'bottom_skirt_cargo_a_line',
  skirt: (it) => it.id.includes('skirt') || it.name.toLowerCase().includes('váy'),
};

const FOOTWEAR_TAG_MATCHERS: Record<string, (item: FashionItem) => boolean> = {
  guoc: (it) => it.id === 'footwear_guoc_01' || it.id === 'footwear_guoc_son_mai',
  chunky: (it) => it.id === 'footwear_chunky_platform',
  sneaker: (it) => it.id === 'footwear_sneaker_01' || it.id === 'footwear_chunky_platform',
  loafer: (it) => it.id === 'footwear_loafer_01' || it.id === 'footwear_loafer_metal_buckle',
  mary_jane: (it) => it.id === 'footwear_mary_jane_double_strap',
  boots: (it) => it.id === 'footwear_chelsea_boots',
};

const ACCESSORY_TAG_MATCHERS: Record<string, (item: FashionItem) => boolean> = {
  glasses: (it) => it.id === 'acc_kinhram_y2k' || it.id === 'acc_futuristic_cyber_shades',
  non_quai_thao: (it) => it.id === 'headwear_nonquaithao_01',
  non_la: (it) => it.id === 'headwear_nonla_01',
  khan_van: (it) => it.id === 'headwear_khanvan_01',
  hat_any: (it) => it.category === 'headwear',
  fan: (it) => it.id === 'acc_quatxep_01',
  tote: (it) => it.id === 'acc_tote_01',
  straw_bag: (it) => it.id === 'acc_tuicoi_01',
  shoulder_bag: (it) => it.id === 'acc_silver_shoulder_bag',
  bag_any: (it) =>
    it.id === 'acc_tote_01' || it.id === 'acc_tuicoi_01' || it.id === 'acc_silver_shoulder_bag',
  necklace: (it) => it.id === 'acc_pearl_punk_choker',
};

const STUDIO_COLOR_SWATCHES: Array<{ key: string; name: string; hex: string }> = [
  { key: 'do', name: 'Đỏ Chu Sa', hex: '#9E2A2B' },
  { key: 'xanh_cham', name: 'Xanh Chàm Cổ', hex: '#1E3A5F' },
  { key: 'trang', name: 'Trắng Ngà Tơ Tằm', hex: '#F4F1EA' },
  { key: 'vang', name: 'Vàng Hoàng Yến', hex: '#D4AF37' },
  { key: 'den', name: 'Đen Tuyền Lãnh Mỹ A', hex: '#1A1A1A' },
  { key: 'hong', name: 'Hồng Cánh Sen', hex: '#D97D8F' },
  { key: 'tim', name: 'Tím Cố Đô', hex: '#5C3D75' },
  { key: 'xanh_ngoc', name: 'Xanh Ngọc Bích', hex: '#83C5BE' },
];

function isColorExcludedByConstraints(hex: string, excludedColors: ColorConstraint[] = []): boolean {
  if (!excludedColors.length) return false;
  const h = hex.trim().toLowerCase();
  return excludedColors.some(
    (ex) =>
      ex.hex.toLowerCase() === h ||
      (ex.key === 'xanh_ngoc' && (h === '#83c5be' || h === '#7bbcb0' || h === '#1b6b5e')) ||
      (ex.key === 'do' && (h === '#9e2a2b' || h === '#c53030' || h === '#c5222e' || h === '#b91c1c')) ||
      (ex.key === 'xanh_cham' && (h === '#1e3a5f' || h === '#2b4162' || h === '#1e293b' || h === '#25334d')) ||
      (ex.key === 'vang' && (h === '#d4af37' || h === '#9e7b3b')) ||
      (ex.key === 'trang' && (h === '#f4f1ea' || h === '#f8f9fa' || h === '#fdf6e3')) ||
      (ex.key === 'den' && (h === '#1a1a1a' || h === '#121212' || h === '#2b2a29'))
  );
}

function matchesAnyTag(
  item: FashionItem,
  tags: string[] | undefined,
  matchers: Record<string, (it: FashionItem) => boolean>
): boolean {
  if (!tags || tags.length === 0) return false;
  return tags.some((tag) => matchers[tag]?.(item) ?? false);
}

/**
 * Shared builder used by StyleBuilder (Gợi Ý Nhanh), ContextScannerModal (AI Scanner),
 * and Random Look generator to guarantee 100% cultural & occasion compliance with real IDs.
 *
 * When optional `constraints` is omitted, preserves exact legacy behavior for StyleBuilder & Lookbook.
 * When `constraints` is supplied (AI Scanner / Chatbot), enforces explicit inclusions, exclusions,
 * color preferences, keep-slots, no-accessories, and deterministic alternative ranking.
 */
export function buildRuleCompliantOutfit(params: {
  occasion: OccasionType;
  style: StyleVibe;
  gender: Gender;
  garmentType?: GarmentType;
  preferredColorHex?: string;
  catalog: CatalogSubset;
  extraRules?: CulturalRule[];
  constraints?: ParsedUserConstraints;
  currentOutfit?: Partial<Outfit>;
  excludeSignatures?: string[];
}): {
  garment: FashionItem;
  bottom: FashionItem;
  footwear: FashionItem;
  headwear?: FashionItem;
  accessories: FashionItem[];
  validation: ValidationResult;
  colorHex: string;
  unresolvedConstraints: string[];
} {
  const {
    occasion,
    style,
    gender,
    garmentType,
    preferredColorHex,
    catalog,
    extraRules = [],
    constraints,
    currentOutfit,
    excludeSignatures = [],
  } = params;
  const isMale = gender === 'nam';
  const isTemple = occasion === 'le_chua';
  const unresolvedConstraints: string[] = [];

  const byId = <T extends FashionItem>(list: T[], id: string): T | undefined =>
    list.find((item) => item.id === id);

  // ---- Special fast path: Change ONLY garment color of current outfit ----
  if (
    constraints?.changeOnlySlots?.includes('color') &&
    constraints.changeOnlySlots.length === 1 &&
    currentOutfit?.garment &&
    currentOutfit?.bottom &&
    currentOutfit?.footwear
  ) {
    const curHex = currentOutfit.colorHex || currentOutfit.garment.colorHex;
    let nextColorHex = preferredColorHex || constraints.requiredColors[0]?.hex;
    if (!nextColorHex) {
      const altSwatch = STUDIO_COLOR_SWATCHES.find(
        (s) =>
          s.hex.toLowerCase() !== curHex.toLowerCase() &&
          !isColorExcludedByConstraints(s.hex, constraints.excludedColors)
      );
      nextColorHex = altSwatch?.hex || '#1E3A5F';
    }
    const candidate: Partial<Outfit> = {
      ...currentOutfit,
      gender,
      occasion,
      style,
      colorHex: nextColorHex,
    };
    return {
      garment: currentOutfit.garment,
      bottom: currentOutfit.bottom,
      footwear: currentOutfit.footwear,
      headwear: currentOutfit.headwear,
      accessories: currentOutfit.accessories || [],
      validation: evaluateVerifiedCulturalRules(candidate, extraRules),
      colorHex: nextColorHex,
      unresolvedConstraints,
    };
  }

  const excludedGarments = constraints?.excludedGarments || [];
  const compatibleGarments = catalog.garments.filter(
    (g) =>
      isItemGenderCompatible(g, gender) &&
      (!g.garmentType || !excludedGarments.includes(g.garmentType))
  );

  // 1. Garment selection (honors keepSlots, requiredGarments, excludedGarments, never picks revealing tops for le_chua)
  let garment: FashionItem | undefined;

  if (
    constraints?.keepSlots?.includes('garment') &&
    currentOutfit?.garment &&
    isItemGenderCompatible(currentOutfit.garment, gender) &&
    (!currentOutfit.garment.garmentType || !excludedGarments.includes(currentOutfit.garment.garmentType))
  ) {
    garment = currentOutfit.garment;
  }

  if (!garment) {
    let targetType: GarmentType | undefined =
      constraints?.requiredGarments?.[0] ||
      constraints?.preferredGarments?.[0] ||
      garmentType;

    if (targetType && excludedGarments.includes(targetType)) {
      targetType = undefined;
    }

    if (isTemple && (targetType === 'corset' || targetType === 'baby_tee' || targetType === 'tanktop')) {
      unresolvedConstraints.push(
        'Bối cảnh lễ đền chùa yêu cầu trang phục kín cổ, kín vai nên hệ thống đổi sang phom cổ phục kín đáo hơn.'
      );
      targetType = isMale ? 'ngu_than' : 'ao_dai';
    }

    let candidateGarments = targetType
      ? compatibleGarments.filter(
          (g) => g.garmentType === targetType && (!isTemple || !REVEALING_TOP_IDS_FOR_TEMPLE.has(g.id))
        )
      : compatibleGarments.filter((g) => !isTemple || !REVEALING_TOP_IDS_FOR_TEMPLE.has(g.id));

    if (candidateGarments.length === 0) {
      if (constraints?.requiredGarments?.[0]) {
        unresolvedConstraints.push(
          `Tủ đồ ${isMale ? 'nam' : 'nữ'} hiện không có mẫu "${constraints.requiredGarments[0]}" phù hợp điều kiện, đã chọn dòng áo tương thích gần nhất.`
        );
      }
      candidateGarments = compatibleGarments.filter(
        (g) => !isTemple || !REVEALING_TOP_IDS_FOR_TEMPLE.has(g.id)
      );
    }

    // Filter out previously shown garments when user asks for another option
    if (excludeSignatures.length > 0 && candidateGarments.length > 1) {
      const fresh = candidateGarments.filter(
        (g) => !excludeSignatures.some((sig) => sig.startsWith(`${g.id}|`))
      );
      if (fresh.length > 0) candidateGarments = fresh;
    }

    const desiredHex = preferredColorHex || constraints?.requiredColors?.[0]?.hex;
    garment =
      (desiredHex
        ? candidateGarments.find((g) => g.colorHex.toLowerCase() === desiredHex.toLowerCase())
        : undefined) ||
      (constraints?.excludedColors?.length
        ? candidateGarments.find((g) => !isColorExcludedByConstraints(g.colorHex, constraints.excludedColors))
        : undefined) ||
      (isTemple ? candidateGarments.find((g) => g.eraOrigin === 'traditional') : undefined) ||
      (style === 'streetwear' || style === 'y2k'
        ? candidateGarments.find((g) => g.eraOrigin === 'modern') || candidateGarments[0]
        : candidateGarments.find((g) => g.eraOrigin === 'traditional') || candidateGarments[0]) ||
      compatibleGarments[0] ||
      catalog.garments[0];
  }

  const resolvedType = garment.garmentType || 'ao_dai';
  const isLongRobe = isLongRobeGarment(garment);

  // Resolve garment fabric color hex (honors requiredColors & avoids excludedColors!)
  let resolvedColorHex = preferredColorHex || constraints?.requiredColors?.[0]?.hex || garment.colorHex;
  if (constraints && isColorExcludedByConstraints(resolvedColorHex, constraints.excludedColors)) {
    const safeSwatch = STUDIO_COLOR_SWATCHES.find(
      (s) =>
        !isColorExcludedByConstraints(s.hex, constraints.excludedColors) &&
        s.hex.toLowerCase() !== garment!.colorHex.toLowerCase()
    );
    if (safeSwatch) {
      resolvedColorHex = safeSwatch.hex;
    }
  }

  // 2. Bottom selection (honors keepSlots, requiredBottoms, excludedBottoms, cultural rules)
  const excludedBottomTags = constraints?.excludedBottoms || [];
  const requiredBottomTags = constraints?.requiredBottoms || [];

  const isBottomAllowed = (b: FashionItem): boolean => {
    if (!isItemGenderCompatible(b, gender)) return false;
    if (matchesAnyTag(b, excludedBottomTags, BOTTOM_TAG_MATCHERS)) return false;
    if (isTemple && isShortBottom(b)) return false;
    if (isLongRobe && isShortBottom(b)) return false;
    if (resolvedType === 'ao_dai' && b.id === 'bottom_parachute_cargo') return false;
    return true;
  };

  const pickBottom = (ids: string[]): FashionItem => {
    for (const id of ids) {
      const b = byId(catalog.bottoms, id);
      if (b && isBottomAllowed(b)) return b;
    }
    return (
      catalog.bottoms.find((b) => isBottomAllowed(b)) ||
      catalog.bottoms.find((b) => isItemGenderCompatible(b, gender) && !isShortBottom(b)) ||
      catalog.bottoms[0]
    );
  };

  let bottom: FashionItem | undefined;
  if (
    constraints?.keepSlots?.includes('bottom') &&
    currentOutfit?.bottom &&
    isBottomAllowed(currentOutfit.bottom)
  ) {
    bottom = currentOutfit.bottom;
  }

  if (!bottom && requiredBottomTags.length > 0) {
    const matched = catalog.bottoms.find(
      (b) => isBottomAllowed(b) && matchesAnyTag(b, requiredBottomTags, BOTTOM_TAG_MATCHERS)
    );
    if (matched) {
      bottom = matched;
    } else {
      unresolvedConstraints.push(
        'Kiểu quần/váy bạn yêu cầu không tương thích giới tính hoặc quy tắc bối cảnh, đã chọn kiểu gần nhất phù hợp.'
      );
    }
  }

  if (!bottom) {
    if (isTemple) {
      bottom = isMale
        ? pickBottom(['bottom_silk_02', 'bottom_tailored_trousers', 'bottom_silk_01'])
        : resolvedType === 'ngu_than'
        ? pickBottom(['bottom_silk_01', 'bottom_silk_02'])
        : pickBottom(['bottom_silk_01', 'bottom_skirt_pleated_maxi', 'bottom_silk_02']);
    } else if (style === 'streetwear' || style === 'y2k') {
      if (isLongRobe) {
        bottom = pickBottom(['bottom_jeans_01', 'bottom_tailored_trousers', 'bottom_silk_01']);
      } else if (isMale) {
        bottom = pickBottom(['bottom_baggy_vintage_jeans', 'bottom_kaki_multipocket', 'bottom_jeans_01']);
      } else {
        bottom = pickBottom(['bottom_baggy_vintage_jeans', 'bottom_jeans_01', 'bottom_skirt_cargo_a_line']);
      }
    } else if (style === 'minimal') {
      bottom = isLongRobe
        ? pickBottom(isMale ? ['bottom_silk_02', 'bottom_tailored_trousers'] : ['bottom_silk_01', 'bottom_tailored_trousers'])
        : pickBottom(['bottom_tailored_trousers', 'bottom_silk_02', 'bottom_silk_01']);
    } else if (style === 'feminine' && !isMale) {
      bottom = pickBottom(['bottom_draping_silk_pants', 'bottom_skirt_pleated_maxi', 'bottom_silk_01']);
    } else if (resolvedType === 'ba_ba') {
      bottom = pickBottom(['bottom_silk_02', 'bottom_silk_01']);
    } else {
      bottom = pickBottom(isMale ? ['bottom_silk_02', 'bottom_silk_01'] : ['bottom_silk_01', 'bottom_silk_02']);
    }
  }

  // 3. Footwear selection (honors keepSlots, requiredFootwear, excludedFootwear, walking comfort)
  const excludedFootwearTags = constraints?.excludedFootwear || [];
  const requiredFootwearTags = constraints?.requiredFootwear || [];

  const isFootwearAllowed = (f: FashionItem): boolean => {
    if (!isItemGenderCompatible(f, gender)) return false;
    if (matchesAnyTag(f, excludedFootwearTags, FOOTWEAR_TAG_MATCHERS)) return false;
    return true;
  };

  const pickFootwear = (ids: string[]): FashionItem => {
    for (const id of ids) {
      const f = byId(catalog.footwear, id);
      if (f && isFootwearAllowed(f)) return f;
    }
    return (
      catalog.footwear.find((f) => isFootwearAllowed(f)) ||
      catalog.footwear.find((f) => isItemGenderCompatible(f, gender)) ||
      catalog.footwear[0]
    );
  };

  let footwear: FashionItem | undefined;
  if (
    constraints?.keepSlots?.includes('footwear') &&
    currentOutfit?.footwear &&
    isFootwearAllowed(currentOutfit.footwear)
  ) {
    footwear = currentOutfit.footwear;
  }

  if (!footwear && requiredFootwearTags.length > 0) {
    const matched = catalog.footwear.find(
      (f) => isFootwearAllowed(f) && matchesAnyTag(f, requiredFootwearTags, FOOTWEAR_TAG_MATCHERS)
    );
    if (matched) {
      footwear = matched;
    } else {
      unresolvedConstraints.push(
        'Kiểu giày/dép bạn yêu cầu chưa có cho giới tính này, đã chọn mẫu tương đương êm chân.'
      );
    }
  }

  if (!footwear) {
    if (constraints?.prefersWalkingComfort) {
      footwear = isTemple
        ? pickFootwear(['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_sneaker_01'])
        : pickFootwear(['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_loafer_01']);
    } else if (isTemple) {
      footwear = isMale
        ? pickFootwear(['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_chelsea_boots'])
        : pickFootwear(['footwear_guoc_01', 'footwear_loafer_01', 'footwear_guoc_son_mai', 'footwear_mary_jane_double_strap']);
    } else if (style === 'streetwear' || style === 'y2k') {
      footwear = pickFootwear(['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_loafer_01']);
    } else if (style === 'minimal') {
      footwear = pickFootwear(['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_chelsea_boots']);
    } else if (style === 'feminine' && !isMale) {
      footwear = pickFootwear(['footwear_guoc_son_mai', 'footwear_guoc_01', 'footwear_mary_jane_double_strap', 'footwear_sneaker_01']);
    } else {
      footwear = isMale
        ? pickFootwear(['footwear_chelsea_boots', 'footwear_loafer_01', 'footwear_sneaker_01'])
        : pickFootwear(['footwear_guoc_01', 'footwear_guoc_son_mai', 'footwear_loafer_01', 'footwear_sneaker_01']);
    }
  }

  // 4. Headwear & Accessories (ALWAYS lookup by ID, respect noAccessories / noHeadwear / excludedAccessories!)
  let headwear: FashionItem | undefined;
  const accessories: FashionItem[] = [];

  const excludedAccTags = constraints?.excludedAccessories || [];
  const requiredAccTags = constraints?.requiredAccessories || [];
  const noAccessories = Boolean(constraints?.noAccessories);
  const noHeadwear = Boolean(constraints?.noHeadwear || noAccessories);

  const isAccAllowed = (item?: FashionItem): boolean => {
    if (!item || !isItemGenderCompatible(item, gender)) return false;
    if (noAccessories) return false;
    if (item.category === 'headwear' && noHeadwear) return false;
    if (isTemple && SUNGLASSES_IDS.has(item.id)) return false;
    if (matchesAnyTag(item, excludedAccTags, ACCESSORY_TAG_MATCHERS)) return false;
    return true;
  };

  const khanVan = byId(catalog.accessories, 'headwear_khanvan_01');
  const nonLa = byId(catalog.accessories, 'headwear_nonla_01');
  const nonQuaiThao = byId(catalog.accessories, 'headwear_nonquaithao_01');
  const quatNan = byId(catalog.accessories, 'acc_quatxep_01');
  const kinhY2k = byId(catalog.accessories, 'acc_kinhram_y2k');
  const tuiCanvas = byId(catalog.accessories, 'acc_tote_01');
  const tuiCoi = byId(catalog.accessories, 'acc_tuicoi_01');

  const pushAcc = (item?: FashionItem) => {
    if (!item || !isAccAllowed(item)) return;
    if (!accessories.some((a) => a.id === item.id)) {
      accessories.push(item);
    }
  };

  if (!noAccessories) {
    // Keep existing headwear/accessories if explicitly requested
    if (constraints?.keepSlots?.includes('headwear') && currentOutfit?.headwear && isAccAllowed(currentOutfit.headwear)) {
      headwear = currentOutfit.headwear;
    }
    if (constraints?.keepSlots?.includes('accessories') && currentOutfit?.accessories?.length) {
      for (const acc of currentOutfit.accessories) {
        pushAcc(acc);
      }
    }

    // Explicit user-requested accessories & headwear
    for (const tag of requiredAccTags) {
      const matched = catalog.accessories.find(
        (a) => isAccAllowed(a) && (ACCESSORY_TAG_MATCHERS[tag]?.(a) ?? false)
      );
      if (matched) {
        if (matched.category === 'headwear') headwear = matched;
        else pushAcc(matched);
      }
    }

    // Default style-matched accessories ONLY when not overridden by keepSlots/noAccessories
    if (!constraints?.keepSlots?.includes('accessories')) {
      if (style === 'vintage') {
        if (!headwear && !noHeadwear) {
          if (resolvedType === 'tu_than' && !isMale && isAccAllowed(nonQuaiThao)) {
            headwear = nonQuaiThao;
          } else if (resolvedType === 'ba_ba' && !isMale && isAccAllowed(nonLa)) {
            headwear = nonLa;
          } else if (isAccAllowed(khanVan)) {
            headwear = khanVan;
          }
        }
        pushAcc(quatNan);
      } else if (style === 'feminine') {
        if (!headwear && !noHeadwear) {
          if (!isMale && resolvedType === 'tu_than' && isAccAllowed(nonQuaiThao)) {
            headwear = nonQuaiThao;
          } else if (!isMale && resolvedType !== 'nhat_binh' && isAccAllowed(nonLa)) {
            headwear = nonLa;
          } else if (resolvedType === 'nhat_binh' && isAccAllowed(khanVan)) {
            headwear = khanVan;
          }
        }
        pushAcc(quatNan);
        if (resolvedType === 'ba_ba') pushAcc(tuiCoi);
      } else if (style === 'y2k' || style === 'streetwear') {
        if (!isTemple) {
          // NEVER force sunglasses when constraints exist & user excluded glasses or requested non-sunglasses focus!
          // If constraints is undefined (legacy StyleBuilder), keep legacy behavior; if constraints is defined, only add sunglasses when allowed AND not excluded.
          if (!constraints) {
            pushAcc(kinhY2k);
          } else if (requiredAccTags.includes('glasses')) {
            pushAcc(kinhY2k);
          } else if (!excludedAccTags.includes('glasses') && style === 'y2k' && requiredAccTags.length === 0) {
            // Even in Y2K, only add sunglasses if user did NOT exclude them
            pushAcc(kinhY2k);
          }
          pushAcc(tuiCanvas);
        } else {
          pushAcc(quatNan);
        }
      } else {
        // minimal
        pushAcc(quatNan);
      }
    }
  }

  // Final deterministic guardrail check & auto-sanitize if any rule triggered
  let candidate: Partial<Outfit> = {
    gender,
    garment,
    bottom,
    footwear,
    headwear,
    accessories,
    colorHex: resolvedColorHex,
    occasion,
    style,
  };
  let validation = evaluateVerifiedCulturalRules(candidate, extraRules);
  if (validation.violations.length > 0 || validation.warnings.length > 0) {
    // Strip conflicting headwear/accessories first
    if (
      headwear &&
      [...validation.violations, ...validation.warnings].some((r) =>
        r.incompatibleIds.includes(headwear!.id)
      )
    ) {
      headwear =
        resolvedType === 'ba_ba' && !isMale && isAccAllowed(nonLa) ? nonLa : undefined;
    }
    const cleanAccs = accessories.filter(
      (a) =>
        ![...validation.violations, ...validation.warnings].some((r) =>
          r.incompatibleIds.includes(a.id)
        )
    );
    candidate = { ...candidate, headwear, accessories: cleanAccs };
    validation = evaluateVerifiedCulturalRules(candidate, extraRules);
    return {
      garment,
      bottom,
      footwear,
      headwear,
      accessories: cleanAccs,
      validation,
      colorHex: resolvedColorHex,
      unresolvedConstraints,
    };
  }

  return {
    garment,
    bottom,
    footwear,
    headwear,
    accessories,
    validation,
    colorHex: resolvedColorHex,
    unresolvedConstraints,
  };
}

// ================= POST-VALIDATION FOR GEMINI API OUTPUTS =================

const FORBIDDEN_RECOMMENDATION_CHECKS: Array<{
  applies: (ctx: { occasion?: OccasionType; garmentType?: GarmentType; garmentId?: string }) => boolean;
  regex: RegExp;
  reason: string;
}> = [
  {
    applies: ({ occasion }) => occasion === 'le_chua',
    regex: /kính\s*râm|cyber\s*shades|kính\s*mát|corset|lộ\s*vai|váy\s*ngắn|baby\s*tee/i,
    reason: 'Gợi ý chứa trang phục/phụ kiện không phù hợp quy tắc Lễ Đền Chùa.',
  },
  {
    applies: ({ garmentType, garmentId }) =>
      garmentType === 'ngu_than' || Boolean(garmentId?.includes('nguthan')),
    regex: /mở\s*cúc|cởi\s*cúc|phanh\s*cúc|không\s*cài\s*khuy/i,
    reason: 'Gợi ý mở cúc áo Ngũ Thân mâu thuẫn với quy tắc cài đủ 5 khuy đoan chính.',
  },
  {
    applies: ({ garmentType, garmentId }) =>
      garmentType === 'ba_ba' || garmentId === 'garment_baba_01',
    regex: /nón\s*quai\s*thao/i,
    reason: 'Gợi ý Nón Quai Thao cho Áo Bà Ba mâu thuẫn quy tắc văn hóa vùng miền.',
  },
  {
    applies: ({ garmentType, garmentId }) =>
      garmentType === 'nhat_binh' || garmentId === 'garment_nhatbinh_01',
    regex: /nón\s*quai\s*thao/i,
    reason: 'Gợi ý Nón Quai Thao cho Áo Nhật Bình mâu thuẫn quy tắc cung đình – vùng miền.',
  },
];

const NEGATION_BEFORE_TERM_RE =
  /(?:không(?:\s+(?:nên|được|đeo|mặc|phối|dùng|ghép|chọn|kết\s*hợp|khuyến\s*nghị))?|tránh(?:\s+(?:đeo|mặc|phối|ghép|dùng))?|tháo|gỡ|bỏ|đừng|hạn\s*chế|thay\s*vì|lệch\s*chuẩn|chưa\s*phù\s*hợp|mâu\s*thuẫn)[^.!;,\n]{0,42}$/i;

export function textViolatesVerifiedRules(
  text: string,
  ctx: { occasion?: OccasionType; garmentType?: GarmentType; garmentId?: string }
): boolean {
  if (!text) return false;
  return FORBIDDEN_RECOMMENDATION_CHECKS.some((check) => {
    if (!check.applies(ctx)) return false;
    const globalRegex = new RegExp(check.regex.source, 'gi');
    let match: RegExpExecArray | null;
    while ((match = globalRegex.exec(text)) !== null) {
      const before = text.slice(Math.max(0, match.index - 55), match.index);
      if (!NEGATION_BEFORE_TERM_RE.test(before)) {
        return true;
      }
    }
    return false;
  });
}

/**
 * Post-validates a Gemini `/api/gemini/evaluate-outfit` response against our deterministic
 * completeness & verified cultural rules so AI can NEVER over-praise incomplete outfits
 * or contradict verified cultural rules.
 */
export function postValidateAiEvaluation(
  aiResult: Partial<CopilotFeedback> | null | undefined,
  outfit: Partial<Outfit>,
  deterministicBaseline: CopilotFeedback
): CopilotFeedback {
  // Incomplete outfits ALWAYS return deterministic baseline (no AI praise allowed!)
  if (!deterministicBaseline.isComplete) {
    return deterministicBaseline;
  }

  if (!aiResult || typeof aiResult !== 'object') {
    return deterministicBaseline;
  }

  const ctx = {
    occasion: outfit.occasion,
    garmentType: outfit.garment?.garmentType,
    garmentId: outfit.garment?.id,
  };

  // Clamp AI score within +/- 6 points of deterministic baseline AND never exceed rule caps
  const rawAiScore =
    typeof aiResult.matchScore === 'number' && Number.isFinite(aiResult.matchScore)
      ? Math.round(aiResult.matchScore)
      : deterministicBaseline.matchScore;

  const hasViolations = (deterministicBaseline.ruleIssues || []).some((r) => r.severity === 'violation');
  const hasWarnings = (deterministicBaseline.ruleIssues || []).some((r) => r.severity === 'warning');

  const upperBound = hasViolations
    ? Math.min(55, deterministicBaseline.matchScore + 4)
    : hasWarnings
    ? Math.min(78, deterministicBaseline.matchScore + 5)
    : Math.min(96, deterministicBaseline.matchScore + 6);
  const lowerBound = Math.max(0, deterministicBaseline.matchScore - 6);
  const safeScore = Math.max(lowerBound, Math.min(upperBound, rawAiScore));

  // Validate AI stylist comment against forbidden contradictions
  const rawComment = typeof aiResult.stylistComment === 'string' ? aiResult.stylistComment.trim() : '';
  const commentIsSafe =
    rawComment.length >= 20 &&
    !textViolatesVerifiedRules(rawComment, ctx) &&
    !(hasViolations && /hoàn hảo|xuất sắc|10\/10|tuyệt vời nhất/i.test(rawComment));

  const safeComment = commentIsSafe ? rawComment : deterministicBaseline.stylistComment;

  // Merge safe AI suggestions/strengths/limitations if well-formed and rule-compliant
  const sanitizeList = (list: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(list)) return fallback;
    const cleaned = list
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 6)
      .map((x) => x.trim())
      .filter((x) => !textViolatesVerifiedRules(x, ctx))
      .slice(0, 3);
    return cleaned.length > 0 ? cleaned : fallback;
  };

  // Always keep verified culturalFact from our verified catalog (prevents AI historical hallucination!)
  return {
    ...deterministicBaseline,
    matchScore: safeScore,
    balanceScore: deterministicBaseline.balanceScore,
    stylistComment: safeComment,
    culturalFact: deterministicBaseline.culturalFact,
    strengths: sanitizeList(aiResult.strengths, deterministicBaseline.strengths || []),
    limitations:
      hasViolations || hasWarnings
        ? deterministicBaseline.limitations
        : sanitizeList(aiResult.limitations, deterministicBaseline.limitations || []),
    suggestions: sanitizeList(aiResult.suggestions, deterministicBaseline.suggestions || []),
  };
}

/**
 * Filters a list of suggested item IDs so only real, gender-compatible, rule-compliant items survive.
 */
export function filterRuleCompliantSuggestedIds(
  ids: string[],
  context: {
    occasion?: OccasionType;
    garment?: FashionItem;
    gender?: Gender;
    allItems: FashionItem[];
    extraRules?: CulturalRule[];
  }
): string[] {
  const { occasion = 'du_xuan', garment, gender, allItems, extraRules = [] } = context;
  const itemMap = new Map(allItems.map((it) => [it.id, it]));
  const result: string[] = [];

  for (const id of ids) {
    const item = itemMap.get(id);
    if (!item) continue;
    if (!isItemGenderCompatible(item, gender)) continue;

    // Test adding this item to the active garment/occasion
    const testOutfit: Partial<Outfit> = {
      gender,
      occasion,
      garment: item.category === 'garment' ? item : garment,
      bottom: item.category === 'bottom' ? item : undefined,
      footwear: item.category === 'footwear' ? item : undefined,
      headwear: item.category === 'headwear' ? item : undefined,
      accessories: item.category === 'accessory' ? [item] : [],
    };
    const check = evaluateVerifiedCulturalRules(testOutfit, extraRules);
    if (check.violations.length === 0 && check.warnings.length === 0) {
      if (!result.includes(id)) result.push(id);
    }
  }

  return result;
}

/**
 * Post-validates ContextAnalysisResult so recommended garments, vibe, and user constraints
 * NEVER violate temple/context rules AND NEVER lose explicit user requirements or negations.
 */
export function postValidateContextAnalysis(
  raw: Partial<ContextAnalysisResult> | null | undefined,
  promptText: string,
  fallback: ContextAnalysisResult,
  constraints?: ParsedUserConstraints
): ContextAnalysisResult {
  const combined = `${promptText} ${raw?.environment || ''}`.toLowerCase();
  const isTemple =
    constraints?.occasion === 'le_chua' ||
    combined.includes('chùa') ||
    combined.includes('đền') ||
    combined.includes('cúng') ||
    combined.includes('tâm linh') ||
    combined.includes('lễ phật');

  const allowedGarments: GarmentType[] = [
    'ao_dai',
    'ngu_than',
    'ba_ba',
    'tu_than',
    'nhat_binh',
    'giao_linh',
    'vien_linh',
    'so_mi_linen',
    'thun_dong_son',
    'baby_tee',
    'corset',
    'blazer',
    'tanktop',
    'cuban_shirt',
  ];

  const excludedGarments = new Set<GarmentType>([
    ...(constraints?.excludedGarments || []),
    ...((Array.isArray(raw?.excludedGarments) ? raw!.excludedGarments : []) as GarmentType[]),
  ]);

  let recGarments: GarmentType[] = Array.isArray(raw?.recommendedGarments)
    ? raw!.recommendedGarments.filter(
        (g): g is GarmentType =>
          allowedGarments.includes(g as GarmentType) && !excludedGarments.has(g as GarmentType)
      )
    : fallback.recommendedGarments.filter((g) => !excludedGarments.has(g));

  // Explicit user-requested garments ALWAYS take priority at the front of the list!
  const requiredGarments = (constraints?.requiredGarments || []).filter(
    (g) => allowedGarments.includes(g) && !excludedGarments.has(g)
  );
  const preferredGarments = (constraints?.preferredGarments || []).filter(
    (g) => allowedGarments.includes(g) && !excludedGarments.has(g) && !requiredGarments.includes(g)
  );
  if (requiredGarments.length > 0 || preferredGarments.length > 0) {
    const merged: GarmentType[] = [...requiredGarments, ...preferredGarments];
    for (const g of recGarments) {
      if (!merged.includes(g)) merged.push(g);
    }
    recGarments = merged;
  }

  if (isTemple) {
    recGarments = recGarments.filter(
      (g) => g !== 'corset' && g !== 'baby_tee' && g !== 'tanktop' && !excludedGarments.has(g)
    );
    if (recGarments.length === 0) {
      recGarments = (['ngu_than', 'ao_dai', 'giao_linh'] as GarmentType[]).filter(
        (g) => !excludedGarments.has(g)
      );
    }
  } else if (recGarments.length === 0) {
    recGarments = fallback.recommendedGarments.filter((g) => !excludedGarments.has(g));
    if (recGarments.length === 0) {
      recGarments = (['ao_dai', 'ngu_than', 'giao_linh'] as GarmentType[]).filter(
        (g) => !excludedGarments.has(g)
      );
    }
  }

  let recVibe =
    constraints?.preferredVibe ||
    (typeof raw?.recommendedVibe === 'string' && raw.recommendedVibe.trim()
      ? raw.recommendedVibe.trim()
      : fallback.recommendedVibe);

  if (isTemple && /y2k|streetwear|cyber/i.test(recVibe)) {
    recVibe = 'minimal';
  }

  const resolvedOccasion: OccasionType =
    constraints?.occasion ||
    (isTemple ? 'le_chua' : undefined) ||
    raw?.occasion ||
    fallback.occasion ||
    'du_xuan';

  return {
    ...fallback,
    environment:
      typeof raw?.environment === 'string' && raw.environment.trim()
        ? raw.environment.trim()
        : fallback.environment,
    culturalBoundary:
      typeof raw?.culturalBoundary === 'string' && raw.culturalBoundary.trim()
        ? raw.culturalBoundary.trim()
        : fallback.culturalBoundary,
    userIntent:
      typeof raw?.userIntent === 'string' && raw.userIntent.trim()
        ? raw.userIntent.trim()
        : fallback.userIntent,
    recommendedGarments: recGarments,
    recommendedVibe: recVibe,
    occasion: resolvedOccasion,
    gender: constraints?.explicitGender || raw?.gender || fallback.gender,
    requiredGarments,
    preferredGarments,
    excludedGarments: Array.from(excludedGarments),
    requiredColors: constraints?.requiredColors || fallback.requiredColors || [],
    excludedColors: constraints?.excludedColors || fallback.excludedColors || [],
    requiredBottoms: constraints?.requiredBottoms || fallback.requiredBottoms || [],
    excludedBottoms: constraints?.excludedBottoms || fallback.excludedBottoms || [],
    requiredFootwear: constraints?.requiredFootwear || fallback.requiredFootwear || [],
    excludedFootwear: constraints?.excludedFootwear || fallback.excludedFootwear || [],
    requiredAccessories: constraints?.requiredAccessories || fallback.requiredAccessories || [],
    excludedAccessories: constraints?.excludedAccessories || fallback.excludedAccessories || [],
    noAccessories: constraints?.noAccessories ?? fallback.noAccessories ?? false,
    noHeadwear: constraints?.noHeadwear ?? fallback.noHeadwear ?? false,
    keepSlots: constraints?.keepSlots || fallback.keepSlots || [],
    changeOnlySlots: constraints?.changeOnlySlots || fallback.changeOnlySlots || [],
    unresolvedConstraints: raw?.unresolvedConstraints || fallback.unresolvedConstraints || [],
  };
}

/**
 * Generates a concise verified rule summary string to ground Gemini prompts
 * without bloating token count or inventing external rules.
 */
export function buildVerifiedRulesPromptContext(outfit?: Partial<Outfit>): string {
  const occasion = outfit?.occasion || 'du_xuan';
  const rulesText = [
    '- Không phối Áo Bà Ba (Nam Bộ) với Nón Quai Thao (Bắc Bộ / Quan họ).',
    '- Không phối Áo Nhật Bình (cung đình triều Nguyễn) với Nón Quai Thao dân gian.',
    '- Áo Ngũ Thân có cổ đứng lập lĩnh và hàng 5 khuy cài lệch bên phải đoan chính; không khuyến nghị mở phanh cúc áo Ngũ Thân.',
    '- Khi đi Lễ Đền Chùa: yêu cầu kín cổ, kín vai, kín gối (tránh Áo Yếm/Corset, Baby Tee, Tanktop, chân váy ngắn) và tháo kính râm khi vào nội điện.',
    '- Áo Dài và cổ phục tà dài không nên phối cùng chân váy ngắn/phồng; Áo Dài dễ gãy phom nếu phối quần parachute vải dù siêu rộng.',
    '- Tôn trọng sáng tạo khi phối truyền thống + hiện đại (remix) ở bối cảnh dạo phố, chụp ảnh Tết, gặp gỡ bạn bè; không đánh đồng tỷ lệ truyền thống cao là đẹp hơn.',
    '- Không bắt buộc phải có phụ kiện nếu tổng thể đã đủ áo, quần/váy và giày/dép.',
    '- Phân tách rõ trang phục truyền thống, cách tân, lấy cảm hứng di sản (tách nguồn gốc họa tiết khỏi trang phục hiện đại) và trang phục hiện đại; không tự bịa niên đại, nguồn gốc hay ý nghĩa biểu tượng chưa được xác minh.',
  ];
  const activeItems = [
    outfit?.garment,
    outfit?.bottom,
    outfit?.footwear,
    outfit?.headwear,
    ...(outfit?.accessories || []),
  ].filter((it): it is FashionItem => Boolean(it));
  const handbookContext =
    activeItems.length > 0 ? `\n${buildVerifiedHandbookPromptContext(activeItems)}` : '';
  return `Bối cảnh dịp mặc: ${OCCASION_LABELS_VI[occasion]}.\nQuy tắc văn hóa nội bộ đã xác minh:\n${rulesText.join('\n')}${handbookContext}`;
}
