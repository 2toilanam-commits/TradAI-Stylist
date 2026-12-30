/**
 * Studio Layered Raster Asset Registry — Nguồn ánh xạ duy nhất cho Studio Phối Đồ
 * Maps all 41 catalog IDs (42 gender-specific item layers + 3 normalized 680×1280 base models
 * + 13 fabric-only recolor masks + front/back headwear split layers) from public/assets/studio-layers/.
 *
 * All placement coordinates are calibrated to the unified 680×1280 virtual stage
 * (centerline cx = 340, ground floor / soles y = 1250).
 */

import { FashionItem } from '../types';

export type StudioGender = 'nam' | 'nu';

export type StudioLayerCategory =
  | 'garment'
  | 'bottom'
  | 'footwear'
  | 'headwear'
  | 'accessory';

export type BaseArmOcclusionMode =
  | 'long-sleeve'
  | 'short-sleeve-male'
  | 'sleeveless'
  | 'none';

export type AccessorySlot =
  | 'headwear'
  | 'eyewear'
  | 'necklace'
  | 'right-hand'
  | 'left-hand';

export interface StageBoxTransform {
  /** Center X on 680px stage (default 340) */
  cx: number;
  /** Top Y on 1280px stage */
  y: number;
  /** Target width on 680px stage (computed from natural ratio if height is given) */
  width: number;
  /** Target height on 1280px stage */
  height: number;
  /** Optional rotation in degrees */
  rotate?: number;
}

export interface BottomClipCorridor {
  /** Stage Y around waist where garment begins covering bottom */
  waistY: number;
  /** Half-width (px from cx) of garment torso at waistY */
  waistHalfW: number;
  /** Stage Y just above garment hem where long pants/skirts may emerge */
  hemY: number;
  /** Half-width (px from cx) of garment skirt at hemY */
  hemHalfW: number;
  /** Centerline X (defaults to 340) */
  cx?: number;
}

export interface GarmentNeckCutout {
  /** Stage Y where collar opening starts */
  topY: number;
  /** Stage Y of bottom curve of the open back-collar interior */
  bottomY: number;
  /** Half-width (px from cx) of the upper inner back-collar opening */
  halfW: number;
  /** Optional bottom half-width for tapered V/U collars */
  bottomHalfW?: number;
  /** Centerline X (defaults to 340) */
  cx?: number;
}

export interface StudioLayerItemEntry {
  itemId: string;
  category: StudioLayerCategory;
  gender: StudioGender | 'unisex';
  /** High-resolution isolated PNG used for both Wardrobe thumbnail and stage layer */
  src: string;
  /** Natural image dimensions (px) */
  naturalWidth: number;
  naturalHeight: number;
  /** Layer z-index on stage */
  zIndex: number;
  /** Optional front/back split for headwear so the face/ears are never obstructed */
  backSrc?: string;
  backZIndex?: number;
  frontSrc?: string;
  frontZIndex?: number;
  /** Split left/right shoe PNGs for exact per-ankle front-facing alignment */
  leftSrc?: string;
  rightSrc?: string;
  /** Hem interaction behavior with shoes for bottoms/skirts */
  bottomHemStyle?: 'short' | 'standard' | 'wide-baggy';
  /** Optional pixel-accurate fabric-only alpha mask for garment recoloring */
  fabricMaskSrc?: string;
  /** Base arm occlusion mode for garments */
  baseArmMode?: BaseArmOcclusionMode;
  /** Exact stage Y where base arm erasure stops (above sleeve cuff so wrists connect seamlessly) */
  armEraseBottomY?: number;
  /** Optional silhouette corridor for long robes so wide skirts/pants never poke out sideways */
  bottomClipCorridor?: BottomClipCorridor;
  /** Optional stage-only back-collar cutout so real neck sits naturally inside open/ghost-mannequin collars */
  neckCutout?: GarmentNeckCutout;
  /** Garment original fabric hex & Vietnamese label */
  defaultColorHex?: string;
  defaultColorName?: string;
  /** Optional slot for mutual exclusion on accessories/headwear */
  slot?: AccessorySlot;
  /** Calibrated stage placements per gender (680×1280 coordinate space) */
  placements: Partial<Record<StudioGender, StageBoxTransform>>;
}

