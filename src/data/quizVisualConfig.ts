/**
 * Quiz Visual Configuration — Cấu hình hình ảnh PNG cho Quiz Cổ Phục
 *
 * Keeps all PNG zoom focal points, locate-detail hotspot coordinates (in native PNG % space),
 * and color-disambiguation overrides decoupled from `src/data/heritageQuizData.ts` so quiz
 * copy, questions, answers, explanations, and scoring logic remain 100% untouched.
 */

export interface QuizZoomTransform {
  /** Uniform zoom scale applied to the garment PNG specimen */
  scale: number;
  /** Horizontal focal point in native PNG percentage (0 = left, 100 = right) */
  originX: number;
  /** Vertical focal point in native PNG percentage (0 = top, 100 = bottom) */
  originY: number;
}

export interface QuizHotspotPercentCoord {
  /** Horizontal pin center in native PNG percentage (0..100) */
  xPct: number;
  /** Vertical pin center in native PNG percentage (0..100) */
  yPct: number;
}

/**
 * In Studio, `nu-ngu-than.png` and `nu-ao-dai.png` both default to crimson red (#9E2A2B),
 * while catalog `garment_nguthan_01` is deep indigo (#2B4162). Recoloring `garment_nguthan_01`
 * via its fabric-only alpha mask (`masks/nu-ngu-than.png`) preserves all 5 gold lapel buttons
 * and gold lotus embroidery while keeping Áo Ngũ Thân visually distinct from Áo Dài in Quiz.
 */
export const QUIZ_GARMENT_RECOLOR_OVERRIDES: Record<string, string> = {
  garment_nguthan_01: '#2B4162',
};

/**
 * Measured close-up zoom transforms keyed by `${garmentId}|${normalizedViewBox}` so every
 * `garment_detail_zoom` question frames the exact collar, buttons, sleeves, or waist detail
 * mentioned in the question prompt.
 */
const QUIZ_ZOOM_TRANSFORMS: Record<string, QuizZoomTransform> = {
  // Bài 4 & 5 preview — Cổ lập lĩnh & hàng 5 khuy bên hông phải của Áo Ngũ Thân
  'garment_nguthan_01|142 150 116 142': { scale: 1.9, originX: 46, originY: 2 },
  // Bài 4 (q2) — Cổ đối khâm hình chữ nhật & tay viền dải ngũ sắc của Áo Nhật Bình
  'garment_nhatbinh_01|132 148 136 160': { scale: 1.46, originX: 50, originY: 6 },
  // Bài 5 preview — Cổ đối khâm & dải ngũ sắc trên tay Áo Nhật Bình
  'garment_nhatbinh_01|130 148 140 198': { scale: 1.44, originX: 50, originY: 10 },
  // Bài 4 (q3) — Cổ chéo chữ V & ống tay thụng rộng của Áo Giao Lĩnh
  'garment_giaolinh_nu_01|132 148 136 158': { scale: 1.46, originX: 50, originY: 6 },
  // Bài 6 preview — Soi tay thụng & cổ chéo Áo Giao Lĩnh
  'garment_giaolinh_nu_01|126 150 148 195': { scale: 1.42, originX: 50, originY: 10 },
  // Bài 4 (q4) — Hai vạt trước, thắt lưng lụa ngang eo & áo yếm lót Áo Tứ Thân
  'garment_tuthan_01|136 162 128 178': { scale: 1.72, originX: 50, originY: 6 },
  // Bài 4 (q5) — Cổ đứng, dáng chiết eo & đường xẻ tà hông Áo Dài
  'garment_aodai_01|136 160 128 210': { scale: 1.7, originX: 50, originY: 8 },
  // Bài 6 (q1) — Ống tay chẽn ôm gọn cổ tay của Áo Ngũ Thân Tay Chẽn
  'garment_nguthan_01|130 165 140 185': { scale: 1.72, originX: 50, originY: 24 },
  // Bài 6 (q3) — Hàng cúc xà cừ chạy thẳng chính giữa thân Áo Bà Ba
  'garment_baba_01|146 160 108 158': { scale: 1.52, originX: 50, originY: 36 },
  // Bài 6 (q4) — Cổ đứng lập lĩnh kín đáo của Áo Ngũ Thân
  'garment_nguthan_01|150 146 100 108': { scale: 2.35, originX: 50, originY: 1 },
};

