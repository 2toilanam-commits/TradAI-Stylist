/**
 * Việt Phục Remix - Type Definitions
 * Data contract for Vietnamese traditional and contemporary fashion remix studio,
 * AI Stylist Copilot, and Cultural Guardrail Engine.
 */

export type Gender = 'nam' | 'nu' | 'unisex';

export type GarmentType =
  | 'ao_dai'
  | 'ngu_than'
  | 'ba_ba'
  | 'tu_than'
  | 'nhat_binh'
  | 'giao_linh'
  | 'vien_linh'
  | 'so_mi_linen'
  | 'thun_dong_son'
  | 'baby_tee'
  | 'corset'
  | 'blazer'
  | 'tanktop'
  | 'cuban_shirt';

export type OccasionType = 'chup_anh_tet' | 'du_xuan' | 'le_chua' | 'gap_ban_be';

export type StyleVibe = 'y2k' | 'streetwear' | 'minimal' | 'vintage' | 'feminine';

export type ItemCategory = 'garment' | 'bottom' | 'footwear' | 'headwear' | 'accessory';

export type EraOrigin = 'traditional' | 'modern';

export interface CatalogSource {
  title: string;
  author?: string;
  year?: string;
  url?: string;
  note?: string;
}

export type HeritageClassification =
  | 'traditional'
  | 'modernized'
  | 'modern'
  | 'heritage_inspired';

export type VerificationStatus =
  | 'verified_sources'
  | 'partial_sources'
  | 'unverified_needs_review'
  | 'modern_design_no_heritage_claim';

export type VerifiedSourceType =
  | 'museum'
  | 'government'
  | 'unesco'
  | 'press_official'
  | 'academic';

export interface VerifiedReference {
  id: string;
  index: number;
  title: string;
  authorOrOrg: string;
  year?: string;
  url: string;
  sourceType: VerifiedSourceType;
  note?: string;
}

export interface HandbookUsageContext {
  traditional?: string;
  contemporary: string;
}

export interface HandbookEntry {
  itemId: string;
  itemName: string;
  category: ItemCategory;
  gender: Gender;
  classification: HeritageClassification;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
  /** 1. Giới thiệu ngắn gọn */
  shortIntro: string;
  /** 2. Nguồn gốc và bối cảnh lịch sử (chỉ hiển thị cho nhóm có liên hệ lịch sử/di sản) */
  originAndHistory?: string;
  /** 3. Ý nghĩa và giá trị văn hóa (chỉ hiển thị khi có căn cứ) */
  culturalSignificance?: string;
  /** 4. Đặc điểm nhận diện (phom dáng, cấu trúc, chất liệu) */
  identifyingFeatures: string[];
  /** Tách bạch cho nhóm trang phục cách tân */
  inheritedElements?: string[];
  modernElements?: string[];
  /** Tách bạch cho nhóm cảm hứng di sản: nguồn gốc họa tiết vs trang phục hiện đại */
  motifVsProductNote?: string;
  /** 5. Họa tiết và biểu tượng nếu có căn cứ */
  motifsAndSymbols?: string;
  /** 6. Hoàn cảnh sử dụng xưa và nay */
  usageContext: HandbookUsageContext;
  /** 7. Gợi ý phối đồ (đồng bộ quy tắc văn hóa nội bộ) */
  stylingSuggestions: string[];
  /** 8. Có thể bạn chưa biết */
  didYouKnow?: string;
  /** Ghi chú học thuật / nhiều góc nhìn nghiên cứu nếu có */
  scholarlyNotes?: string;
  /** Một câu tóm tắt đã xác minh dùng cho Copilot / AI grounding */
  verifiedFactSummary: string;
  /** 9. Nguồn tham khảo trực tiếp */
  sources: VerifiedReference[];
}

