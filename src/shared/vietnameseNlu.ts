/**
 * Unified Vietnamese NLU, Constraint/Negation Parser, Intent Classifier,
 * and Hybrid Local Stylist Engine for TradAI Stylist.
 *
 * Shared between `server.ts` and client (`geminiService`, `QuickChatDrawer`, `ContextScannerModal`)
 * so both sides share identical Vietnamese language understanding with zero conflicting logic.
 */

import type {
  AiResponseSource,
  ChatIntentType,
  ChatMemoryState,
  ChatSuggestedItem,
  ColorConstraint,
  CulturalRule,
  FashionItem,
  GarmentType,
  Gender,
  OccasionType,
  Outfit,
  OutfitSlotKey,
  ParsedUserConstraints,
  QuickStylistAnswer,
  StructuredOutfitContext,
  StyleVibe,
} from '../types.ts';
import {
  formatStaticHandbookStory,
  getHandbookEntry,
  getHandbookEntryByGarmentType,
} from './culturalHandbookData.ts';
import {
  type CatalogSubset,
  evaluateOutfitDeterministic,
  evaluateVerifiedCulturalRules,
  filterRuleCompliantSuggestedIds,
  isItemGenderCompatible,
} from './stylingRuleEngine.ts';

// ================= COLOR DICTIONARY (MATCHES STUDIO PALETTE) =================

export const VIETNAMESE_COLOR_TABLE: Array<{
  key: string;
  name: string;
  hex: string;
  aliases: string[];
}> = [
  {
    key: 'xanh_cham',
    name: 'Xanh Chàm Cổ',
    hex: '#1E3A5F',
    aliases: ['xanh chàm', 'lam chàm', 'xanh lam chàm', 'chàm cổ', 'xanh navy', 'xanh đen', 'chàm'],
  },
  {
    key: 'xanh_ngoc',
    name: 'Xanh Ngọc Bích',
    hex: '#83C5BE',
    aliases: ['xanh ngọc bích', 'xanh ngọc', 'ngọc bích', 'xanh mint', 'xanh bạc hà'],
  },
  {
    key: 'xanh_reu',
    name: 'Xanh Rêu',
    hex: '#2D4A3E',
    aliases: ['xanh rêu', 'xanh cốm', 'xanh lá', 'xanh lục', 'rêu'],
  },
  {
    key: 'do_ruou',
    name: 'Đỏ Rượu',
    hex: '#5C2428',
    aliases: ['đỏ rượu', 'đỏ đô', 'đỏ mận', 'đỏ burgundy'],
  },
  {
    key: 'do',
    name: 'Đỏ Chu Sa',
    hex: '#9E2A2B',
    aliases: ['đỏ chu sa', 'đỏ son', 'đỏ thắm', 'màu đỏ', 'đỏ'],
  },
  {
    key: 'vang',
    name: 'Vàng Hoàng Yến',
    hex: '#D4AF37',
    aliases: ['vàng hoàng yến', 'vàng gấm', 'vàng đồng', 'vàng nghệ', 'màu vàng', 'vàng'],
  },
  {
    key: 'hong',
    name: 'Hồng Cánh Sen',
    hex: '#D97D8F',
    aliases: ['hồng cánh sen', 'hồng phấn', 'hồng sen', 'hồng pastel', 'màu hồng', 'hồng'],
  },
  {
    key: 'trang',
    name: 'Trắng Ngà Tơ Tằm',
    hex: '#F4F1EA',
    aliases: ['trắng ngà', 'trắng kem', 'màu trắng', 'trắng', 'ngà'],
  },
  {
    key: 'den',
    name: 'Đen Tuyền Lãnh Mỹ A',
    hex: '#1A1A1A',
    aliases: ['đen tuyền', 'màu đen', 'đen'],
  },
  {
    key: 'tim',
    name: 'Tím Cố Đô',
    hex: '#5C3D75',
    aliases: ['tím cố đô', 'tím huế', 'tím trầm', 'màu tím', 'tím'],
  },
  {
    key: 'be',
    name: 'Be Kem Tự Nhiên',
    hex: '#DFD3BE',
    aliases: ['màu be', 'màu kem', 'be cát', 'kem ngà'],
  },
  {
    key: 'nau',
    name: 'Nâu Gụ',
    hex: '#8B4A2B',
    aliases: ['nâu gụ', 'nâu đất', 'nâu trầm', 'màu nâu', 'nâu'],
  },
  {
    key: 'xanh_lam',
    name: 'Xanh Chàm Cổ',
    hex: '#1E3A5F',
    aliases: ['màu xanh', 'xanh lam', 'xanh dương', 'xanh'],
  },
];

export const GARMENT_TYPE_LABELS_VI: Record<GarmentType, string> = {
  ao_dai: 'Áo Dài',
  ngu_than: 'Áo Ngũ Thân',
  ba_ba: 'Áo Bà Ba',
  tu_than: 'Áo Tứ Thân',
  nhat_binh: 'Áo Nhật Bình',
  giao_linh: 'Áo Giao Lĩnh',
  vien_linh: 'Áo Viên Lĩnh',
  so_mi_linen: 'Áo Sơ Mi Linen Cổ Trụ',
  thun_dong_son: 'Áo Thun Họa Tiết Đông Sơn',
  baby_tee: 'Áo Baby Tee Y2K',
  corset: 'Áo Yếm Lụa Cách Tân',
  blazer: 'Áo Blazer',
  tanktop: 'Áo Tanktop Cổ Yếm',
  cuban_shirt: 'Áo Sơ Mi Cuban Shirt',
};

export const OCCASION_LABELS_VI_MAP: Record<OccasionType, string> = {
  chup_anh_tet: 'Chụp ảnh Tết',
  du_xuan: 'Du xuân dạo phố',
  le_chua: 'Lễ đền chùa',
  gap_ban_be: 'Gặp gỡ bạn bè / Tiệc',
};

export const STYLE_LABELS_VI_MAP: Record<StyleVibe, string> = {
  vintage: 'Cổ điển (Vintage)',
  minimal: 'Tối giản (Minimal)',
  feminine: 'Nữ tính (Feminine)',
  streetwear: 'Đường phố (Streetwear)',
  y2k: 'Phá cách Y2K',
};

const GARMENT_PATTERNS: Array<{ type: GarmentType; patterns: RegExp[] }> = [
  { type: 'nhat_binh', patterns: [/(?:áo\s*)?nhật\s*bình/i] },
  { type: 'ngu_than', patterns: [/(?:áo\s*)?ngũ\s*thân/i] },
  { type: 'giao_linh', patterns: [/(?:áo\s*)?giao\s*lĩnh/i] },
  { type: 'vien_linh', patterns: [/(?:áo\s*)?viên\s*lĩnh/i] },
  { type: 'tu_than', patterns: [/(?:áo\s*)?tứ\s*thân/i] },
  { type: 'ba_ba', patterns: [/(?:áo\s*)?bà\s*ba/i] },
  { type: 'ao_dai', patterns: [/áo\s*dài/i] },
  { type: 'so_mi_linen', patterns: [/(?:áo\s*)?sơ\s*mi\s*linen|linen\s*cổ\s*trụ/i] },
  { type: 'thun_dong_son', patterns: [/(?:áo\s*)?thun\s*đông\s*sơn|đông\s*sơn/i] },
  { type: 'cuban_shirt', patterns: [/cuban\s*shirt|sơ\s*mi\s*cuban/i] },
  { type: 'baby_tee', patterns: [/baby\s*tee/i] },
  { type: 'corset', patterns: [/corset|áo\s*yếm/i] },
  { type: 'blazer', patterns: [/blazer/i] },
  { type: 'tanktop', patterns: [/tank\s*top|tanktop/i] },
];

const BOTTOM_PATTERNS: Array<{ tag: string; patterns: RegExp[] }> = [
  { tag: 'baggy_jeans', patterns: [/jeans?\s*(?:ống\s*rộng|baggy)|baggy\s*jeans?/i] },
  { tag: 'jeans', patterns: [/(?:quần\s*)?jeans?|(?:quần\s*)?bò|denim/i] },
  { tag: 'silk_white', patterns: [/quần\s*lụa\s*trắng/i] },
  { tag: 'silk_black', patterns: [/quần\s*lụa\s*đen/i] },
  { tag: 'silk', patterns: [/quần\s*lụa|lụa\s*draping/i] },
  { tag: 'trousers', patterns: [/quần\s*tây|quần\s*âu|tailored\s*trousers/i] },
  { tag: 'parachute', patterns: [/parachute|quần\s*dù/i] },
  { tag: 'kaki', patterns: [/quần\s*kaki|cargo\s*multi/i] },
  { tag: 'maxi_skirt', patterns: [/váy\s*dài|chân\s*váy\s*xếp\s*ly|maxi\s*skirt/i] },
  { tag: 'short_skirt', patterns: [/váy\s*ngắn|váy\s*bồng|balloon\s*skirt|váy\s*chữ\s*a|chân\s*váy\s*lửng/i] },
  { tag: 'skirt', patterns: [/chân\s*váy|mặc\s*váy/i] },
];

const FOOTWEAR_PATTERNS: Array<{ tag: string; patterns: RegExp[] }> = [
  { tag: 'guoc', patterns: [/guốc(?:\s*mộc|\s*sơn\s*mài|\s*quai)?/i] },
  { tag: 'chunky', patterns: [/chunky|platform|độn\s*đế/i] },
  { tag: 'sneaker', patterns: [/sneaker|giày\s*thể\s*thao|giày\s*trắng/i] },
  { tag: 'loafer', patterns: [/loafer|giày\s*lười|giày\s*da\s*đen/i] },
  { tag: 'mary_jane', patterns: [/mary\s*jane/i] },
  { tag: 'boots', patterns: [/chelsea|boots?|bốt/i] },
];

const ACCESSORY_PATTERNS: Array<{ tag: string; patterns: RegExp[] }> = [
  { tag: 'glasses', patterns: [/kính\s*râm|kính\s*mát|mắt\s*kính|đeo\s*kính|cyber\s*shades|kính\b/i] },
  { tag: 'non_quai_thao', patterns: [/nón\s*quai\s*thao|quai\s*thao/i] },
  { tag: 'non_la', patterns: [/nón\s*lá/i] },
  { tag: 'khan_van', patterns: [/khăn\s*vấn|khăn\s*đóng/i] },
  { tag: 'hat_any', patterns: [/đội\s*nón|đội\s*mũ|\bnón\b|\bmũ\b/i] },
  { tag: 'fan', patterns: [/quạt(?:\s*xếp|\s*nan|\s*giấy)?/i] },
  { tag: 'tote', patterns: [/túi\s*canvas|túi\s*tote/i] },
  { tag: 'straw_bag', patterns: [/túi\s*cói/i] },
  { tag: 'shoulder_bag', patterns: [/túi\s*kẹp\s*nách|shoulder\s*bag/i] },
  { tag: 'bag_any', patterns: [/túi\s*xách|đeo\s*túi/i] },
  { tag: 'necklace', patterns: [/vòng\s*cổ|choker|ngọc\s*trai/i] },
];

const NEGATION_CUES_RE =
  /(?:không\s*(?:thích|muốn|mặc|đeo|dùng|đi|đội|chọn|lấy|cần|phối|thêm|mang|ưng)?|đừng\s*(?:chọn|mặc|đeo|thêm|dùng|phối|đội|đi)?|loại\s*bỏ|bỏ\s*qua|ngoại\s*trừ|\btrừ\b|tránh|thay\s*vì|chứ\s*không)/i;

const NO_ACCESSORIES_RE =
  /(?:không\s*(?:cần\s*|dùng\s*|đeo\s*|thêm\s*|mặc\s*)?phụ\s*kiện|đừng\s*(?:thêm\s*|gắn\s*)?phụ\s*kiện|bỏ\s*(?:hết\s*)?phụ\s*kiện|để\s*trống\s*phụ\s*kiện|tối\s*giản\s*không\s*phụ\s*kiện)/i;

const NO_HEADWEAR_RE =
  /(?:không\s*(?:thích\s*|muốn\s*|cần\s*)?(?:đội\s*)?(?:nón|mũ|khăn)|đừng\s*đội\s*(?:nón|mũ)|để\s*đầu\s*thoáng|bỏ\s*(?:nón|mũ|khăn))/i;

const INFO_ONLY_RE =
  /(?:chỉ\s*(?:muốn\s*)?(?:hỏi|xem|tìm\s*hiểu|biết|nghe)|không\s*cần\s*(?:gợi\s*ý|đề\s*xuất)\s*(?:đồ|món|sản\s*phẩm)?|đừng\s*(?:gợi\s*ý|đề\s*xuất)\s*(?:đồ|món|sản\s*phẩm)?|chỉ\s*trả\s*lời\s*thông\s*tin|giải\s*thích\s*đơn\s*thuần)/i;

// ================= HELPER UTILITIES =================