export const STUDIO_STAGE_WIDTH = 680;
export const STUDIO_STAGE_HEIGHT = 1280;

export const STUDIO_BASE_STAGES: Record<
  StudioGender,
  { default: string; sleeveless?: string }
> = {
  nu: {
    default: '/assets/studio-layers/base/nu-stage.webp',
    sleeveless: '/assets/studio-layers/base/nu-sleeveless-stage.webp',
  },
  nam: {
    default: '/assets/studio-layers/base/nam-stage.webp',
  },
};

function boxByHeight(
  naturalWidth: number,
  naturalHeight: number,
  height: number,
  y: number,
  cx = 340,
  rotate = 0
): StageBoxTransform {
  return {
    cx,
    y,
    width: Math.round((naturalWidth / naturalHeight) * height),
    height,
    rotate,
  };
}

function boxByWidth(
  naturalWidth: number,
  naturalHeight: number,
  width: number,
  y: number,
  cx = 340,
  rotate = 0
): StageBoxTransform {
  return {
    cx,
    y,
    width,
    height: Math.round((naturalHeight / naturalWidth) * width),
    rotate,
  };
}

/**
 * Full 42-entry layer registry covering 100% of catalog items (41 unique IDs;
 * `garment_baba_01` has dedicated `nu` and `nam` garments).
 */