export interface FashionItem {
  id: string;
  name: string;
  category: ItemCategory;
  garmentType?: GarmentType;
  gender?: Gender;
  rendererKey?: string;
  eraOrigin: EraOrigin;
  imageUrl?: string;
  colorHex: string;
  tags: string[];
  description: string;
  material?: string;
  culturalNote?: string;
  story?: string;
  sources?: CatalogSource[];
}

export interface CulturalInsight {
  garmentId: GarmentType | string;
  garmentName: string;
  historicalPeriod: string;
  corePhilosophy: string;
  keepElements: string[];
  remixableElements: string[];
  modernTips: string[];
  silhouetteGuide?: string;
  sources?: CatalogSource[];
}

export interface CulturalRule {
  id: string;
  incompatibleIds: [string, string];
  severity: 'warning' | 'violation';
  reason: string;
  suggestion: string;
  contextOccasion?: OccasionType;
}

export interface CatalogPayload {
  version?: string;
  updatedAt?: string;
  garments: FashionItem[];
  bottoms: FashionItem[];
  footwear: FashionItem[];
  accessories: FashionItem[];
  culturalInsights: CulturalInsight[];
  culturalRules: CulturalRule[];
  occasionsMeta: Record<string, OccasionMeta>;
  stylesMeta: Record<string, StyleMeta>;
  presets: Outfit[];
}

export interface Outfit {
  id: string;
  name: string;
  gender?: Gender;
  garment?: FashionItem;
  bottom?: FashionItem;
  footwear?: FashionItem;
  headwear?: FashionItem;
  accessories: FashionItem[];
  colorHex: string;
  occasion: OccasionType;
  style: StyleVibe;
  culturalBalance: number; // 0 (100% Street/Y2K modern) to 100 (100% Pure Heritage)
  matchScore?: number;     // Điểm ăn ý hài hòa tổng thể (0-100)
  tags: string[];
  isIntentionalRemix?: boolean; // Chế độ 'Phá cách có chủ đích' (Intentional Edgy Remix)
  createdAt?: string;
}

export type ViewMode = 'studio' | 'builder' | 'gallery' | 'quiz' | 'saved';

export type ThemeMode = 'light' | 'dark';

export interface ValidationResult {
  isValid: boolean;
  warnings: CulturalRule[];
  violations: CulturalRule[];
}

export interface FilterState {
  occasion: OccasionType | 'all';
  style: StyleVibe | 'all';
  category: ItemCategory | 'all';
  era: 'all' | EraOrigin;
  gender?: Gender | 'all';
  searchKeyword: string;
}

export interface OccasionMeta {
  type: OccasionType;
  label: string;
  subtitle: string;
  iconName: string;
  recommendedVibes: StyleVibe[];
  dressCodeNote: string;
}

export interface StyleMeta {
  vibe: StyleVibe;
  label: string;
  description: string;
  colorPalette: string[];
}

// ================= AI STYLIST & COPILOT TYPES =================

export type AiResponseSource =
  | 'gemini_api'
  | 'local_context'
  | 'knowledge_base'
  | 'rule_engine'
  | 'curated_fallback'
  | 'cached_response'
  | 'unavailable';

export interface AiResponseMeta {
  source: AiResponseSource;
  modelUsed?: string | null;
  fallbackReason?: string | null;
  cooldownRemainingSec?: number;
  latencyMs?: number;
  attempts?: number;
  cached?: boolean;
}

export type ChatIntentType =
  | 'greeting'
  | 'assistant_identity'
  | 'model_version'
  | 'current_outfit_query'
  | 'history_knowledge'
  | 'culture_knowledge'
  | 'sources_request'
  | 'hair_advice'
  | 'headwear_advice'
  | 'footwear_advice'
  | 'color_advice'
  | 'body_shape_advice'
  | 'compare_items'
  | 'evaluate_outfit'
  | 'styling_request'
  | 'modify_single_item'
  | 'reject_item'
  | 'follow_up'
  | 'small_talk'
  | 'out_of_scope';