export function getVietnameseColorName(hex?: string): string {
  if (!hex) return 'Màu gốc';
  const norm = hex.trim().toLowerCase();
  const exact = VIETNAMESE_COLOR_TABLE.find((c) => c.hex.toLowerCase() === norm);
  if (exact) return exact.name;
  const fallbackMap: Record<string, string> = {
    '#c53030': 'Đỏ Son',
    '#c5222e': 'Đỏ Son',
    '#b91c1c': 'Đỏ Thắm',
    '#2b4162': 'Xanh Lam Chàm',
    '#1e293b': 'Xanh Chàm Đậm',
    '#25334d': 'Xanh Navy',
    '#3a506b': 'Xanh Lam Cổ',
    '#2d4a3e': 'Xanh Rêu',
    '#5c2428': 'Đỏ Rượu',
    '#9e7b3b': 'Vàng Gấm',
    '#b08968': 'Nâu Đất Kinh Bắc',
    '#687358': 'Xanh Ô Liu',
    '#2b2a29': 'Đen Than',
    '#343a40': 'Xám Than',
    '#dfd3be': 'Be Kem',
    '#f8f9fa': 'Trắng Ngà',
    '#121212': 'Đen Tuyền',
  };
  return fallbackMap[norm] || hex;
}

/**
 * Strips geographic/regional phrases containing "nam" so "Áo Bà Ba Nam Bộ", "Việt Nam",
 * "miền Nam", "phương Nam" are NEVER misinterpreted as male gender.
 */
export function stripGeographicNamPhrases(text: string): string {
  return text
    .replace(/việt\s*nam/gi, 'viet_place')
    .replace(/nam\s*bộ/gi, 'south_region')
    .replace(/miền\s*nam/gi, 'south_region')
    .replace(/phương\s*nam/gi, 'south_region')
    .replace(/đông\s*nam/gi, 'se_region')
    .replace(/tây\s*nam/gi, 'sw_region')
    .replace(/nam\s*định/gi, 'province_place')
    .replace(/quảng\s*nam/gi, 'province_place')
    .replace(/hà\s*nam/gi, 'province_place')
    .replace(/an\s*nam/gi, 'hist_place');
}

export function extractExplicitGenderFromText(text: string): Gender | undefined {
  const cleaned = stripGeographicNamPhrases(text.toLowerCase());
  const hasExplicitMale =
    /(?:^|[\s,.;:!?])(?:cho\s*nam|đồ\s*nam|nam\s*giới|phái\s*nam|bạn\s*nam|người\s*mẫu\s*nam|mẫu\s*nam|nam\s*mặc|nam\s*đi|nam\s*diện|con\s*trai|đàn\s*ông|trai\s*mặc|áo\s*(?:dài|ngũ\s*thân|giao\s*lĩnh|viên\s*lĩnh|blazer)\s*nam)(?=$|[\s,.;:!?])/i.test(
      cleaned
    );
  const hasExplicitFemale =
    /(?:^|[\s,.;:!?])(?:cho\s*nữ|đồ\s*nữ|nữ\s*giới|phái\s*nữ|bạn\s*nữ|người\s*mẫu\s*nữ|mẫu\s*nữ|nữ\s*mặc|nữ\s*đi|nữ\s*diện|con\s*gái|phụ\s*nữ|gái\s*mặc|áo\s*(?:dài|ngũ\s*thân|giao\s*lĩnh)\s*nữ)(?=$|[\s,.;:!?])/i.test(
      cleaned
    );

  if (hasExplicitMale && !hasExplicitFemale) return 'nam';
  if (hasExplicitFemale && !hasExplicitMale) return 'nu';
  return undefined;
}

/**
 * Splits a Vietnamese prompt into scoped clauses so negations ("không đeo kính và không mặc áo bà ba",
 * "muốn mặc áo bà ba nhưng không thích xanh ngọc", "áo dài đỏ, quần jeans, không đeo kính")
 * are evaluated strictly inside their own clause.
 */
function splitVietnameseClauses(rawText: string): string[] {
  const normalized = rawText
    .replace(/\r?\n/g, ', ')
    .replace(/([.!?;])/g, ' | ')
    .replace(/,/g, ' | ')
    // Split before contrast / negative conjunctions
    .replace(
      /\s+(?=(?:nhưng|tuy\s*nhiên|còn|ngoại\s*trừ|\btrừ\b|thay\s*vì|chứ\s*không|và\s+(?:không|đừng|bỏ|tránh|chỉ|giữ)))/gi,
      ' | '
    );

  return normalized
    .split('|')
    .map((c) => c.trim())
    .filter(Boolean);
}

function isNegatedSubClause(clause: string): boolean {
  return /^(?:và\s+)?(?:nhưng\s+)?(?:không|đừng|loại\s*bỏ|bỏ|ngoại\s*trừ|trừ|tránh|thay\s*vì|chứ\s*không)\b/i.test(
    clause.trim()
  );
}

function isEntityNegatedInClause(clause: string, entityIndex: number): boolean {
  const before = clause.slice(Math.max(0, entityIndex - 42), entityIndex);
  // If a positive cue occurs AFTER a negation cue in the same window, it overrides the earlier negation
  const lastNegMatch = [...before.matchAll(new RegExp(NEGATION_CUES_RE.source, 'gi'))].pop();
  if (!lastNegMatch) return false;
  const afterNeg = before.slice((lastNegMatch.index ?? 0) + lastNegMatch[0].length);
  if (/\b(?:chỉ\s*muốn|mà\s*muốn|mà\s*thích|nên\s*chọn|đổi\s*sang|chọn)\b/i.test(afterNeg)) {
    return false;
  }
  return true;
}

function pushUnique<T>(arr: T[], value: T) {
  if (!arr.includes(value)) arr.push(value);
}

function pushUniqueColor(arr: ColorConstraint[], color: ColorConstraint) {
  if (!arr.some((c) => c.key === color.key || c.hex.toLowerCase() === color.hex.toLowerCase())) {
    arr.push(color);
  }
}

// ================= PART 8: SHARED VIETNAMESE CONSTRAINT PARSER =================

export function parseVietnameseConstraints(
  rawText: string,
  options?: { fallbackGender?: Gender }
): ParsedUserConstraints {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();

  const result: ParsedUserConstraints = {
    rawText: text,
    explicitGender: extractExplicitGenderFromText(text),
    requiredGarments: [],
    preferredGarments: [],
    excludedGarments: [],
    requiredColors: [],
    excludedColors: [],
    requiredBottoms: [],
    excludedBottoms: [],
    requiredFootwear: [],
    excludedFootwear: [],
    requiredAccessories: [],
    excludedAccessories: [],
    noAccessories: NO_ACCESSORIES_RE.test(lower),
    noHeadwear: NO_HEADWEAR_RE.test(lower),
    keepSlots: [],
    changeOnlySlots: [],
    prefersWalkingComfort:
      /(?:đi\s*bộ\s*(?:nhiều|xa|lâu)|di\s*chuyển\s*nhiều|êm\s*chân|thoải\s*mái\s*đi\s*lại|đỡ\s*đau\s*chân)/i.test(
        lower
      ),
    prefersModest: /(?:kín\s*đáo|đoan\s*trang|thanh\s*tịnh|kín\s*cổ|kín\s*vai|nghiêm\s*trang|lịch\s*sự)/i.test(
      lower
    ),
    wantsAlternative:
      /(?:phương\s*án\s*khác|bộ\s*khác|gợi\s*ý\s*khác|phong\s*cách\s*khác|màu\s*khác|món\s*khác|đổi\s*kiểu|thử\s*bộ\s*khác|không\s*thích\s*món\s*vừa\s*rồi)/i.test(
        lower
      ),
    infoOnly: INFO_ONLY_RE.test(lower),
  };

  if (!result.explicitGender && options?.fallbackGender) {
    // Keep explicitGender undefined when only fallback exists; callers use structured gender separately
  }

  // Occasion detection
  if (/(?:lễ\s*chùa|đi\s*chùa|đền\s*chùa|viếng\s*chùa|dâng\s*hương|tâm\s*linh|lễ\s*phật|đi\s*đền|phủ\s*tây\s*hồ|miếu)/i.test(lower)) {
    result.occasion = 'le_chua';
  } else if (/(?:chụp\s*ảnh|check-?in|studio|vườn\s*hoa|hoa\s*xuân|tết|cố\s*đô|đại\s*nội)/i.test(lower)) {
    result.occasion = 'chup_anh_tet';
  } else if (/(?:đám\s*cưới|tiệc\s*cưới|dự\s*tiệc|dạ\s*tiệc|gặp\s*bạn|hội\s*bạn|quán\s*cà\s*phê|cafe|coffee|party)/i.test(lower)) {
    result.occasion = 'gap_ban_be';
  } else if (/(?:du\s*xuân|dạo\s*phố|phố\s*cổ|phố\s*đi\s*bộ|chợ\s*hoa)/i.test(lower)) {
    result.occasion = 'du_xuan';
  }

  // Style vibe detection (only positive clauses)
  const clauses = splitVietnameseClauses(text);
  for (const clause of clauses) {
    const cLower = clause.toLowerCase();
    const clauseNeg = isNegatedSubClause(cLower);

    if (!clauseNeg) {
      if (/\by2k\b|cyber|phá\s*cách/i.test(cLower)) result.preferredVibe = 'y2k';
      else if (/streetwear|đường\s*phố|cá\s*tính|ngầu|năng\s*động/i.test(cLower)) result.preferredVibe = 'streetwear';
      else if (/tối\s*giản|minimal|nhã\s*nhặn|thanh\s*lịch|kín\s*đáo/i.test(cLower)) result.preferredVibe = 'minimal';
      else if (/nữ\s*tính|feminine|dịu\s*dàng|thơ\s*mộng|bánh\s*bèo/i.test(cLower)) result.preferredVibe = 'feminine';
      else if (/vintage|cổ\s*điển|hoài\s*cổ|truyền\s*thống/i.test(cLower)) result.preferredVibe = 'vintage';
    }

    // Keep / Change-only slot instructions
    if (/giữ\s*nguyên\s*(?:áo|chiếc\s*áo)/i.test(cLower)) pushUnique(result.keepSlots, 'garment');
    if (/giữ\s*nguyên\s*(?:quần|váy)/i.test(cLower)) pushUnique(result.keepSlots, 'bottom');
    if (/giữ\s*nguyên\s*(?:giày|guốc|dép)/i.test(cLower)) pushUnique(result.keepSlots, 'footwear');
    if (/giữ\s*nguyên\s*(?:mũ|nón|khăn)/i.test(cLower)) pushUnique(result.keepSlots, 'headwear');
    if (/giữ\s*nguyên\s*phụ\s*kiện/i.test(cLower)) pushUnique(result.keepSlots, 'accessories');

    if (/(?:chỉ\s*đổi|đổi\s*riêng|đổi\s*lại|thay)\s*màu(?:\s*áo)?|đổi\s*áo\s*sang\s*màu/i.test(cLower)) {
      pushUnique(result.changeOnlySlots, 'color');
      for (const s of ['garment', 'bottom', 'footwear', 'headwear', 'accessories'] as OutfitSlotKey[]) {
        pushUnique(result.keepSlots, s);
      }
    }
    if (/(?:chỉ\s*đổi|chỉ\s*thay|đổi\s*riêng|thay\s*riêng|đổi\s*mỗi)\s*(?:giày|guốc|dép)/i.test(cLower)) {
      pushUnique(result.changeOnlySlots, 'footwear');
      for (const s of ['garment', 'bottom', 'headwear', 'accessories'] as OutfitSlotKey[]) {
        pushUnique(result.keepSlots, s);
      }
    }
    if (/(?:chỉ\s*đổi|chỉ\s*thay|đổi\s*riêng|thay\s*riêng|đổi\s*mỗi)\s*(?:quần|váy)/i.test(cLower)) {
      pushUnique(result.changeOnlySlots, 'bottom');
      for (const s of ['garment', 'footwear', 'headwear', 'accessories'] as OutfitSlotKey[]) {
        pushUnique(result.keepSlots, s);
      }
    }
    if (/(?:chỉ\s*đổi|chỉ\s*thay|đổi\s*riêng|thay\s*riêng|đổi\s*mỗi)\s*(?:mũ|nón|khăn)/i.test(cLower)) {
      pushUnique(result.changeOnlySlots, 'headwear');
      for (const s of ['garment', 'bottom', 'footwear', 'accessories'] as OutfitSlotKey[]) {
        pushUnique(result.keepSlots, s);
      }
    }
    if (/(?:chỉ\s*đổi|chỉ\s*thay|đổi\s*riêng|thay\s*riêng|đổi\s*mỗi)\s*áo\b(?!\s*sang\s*màu)/i.test(cLower)) {
      pushUnique(result.changeOnlySlots, 'garment');
      for (const s of ['bottom', 'footwear', 'headwear', 'accessories'] as OutfitSlotKey[]) {
        pushUnique(result.keepSlots, s);
      }
    }

    // Garment entities in clause
    for (const gSpec of GARMENT_PATTERNS) {
      for (const pat of gSpec.patterns) {
        const m = pat.exec(cLower);
        if (!m) continue;
        const negated = clauseNeg || isEntityNegatedInClause(cLower, m.index);
        if (negated) {
          pushUnique(result.excludedGarments, gSpec.type);
        } else if (/ưu\s*tiên|thích/i.test(cLower) && !/bắt\s*buộc|chỉ\s*muốn|muốn\s*mặc/i.test(cLower)) {
          pushUnique(result.preferredGarments, gSpec.type);
        } else {
          pushUnique(result.requiredGarments, gSpec.type);
        }
        break;
      }
    }

    // Bottom entities in clause
    for (const bSpec of BOTTOM_PATTERNS) {
      for (const pat of bSpec.patterns) {
        const m = pat.exec(cLower);
        if (!m) continue;
        const negated = clauseNeg || isEntityNegatedInClause(cLower, m.index);
        if (negated) {
          pushUnique(result.excludedBottoms, bSpec.tag);
        } else {
          pushUnique(result.requiredBottoms, bSpec.tag);
        }
        break;
      }
    }

    // Footwear entities in clause
    for (const fSpec of FOOTWEAR_PATTERNS) {
      for (const pat of fSpec.patterns) {
        const m = pat.exec(cLower);
        if (!m) continue;
        const negated = clauseNeg || isEntityNegatedInClause(cLower, m.index);
        if (negated) {
          pushUnique(result.excludedFootwear, fSpec.tag);
        } else {
          pushUnique(result.requiredFootwear, fSpec.tag);
        }
        break;
      }
    }

    // Accessory / Headwear entities in clause
    for (const aSpec of ACCESSORY_PATTERNS) {
      for (const pat of aSpec.patterns) {
        const m = pat.exec(cLower);
        if (!m) continue;
        const negated = clauseNeg || isEntityNegatedInClause(cLower, m.index);
        if (negated) {
          pushUnique(result.excludedAccessories, aSpec.tag);
          if (aSpec.tag === 'hat_any') {
            result.noHeadwear = true;
          }
        } else {
          pushUnique(result.requiredAccessories, aSpec.tag);
        }
        break;
      }
    }

    // Color entities in clause (match longest/most-specific aliases first)
    let matchedColorSpan = cLower;
    for (const cSpec of VIETNAMESE_COLOR_TABLE) {
      let foundIndex = -1;
      let matchedAlias = '';
      for (const alias of cSpec.aliases) {
        const re = new RegExp(`(?:^|[\\s,.;:!?/])${alias.replace(/\s+/g, '\\s+')}(?=$|[\\s,.;:!?/])`, 'i');
        const m = re.exec(matchedColorSpan);
        if (m) {
          foundIndex = m.index;
          matchedAlias = m[0];
          break;
        }
      }
      if (foundIndex >= 0) {
        const negated = clauseNeg || isEntityNegatedInClause(cLower, foundIndex);
        const colorObj: ColorConstraint = { key: cSpec.key, name: cSpec.name, hex: cSpec.hex };
        if (negated) {
          pushUniqueColor(result.excludedColors, colorObj);
        } else {
          pushUniqueColor(result.requiredColors, colorObj);
        }
        // Blank out matched phrase so "xanh ngọc" doesn't also trigger generic "xanh"
        matchedColorSpan =
          matchedColorSpan.slice(0, foundIndex) +
          ' '.repeat(matchedAlias.length) +
          matchedColorSpan.slice(foundIndex + matchedAlias.length);
      }
    }
  }

  // Ensure explicit exclusions ALWAYS win over accidental inclusions
  result.requiredGarments = result.requiredGarments.filter((g) => !result.excludedGarments.includes(g));
  result.preferredGarments = result.preferredGarments.filter(
    (g) => !result.excludedGarments.includes(g) && !result.requiredGarments.includes(g)
  );
  result.requiredColors = result.requiredColors.filter(
    (c) => !result.excludedColors.some((ex) => ex.key === c.key || ex.hex.toLowerCase() === c.hex.toLowerCase())
  );
  result.requiredBottoms = result.requiredBottoms.filter((b) => !result.excludedBottoms.includes(b));
  result.requiredFootwear = result.requiredFootwear.filter((f) => !result.excludedFootwear.includes(f));
  result.requiredAccessories = result.requiredAccessories.filter((a) => !result.excludedAccessories.includes(a));

  if (result.noAccessories) {
    result.requiredAccessories = [];
  }

  return result;
}