export const STUDIO_LAYER_REGISTRY: StudioLayerItemEntry[] = [
  // ======================== GARMENTS — FEMALE (10) ========================
  {
    itemId: 'garment_aodai_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-ao-dai.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-ao-dai.png',
    naturalWidth: 206,
    naturalHeight: 496,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 612,
    bottomClipCorridor: { waistY: 465, waistHalfW: 82, hemY: 1052, hemHalfW: 126 },
    defaultColorHex: '#9E2A2B',
    defaultColorName: 'Đỏ Chu Sa',
    placements: {
      nu: boxByHeight(206, 496, 832, 232, 340),
    },
  },
  {
    itemId: 'garment_nguthan_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-ngu-than.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-ngu-than.png',
    naturalWidth: 207,
    naturalHeight: 495,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 612,
    bottomClipCorridor: { waistY: 465, waistHalfW: 82, hemY: 1052, hemHalfW: 128 },
    defaultColorHex: '#9E2A2B',
    defaultColorName: 'Đỏ Chu Sa',
    placements: {
      nu: boxByHeight(207, 495, 832, 232, 340),
    },
  },
  {
    itemId: 'garment_giaolinh_nu_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-giao-linh.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-giao-linh.png',
    naturalWidth: 288,
    naturalHeight: 499,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 615,
    bottomClipCorridor: { waistY: 465, waistHalfW: 90, hemY: 1066, hemHalfW: 152 },
    defaultColorHex: '#1E3A5F',
    defaultColorName: 'Xanh Chàm Cổ',
    placements: {
      nu: boxByHeight(288, 499, 848, 230, 340),
    },
  },
  {
    itemId: 'garment_nhatbinh_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-nhat-binh.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-nhat-binh.png',
    naturalWidth: 313,
    naturalHeight: 501,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 615,
    bottomClipCorridor: { waistY: 465, waistHalfW: 90, hemY: 1070, hemHalfW: 156 },
    defaultColorHex: '#1B6B5E',
    defaultColorName: 'Xanh Ngọc Cung Đình',
    placements: {
      nu: boxByHeight(313, 501, 855, 228, 340),
    },
  },
  {
    itemId: 'garment_tuthan_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-tu-than.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-tu-than.png',
    naturalWidth: 270,
    naturalHeight: 500,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 595,
    bottomClipCorridor: { waistY: 465, waistHalfW: 88, hemY: 1072, hemHalfW: 144 },
    defaultColorHex: '#8B4A2B',
    defaultColorName: 'Nâu Gụ Kinh Bắc',
    placements: {
      nu: boxByHeight(270, 500, 850, 236, 340),
    },
  },
  {
    itemId: 'garment_baba_01',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-ba-ba.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-ba-ba.png',
    naturalWidth: 287,
    naturalHeight: 320,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 558,
    defaultColorHex: '#83C5BE',
    defaultColorName: 'Xanh Ngọc Bích',
    placements: {
      nu: boxByHeight(287, 320, 378, 244, 340),
    },
  },
  {
    itemId: 'garment_baby_tee',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-baby-tee.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-baby-tee.png',
    naturalWidth: 468,
    naturalHeight: 485,
    zIndex: 40,
    baseArmMode: 'sleeveless',
    defaultColorHex: '#D97D8F',
    defaultColorName: 'Hồng Cánh Sen',
    placements: {
      nu: boxByHeight(468, 485, 256, 242, 340),
    },
  },
  {
    itemId: 'garment_corset_satin',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-yem-lua.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-yem-lua.png',
    naturalWidth: 319,
    naturalHeight: 546,
    zIndex: 40,
    baseArmMode: 'sleeveless',
    defaultColorHex: '#9E2A2B',
    defaultColorName: 'Đỏ Chu Sa',
    placements: {
      nu: boxByHeight(319, 546, 278, 230, 340),
    },
  },
  {
    itemId: 'garment_blazer_cropped',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-blazer.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-blazer.png',
    naturalWidth: 535,
    naturalHeight: 603,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 582,
    defaultColorHex: '#1A1A1A',
    defaultColorName: 'Đen Tuyền Lãnh Mỹ A',
    placements: {
      nu: boxByHeight(535, 603, 370, 248, 340),
    },
  },
  {
    itemId: 'garment_tanktop_yem',
    category: 'garment',
    gender: 'nu',
    src: '/assets/studio-layers/ao/nu-tanktop.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nu-tanktop.png',
    naturalWidth: 336,
    naturalHeight: 580,
    zIndex: 40,
    baseArmMode: 'sleeveless',
    defaultColorHex: '#F4F1EA',
    defaultColorName: 'Trắng Ngà Tơ Tằm',
    placements: {
      nu: boxByHeight(336, 580, 268, 236, 340),
    },
  },

  // ======================== GARMENTS — MALE (10) ========================
  {
    itemId: 'garment_nguthan_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-ngu-than.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-ngu-than.png',
    naturalWidth: 336,
    naturalHeight: 707,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 590,
    bottomClipCorridor: { waistY: 470, waistHalfW: 94, hemY: 1046, hemHalfW: 118 },
    defaultColorHex: '#1E3A5F',
    defaultColorName: 'Xanh Chàm Cổ',
    placements: {
      nam: boxByHeight(336, 707, 835, 224, 340),
    },
  },
  {
    itemId: 'garment_giaolinh_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-giao-linh.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-giao-linh.png',
    naturalWidth: 295,
    naturalHeight: 433,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 615,
    bottomClipCorridor: { waistY: 470, waistHalfW: 98, hemY: 1014, hemHalfW: 146 },
    neckCutout: { topY: 220, bottomY: 249, halfW: 22, bottomHalfW: 11 },
    defaultColorHex: '#2D4A3E',
    defaultColorName: 'Xanh Rêu Cổ',
    placements: {
      nam: boxByHeight(295, 433, 805, 222, 340),
    },
  },
  {
    itemId: 'garment_vienlinh_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-vien-linh.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-vien-linh.png',
    naturalWidth: 293,
    naturalHeight: 432,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 615,
    bottomClipCorridor: { waistY: 470, waistHalfW: 98, hemY: 1014, hemHalfW: 146 },
    neckCutout: { topY: 220, bottomY: 244, halfW: 22, bottomHalfW: 18 },
    defaultColorHex: '#5C2428',
    defaultColorName: 'Đỏ Rượu Trầm',
    placements: {
      nam: boxByHeight(293, 432, 804, 222, 340),
    },
  },
  {
    itemId: 'garment_nguthan_rong_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-ngu-than-rong.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-ngu-than-rong.png',
    naturalWidth: 308,
    naturalHeight: 433,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 615,
    bottomClipCorridor: { waistY: 470, waistHalfW: 98, hemY: 1022, hemHalfW: 152 },
    neckCutout: { topY: 218, bottomY: 241, halfW: 21, bottomHalfW: 17 },
    defaultColorHex: '#9E7B3B',
    defaultColorName: 'Gấm Vàng Cổ',
    placements: {
      nam: boxByHeight(308, 433, 814, 220, 340),
    },
  },
  {
    itemId: 'garment_aodai_truc_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-ao-dai-truc.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-ao-dai-truc.png',
    naturalWidth: 224,
    naturalHeight: 433,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 618,
    bottomClipCorridor: { waistY: 470, waistHalfW: 94, hemY: 960, hemHalfW: 132 },
    neckCutout: { topY: 222, bottomY: 249, halfW: 23, bottomHalfW: 17 },
    defaultColorHex: '#DFD3BE',
    defaultColorName: 'Trắng Ngà Gấm',
    placements: {
      nam: boxByHeight(224, 433, 748, 224, 340),
    },
  },
  {
    itemId: 'garment_baba_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-ba-ba.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-ba-ba.png',
    naturalWidth: 598,
    naturalHeight: 671,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 580,
    defaultColorHex: '#4E352B',
    defaultColorName: 'Nâu Trầm Nam Bộ',
    placements: {
      nam: boxByHeight(598, 671, 410, 236, 340),
    },
  },
  {
    itemId: 'garment_somi_linen_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-so-mi-linen.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-so-mi-linen.png',
    naturalWidth: 323,
    naturalHeight: 402,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 605,
    neckCutout: { topY: 220, bottomY: 253, halfW: 26, bottomHalfW: 18 },
    defaultColorHex: '#687358',
    defaultColorName: 'Xanh Ô Liu Linen',
    placements: {
      nam: boxByWidth(323, 402, 376, 222, 340),
    },
  },
  {
    itemId: 'garment_blazer_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-blazer.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-blazer.png',
    naturalWidth: 338,
    naturalHeight: 414,
    zIndex: 40,
    baseArmMode: 'long-sleeve',
    armEraseBottomY: 612,
    neckCutout: { topY: 222, bottomY: 261, halfW: 29, bottomHalfW: 14 },
    defaultColorHex: '#25334D',
    defaultColorName: 'Xanh Navy Cổ Điển',
    placements: {
      nam: boxByWidth(338, 414, 384, 224, 340),
    },
  },
  {
    itemId: 'garment_thun_dongson_nam_01',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-thun-dong-son.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-thun-dong-son.png',
    naturalWidth: 339,
    naturalHeight: 389,
    zIndex: 40,
    baseArmMode: 'short-sleeve-male',
    armEraseBottomY: 398,
    neckCutout: { topY: 230, bottomY: 258, halfW: 30, bottomHalfW: 22 },
    defaultColorHex: '#2B2A29',
    defaultColorName: 'Đen Than Wash',
    placements: {
      nam: boxByWidth(339, 389, 372, 232, 340),
    },
  },
  {
    itemId: 'garment_cuban_shirt',
    category: 'garment',
    gender: 'nam',
    src: '/assets/studio-layers/ao/nam-cuban.webp',
    fabricMaskSrc: '/assets/studio-layers/masks/nam-cuban.png',
    naturalWidth: 607,
    naturalHeight: 682,
    zIndex: 40,
    baseArmMode: 'short-sleeve-male',
    armEraseBottomY: 404,
    neckCutout: { topY: 226, bottomY: 261, halfW: 27, bottomHalfW: 16 },
    defaultColorHex: '#D5B99A',
    defaultColorName: 'Be Cát Phố Biển',
    placements: {
      nam: boxByHeight(607, 682, 416, 228, 340),
    },
  },

  // ======================== BOTTOMS & SKIRTS (11) ========================
  {
    itemId: 'bottom_silk_01',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/lua-trang.webp',
    naturalWidth: 221,
    naturalHeight: 485,
    zIndex: 30,
    bottomHemStyle: 'standard',
    placements: {
      nu: boxByHeight(221, 485, 740, 472, 340),
      nam: boxByHeight(221, 485, 740, 478, 340),
    },
  },
  {
    itemId: 'bottom_silk_02',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/lua-den.webp',
    naturalWidth: 210,
    naturalHeight: 486,
    zIndex: 30,
    bottomHemStyle: 'standard',
    placements: {
      nu: boxByHeight(210, 486, 740, 472, 340),
      nam: boxByHeight(210, 486, 740, 478, 340),
    },
  },
  {
    itemId: 'bottom_jeans_01',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/jean-suong.webp',
    naturalWidth: 187,
    naturalHeight: 488,
    zIndex: 30,
    bottomHemStyle: 'standard',
    placements: {
      nu: boxByHeight(187, 488, 740, 472, 340),
      nam: boxByHeight(187, 488, 740, 478, 340),
    },
  },
  {
    itemId: 'bottom_tailored_trousers',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/tay-cap-cao.webp',
    naturalWidth: 193,
    naturalHeight: 491,
    zIndex: 30,
    bottomHemStyle: 'standard',
    placements: {
      nu: boxByHeight(193, 491, 740, 472, 340),
      nam: boxByHeight(193, 491, 740, 478, 340),
    },
  },
  {
    itemId: 'bottom_baggy_vintage_jeans',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/jean-baggy.webp',
    naturalWidth: 258,
    naturalHeight: 488,
    zIndex: 30,
    bottomHemStyle: 'wide-baggy',
    placements: {
      nu: boxByHeight(258, 488, 745, 470, 340),
      nam: boxByHeight(258, 488, 742, 476, 340),
    },
  },
  {
    itemId: 'bottom_draping_silk_pants',
    category: 'bottom',
    gender: 'nu',
    src: '/assets/studio-layers/quan-vay/lua-draping.webp',
    naturalWidth: 325,
    naturalHeight: 490,
    zIndex: 30,
    bottomHemStyle: 'wide-baggy',
    placements: {
      nu: boxByHeight(325, 490, 740, 472, 340),
    },
  },
  {
    itemId: 'bottom_parachute_cargo',
    category: 'bottom',
    gender: 'unisex',
    src: '/assets/studio-layers/quan-vay/parachute.webp',
    naturalWidth: 316,
    naturalHeight: 492,
    zIndex: 30,
    bottomHemStyle: 'wide-baggy',
    placements: {
      nu: boxByHeight(316, 492, 742, 470, 340),
      nam: boxByHeight(316, 492, 742, 476, 340),
    },
  },
  {
    itemId: 'bottom_skirt_pleated_maxi',
    category: 'bottom',
    gender: 'nu',
    src: '/assets/studio-layers/quan-vay/vay-ly.webp',
    naturalWidth: 348,
    naturalHeight: 492,
    zIndex: 30,
    bottomHemStyle: 'standard',
    placements: {
      nu: boxByHeight(348, 492, 735, 472, 340),
    },
  },
  {
    itemId: 'bottom_skirt_cargo_a_line',
    category: 'bottom',
    gender: 'nu',
    src: '/assets/studio-layers/quan-vay/vay-kaki.webp',
    naturalWidth: 378,
    naturalHeight: 381,
    zIndex: 30,
    bottomHemStyle: 'short',
    placements: {
      nu: boxByHeight(378, 381, 370, 472, 340),
    },
  },
  {
    itemId: 'bottom_skirt_balloon_bubble',
    category: 'bottom',
    gender: 'nu',
    src: '/assets/studio-layers/quan-vay/vay-balloon.webp',
    naturalWidth: 404,
    naturalHeight: 399,
    zIndex: 30,
    bottomHemStyle: 'short',
    placements: {
      nu: boxByHeight(404, 399, 360, 470, 340),
    },
  },
  {
    itemId: 'bottom_kaki_multipocket',
    category: 'bottom',
    gender: 'nam',
    src: '/assets/studio-layers/quan-vay/kaki-cargo.webp',
    naturalWidth: 234,
    naturalHeight: 495,
    zIndex: 30,
    bottomHemStyle: 'wide-baggy',
    placements: {
      nam: boxByHeight(234, 495, 740, 478, 340),
    },
  },

  // ======================== FOOTWEAR (8 — Front-Facing Split Pairs) ========================
  {
    itemId: 'footwear_guoc_01',
    category: 'footwear',
    gender: 'nu',
    src: '/assets/studio-layers/giay/guoc-do.webp',
    leftSrc: '/assets/studio-layers/giay/guoc-do-left.webp',
    rightSrc: '/assets/studio-layers/giay/guoc-do-right.webp',
    naturalWidth: 388,
    naturalHeight: 244,
    zIndex: 20,
    placements: {
      nu: boxByWidth(388, 244, 126, 1181, 340),
    },
  },
  {
    itemId: 'footwear_sneaker_01',
    category: 'footwear',
    gender: 'unisex',
    src: '/assets/studio-layers/giay/sneaker-trang.webp',
    leftSrc: '/assets/studio-layers/giay/sneaker-trang-left.webp',
    rightSrc: '/assets/studio-layers/giay/sneaker-trang-right.webp',
    naturalWidth: 395,
    naturalHeight: 244,
    zIndex: 20,
    placements: {
      nu: boxByWidth(395, 244, 126, 1181, 340),
      nam: boxByWidth(395, 244, 214, 1173, 340),
    },
  },
  {
    itemId: 'footwear_loafer_01',
    category: 'footwear',
    gender: 'unisex',
    src: '/assets/studio-layers/giay/loafer-den.webp',
    leftSrc: '/assets/studio-layers/giay/loafer-den-left.webp',
    rightSrc: '/assets/studio-layers/giay/loafer-den-right.webp',
    naturalWidth: 411,
    naturalHeight: 219,
    zIndex: 20,
    placements: {
      nu: boxByWidth(411, 219, 126, 1181, 340),
      nam: boxByWidth(411, 219, 211, 1181, 340),
    },
  },
  {
    itemId: 'footwear_chunky_platform',
    category: 'footwear',
    gender: 'unisex',
    src: '/assets/studio-layers/giay/chunky.webp',
    leftSrc: '/assets/studio-layers/giay/chunky-left.webp',
    rightSrc: '/assets/studio-layers/giay/chunky-right.webp',
    naturalWidth: 413,
    naturalHeight: 251,
    zIndex: 20,
    placements: {
      nu: boxByWidth(413, 251, 126, 1181, 340),
      nam: boxByWidth(413, 251, 220, 1167, 340),
    },
  },
  {
    itemId: 'footwear_loafer_metal_buckle',
    category: 'footwear',
    gender: 'unisex',
    src: '/assets/studio-layers/giay/loafer-khoa.webp',
    leftSrc: '/assets/studio-layers/giay/loafer-khoa-left.webp',
    rightSrc: '/assets/studio-layers/giay/loafer-khoa-right.webp',
    naturalWidth: 409,
    naturalHeight: 207,
    zIndex: 20,
    placements: {
      nu: boxByWidth(409, 207, 126, 1181, 340),
      nam: boxByWidth(409, 207, 211, 1181, 340),
    },
  },
  {
    itemId: 'footwear_mary_jane_double_strap',
    category: 'footwear',
    gender: 'nu',
    src: '/assets/studio-layers/giay/mary-jane.webp',
    leftSrc: '/assets/studio-layers/giay/mary-jane-left.webp',
    rightSrc: '/assets/studio-layers/giay/mary-jane-right.webp',
    naturalWidth: 422,
    naturalHeight: 235,
    zIndex: 20,
    placements: {
      nu: boxByWidth(422, 235, 126, 1181, 340),
    },
  },
  {
    itemId: 'footwear_guoc_son_mai',
    category: 'footwear',
    gender: 'nu',
    src: '/assets/studio-layers/giay/guoc-son-mai.webp',
    leftSrc: '/assets/studio-layers/giay/guoc-son-mai-left.webp',
    rightSrc: '/assets/studio-layers/giay/guoc-son-mai-right.webp',
    naturalWidth: 407,
    naturalHeight: 200,
    zIndex: 20,
    placements: {
      nu: boxByWidth(407, 200, 126, 1186, 340),
    },
  },
  {
    itemId: 'footwear_chelsea_boots',
    category: 'footwear',
    gender: 'nam',
    src: '/assets/studio-layers/giay/chelsea.webp',
    leftSrc: '/assets/studio-layers/giay/chelsea-left.webp',
    rightSrc: '/assets/studio-layers/giay/chelsea-right.webp',
    naturalWidth: 404,
    naturalHeight: 316,
    zIndex: 20,
    placements: {
      nam: boxByWidth(404, 316, 215, 1127, 340),
    },
  },

  // ======================== HEADWEAR & ACCESSORIES (10) ========================
  {
    itemId: 'headwear_khanvan_01',
    category: 'headwear',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/khan-van.webp',
    backSrc: '/assets/studio-layers/phu-kien/khan-van-back.webp',
    backZIndex: 5,
    frontSrc: '/assets/studio-layers/phu-kien/khan-van-front.webp',
    frontZIndex: 70,
    naturalWidth: 395,
    naturalHeight: 320,
    zIndex: 70,
    slot: 'headwear',
    placements: {
      nu: boxByWidth(395, 320, 190, 24, 337),
      nam: boxByWidth(395, 320, 188, 16, 341),
    },
  },
  {
    itemId: 'headwear_nonla_01',
    category: 'headwear',
    gender: 'nu',
    src: '/assets/studio-layers/phu-kien/non-la.webp',
    backSrc: '/assets/studio-layers/phu-kien/non-la-back.webp',
    backZIndex: 5,
    frontSrc: '/assets/studio-layers/phu-kien/non-la-front.webp',
    frontZIndex: 70,
    naturalWidth: 389,
    naturalHeight: 444,
    zIndex: 70,
    slot: 'headwear',
    placements: {
      nu: boxByWidth(389, 444, 326, -34, 337),
    },
  },
  {
    itemId: 'headwear_nonquaithao_01',
    category: 'headwear',
    gender: 'nu',
    src: '/assets/studio-layers/phu-kien/non-quai-thao.webp',
    backSrc: '/assets/studio-layers/phu-kien/non-quai-thao-back.webp',
    backZIndex: 5,
    frontSrc: '/assets/studio-layers/phu-kien/non-quai-thao-front.webp',
    frontZIndex: 70,
    naturalWidth: 460,
    naturalHeight: 467,
    zIndex: 70,
    slot: 'headwear',
    placements: {
      nu: boxByWidth(460, 467, 304, -14, 337),
    },
  },
  {
    itemId: 'acc_quatxep_01',
    category: 'accessory',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/quat-tre.webp',
    naturalWidth: 451,
    naturalHeight: 312,
    zIndex: 55,
    slot: 'right-hand',
    placements: {
      nu: boxByWidth(451, 312, 168, 602, 486, 14),
      nam: boxByWidth(451, 312, 172, 616, 498, 16),
    },
  },
  {
    itemId: 'acc_tote_01',
    category: 'accessory',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/tui-canvas.webp',
    naturalWidth: 377,
    naturalHeight: 593,
    zIndex: 55,
    slot: 'left-hand',
    placements: {
      nu: boxByWidth(377, 593, 164, 614, 192, -3),
      nam: boxByWidth(377, 593, 172, 626, 182, -3),
    },
  },
  {
    itemId: 'acc_tuicoi_01',
    category: 'accessory',
    gender: 'nu',
    src: '/assets/studio-layers/phu-kien/tui-coi.webp',
    naturalWidth: 422,
    naturalHeight: 434,
    zIndex: 55,
    slot: 'left-hand',
    placements: {
      nu: boxByWidth(422, 434, 158, 632, 193, -4),
    },
  },
  {
    itemId: 'acc_kinhram_y2k',
    category: 'accessory',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/kinh-oval.webp',
    naturalWidth: 354,
    naturalHeight: 120,
    zIndex: 65,
    slot: 'eyewear',
    placements: {
      nu: boxByWidth(354, 120, 112, 130, 337),
      nam: boxByWidth(354, 120, 114, 118, 341),
    },
  },
  {
    itemId: 'acc_pearl_punk_choker',
    category: 'accessory',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/vong-ngoc-trai.webp',
    naturalWidth: 384,
    naturalHeight: 235,
    zIndex: 50,
    slot: 'necklace',
    placements: {
      nu: boxByWidth(384, 235, 74, 235, 340),
      nam: boxByWidth(384, 235, 90, 224, 343),
    },
  },
  {
    itemId: 'acc_silver_shoulder_bag',
    category: 'accessory',
    gender: 'nu',
    src: '/assets/studio-layers/phu-kien/tui-bac.webp',
    naturalWidth: 412,
    naturalHeight: 525,
    zIndex: 55,
    slot: 'left-hand',
    placements: {
      nu: boxByWidth(412, 525, 146, 614, 196, -4),
    },
  },
  {
    itemId: 'acc_futuristic_cyber_shades',
    category: 'accessory',
    gender: 'unisex',
    src: '/assets/studio-layers/phu-kien/kinh-cyber.webp',
    naturalWidth: 404,
    naturalHeight: 127,
    zIndex: 65,
    slot: 'eyewear',
    placements: {
      nu: boxByWidth(404, 127, 120, 130, 337),
      nam: boxByWidth(404, 127, 122, 118, 341),
    },
  },
];