export type OutfitSlotKey = 'garment' | 'bottom' | 'footwear' | 'headwear' | 'accessories';

export interface ColorConstraint {
  key: string;
  name: string;
  hex: string;
}

export interface ParsedUserConstraints {
  rawText: string;
  explicitGender?: Gender;
  occasion?: OccasionType;
  preferredVibe?: StyleVibe;
  requiredGarments: GarmentType[];
  preferredGarments: GarmentType[];
  excludedGarments: GarmentType[];
  requiredColors: ColorConstraint[];
  excludedColors: ColorConstraint[];
  requiredBottoms: string[];
  excludedBottoms: string[];
  requiredFootwear: string[];
  excludedFootwear: string[];
  requiredAccessories: string[];
  excludedAccessories: string[];
  noAccessories: boolean;
  noHeadwear: boolean;
  keepSlots: OutfitSlotKey[];
  changeOnlySlots: Array<OutfitSlotKey | 'color'>;
  prefersWalkingComfort: boolean;
  prefersModest: boolean;
  wantsAlternative: boolean;
  infoOnly: boolean;
}

export interface StructuredOutfitItemRef {
  id: string;
  name: string;
  category: ItemCategory;
  garmentType?: GarmentType;
  colorHex?: string;
  isDefault?: boolean;
}

export interface StructuredOutfitContext {
  gender: 'nam' | 'nu';
  occasion: OccasionType;
  style: StyleVibe;
  garment?: StructuredOutfitItemRef | null;
  colorHex?: string;
  colorName?: string;
  bottom?: StructuredOutfitItemRef | null;
  footwear?: StructuredOutfitItemRef | null;
  headwear?: StructuredOutfitItemRef | null;
  accessories: StructuredOutfitItemRef[];
  equippedItems: Array<{
    slot: OutfitSlotKey;
    slotLabel: string;
    id: string;
    name: string;
    isDefault?: boolean;
  }>;
  missingParts: string[];
  isUserCustomized: boolean;
  evaluationScore?: number;
  culturalWarnings: string[];
  recentUserRequests?: string[];
}

export interface ChatSuggestedItem {
  id: string;
  name: string;
  category: ItemCategory;
  colorHex?: string;
}

export interface ChatTurnRecord {
  role: 'user' | 'assistant';
  text: string;
  intent?: ChatIntentType;
  suggestedItemIds?: string[];
}

export interface ChatMemoryState {
  recentTurns: ChatTurnRecord[];
  likedItemIds: string[];
  rejectedItemIds: string[];
  rejectedGarmentTypes: GarmentType[];
  rejectedCategories: string[];
  rejectedColors: string[];
  preferredColors: ColorConstraint[];
  preferredOccasion?: OccasionType;
  preferredStyle?: StyleVibe;
  lastSuggestedItems: ChatSuggestedItem[];
  comparedItems: ChatSuggestedItem[];
  lastTopic?: string;
}

export interface QuickStylistAnswer {
  answer: string;
  suggestedItemId?: string | null;
  suggestedItemName?: string | null;
  suggestedColorHex?: string | null;
  suggestedColorName?: string | null;
  suggestedItems?: ChatSuggestedItem[];
  shouldShowTryOn?: boolean;
  keepSlots?: OutfitSlotKey[];
  changeOnlySlot?: OutfitSlotKey | 'color' | null;
  intent?: ChatIntentType;
  source: AiResponseSource;
  modelUsed?: string | null;
  fallbackReason?: string | null;
  meta?: AiResponseMeta;
  updatedMemory?: Partial<ChatMemoryState>;
}

export interface ResolvedScannerOutfit {
  gender: 'nam' | 'nu';
  occasion: OccasionType;
  style: StyleVibe;
  garmentId?: string;
  garmentName?: string;
  colorHex?: string;
  colorName?: string;
  bottomId?: string;
  bottomName?: string;
  footwearId?: string;
  footwearName?: string;
  headwearId?: string | null;
  headwearName?: string | null;
  accessoryIds: string[];
  accessoryNames: string[];
  signature: string;
}