// ================= PART 2: 20-INTENT CLASSIFIER =================

export function classifyChatIntent(
  question: string,
  outfitContext?: StructuredOutfitContext | null,
  memory?: Partial<ChatMemoryState> | null
): { intent: ChatIntentType; constraints: ParsedUserConstraints } {
  const q = (question || '').trim();
  const lower = q.toLowerCase();
  const constraints = parseVietnameseConstraints(q);

  // 1. Model version / architecture question (MUST precede height/shortness checks!)
  if (
    /(?:model\s*(?:phiên\s*bản\s*)?(?:nào|gì)|chạy\s*model|dùng\s*model|phiên\s*bản\s*(?:ai|model|gemini|nào)|mô\s*hình\s*(?:ai|ngôn\s*ngữ|gemini)\s*(?:phiên\s*bản\s*)?(?:nào|gì)|đang\s*(?:dùng|chạy)\s*gemini\s*(?:mấy|nào|gì))/i.test(
      lower
    )
  ) {
    return { intent: 'model_version', constraints };
  }

  // 2. Assistant identity
  if (
    /^(?:bạn\s*là\s*ai|bạn\s*tên\s*(?:là\s*)?gì|mình\s*đang\s*nói\s*chuyện\s*với\s*ai|trợ\s*lý\s*này\s*là\s*gì|bạn\s*làm\s*được\s*gì|giới\s*thiệu\s*(?:về\s*)?(?:bạn|ứng\s*dụng|tradai))/i.test(
      lower
    ) ||
    /(?:bạn\s*là\s*ai\??$)/i.test(lower)
  ) {
    return { intent: 'assistant_identity', constraints };
  }

  // 3. Greeting (short pure greetings)
  if (
    /^(?:xin\s*chào|chào(?:\s*bạn|\s*ad|\s*bot|\s*shop|\s*trợ\s*lý)?|hello|hi|hey|alo|chào\s*buổi\s*(?:sáng|chiều|tối))[\s!.,?]*$/i.test(
      lower
    )
  ) {
    return { intent: 'greeting', constraints };
  }

  // 4. Current outfit query ("Tôi đang mặc gì?", "Tôi đang mặc những món gì/nào trên Studio?")
  if (
    /(?:tôi|mình|nhân\s*vật|người\s*mẫu)\s*đang\s*(?:mặc|diện|đeo|mang)\s*(?:gì|những\s*(?:món|gì|đồ)\s*(?:nào|gì)?|món\s*(?:nào|gì)|bộ\s*(?:nào|gì)|trang\s*phục\s*(?:gì|nào))|liệt\s*kê\s*(?:bản\s*phối|trang\s*phục|những\s*món)\s*(?:hiện\s*tại|đang\s*mặc)|bộ\s*(?:đồ|này)\s*gồm\s*những\s*gì/i.test(
      lower
    )
  ) {
    return { intent: 'current_outfit_query', constraints };
  }

  // 5. Sources / references request
  if (
    /(?:nguồn\s*tham\s*khảo|trích\s*dẫn|tài\s*liệu\s*(?:gốc|tham\s*khảo|kiểm\s*chứng)|căn\s*cứ\s*(?:từ\s*)?đâu|nguồn\s*(?:ở\s*đâu|nào))/i.test(
      lower
    )
  ) {
    return { intent: 'sources_request', constraints };
  }

  // 6. Pure rejection of item / category ("Tôi không thích đội nón", "Tôi không thích món vừa rồi")
  const hasExplicitPositiveItem =
    constraints.requiredGarments.length > 0 ||
    constraints.requiredBottoms.length > 0 ||
    constraints.requiredFootwear.length > 0 ||
    constraints.requiredAccessories.length > 0 ||
    constraints.requiredColors.length > 0;

  if (
    (/(?:không\s*thích\s*(?:món|cái|bộ)\s*(?:vừa\s*(?:rồi|gợi\s*ý)|đó|này)|bỏ\s*món\s*(?:vừa\s*(?:rồi|gợi\s*ý)|đó)|đừng\s*gợi\s*ý\s*(?:món\s*đó|nữa))/i.test(
      lower
    ) ||
      ((constraints.excludedAccessories.length > 0 ||
        constraints.excludedGarments.length > 0 ||
        constraints.excludedFootwear.length > 0 ||
        constraints.excludedBottoms.length > 0 ||
        constraints.noHeadwear ||
        constraints.noAccessories) &&
        !hasExplicitPositiveItem &&
        !/(?:hay|hoặc|so\s*sánh)/i.test(lower))) &&
    !/(?:giữ\s*nguyên|chỉ\s*đổi|đổi\s*sang)/i.test(lower)
  ) {
    return { intent: 'reject_item', constraints };
  }

  // 7. Follow-up questions referencing previous turn / memory
  if (
    /^(?:thế\s*còn|vậy\s*còn|còn\s*màu|vì\s*sao\s*(?:bạn\s*)?(?:lại\s*)?chọn|tại\s*sao\s*(?:lại\s*)?(?:chọn|gợi\s*ý)|cho\s*(?:tôi|mình)\s*thử\s*phương\s*án\s*(?:thứ\s*(?:hai|2|nhất|1)|kia|còn\s*lại)|phương\s*án\s*(?:thứ\s*(?:hai|2)|kia)|thử\s*cái\s*(?:thứ\s*hai|kia)|đổi\s*sang\s*phong\s*cách\s*khác)/i.test(
      lower
    )
  ) {
    return { intent: 'follow_up', constraints };
  }

  // 8. Single-item modification ("Tôi muốn đổi áo sang màu xanh chàm", "Giữ nguyên áo, chỉ đổi sang giày")
  if (
    constraints.changeOnlySlots.length > 0 ||
    constraints.keepSlots.length > 0 ||
    /(?:đổi|thay)\s*(?:sang\s*)?(?:áo|quần|váy|giày|guốc|mũ|nón|khăn|màu)/i.test(
      lower
    )
  ) {
    return { intent: 'modify_single_item', constraints };
  }

  // 9. Hair advice ("Nam mặc áo ngũ thân nên để tóc kiểu gì?", "tóc ngắn hợp áo dài không?")
  // MUST come BEFORE headwear_advice and body_shape_advice so "tóc ngắn" NEVER triggers height or khăn vấn!
  if (/(?:kiểu\s*tóc|để\s*tóc|tóc\s*ngắn|tóc\s*dài|búi\s*tóc|tết\s*tóc|xõa\s*tóc|uốn\s*tóc|cắt\s*tóc|mái\s*tóc|tạo\s*kiểu\s*tóc)/i.test(lower)) {
    return { intent: 'hair_advice', constraints };
  }

  // 10. Comparison ("Áo này phối với nón lá hay khăn vấn hợp hơn?", "Nên đội nón lá hay khăn vấn?", "So sánh A và B")
  if (
    /(?:\bhay\b.*\bhợp\s*hơn|\bhay\b.*\bđẹp\s*hơn|\bhay\b.*\bnên\s*chọn|so\s*sánh|nên\s*(?:chọn|đội|mặc|mang|đi|dùng|phối)\s*.+\s+\bhay\b\s+|khác\s*(?:nhau|gì)\s*giữa)/i.test(
      lower
    )
  ) {
    return { intent: 'compare_items', constraints };
  }

  // 11. History knowledge ("Hãy giải thích nguồn gốc áo Nhật Bình", "Lịch sử áo ngũ thân")
  if (
    /(?:lịch\s*sử|nguồn\s*gốc|ra\s*đời|triều\s*(?:đại|nguyễn|lê|lý|trần)|thời\s*kỳ|từ\s*bao\s*giờ|xuất\s*xứ|câu\s*chuyện\s*(?:của|về)|giải\s*thích\s*(?:về\s*)?(?:nguồn\s*gốc|lịch\s*sử))/i.test(
      lower
    )
  ) {
    return { intent: 'history_knowledge', constraints };
  }

  // 12. Cultural knowledge & etiquette ("Món này đi chùa có cần lưu ý gì không?", "ý nghĩa 5 khuy", "kiêng kỵ")
  if (
    /(?:quy\s*tắc\s*văn\s*hóa|lưu\s*ý\s*(?:gì|văn\s*hóa)|kiêng\s*kỵ|ý\s*nghĩa|đặc\s*điểm\s*nhận\s*diện|cách\s*phân\s*biệt|văn\s*hóa\s*(?:của|về)|đi\s*(?:lễ\s*)?(?:chùa|đền)\s*(?:có\s*cần\s*lưu\s*ý|cần\s*chú\s*ý|nên\s*tránh))/i.test(
      lower
    )
  ) {
    return { intent: 'culture_knowledge', constraints };
  }

  // 13. Outfit evaluation ("Bộ này có đẹp không?", "Chấm điểm bản phối", "Đánh giá set này")
  if (
    /(?:đánh\s*giá|chấm\s*điểm|nhận\s*xét\s*(?:bộ|bản\s*phối|set)|bộ\s*(?:này|hiện\s*tại)\s*(?:có\s*)?(?:đẹp|ổn|hợp|được)\s*không|phối\s*như\s*(?:vậy|thế\s*này)\s*ổn\s*không)/i.test(
      lower
    )
  ) {
    return { intent: 'evaluate_outfit', constraints };
  }

  // 14. Body shape advice (STRICT phrases — NEVER triggers on "ngắn gọn", "tóc ngắn", "tay ngắn", "váy ngắn"!)
  const sanitizedForHeight = lower
    .replace(/ngắn\s*gọn/g, '')
    .replace(/tóc\s*ngắn/g, '')
    .replace(/tay\s*ngắn/g, '')
    .replace(/áo\s*ngắn/g, '')
    .replace(/váy\s*ngắn/g, '')
    .replace(/quần\s*ngắn/g, '');
  if (
    /(?:chiều\s*cao|người\s*thấp|dáng\s*thấp|hơi\s*thấp|\blùn\b|nấm\s*lùn|khiêm\s*tốn\s*chiều\s*cao|hack\s*dáng|kéo\s*chân|1m4|1m5|chân\s*ngắn|người\s*(?:béo|mập|gầy|ốm|đậm|mảnh|tròn)|vóc\s*dáng|dáng\s*(?:người|đầy\s*đặn|mảnh\s*mai|quả\s*lê|tròn)|thừa\s*cân|plus\s*size|mũm\s*mĩm|vai\s*to|bụng\s*to|nhỏ\s*con|khẳng\s*khiu)/i.test(
      sanitizedForHeight
    )
  ) {
    return { intent: 'body_shape_advice', constraints };
  }

  // 15. Footwear advice
  if (/(?:giày|guốc|sneaker|loafer|boots?|mary\s*jane|dép|đi\s*chân|êm\s*chân|đi\s*bộ\s*nhiều)/i.test(lower)) {
    return { intent: 'footwear_advice', constraints };
  }

  // 16. Headwear advice
  if (/(?:khăn\s*vấn|nón\s*lá|nón\s*quai\s*thao|đội\s*nón|đội\s*mũ|phụ\s*kiện\s*đầu)/i.test(lower)) {
    return { intent: 'headwear_advice', constraints };
  }

  // 17. Color advice (NEVER triggers merely from the word "hợp"!)
  if (
    /(?:màu\s*sắc|phối\s*màu|bảng\s*màu|chọn\s*màu|màu\s*(?:gì|nào)|tông\s*màu|mệnh\s*(?:kim|mộc|thủy|hỏa|thổ)|phong\s*thủy\s*màu)/i.test(
      lower
    ) ||
    (constraints.requiredColors.length > 0 && /màu/i.test(lower))
  ) {
    return { intent: 'color_advice', constraints };
  }

  // 18. Styling request
  if (
    /(?:phối\s*đồ|gợi\s*ý\s*(?:bộ|đồ|trang\s*phục|set|phối)|mặc\s*(?:gì|áo\s*gì|sao)|diện\s*gì|outfit|đi\s*(?:chơi|tiệc|cưới|chùa|du\s*xuân|phố|chụp\s*ảnh)|y2k|streetwear|remix|vintage|minimal)/i.test(
      lower
    ) ||
    hasExplicitPositiveItem
  ) {
    return { intent: 'styling_request', constraints };
  }

  // 19. Small talk
  if (
    /^(?:cảm\s*ơn|thanks?|thank\s*you|ok(?:ie|ay)?|được\s*(?:rồi|nhé)?|tuyệt(?:\s*vời)?|hay\s*quá|đẹp\s*quá|rõ\s*rồi|hiểu\s*rồi|ừ|vâng|dạ)[\s!.,?]*$/i.test(
      lower
    )
  ) {
    return { intent: 'small_talk', constraints };
  }

  // 20. Out of scope detection (explicitly unrelated topics)
  if (
    /(?:chứng\s*khoán|bitcoin|crypto|bóng\s*đá|tỷ\s*số|code\s*python|javascript|toán\s*học|giải\s*phương\s*trình|nấu\s*ăn|công\s*thức\s*nấu|thời\s*tiết\s*ngày\s*mai|giá\s*vàng|bất\s*động\s*sản|chính\s*trị)/i.test(
      lower
    )
  ) {
    return { intent: 'out_of_scope', constraints };
  }

  // If referencing an outfit/heritage topic vaguely or short follow-up with memory
  if (memory?.recentTurns && memory.recentTurns.length > 0 && lower.length <= 45) {
    return { intent: 'follow_up', constraints };
  }

  // Check if it mentions any garment/clothing keyword at all; otherwise treat as out_of_scope / clarify
  if (/(?:áo|quần|váy|việt\s*phục|cổ\s*phục|trang\s*phục|lụa|gấm|phụ\s*kiện|túi|quạt|kính|vòng)/i.test(lower)) {
    return { intent: 'styling_request', constraints };
  }

  return { intent: 'out_of_scope', constraints };
}