export function getQuizZoomTransform(
  garmentId: string,
  viewBox?: string
): QuizZoomTransform {
  const normalizedVb = (viewBox || '').trim().replace(/\s+/g, ' ');
  const exact = QUIZ_ZOOM_TRANSFORMS[`${garmentId}|${normalizedVb}`];
  if (exact) return exact;
  return { scale: 1.6, originX: 50, originY: 18 };
}

/**
 * Calibrated native PNG percentage coordinates for every `locate_detail` question's hotspot pins,
 * measured directly against the isolated transparent garment PNGs in `public/assets/studio-layers/ao/`.
 */
const QUIZ_LOCATE_HOTSPOTS: Record<string, Record<string, QuizHotspotPercentCoord>> = {
  // nu-ngu-than.png (207×495): h1 cổ đứng, h2 hàng 5 khuy dọc sườn phải (trái người nhìn), h3 tay chẽn, h4 tà dưới
  loc_q1_nguthan_khuy: {
    h1: { xPct: 50, yPct: 4.5 },
    h2: { xPct: 33, yPct: 24 },
    h3: { xPct: 80, yPct: 32 },
    h4: { xPct: 52, yPct: 74 },
  },
  // nu-nhat-binh.png (313×501): h1 cổ đối khâm chữ nhật, h2 dải ngũ sắc tay áo, h3 hoa văn vai, h4 tà trước
  loc_q2_nhatbinh_co: {
    h1: { xPct: 50, yPct: 8 },
    h2: { xPct: 18, yPct: 51 },
    h3: { xPct: 76, yPct: 32 },
    h4: { xPct: 50, yPct: 68 },
  },
  // nu-giao-linh.png (288×499): h1 cổ chéo chữ V vạt đè sang phải, h2 đai thắt eo, h3 ống tay thụng, h4 tà váy dưới
  loc_q3_giaolinh_co: {
    h1: { xPct: 48, yPct: 11 },
    h2: { xPct: 50, yPct: 29 },
    h3: { xPct: 20, yPct: 47 },
    h4: { xPct: 50, yPct: 78 },
  },
  // nu-tu-than.png (270×500): h1 áo yếm lót trong, h2 nút buộc ngang eo, h3 ống tay, h4 tà áo phía dưới
  loc_q4_tuthan_buoc: {
    h1: { xPct: 50, yPct: 12 },
    h2: { xPct: 50, yPct: 26 },
    h3: { xPct: 24, yPct: 33 },
    h4: { xPct: 50, yPct: 78 },
  },
  // nu-ba-ba.png (287×320): h1 cổ áo, h2 hàng cúc giữa thân, h3 túi đắp bo góc trước bụng, h4 ống tay dài
  loc_q5_baba_tui: {
    h1: { xPct: 50, yPct: 14 },
    h2: { xPct: 50, yPct: 42 },
    h3: { xPct: 64, yPct: 79 },
    h4: { xPct: 17, yPct: 58 },
  },
  // nu-nhat-binh.png (313×501): h1 cổ đối khâm, h2 dải viền ngũ sắc ở tay áo, h3 nẹp dọc giữa ngực, h4 chân tà dưới
  cmp_q2_locate_ngusac_tay: {
    h1: { xPct: 50, yPct: 8 },
    h2: { xPct: 82, yPct: 51 },
    h3: { xPct: 50, yPct: 25 },
    h4: { xPct: 50, yPct: 84 },
  },
};

export function getQuizLocateHotspotCoords(
  questionId: string,
  hotspotId: string
): QuizHotspotPercentCoord | null {
  return QUIZ_LOCATE_HOTSPOTS[questionId]?.[hotspotId] || null;
}