/**
 * Look up the exact layer entry for an item ID and mannequin gender.
 * Handles gender-specific variants (e.g., `garment_baba_01` for `nu` vs `nam`).
 */
export function getStudioLayerEntry(
  itemId?: string | null,
  gender: StudioGender = 'nu'
): StudioLayerItemEntry | null {
  if (!itemId) return null;

  // Prefer exact gender match first (important for unisex IDs with separate nu/nam PNGs like garment_baba_01)
  const exactGender = STUDIO_LAYER_REGISTRY.find(
    (entry) => entry.itemId === itemId && entry.gender === gender && Boolean(entry.placements[gender])
  );
  if (exactGender) return exactGender;

  // Next check unisex entry that has a calibrated placement for this gender
  const unisexMatch = STUDIO_LAYER_REGISTRY.find(
    (entry) =>
      entry.itemId === itemId &&
      entry.gender === 'unisex' &&
      Boolean(entry.placements[gender])
  );
  if (unisexMatch) return unisexMatch;

  return null;
}

/**
 * Look up the thumbnail PNG entry for an item card (prefers active mannequin gender,
 * falls back to any gender entry for that item so cards outside the active gender still show a clean PNG).
 */
export function getStudioItemThumb(
  itemId?: string | null,
  gender: StudioGender = 'nu'
): StudioLayerItemEntry | null {
  if (!itemId) return null;
  const exact = getStudioLayerEntry(itemId, gender);
  if (exact) return exact;
  return STUDIO_LAYER_REGISTRY.find((entry) => entry.itemId === itemId) || null;
}