/**
 * Intents that SHOULD be handled locally with 0 Gemini API calls (Part 12: save quota).
 */
export function isLocalFirstIntent(
  intent: ChatIntentType,
  constraints: ParsedUserConstraints
): boolean {
  if (
    intent === 'greeting' ||
    intent === 'assistant_identity' ||
    intent === 'model_version' ||
    intent === 'current_outfit_query' ||
    intent === 'sources_request' ||
    intent === 'reject_item' ||
    intent === 'small_talk' ||
    intent === 'out_of_scope'
  ) {
    return true;
  }
  if (intent === 'modify_single_item' && (constraints.changeOnlySlots.length > 0 || constraints.requiredColors.length > 0)) {
    return true;
  }
  return false;
}

/**
 * Intents that are ALLOWED to render the 1-click "Mặc thử món này" button (Part 5).
 */
export function intentAllowsTryOn(intent: ChatIntentType, constraints: ParsedUserConstraints): boolean {
  if (constraints.infoOnly) return false;
  return (
    intent === 'styling_request' ||
    intent === 'modify_single_item' ||
    intent === 'footwear_advice' ||
    intent === 'headwear_advice' ||
    intent === 'compare_items' ||
    intent === 'body_shape_advice' ||
    intent === 'color_advice' ||
    intent === 'follow_up'
  );
}

// ================= ITEM & HANDBOOK MATCHING HELPERS =================

function findMentionedGarmentType(text: string): GarmentType | undefined {
  const lower = text.toLowerCase();
  for (const spec of GARMENT_PATTERNS) {
    if (spec.patterns.some((p) => p.test(lower))) {
      return spec.type;
    }
  }
  return undefined;
}

function isItemRejected(item: FashionItem, memory?: Partial<ChatMemoryState> | null): boolean {
  if (!memory) return false;
  if (memory.rejectedItemIds?.includes(item.id)) return true;
  if (item.garmentType && memory.rejectedGarmentTypes?.includes(item.garmentType)) return true;
  if (memory.rejectedCategories?.includes(item.category)) return true;
  if (
    item.category === 'headwear' &&
    memory.rejectedCategories?.some((c) => c === 'headwear' || c === 'hat_any')
  ) {
    return true;
  }
  if (
    (item.id === 'acc_kinhram_y2k' || item.id === 'acc_futuristic_cyber_shades') &&
    memory.rejectedCategories?.includes('glasses')
  ) {
    return true;
  }
  if (
    (item.id === 'footwear_guoc_01' || item.id === 'footwear_guoc_son_mai') &&
    memory.rejectedCategories?.includes('guoc')
  ) {
    return true;
  }
  return false;
}

export function validateSuggestedItemForChat(params: {
  itemId?: string | null;
  intent: ChatIntentType;
  constraints: ParsedUserConstraints;
  outfitContext?: StructuredOutfitContext | null;
  memory?: Partial<ChatMemoryState> | null;
  allItems: FashionItem[];
  culturalRules: CulturalRule[];
}): FashionItem | null {
  const { itemId, intent, constraints, outfitContext, memory, allItems, culturalRules } = params;
  if (!itemId || !intentAllowsTryOn(intent, constraints)) return null;

  const item = allItems.find((it) => it.id === itemId);
  if (!item) return null;

  const gender: Gender = outfitContext?.gender || 'nu';
  if (!isItemGenderCompatible(item, gender)) return null;
  if (isItemRejected(item, memory)) return null;

  // Check current-turn constraints too
  if (item.garmentType && constraints.excludedGarments.includes(item.garmentType)) return null;
  if (item.category === 'headwear' && (constraints.noHeadwear || constraints.noAccessories)) return null;
  if (item.category === 'accessory' && constraints.noAccessories) return null;
  if (
    (item.id === 'acc_kinhram_y2k' || item.id === 'acc_futuristic_cyber_shades') &&
    constraints.excludedAccessories.includes('glasses')
  ) {
    return null;
  }
  if (
    (item.id === 'footwear_guoc_01' || item.id === 'footwear_guoc_son_mai') &&
    constraints.excludedFootwear.includes('guoc')
  ) {
    return null;
  }

  const activeGarment = outfitContext?.garment?.id
    ? allItems.find((it) => it.id === outfitContext.garment!.id)
    : undefined;
  const compliant = filterRuleCompliantSuggestedIds([item.id], {
    occasion: outfitContext?.occasion || 'du_xuan',
    garment: activeGarment,
    gender,
    allItems,
    extraRules: culturalRules,
  });
  return compliant.length > 0 ? item : null;
}

// ================= UNIFIED HYBRID LOCAL STYLIST ENGINE =================

export interface HybridLocalChatOptions {
  question: string;
  outfitContext?: StructuredOutfitContext | null;
  memory?: Partial<ChatMemoryState> | null;
  allItems: FashionItem[];
  culturalRules: CulturalRule[];
  runtimeStatus?: {
    geminiAvailable: boolean;
    activeModel?: string | null;
    cooldownRemainingSec?: number;
    fallbackReason?: string | null;
  };
}