/**
 * Kết quả phân tích ngữ cảnh không gian và ý định của người dùng từ Text hoặc Image input.
 */
export interface ContextAnalysisResult {
  environment: string;        // Không gian/Địa điểm nhận diện được (ví dụ: 'Đền chùa cổ kính', 'Quán cà phê phố cổ')
  culturalBoundary: string;   // Ranh giới văn hóa cần lưu ý (ví dụ: 'Trang phục cần kín đáo, tránh lộ đùi/vai')
  userIntent: string;         // Tâm lý/Sở thích của người dùng (ví dụ: 'Thích phong cách Y2K nổi bật nhưng vẫn tôn trọng di sản')
  recommendedGarments: GarmentType[];
  recommendedVibe: string;
  // Extended constraint-preserving fields (backward compatible)
  occasion?: OccasionType;
  gender?: Gender;
  requiredGarments?: GarmentType[];
  preferredGarments?: GarmentType[];
  excludedGarments?: GarmentType[];
  requiredColors?: ColorConstraint[];
  excludedColors?: ColorConstraint[];
  requiredBottoms?: string[];
  excludedBottoms?: string[];
  requiredFootwear?: string[];
  excludedFootwear?: string[];
  requiredAccessories?: string[];
  excludedAccessories?: string[];
  noAccessories?: boolean;
  noHeadwear?: boolean;
  keepSlots?: OutfitSlotKey[];
  changeOnlySlots?: Array<OutfitSlotKey | 'color'>;
  unresolvedConstraints?: string[];
  analysisSource?: AiResponseSource;
  modelUsed?: string | null;
  imageAnalysisStatus?: 'analyzed' | 'unavailable_used_text' | 'unavailable_image_only' | 'none';
  noticeMessage?: string;
  resolvedOutfit?: ResolvedScannerOutfit | null;
  meta?: AiResponseMeta;
}

export type EvaluationDimensionKey =
  | 'completeness'
  | 'colorHarmony'
  | 'silhouette'
  | 'occasionFit'
  | 'styleConsistency'
  | 'culturalAlignment';

export interface EvaluationDimension {
  key: EvaluationDimensionKey;
  label: string;
  score: number; // 0-100
  status: 'good' | 'fair' | 'needs_attention';
  summary: string;
}

export interface SuggestedAddition {
  slot: 'garment' | 'bottom' | 'footwear';
  slotLabel: string;
  itemId: string;
  itemName: string;
  reason: string;
}

export type OutfitCompositionMode = 'empty' | 'incomplete' | 'traditional' | 'remix' | 'modern';

/**
 * Phản hồi Copilot theo thời gian thực khi người dùng phối từng món đồ.
 */
export interface CopilotFeedback {
  matchScore: number;         // Điểm đánh giá tổng thể thực tế (0-100)
  balanceScore: number;       // Tỷ lệ Truyền thống vs Hiện đại (0: Hiện đại -> 100: Truyền thống) — không đồng nhất với chất lượng
  stylistComment: string;     // Nhận xét cụ thể, trung thực, có căn cứ
  culturalFact: string;       // Thông tin văn hóa đã xác minh về món đồ đang chọn
  isComplete?: boolean;
  completenessStatus?: 'Bản phối chưa hoàn thiện' | 'Bản phối hoàn chỉnh';
  missingParts?: string[];
  suggestedAdditions?: SuggestedAddition[];
  dimensions?: EvaluationDimension[];
  strengths?: string[];
  limitations?: string[];
  suggestions?: string[];
  outfitMode?: OutfitCompositionMode;
  culturalPerspective?: string;
  contemporaryPerspective?: string;
  ruleIssues?: CulturalRule[];
}