/**
 * Strict check: can this item be rendered cleanly as a high-res raster layer on the active mannequin?
 */
export function isItemSupportedInStudio(
  itemId?: string | null,
  gender: StudioGender = 'nu'
): boolean {
  const entry = getStudioLayerEntry(itemId, gender);
  return Boolean(entry && entry.placements[gender]);
}

/**
 * Get the normalized 680×1280 base character stage PNG for a given gender and garment arm mode.
 */
export function getStudioBaseStageSrc(
  gender: StudioGender,
  baseArmMode: BaseArmOcclusionMode = 'long-sleeve'
): string {
  if (gender === 'nu' && baseArmMode === 'sleeveless') {
    return STUDIO_BASE_STAGES.nu.sleeveless || STUDIO_BASE_STAGES.nu.default;
  }
  return STUDIO_BASE_STAGES[gender].default;
}

/**
 * Preload core Studio layer PNGs into browser cache for instant switching.
 */
const preloadedUrls = new Set<string>();

export function preloadStudioLayerAssets(gender?: StudioGender): void {
  if (typeof window === 'undefined') return;
  const urls: string[] = [];

  if (!gender || gender === 'nu') {
    urls.push(STUDIO_BASE_STAGES.nu.default);
    if (STUDIO_BASE_STAGES.nu.sleeveless) urls.push(STUDIO_BASE_STAGES.nu.sleeveless);
  }
  if (!gender || gender === 'nam') {
    urls.push(STUDIO_BASE_STAGES.nam.default);
  }

  for (const entry of STUDIO_LAYER_REGISTRY) {
    if (gender && entry.gender !== 'unisex' && entry.gender !== gender) continue;
    urls.push(entry.src);
    if (entry.backSrc) urls.push(entry.backSrc);
    if (entry.frontSrc) urls.push(entry.frontSrc);
    if (entry.leftSrc) urls.push(entry.leftSrc);
    if (entry.rightSrc) urls.push(entry.rightSrc);
  }

  for (const url of urls) {
    if (preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

/**
 * Audit coverage of any FashionItem list against the studio layer registry.
 */
export function auditCatalogLayerCoverage(
  items: FashionItem[],
  gender: StudioGender
): { supported: FashionItem[]; unsupported: FashionItem[] } {
  const supported: FashionItem[] = [];
  const unsupported: FashionItem[] = [];

  for (const item of items) {
    if (isItemSupportedInStudio(item.id, gender)) {
      supported.push(item);
    } else {
      unsupported.push(item);
    }
  }
  return { supported, unsupported };
}