export function handleLocalHybridChat(opts: HybridLocalChatOptions): QuickStylistAnswer {
  const { question, outfitContext, memory, allItems, culturalRules, runtimeStatus } = opts;
  const { intent, constraints } = classifyChatIntent(question, outfitContext, memory);
  const gender: 'nam' | 'nu' = constraints.explicitGender === 'nam'
    ? 'nam'
    : constraints.explicitGender === 'nu'
    ? 'nu'
    : outfitContext?.gender || 'nu';
  const occasion: OccasionType = constraints.occasion || outfitContext?.occasion || 'du_xuan';
  const activeGarment = outfitContext?.garment?.id
    ? allItems.find((it) => it.id === outfitContext.garment!.id)
    : undefined;
  const activeColorName =
    outfitContext?.colorName || getVietnameseColorName(outfitContext?.colorHex || activeGarment?.colorHex);

  const noTryOn = (
    answer: string,
    source: AiResponseSource,
    updatedMemory?: Partial<ChatMemoryState>
  ): QuickStylistAnswer => ({
    answer,
    suggestedItemId: null,
    suggestedItemName: null,
    suggestedItems: [],
    shouldShowTryOn: false,
    intent,
    source,
    modelUsed: null,
    updatedMemory,
  });

  // --- 1. Greeting ---
  if (intent === 'greeting') {
    const activeSummary = outfitContext?.garment?.name
      ? ` Mình thấy bạn đang phối ${outfitContext.garment.name}${activeColorName ? ` (${activeColorName})` : ''}, cần mình góp ý thêm phần nào không?`
      : ' Bạn muốn hỏi về cách phối Việt phục, màu sắc, phụ kiện hay tìm hiểu nguồn gốc trang phục nào?';
    return noTryOn(`Chào bạn! Mình là Trợ lý TradAI chuyên về Việt phục và phối đồ giao thoa.${activeSummary}`, 'local_context');
  }

  // --- 2. Assistant Identity ---
  if (intent === 'assistant_identity') {
    return noTryOn(
      'Mình là Trợ lý TradAI — cố vấn phối đồ và tra cứu kiến thức Việt phục tích hợp trong ứng dụng TradAI Stylist. Mình có thể đọc bản phối hiện tại của bạn trong Studio, giải đáp nguồn gốc trang phục có trích nguồn và gợi ý cách phối hợp hoàn cảnh.',
      'local_context'
    );
  }

  // --- 3. Model Version (Truthful runtime metadata) ---
  if (intent === 'model_version') {
    if (runtimeStatus?.geminiAvailable && runtimeStatus.activeModel) {
      return noTryOn(
        `Hiện tại Trợ lý TradAI hoạt động theo cơ chế kết hợp: câu hỏi nhanh và dữ liệu tủ đồ được xử lý nội bộ, còn các câu tư vấn chuyên sâu đang sử dụng model ${runtimeStatus.activeModel} trên Gemini API.`,
        'local_context'
      );
    }
    const reasonNote =
      runtimeStatus?.cooldownRemainingSec && runtimeStatus.cooldownRemainingSec > 0
        ? ` (Gemini API đang tạm nghỉ hồi hạn mức còn khoảng ${runtimeStatus.cooldownRemainingSec} giây)`
        : '';
    return noTryOn(
      `Hiện tại Trợ lý TradAI đang vận hành bằng bộ xử lý nội bộ kết hợp Cẩm nang Việt phục và hệ quy tắc phối đồ của ứng dụng${reasonNote}, không sử dụng model đám mây trả phí.`,
      'local_context'
    );
  }

  // --- 4. Current Outfit Query (Reads real Studio state directly) ---
  if (intent === 'current_outfit_query') {
    if (!outfitContext || outfitContext.equippedItems.length === 0) {
      return noTryOn(
        'Hiện tại trên Studio bạn chưa chọn món trang phục nào. Bạn có thể chọn áo, quần/váy và giày trong tủ đồ bên cạnh để mình hỗ trợ nhận xét nhé.',
        'local_context'
      );
    }

    const parts: string[] = [];
    if (outfitContext.garment) {
      const defLabel = outfitContext.garment.isDefault ? ' (mặc định ban đầu)' : '';
      parts.push(`Áo: ${outfitContext.garment.name} — màu ${activeColorName}${defLabel}`);
    }
    if (outfitContext.bottom) {
      const defLabel = outfitContext.bottom.isDefault ? ' (mặc định ban đầu)' : '';
      parts.push(`Quần/Váy: ${outfitContext.bottom.name}${defLabel}`);
    }
    if (outfitContext.footwear) {
      const defLabel = outfitContext.footwear.isDefault ? ' (mặc định ban đầu)' : '';
      parts.push(`Giày/Dép: ${outfitContext.footwear.name}${defLabel}`);
    }
    if (outfitContext.headwear) {
      parts.push(`Mũ/Khăn: ${outfitContext.headwear.name}`);
    }
    if (outfitContext.accessories.length > 0) {
      parts.push(`Phụ kiện: ${outfitContext.accessories.map((a) => a.name).join(', ')}`);
    }

    const genderLabel = outfitContext.gender === 'nam' ? 'Nam' : 'Nữ';
    const occLabel = OCCASION_LABELS_VI_MAP[outfitContext.occasion] || outfitContext.occasion;
    const missingNote =
      outfitContext.missingParts.length > 0
        ? ` Hiện còn thiếu: ${outfitContext.missingParts.join(', ')}.`
        : '';
    const customNote = !outfitContext.isUserCustomized
      ? ' (Đây là bản phối khởi đầu mặc định trên người mẫu, bạn chưa tự thay đổi món nào.)'
      : '';

    return noTryOn(
      `Bản phối hiện tại (${genderLabel} • ${occLabel}): ${parts.join('; ')}.${missingNote}${customNote}`,
      'local_context'
    );
  }

  // --- 5. Sources Request ---
  if (intent === 'sources_request') {
    const mentionedType = findMentionedGarmentType(question);
    const entry = mentionedType
      ? getHandbookEntryByGarmentType(mentionedType)
      : outfitContext?.garment?.id
      ? getHandbookEntry(outfitContext.garment.id)
      : undefined;

    if (entry && entry.sources.length > 0) {
      const srcList = entry.sources
        .slice(0, 3)
        .map((s) => `[${s.index}] ${s.title} (${s.authorOrOrg}${s.year ? `, ${s.year}` : ''})`)
        .join('; ');
      return noTryOn(
        `Thông tin về ${entry.itemName} trong Cẩm nang Việt phục TradAI được đối chiếu từ các nguồn đã chuẩn hóa: ${srcList}. Bạn có thể bấm biểu tượng quyển sách ở từng món đồ để mở đầy đủ liên kết gốc.`,
        'knowledge_base'
      );
    }
    return noTryOn(
      'Kho Cẩm nang Việt phục của TradAI tổng hợp từ nguồn bảo tàng, trung tâm bảo tồn di tích và ấn phẩm nghiên cứu đã được kiểm chứng. Bạn có thể bấm vào biểu tượng quyển sách trên từng món đồ để xem đầy đủ trích dẫn và đường dẫn gốc.',
      'knowledge_base'
    );
  }

  // --- 6. History & Culture Knowledge (Strictly verified handbook, NO try-on button) ---
  if (intent === 'history_knowledge' || intent === 'culture_knowledge') {
    const mentionedType = findMentionedGarmentType(question);
    const entry = mentionedType
      ? getHandbookEntryByGarmentType(mentionedType)
      : outfitContext?.garment?.id
      ? getHandbookEntry(outfitContext.garment.id)
      : undefined;

    // Specific temple etiquette question
    if (
      intent === 'culture_knowledge' &&
      (constraints.occasion === 'le_chua' || /chùa|đền|dâng\s*hương|nội\s*điện/i.test(question))
    ) {
      const activeName = outfitContext?.garment?.name || 'trang phục hiện tại';
      const warningText =
        outfitContext?.culturalWarnings && outfitContext.culturalWarnings.length > 0
          ? ` Lưu ý ngay trên bộ của bạn: ${outfitContext.culturalWarnings[0]}`
          : '';
      return noTryOn(
        `Khi diện ${activeName} đi lễ đền chùa, cần giữ trang phục kín cổ, kín vai, dài qua gối, cài khuy chỉnh tề và tháo kính râm khi vào nội điện.${warningText}`,
        'knowledge_base'
      );
    }

    if (entry) {
      const parts: string[] = [];
      if (intent === 'history_knowledge' && entry.originAndHistory) {
        parts.push(entry.originAndHistory);
      } else if (entry.culturalSignificance) {
        parts.push(entry.culturalSignificance);
      } else {
        parts.push(entry.shortIntro);
      }
      if (entry.identifyingFeatures.length > 0) {
        parts.push(`Đặc điểm nhận diện: ${entry.identifyingFeatures.slice(0, 2).join('; ')}.`);
      }
      if (entry.sources.length > 0) {
        parts.push(
          `Nguồn tham khảo: ${entry.sources
            .slice(0, 2)
            .map((s) => `${s.title} (${s.authorOrOrg})`)
            .join('; ')}.`
        );
      }
      return noTryOn(parts.join(' '), 'knowledge_base');
    }

    if (mentionedType) {
      return noTryOn(formatStaticHandbookStory(mentionedType), 'knowledge_base');
    }

    return noTryOn(
      'Bạn muốn tìm hiểu nguồn gốc hoặc quy tắc văn hóa của dòng áo nào (ví dụ Áo Nhật Bình, Áo Ngũ Thân, Áo Giao Lĩnh, Áo Tứ Thân hay Áo Bà Ba)? Mình sẽ tra cứu trực tiếp từ Cẩm nang đã xác minh.',
      'knowledge_base'
    );
  }

  // --- 7. Reject Item / Category (Part 4 & Part 14 Test #6, #25) ---
  if (intent === 'reject_item') {
    const newRejectedIds = [...(memory?.rejectedItemIds || [])];
    const newRejectedCats = [...(memory?.rejectedCategories || [])];
    const newRejectedGarments = [...(memory?.rejectedGarmentTypes || [])];
    const newRejectedColors = [...(memory?.rejectedColors || [])];
    const notedLabels: string[] = [];

    if (/vừa\s*(?:rồi|gợi\s*ý)|món\s*đó|cái\s*đó/i.test(question) && memory?.lastSuggestedItems?.length) {
      const last = memory.lastSuggestedItems[0];
      pushUnique(newRejectedIds, last.id);
      notedLabels.push(last.name);
    }
    if (constraints.noHeadwear || constraints.excludedAccessories.includes('hat_any')) {
      pushUnique(newRejectedCats, 'headwear');
      pushUnique(newRejectedCats, 'hat_any');
      notedLabels.push('mũ/nón');
    }
    if (constraints.excludedAccessories.includes('non_la')) {
      pushUnique(newRejectedIds, 'headwear_nonla_01');
      notedLabels.push('Nón Lá');
    }
    if (constraints.excludedAccessories.includes('non_quai_thao')) {
      pushUnique(newRejectedIds, 'headwear_nonquaithao_01');
      notedLabels.push('Nón Quai Thao');
    }
    if (constraints.excludedAccessories.includes('khan_van')) {
      pushUnique(newRejectedIds, 'headwear_khanvan_01');
      notedLabels.push('Khăn Vấn');
    }
    if (constraints.excludedAccessories.includes('glasses')) {
      pushUnique(newRejectedCats, 'glasses');
      pushUnique(newRejectedIds, 'acc_kinhram_y2k');
      pushUnique(newRejectedIds, 'acc_futuristic_cyber_shades');
      notedLabels.push('kính râm');
    }
    if (constraints.noAccessories) {
      pushUnique(newRejectedCats, 'accessory');
      pushUnique(newRejectedCats, 'headwear');
      notedLabels.push('phụ kiện');
    }
    for (const g of constraints.excludedGarments) {
      pushUnique(newRejectedGarments, g);
      notedLabels.push(GARMENT_TYPE_LABELS_VI[g]);
    }
    for (const f of constraints.excludedFootwear) {
      pushUnique(newRejectedCats, f);
      notedLabels.push(f === 'guoc' ? 'guốc mộc' : f);
    }
    for (const c of constraints.excludedColors) {
      pushUnique(newRejectedColors, c.hex.toLowerCase());
      notedLabels.push(`màu ${c.name}`);
    }

    const updatedMemoryPatch: Partial<ChatMemoryState> = {
      rejectedItemIds: newRejectedIds,
      rejectedCategories: newRejectedCats,
      rejectedGarmentTypes: newRejectedGarments,
      rejectedColors: newRejectedColors,
    };

    const labelStr = notedLabels.length > 0 ? notedLabels.join(', ') : 'món vừa rồi';
    const wantsAlternativeNow =
      constraints.wantsAlternative || /(?:đổi\s*món\s*khác|gợi\s*ý\s*món\s*khác|chọn\s*món\s*khác)/i.test(question);

    if (wantsAlternativeNow && !constraints.noAccessories) {
      const nextMemory: Partial<ChatMemoryState> = {
        ...memory,
        ...updatedMemoryPatch,
      };
      const lastCat = memory?.lastSuggestedItems?.[0]?.category || 'accessory';
      const targetCategories =
        lastCat === 'headwear' || constraints.noHeadwear
          ? ['accessory']
          : [lastCat, 'accessory'];
      const altCandidate = allItems.find(
        (it) =>
          targetCategories.includes(it.category) &&
          !newRejectedIds.includes(it.id) &&
          !(constraints.noHeadwear && it.category === 'headwear') &&
          isItemGenderCompatible(it, gender) &&
          Boolean(
            validateSuggestedItemForChat({
              itemId: it.id,
              intent: 'styling_request',
              constraints,
              outfitContext,
              memory: nextMemory,
              allItems,
              culturalRules,
            })
          )
      );

      if (altCandidate) {
        return {
          answer: `Đã ghi nhận bỏ qua ${labelStr}. Thay vào đó bạn có thể thử ${altCandidate.name} — gọn gàng, hợp giới tính và không xung đột với bản phối hiện tại.`,
          suggestedItemId: altCandidate.id,
          suggestedItemName: altCandidate.name,
          suggestedItems: [{ id: altCandidate.id, name: altCandidate.name, category: altCandidate.category }],
          shouldShowTryOn: !constraints.infoOnly,
          intent,
          source: 'rule_engine',
          modelUsed: null,
          updatedMemory: {
            ...updatedMemoryPatch,
            lastSuggestedItems: [
              { id: altCandidate.id, name: altCandidate.name, category: altCandidate.category },
            ],
          },
        };
      }
    }

    return noTryOn(
      `Đã ghi nhận! Mình sẽ bỏ qua ${labelStr} trong các gợi ý tiếp theo cho bạn. Bạn có thể giữ tổng thể gọn thoáng hoặc cho mình biết món khác bạn muốn thử nhé.`,
      'local_context',
      updatedMemoryPatch
    );
  }

  // --- 8. Hair Advice (NEVER returns Khăn Vấn or height!) ---
  if (intent === 'hair_advice') {
    const garmentType = findMentionedGarmentType(question) || activeGarment?.garmentType;
    const isShortHair = /tóc\s*ngắn/i.test(question);

    if (gender === 'nam') {
      if (garmentType === 'ngu_than' || garmentType === 'ao_dai' || garmentType === 'vien_linh') {
        return noTryOn(
          `Với nam mặc ${GARMENT_TYPE_LABELS_VI[garmentType]}, kiểu tóc gọn gàng lộ cổ áo là đẹp nhất: side-part 7/3, slick-back tự nhiên hoặc tóc cắt ngắn gọn hai bên mai. Tránh để tóc dài rủ che phần cổ đứng lập lĩnh để giữ phong thái đĩnh đạc.`,
          'rule_engine'
        );
      }
      return noTryOn(
        'Với trang phục nam truyền thống hoặc giao thoa, bạn nên chọn kiểu tóc rẽ ngôi tự nhiên (7/3 hoặc 6/4), vuốt gọn phần trán hoặc cắt ngắn gọn gàng hai bên để gương mặt sáng và cân đối với phom cổ áo.',
        'rule_engine'
      );
    }

    if (isShortHair) {
      return noTryOn(
        `Tóc ngắn mặc ${garmentType ? GARMENT_TYPE_LABELS_VI[garmentType] : 'Việt phục'} vẫn rất thanh thoát: bạn có thể uốn cụp nhẹ ôm hàm, rẽ ngôi lệch kẹp gọn một bên tai hoặc đánh phồng chân tóc tự nhiên để cổ áo không bị che mất.`,
        'rule_engine'
      );
    }
    if (garmentType === 'nhat_binh' || garmentType === 'ngu_than') {
      return noTryOn(
        `Với ${GARMENT_TYPE_LABELS_VI[garmentType]}, kiểu búi thấp sau gáy gọn gàng hoặc tết nửa đầu vén gọn hai bên sẽ tôn trọn phần cổ áo trang trọng. Nếu thích tự nhiên hơn khi dạo phố, có thể uốn sóng lơi vén một bên vai.`,
        'rule_engine'
      );
    }
    return noTryOn(
      'Bạn có thể chọn búi thấp thanh nhã nếu cần vẻ trang trọng, hoặc xõa thẳng tự nhiên / tết nửa đầu khi chụp ảnh ngoài trời. Quan trọng nhất là giữ phần cổ áo thoáng để phom dáng Việt phục nổi bật rõ nét.',
      'rule_engine'
    );
  }

  // --- 9. Compare Items (Part 6 & Test #5) ---
  if (intent === 'compare_items') {
    const qLower = question.toLowerCase();
    const mentionsNonLa = /nón\s*lá/i.test(qLower);
    const mentionsKhanVan = /khăn\s*vấn|khăn\s*đóng/i.test(qLower);
    const mentionsQuaiThao = /quai\s*thao/i.test(qLower);

    if (mentionsNonLa && mentionsKhanVan) {
      const gType = activeGarment?.garmentType || 'ao_dai';
      const gName = activeGarment?.name || 'chiếc áo hiện tại';
      const nonLa = allItems.find((i) => i.id === 'headwear_nonla_01');
      const khanVan = allItems.find((i) => i.id === 'headwear_khanvan_01');

      if (gender === 'nam') {
        const validKhan = validateSuggestedItemForChat({
          itemId: 'headwear_khanvan_01',
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        return {
          answer: `Với người mẫu nam mặc ${gName}, mình nghiêng hẳn về Khăn Vấn để giữ diện mạo đĩnh đạc và chuẩn phom cổ phục nam (tủ đồ nam hiện không ghép Nón Lá). Nếu bạn muốn gọn nhẹ khi dạo phố, để đầu thoáng cũng rất lịch thiệp.`,
          suggestedItemId: validKhan?.id || null,
          suggestedItemName: validKhan?.name || null,
          suggestedItems: validKhan ? [{ id: validKhan.id, name: validKhan.name, category: validKhan.category }] : [],
          shouldShowTryOn: Boolean(validKhan),
          intent,
          source: 'rule_engine',
          modelUsed: null,
          updatedMemory: {
            comparedItems: [khanVan, nonLa]
              .filter((x): x is FashionItem => Boolean(x))
              .map((x) => ({ id: x.id, name: x.name, category: x.category })),
            lastSuggestedItems: validKhan
              ? [{ id: validKhan.id, name: validKhan.name, category: validKhan.category }]
              : [],
          },
        };
      }

      if (gType === 'ba_ba') {
        const validNon = validateSuggestedItemForChat({
          itemId: 'headwear_nonla_01',
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        return {
          answer: `Với ${gName} (${activeColorName}) bạn đang mặc, mình nghiêng về Nón Lá Xứ Huế vì hợp tinh thần phóng khoáng, mộc mạc của áo bà ba Nam Bộ. Khăn Vấn mang sắc thái trang trọng hơn nên hợp Áo Dài, Ngũ Thân hoặc Nhật Bình hơn là Áo Bà Ba.`,
          suggestedItemId: validNon?.id || null,
          suggestedItemName: validNon?.name || null,
          suggestedItems: validNon ? [{ id: validNon.id, name: validNon.name, category: validNon.category }] : [],
          shouldShowTryOn: Boolean(validNon),
          intent,
          source: 'rule_engine',
          modelUsed: null,
          updatedMemory: {
            comparedItems: [nonLa, khanVan]
              .filter((x): x is FashionItem => Boolean(x))
              .map((x) => ({ id: x.id, name: x.name, category: x.category })),
            lastSuggestedItems: validNon
              ? [{ id: validNon.id, name: validNon.name, category: validNon.category }]
              : [],
          },
        };
      }

      if (gType === 'nhat_binh' || gType === 'ngu_than') {
        const validKhan = validateSuggestedItemForChat({
          itemId: 'headwear_khanvan_01',
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        return {
          answer: `Với ${gName} (${activeColorName}), mình ưu tiên Khăn Vấn để tôn độ trang trọng và cân xứng với phom cổ áo cung đình/đoan chính. Nón Lá chỉ phù hợp hơn khi bạn mặc Áo Dài hoặc Áo Bà Ba chụp ngoài trời mang nét mộc mạc.`,
          suggestedItemId: validKhan?.id || null,
          suggestedItemName: validKhan?.name || null,
          suggestedItems: validKhan ? [{ id: validKhan.id, name: validKhan.name, category: validKhan.category }] : [],
          shouldShowTryOn: Boolean(validKhan),
          intent,
          source: 'rule_engine',
          modelUsed: null,
          updatedMemory: {
            comparedItems: [khanVan, nonLa]
              .filter((x): x is FashionItem => Boolean(x))
              .map((x) => ({ id: x.id, name: x.name, category: x.category })),
            lastSuggestedItems: validKhan
              ? [{ id: validKhan.id, name: validKhan.name, category: validKhan.category }]
              : [],
          },
        };
      }

      // Default for Áo Dài & others: compare contextual occasions
      const preferKhan = occasion === 'chup_anh_tet' || occasion === 'le_chua';
      const primaryId = preferKhan ? 'headwear_khanvan_01' : 'headwear_nonla_01';
      const secondaryId = preferKhan ? 'headwear_nonla_01' : 'headwear_khanvan_01';
      const primaryValid = validateSuggestedItemForChat({
        itemId: primaryId,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
      const secondaryItem = allItems.find((i) => i.id === secondaryId);
      const compared = [primaryValid || allItems.find((i) => i.id === primaryId), secondaryItem]
        .filter((x): x is FashionItem => Boolean(x))
        .map((x) => ({ id: x.id, name: x.name, category: x.category }));

      return {
        answer: preferKhan
          ? `Với ${gName} màu ${activeColorName} bạn đang mặc cho dịp ${OCCASION_LABELS_VI_MAP[occasion]}, mình nghiêng về Khăn Vấn để tạo tổng thể trang trọng và chỉn chu hơn. Còn nếu bạn chụp ngoài trời nắng nhẹ hoặc dạo phố cổ muốn nét nhẹ nhàng, Nón Lá Xứ Huế sẽ rất duyên dáng.`
          : `Với ${gName} màu ${activeColorName} khi ${OCCASION_LABELS_VI_MAP[occasion].toLowerCase()}, mình nghiêng về Nón Lá Xứ Huế để tạo cảm giác nhẹ nhàng, bay bổng hơn. Nếu bạn muốn diện mạo trang trọng và đứng dáng hơn cho ảnh Tết hoặc lễ nghi, hãy chuyển sang Khăn Vấn.`,
        suggestedItemId: primaryValid?.id || null,
        suggestedItemName: primaryValid?.name || null,
        suggestedItems: primaryValid
          ? [{ id: primaryValid.id, name: primaryValid.name, category: primaryValid.category }]
          : [],
        shouldShowTryOn: Boolean(primaryValid),
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          comparedItems: compared,
          lastSuggestedItems: primaryValid
            ? [{ id: primaryValid.id, name: primaryValid.name, category: primaryValid.category }]
            : [],
        },
      };
    }

    if (mentionsQuaiThao) {
      const gType = activeGarment?.garmentType;
      if (gType === 'ba_ba' || gType === 'nhat_binh') {
        const altId = gType === 'ba_ba' ? 'headwear_nonla_01' : 'headwear_khanvan_01';
        const altValid = validateSuggestedItemForChat({
          itemId: altId,
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        return {
          answer: `Theo quy tắc văn hóa vùng miền trong hệ thống, không nên phối Nón Quai Thao (Bắc Bộ) với ${activeGarment?.name}. Thay vào đó, ${altValid ? altValid.name : 'để đầu thoáng'} sẽ đồng bộ hơn rất nhiều.`,
          suggestedItemId: altValid?.id || null,
          suggestedItemName: altValid?.name || null,
          suggestedItems: altValid ? [{ id: altValid.id, name: altValid.name, category: altValid.category }] : [],
          shouldShowTryOn: Boolean(altValid),
          intent,
          source: 'rule_engine',
          modelUsed: null,
        };
      }
    }
  }

  // --- 10. Modify Single Item / Change Color (Tests #8, #9) ---
  if (intent === 'modify_single_item') {
    // 10a. Change garment color ("Tôi muốn đổi áo sang màu xanh chàm")
    if (
      constraints.changeOnlySlots.includes('color') ||
      (constraints.requiredColors.length > 0 && /đổi|chuyển|sang\s*màu/i.test(question))
    ) {
      const targetColor = constraints.requiredColors[0];
      if (!targetColor) {
        return noTryOn(
          'Bạn muốn đổi áo sang màu nào cụ thể (ví dụ Đỏ Chu Sa, Xanh Chàm Cổ, Vàng Hoàng Yến, Trắng Ngà hay Xanh Ngọc)? Mình sẽ áp dụng đúng màu mà giữ nguyên các món còn lại.',
          'local_context'
        );
      }
      const gName = activeGarment?.name || 'chiếc áo hiện tại';
      return {
        answer: `Đã hiểu! Mình giữ nguyên ${gName} cùng toàn bộ quần, giày và phụ kiện hiện tại, chỉ đổi sắc áo sang ${targetColor.name} (${targetColor.hex}). Bạn bấm nút bên dưới để áp dụng ngay lên Studio nhé.`,
        suggestedItemId: activeGarment?.id || null,
        suggestedItemName: `${gName} — màu ${targetColor.name}`,
        suggestedColorHex: targetColor.hex,
        suggestedColorName: targetColor.name,
        shouldShowTryOn: Boolean(activeGarment) && !constraints.infoOnly,
        keepSlots: ['garment', 'bottom', 'footwear', 'headwear', 'accessories'],
        changeOnlySlot: 'color',
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          preferredColors: [targetColor, ...(memory?.preferredColors || []).filter((c) => c.key !== targetColor.key)].slice(0, 3),
        },
      };
    }

    // 10b. Keep garment, change only footwear ("Giữ nguyên áo, chỉ đổi sang giày")
    if (
      constraints.changeOnlySlots.includes('footwear') ||
      /(?:đổi|thay)\s*(?:sang\s*)?(?:giày|guốc)/i.test(question)
    ) {
      const currentFootwearId = outfitContext?.footwear?.id;
      const candidates = allItems.filter(
        (it) =>
          it.category === 'footwear' &&
          it.id !== currentFootwearId &&
          isItemGenderCompatible(it, gender) &&
          !isItemRejected(it, memory) &&
          !(constraints.excludedFootwear.includes('guoc') && (it.id === 'footwear_guoc_01' || it.id === 'footwear_guoc_son_mai'))
      );

      let picked = candidates[0];
      if (constraints.requiredFootwear.length > 0) {
        const tag = constraints.requiredFootwear[0];
        picked =
          candidates.find((f) => f.id.includes(tag) || f.name.toLowerCase().includes(tag)) || picked;
      } else if (constraints.prefersWalkingComfort) {
        picked =
          candidates.find((f) => f.id === 'footwear_sneaker_01' || f.id === 'footwear_chunky_platform') || picked;
      } else if (occasion === 'le_chua') {
        picked =
          candidates.find((f) => f.id === 'footwear_loafer_01' || f.id === 'footwear_guoc_01') || picked;
      }

      if (picked) {
        const valid = validateSuggestedItemForChat({
          itemId: picked.id,
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        if (valid) {
          return {
            answer: `Mình giữ nguyên ${activeGarment?.name || 'áo'} và các món còn lại, chỉ đổi phần giày sang ${valid.name} để làm mới tổng thể mà vẫn vừa phom.`,
            suggestedItemId: valid.id,
            suggestedItemName: valid.name,
            suggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
            shouldShowTryOn: !constraints.infoOnly,
            keepSlots: ['garment', 'bottom', 'headwear', 'accessories'],
            changeOnlySlot: 'footwear',
            intent,
            source: 'rule_engine',
            modelUsed: null,
            updatedMemory: {
              lastSuggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
            },
          };
        }
      }
      return noTryOn('Hiện không còn mẫu giày khác phù hợp với giới tính và điều kiện bạn đã đặt.', 'rule_engine');
    }

    // 10c. Change only bottom
    if (
      constraints.changeOnlySlots.includes('bottom') ||
      /(?:đổi|thay)\s*(?:sang\s*)?(?:quần|váy)/i.test(question)
    ) {
      const currentBottomId = outfitContext?.bottom?.id;
      const candidates = allItems.filter(
        (it) =>
          it.category === 'bottom' &&
          it.id !== currentBottomId &&
          isItemGenderCompatible(it, gender) &&
          !isItemRejected(it, memory)
      );
      let picked = candidates[0];
      if (constraints.requiredBottoms.includes('jeans')) {
        picked = candidates.find((b) => b.id.includes('jeans')) || picked;
      } else if (constraints.requiredBottoms.includes('trousers')) {
        picked = candidates.find((b) => b.id === 'bottom_tailored_trousers') || picked;
      }
      const valid = picked
        ? validateSuggestedItemForChat({
            itemId: picked.id,
            intent,
            constraints,
            outfitContext,
            memory,
            allItems,
            culturalRules,
          })
        : null;
      if (valid) {
        return {
          answer: `Mình giữ nguyên áo và các món khác, gợi ý đổi phần thân dưới sang ${valid.name} để cân đối phom tà áo hơn.`,
          suggestedItemId: valid.id,
          suggestedItemName: valid.name,
          suggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
          shouldShowTryOn: !constraints.infoOnly,
          keepSlots: ['garment', 'footwear', 'headwear', 'accessories'],
          changeOnlySlot: 'bottom',
          intent,
          source: 'rule_engine',
          modelUsed: null,
          updatedMemory: {
            lastSuggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
          },
        };
      }
    }
  }

  // --- 11. Follow-up Questions (Part 4) ---
  if (intent === 'follow_up') {
    const qLower = question.toLowerCase();

    // "Vì sao bạn lại chọn món đó?"
    if (/vì\s*sao|tại\s*sao/i.test(qLower)) {
      const last = memory?.lastSuggestedItems?.[0];
      if (last) {
        const item = allItems.find((i) => i.id === last.id);
        const detail = item?.culturalNote || item?.description || 'phù hợp phom dáng và hoàn cảnh hiện tại';
        return noTryOn(
          `Mình chọn ${last.name} vì ${detail.charAt(0).toLowerCase()}${detail.slice(1)} Ngoài ra món này khớp giới tính ${gender === 'nam' ? 'nam' : 'nữ'} và không xung đột quy tắc văn hóa với ${activeGarment?.name || 'bản phối hiện tại'}.`,
          'local_context'
        );
      }
      return noTryOn(
        'Mình dựa trên 3 yếu tố: đúng giới tính người mẫu, không xung đột quy tắc văn hóa của bối cảnh và cân bằng phom dáng với chiếc áo bạn đang mặc.',
        'local_context'
      );
    }

    // "Cho tôi thử phương án thứ hai"
    if (/phương\s*án\s*(?:thứ\s*hai|2|kia|còn\s*lại)|thử\s*cái\s*(?:thứ\s*hai|kia)/i.test(qLower)) {
      const second = memory?.comparedItems?.[1] || memory?.lastSuggestedItems?.[1];
      if (second) {
        const valid = validateSuggestedItemForChat({
          itemId: second.id,
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        });
        if (valid) {
          return {
            answer: `Mình chuyển sang phương án thứ hai là ${valid.name} để bạn mặc thử và so sánh trực tiếp trên Studio nhé.`,
            suggestedItemId: valid.id,
            suggestedItemName: valid.name,
            suggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
            shouldShowTryOn: true,
            intent,
            source: 'local_context',
            modelUsed: null,
            updatedMemory: {
              lastSuggestedItems: [{ id: valid.id, name: valid.name, category: valid.category }],
            },
          };
        }
      }
      return noTryOn('Bạn muốn mình gợi ý phương án thay thế cho món nào (áo, quần, giày hay mũ/khăn)?', 'local_context');
    }

    // "Thế còn màu xanh?"
    if (constraints.requiredColors.length > 0) {
      const c = constraints.requiredColors[0];
      const gName = activeGarment?.name || 'chiếc áo hiện tại';
      return {
        answer: `Sắc ${c.name} đi với ${gName} tạo cảm giác nền nã, chiều sâu và rất dễ ghép cùng quần trắng ngà hoặc đen tuyền. Bạn có thể bấm áp dụng ngay màu này mà không làm thay đổi các món khác.`,
        suggestedItemId: activeGarment?.id || null,
        suggestedItemName: `${gName} — màu ${c.name}`,
        suggestedColorHex: c.hex,
        suggestedColorName: c.name,
        shouldShowTryOn: Boolean(activeGarment) && !constraints.infoOnly,
        keepSlots: ['garment', 'bottom', 'footwear', 'headwear', 'accessories'],
        changeOnlySlot: 'color',
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          preferredColors: [c, ...(memory?.preferredColors || []).filter((x) => x.key !== c.key)].slice(0, 3),
        },
      };
    }

    // "Đổi sang phong cách khác"
    if (/phong\s*cách\s*khác/i.test(qLower)) {
      const currentStyle = outfitContext?.style || 'vintage';
      const altStyle: StyleVibe =
        occasion === 'le_chua'
          ? currentStyle === 'minimal'
            ? 'vintage'
            : 'minimal'
          : currentStyle === 'vintage'
          ? 'streetwear'
          : currentStyle === 'streetwear'
          ? 'minimal'
          : 'vintage';
      const altShoeId =
        altStyle === 'streetwear'
          ? 'footwear_sneaker_01'
          : gender === 'nam'
          ? 'footwear_loafer_01'
          : 'footwear_guoc_01';
      const valid = validateSuggestedItemForChat({
        itemId: altShoeId,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
      return {
        answer: `Để chuyển từ ${STYLE_LABELS_VI_MAP[currentStyle]} sang hướng ${STYLE_LABELS_VI_MAP[altStyle]}, điểm thay đổi hiệu quả nhất là đổi giày và tiết chế phụ kiện${valid ? ` — ví dụ thử ${valid.name}` : ''}.`,
        suggestedItemId: valid?.id || null,
        suggestedItemName: valid?.name || null,
        suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        shouldShowTryOn: Boolean(valid),
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          preferredStyle: altStyle,
          lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        },
      };
    }
  }

  // --- 12. Evaluate Outfit (Uses deterministic rule engine directly) ---
  if (intent === 'evaluate_outfit') {
    if (!outfitContext) {
      return noTryOn('Chưa có dữ liệu bản phối để đánh giá. Bạn hãy chọn trang phục trên Studio rồi hỏi lại nhé.', 'local_context');
    }
    const fakeOutfit: Partial<Outfit> = {
      gender: outfitContext.gender,
      occasion: outfitContext.occasion,
      style: outfitContext.style,
      colorHex: outfitContext.colorHex,
      garment: outfitContext.garment ? allItems.find((i) => i.id === outfitContext.garment!.id) : undefined,
      bottom: outfitContext.bottom ? allItems.find((i) => i.id === outfitContext.bottom!.id) : undefined,
      footwear: outfitContext.footwear ? allItems.find((i) => i.id === outfitContext.footwear!.id) : undefined,
      headwear: outfitContext.headwear ? allItems.find((i) => i.id === outfitContext.headwear!.id) : undefined,
      accessories: outfitContext.accessories
        .map((a) => allItems.find((i) => i.id === a.id))
        .filter((x): x is FashionItem => Boolean(x)),
    };
    const evalRes = evaluateOutfitDeterministic(fakeOutfit, {
      extraRules: culturalRules,
      activeGarmentColorHex: outfitContext.colorHex,
    });
    const issueNote =
      evalRes.limitations && evalRes.limitations.length > 0
        ? ` Điểm cần lưu ý: ${evalRes.limitations[0]}`
        : '';
    return noTryOn(
      `Đánh giá bản phối hiện tại: ${evalRes.matchScore}/100 (${evalRes.completenessStatus}). ${evalRes.stylistComment}${issueNote}`,
      'rule_engine'
    );
  }

  // --- 13. Footwear Advice ---
  if (intent === 'footwear_advice') {
    const avoidGuoc = constraints.excludedFootwear.includes('guoc') || constraints.prefersWalkingComfort;
    const candidateIds =
      occasion === 'le_chua'
        ? gender === 'nam'
          ? ['footwear_loafer_01', 'footwear_loafer_metal_buckle']
          : avoidGuoc
          ? ['footwear_loafer_01', 'footwear_mary_jane_double_strap']
          : ['footwear_guoc_01', 'footwear_loafer_01']
        : avoidGuoc
        ? ['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_loafer_01']
        : gender === 'nam'
        ? ['footwear_loafer_01', 'footwear_sneaker_01', 'footwear_chelsea_boots']
        : ['footwear_sneaker_01', 'footwear_guoc_01', 'footwear_mary_jane_double_strap'];

    const valid = candidateIds
      .map((id) =>
        validateSuggestedItemForChat({
          itemId: id,
          intent,
          constraints,
          outfitContext,
          memory,
          allItems,
          culturalRules,
        })
      )
      .find((x): x is FashionItem => Boolean(x));

    return {
      answer: avoidGuoc
        ? `Nếu ưu tiên đi bộ êm chân và không đi guốc, ${valid?.name || 'Sneaker trắng tối giản hoặc Loafer đế êm'} là lựa chọn hợp lý nhất cho ${activeGarment?.name || 'bản phối này'}, giữ tà áo gọn mà không đau chân.`
        : `Với ${activeGarment?.name || 'Việt phục'} dịp ${OCCASION_LABELS_VI_MAP[occasion].toLowerCase()}, bạn có thể chọn ${valid?.name || 'giày đế gọn'} để cân bằng giữa thẩm mỹ và độ thoải mái khi di chuyển.`,
      suggestedItemId: valid?.id || null,
      suggestedItemName: valid?.name || null,
      suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
      shouldShowTryOn: Boolean(valid),
      intent,
      source: 'rule_engine',
      modelUsed: null,
      updatedMemory: {
        lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
      },
    };
  }

  // --- 14. Headwear Advice ---
  if (intent === 'headwear_advice') {
    if (constraints.noHeadwear || memory?.rejectedCategories?.includes('headwear')) {
      return noTryOn(
        'Bạn đã chọn không đội mũ/nón nên cứ để đầu thoáng, giữ tóc gọn để tôn phần cổ áo vẫn rất hài hòa và không hề thiếu sót.',
        'rule_engine'
      );
    }
    const gType = activeGarment?.garmentType;
    const prefId =
      gType === 'tu_than' && gender === 'nu'
        ? 'headwear_nonquaithao_01'
        : gType === 'ba_ba' && gender === 'nu'
        ? 'headwear_nonla_01'
        : 'headwear_khanvan_01';

    const valid = validateSuggestedItemForChat({
      itemId: prefId,
      intent,
      constraints,
      outfitContext,
      memory,
      allItems,
      culturalRules,
    });

    return {
      answer: valid
        ? `Với ${activeGarment?.name || 'bản phối hiện tại'}, ${valid.name} là lựa chọn đồng bộ nhất về phong cách và vùng miền. Nếu thích sự tối giản, bạn hoàn toàn có thể bỏ trống mũ nón.`
        : 'Với bản phối và giới tính hiện tại, để đầu thoáng hoặc chọn kiểu tóc gọn gàng sẽ hài hòa hơn là thêm mũ nón.',
      suggestedItemId: valid?.id || null,
      suggestedItemName: valid?.name || null,
      suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
      shouldShowTryOn: Boolean(valid),
      intent,
      source: 'rule_engine',
      modelUsed: null,
      updatedMemory: {
        lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
      },
    };
  }

  // --- 15. Body Shape Advice ---
  if (intent === 'body_shape_advice') {
    const qLower = question.toLowerCase();
    const isShort = /thấp|lùn|chiều\s*cao|hack\s*dáng|kéo\s*chân|1m4|1m5/i.test(qLower);
    const isFull = /béo|mập|đậm|thừa\s*cân|tròn|mũm\s*mĩm|bụng\s*to|vai\s*to|plus\s*size/i.test(qLower);
    const isSlim = /gầy|ốm|mảnh|nhỏ\s*con|khẳng\s*khiu/i.test(qLower);

    if (isShort) {
      const id = occasion === 'le_chua' ? 'bottom_tailored_trousers' : 'footwear_chunky_platform';
      const valid = validateSuggestedItemForChat({
        itemId: id,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
      return {
        answer:
          'Với chiều cao khiêm tốn, hãy ưu tiên áo vừa vai kết hợp quần cạp cao cùng tông và giày độn đế gọn (tránh layering quá rườm rà) để kéo dài tỷ lệ chân tự nhiên.',
        suggestedItemId: valid?.id || null,
        suggestedItemName: valid?.name || null,
        suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        shouldShowTryOn: Boolean(valid),
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        },
      };
    }

    if (isFull) {
      const id = gender === 'nam' ? 'garment_nguthan_nam_01' : 'garment_nguthan_01';
      const valid = validateSuggestedItemForChat({
        itemId: id,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
      return {
        answer:
          'Dáng người đầy đặn rất hợp Áo Ngũ Thân tay chẽn phom suông thẳng, cài đủ khuy và chọn tông trầm như Xanh Chàm Cổ hoặc Đen Tuyền để tạo trục dọc gọn gàng.',
        suggestedItemId: valid?.id || null,
        suggestedItemName: valid?.name || null,
        suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        shouldShowTryOn: Boolean(valid),
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        },
      };
    }

    if (isSlim) {
      const id = gender === 'nam' ? 'garment_nguthan_rong_nam_01' : 'garment_giaolinh_nu_01';
      const valid = validateSuggestedItemForChat({
        itemId: id,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
      return {
        answer:
          'Dáng mảnh mai hợp các phom tay rộng như Giao Lĩnh hoặc Ngũ Thân tay rộng cùng gam sáng ấm (Vàng Hoàng Yến, Trắng Ngà, Đỏ Chu Sa) để tạo độ đầy đặn mềm mại.',
        suggestedItemId: valid?.id || null,
        suggestedItemName: valid?.name || null,
        suggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        shouldShowTryOn: Boolean(valid),
        intent,
        source: 'rule_engine',
        modelUsed: null,
        updatedMemory: {
          lastSuggestedItems: valid ? [{ id: valid.id, name: valid.name, category: valid.category }] : [],
        },
      };
    }
  }

  // --- 16. Color Advice ---
  if (intent === 'color_advice') {
    const desired = constraints.requiredColors[0];
    if (desired && activeGarment) {
      return {
        answer: `Màu ${desired.name} rất dễ tôn da khi đi cùng ${activeGarment.name}; bạn nên ghép thêm quần trung tính như Trắng Ngà hoặc Đen Tuyền để sắc áo làm điểm nhấn chính.`,
        suggestedItemId: activeGarment.id,
        suggestedItemName: `${activeGarment.name} — màu ${desired.name}`,
        suggestedColorHex: desired.hex,
        suggestedColorName: desired.name,
        shouldShowTryOn: !constraints.infoOnly,
        keepSlots: ['garment', 'bottom', 'footwear', 'headwear', 'accessories'],
        changeOnlySlot: 'color',
        intent,
        source: 'rule_engine',
        modelUsed: null,
      };
    }
    return noTryOn(
      `Với ${activeGarment?.name || 'Việt phục'}, nguyên tắc an toàn và sang nhất là giữ 1 gam màu chủ đạo cho áo (Đỏ Chu Sa, Xanh Chàm Cổ, Vàng Hoàng Yến hoặc Xanh Ngọc) đi cùng quần trung tính Trắng Ngà hoặc Đen Tuyền.`,
      'rule_engine'
    );
  }

  // --- 17. Small Talk ---
  if (intent === 'small_talk') {
    return noTryOn(
      'Rất vui được hỗ trợ bạn! Nếu muốn thử đổi màu áo, đổi giày hoặc kiểm tra mức độ phù hợp hoàn cảnh cho bản phối, cứ nhắn mình nhé.',
      'local_context'
    );
  }

  // --- 18. Out of Scope / Unclear ---
  if (intent === 'out_of_scope') {
    return noTryOn(
      'Mình chỉ hỗ trợ tư vấn phối đồ Việt phục, kiểm tra bản phối trong Studio và tra cứu kiến thức văn hóa trang phục Việt Nam. Bạn muốn mình góp ý về bộ đồ hiện tại hay giải đáp về dòng áo cổ phục nào không?',
      'local_context'
    );
  }

  // --- 19. General Styling Request (Rule-based, respects exclusions, NO blind fan!) ---
  const targetGarmentType =
    constraints.requiredGarments[0] ||
    constraints.preferredGarments[0] ||
    (occasion === 'le_chua' ? 'ngu_than' : undefined);

  let candidateItem: FashionItem | null = null;
  if (targetGarmentType) {
    const match = allItems.find(
      (i) =>
        i.category === 'garment' &&
        i.garmentType === targetGarmentType &&
        isItemGenderCompatible(i, gender) &&
        !isItemRejected(i, memory)
    );
    if (match) {
      candidateItem = validateSuggestedItemForChat({
        itemId: match.id,
        intent,
        constraints,
        outfitContext,
        memory,
        allItems,
        culturalRules,
      });
    }
  } else if (constraints.requiredBottoms.includes('jeans')) {
    candidateItem = validateSuggestedItemForChat({
      itemId: 'bottom_jeans_01',
      intent,
      constraints,
      outfitContext,
      memory,
      allItems,
      culturalRules,
    });
  } else if (/phụ\s*kiện|túi|quạt|vòng|ngọc\s*bội|kính/i.test(question) && !constraints.noAccessories) {
    const equippedIds = new Set((outfitContext?.accessories || []).map((a) => a.id));
    const accMatch = allItems.find(
      (it) =>
        it.category === 'accessory' &&
        !equippedIds.has(it.id) &&
        isItemGenderCompatible(it, gender) &&
        !isItemRejected(it, memory) &&
        Boolean(
          validateSuggestedItemForChat({
            itemId: it.id,
            intent,
            constraints,
            outfitContext,
            memory,
            allItems,
            culturalRules,
          })
        )
    );
    if (accMatch) {
      candidateItem = accMatch;
    }
  }

  if (candidateItem) {
    return {
      answer: `Dựa trên yêu cầu của bạn cho dịp ${OCCASION_LABELS_VI_MAP[occasion].toLowerCase()}, mình gợi ý thử ${candidateItem.name} để hoàn thiện tổng thể mà vẫn tôn phom Việt phục.`,
      suggestedItemId: candidateItem.id,
      suggestedItemName: candidateItem.name,
      suggestedItems: [{ id: candidateItem.id, name: candidateItem.name, category: candidateItem.category }],
      shouldShowTryOn: !constraints.infoOnly,
      intent,
      source: 'rule_engine',
      modelUsed: null,
      updatedMemory: {
        lastSuggestedItems: [{ id: candidateItem.id, name: candidateItem.name, category: candidateItem.category }],
      },
    };
  }

  return noTryOn(
    `Với ${activeGarment?.name || 'bản phối hiện tại'} cho dịp ${OCCASION_LABELS_VI_MAP[occasion].toLowerCase()}, bạn đang muốn chỉnh cụ thể phần áo, màu sắc, quần/váy, giày hay phong cách? Nói rõ hơn để mình chọn đúng món trong tủ đồ cho bạn nhé.`,
    'rule_engine'
  );
}

// ================= HELPER FOR MERGING AI & USER CONSTRAINTS =================

export function buildCatalogSummaryForPrompt(allItems: FashionItem[], gender: 'nam' | 'nu'): string {
  const compatible = allItems.filter((it) => isItemGenderCompatible(it, gender));
  return compatible
    .map((it) => `- ${it.id}: ${it.name} [${it.category}${it.garmentType ? `/${it.garmentType}` : ''}]`)
    .join('\n');
}

export function buildCompactMemoryPrompt(memory?: Partial<ChatMemoryState> | null): string {
  if (!memory) return 'Chưa có lịch sử trước đó.';
  const lines: string[] = [];
  if (memory.rejectedItemIds?.length) lines.push(`- Món đã từ chối (KHÔNG gợi ý lại): ${memory.rejectedItemIds.join(', ')}`);
  if (memory.rejectedCategories?.length) lines.push(`- Nhóm đã từ chối: ${memory.rejectedCategories.join(', ')}`);
  if (memory.rejectedGarmentTypes?.length) lines.push(`- Loại áo đã từ chối: ${memory.rejectedGarmentTypes.join(', ')}`);
  if (memory.preferredColors?.length) lines.push(`- Màu ưa thích gần đây: ${memory.preferredColors.map((c) => c.name).join(', ')}`);
  if (memory.preferredStyle) lines.push(`- Phong cách ưu tiên: ${memory.preferredStyle}`);
  if (memory.lastSuggestedItems?.length) {
    lines.push(`- Món vừa đề xuất: ${memory.lastSuggestedItems.map((i) => `${i.name} (${i.id})`).join(', ')}`);
  }
  if (memory.comparedItems?.length) {
    lines.push(`- Các lựa chọn vừa so sánh: ${memory.comparedItems.map((i, idx) => `(${idx + 1}) ${i.name} [${i.id}]`).join(' vs ')}`);
  }
  const recent = (memory.recentTurns || []).slice(-4);
  if (recent.length > 0) {
    lines.push('Lượt hội thoại gần nhất:');
    for (const t of recent) {
      const clipped = t.text.length > 140 ? `${t.text.slice(0, 140)}…` : t.text;
      lines.push(`  ${t.role === 'user' ? 'Người dùng' : 'Trợ lý'}: ${clipped}`);
    }
  }
  return lines.length > 0 ? lines.join('\n') : 'Chưa có lịch sử trước đó.';
}

export function buildStructuredOutfitPromptText(ctx?: StructuredOutfitContext | null): string {
  if (!ctx) return 'Chưa có thông tin bản phối trên Studio.';
  const lines = [
    `- Giới tính người mẫu: ${ctx.gender === 'nam' ? 'Nam' : 'Nữ'}`,
    `- Dịp mặc: ${OCCASION_LABELS_VI_MAP[ctx.occasion] || ctx.occasion}`,
    `- Phong cách: ${STYLE_LABELS_VI_MAP[ctx.style] || ctx.style}`,
    `- Áo: ${ctx.garment ? `${ctx.garment.name} (id: ${ctx.garment.id}, màu: ${ctx.colorName || getVietnameseColorName(ctx.colorHex)})` : 'Chưa chọn'}`,
    `- Quần/Váy: ${ctx.bottom ? `${ctx.bottom.name} (id: ${ctx.bottom.id})` : 'Chưa chọn'}`,
    `- Giày/Dép: ${ctx.footwear ? `${ctx.footwear.name} (id: ${ctx.footwear.id})` : 'Chưa chọn'}`,
    `- Mũ/Khăn: ${ctx.headwear ? `${ctx.headwear.name} (id: ${ctx.headwear.id})` : 'Không đội'}`,
    `- Phụ kiện: ${ctx.accessories.length > 0 ? ctx.accessories.map((a) => `${a.name} (${a.id})`).join(', ') : 'Không có'}`,
    `- Thành phần còn thiếu: ${ctx.missingParts.length > 0 ? ctx.missingParts.join(', ') : 'Đủ 3 lớp chính'}`,
  ];
  if (typeof ctx.evaluationScore === 'number') {
    lines.push(`- Điểm đánh giá hiện tại: ${ctx.evaluationScore}/100`);
  }
  if (ctx.culturalWarnings.length > 0) {
    lines.push(`- Cảnh báo văn hóa đang có: ${ctx.culturalWarnings.join(' | ')}`);
  }
  return lines.join('\n');
}

export function resolveBottomMatchesTag(item: FashionItem, tag: string): boolean {
  const id = item.id.toLowerCase();
  const name = item.name.toLowerCase();
  switch (tag) {
    case 'baggy_jeans':
      return id === 'bottom_baggy_vintage_jeans';
    case 'jeans':
      return id.includes('jeans') || name.includes('jean');
    case 'silk_white':
      return id === 'bottom_silk_01';
    case 'silk_black':
      return id === 'bottom_silk_02';
    case 'silk':
      return id.includes('silk') || name.includes('lụa');
    case 'trousers':
      return id === 'bottom_tailored_trousers' || name.includes('quần tây');
    case 'parachute':
      return id === 'bottom_parachute_cargo';
    case 'kaki':
      return id === 'bottom_kaki_multipocket';
    case 'maxi_skirt':
      return id === 'bottom_skirt_pleated_maxi';
    case 'short_skirt':
      return id === 'bottom_skirt_balloon_bubble' || id === 'bottom_skirt_cargo_a_line';
    case 'skirt':
      return id.includes('skirt') || name.includes('váy');
    default:
      return false;
  }
}

export function resolveFootwearMatchesTag(item: FashionItem, tag: string): boolean {
  const id = item.id.toLowerCase();
  switch (tag) {
    case 'guoc':
      return id === 'footwear_guoc_01' || id === 'footwear_guoc_son_mai';
    case 'chunky':
      return id === 'footwear_chunky_platform';
    case 'sneaker':
      return id === 'footwear_sneaker_01' || id === 'footwear_chunky_platform';
    case 'loafer':
      return id === 'footwear_loafer_01' || id === 'footwear_loafer_metal_buckle';
    case 'mary_jane':
      return id === 'footwear_mary_jane_double_strap';
    case 'boots':
      return id === 'footwear_chelsea_boots';
    default:
      return false;
  }
}

export function resolveAccessoryMatchesTag(item: FashionItem, tag: string): boolean {
  const id = item.id.toLowerCase();
  switch (tag) {
    case 'glasses':
      return id === 'acc_kinhram_y2k' || id === 'acc_futuristic_cyber_shades';
    case 'non_quai_thao':
      return id === 'headwear_nonquaithao_01';
    case 'non_la':
      return id === 'headwear_nonla_01';
    case 'khan_van':
      return id === 'headwear_khanvan_01';
    case 'hat_any':
      return item.category === 'headwear';
    case 'fan':
      return id === 'acc_quatxep_01';
    case 'tote':
      return id === 'acc_tote_01';
    case 'straw_bag':
      return id === 'acc_tuicoi_01';
    case 'shoulder_bag':
      return id === 'acc_silver_shoulder_bag';
    case 'bag_any':
      return id === 'acc_tote_01' || id === 'acc_tuicoi_01' || id === 'acc_silver_shoulder_bag';
    case 'necklace':
      return id === 'acc_pearl_punk_choker';
    default:
      return false;
  }
}

/**
 * Picks a valid Studio fabric palette color hex that honors requiredColors & avoids excludedColors.
 */
export function resolveColorHexWithConstraints(params: {
  garmentDefaultHex: string;
  currentColorHex?: string;
  constraints?: ParsedUserConstraints;
  wantsDifferentColor?: boolean;
}): { colorHex: string; colorName: string; unresolved?: string } {
  const { garmentDefaultHex, currentColorHex, constraints, wantsDifferentColor } = params;

  const isExcluded = (hex: string) => {
    if (!constraints?.excludedColors?.length) return false;
    const h = hex.toLowerCase();
    return constraints.excludedColors.some(
      (ex) =>
        ex.hex.toLowerCase() === h ||
        (ex.key === 'xanh_ngoc' && (h === '#83c5be' || h === '#7bbcb0' || h === '#1b6b5e')) ||
        (ex.key === 'do' && (h === '#9e2a2b' || h === '#c53030' || h === '#c5222e' || h === '#b91c1c')) ||
        (ex.key === 'xanh_cham' && (h === '#1e3a5f' || h === '#2b4162' || h === '#1e293b' || h === '#25334d'))
    );
  };

  if (constraints?.requiredColors && constraints.requiredColors.length > 0) {
    const target = constraints.requiredColors[0];
    return { colorHex: target.hex, colorName: target.name };
  }

  const baseHex = wantsDifferentColor && currentColorHex ? currentColorHex : garmentDefaultHex;
  const needChange = wantsDifferentColor || isExcluded(baseHex);

  if (!needChange) {
    return { colorHex: baseHex, colorName: getVietnameseColorName(baseHex) };
  }

  // Deterministic palette fallback order (valid Studio fabric swatches)
  const paletteCandidates = [
    { name: 'Đỏ Chu Sa', hex: '#9E2A2B' },
    { name: 'Xanh Chàm Cổ', hex: '#1E3A5F' },
    { name: 'Trắng Ngà Tơ Tằm', hex: '#F4F1EA' },
    { name: 'Vàng Hoàng Yến', hex: '#D4AF37' },
    { name: 'Đen Tuyền Lãnh Mỹ A', hex: '#1A1A1A' },
    { name: 'Hồng Cánh Sen', hex: '#D97D8F' },
    { name: 'Tím Cố Đô', hex: '#5C3D75' },
  ];

  const picked = paletteCandidates.find(
    (c) =>
      !isExcluded(c.hex) &&
      c.hex.toLowerCase() !== (currentColorHex || '').toLowerCase() &&
      c.hex.toLowerCase() !== garmentDefaultHex.toLowerCase()
  );
  if (picked) {
    return { colorHex: picked.hex, colorName: picked.name };
  }
  return { colorHex: '#1E3A5F', colorName: 'Xanh Chàm Cổ' };
}

export type { CatalogSubset };
