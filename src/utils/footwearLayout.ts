/**
 * Front-Facing Split Footwear Alignment Engine (ported from footwear.mjs)
 *
 * Maps each individual left & right shoe directly onto the visible base mannequin's
 * ankle landmarks inside the 680×1280 unified stage, computes exact per-shoe base foot
 * clipping (baseClipY), and computes per-shoe / per-pant hem ceilings (hemMaxY) so:
 *  - Every shoe grounds cleanly at y ≈ 1248 with zero height shift when switching footwear.
 *  - Zero bare toes peek out, zero double feet, zero ankle gaps.
 *  - Long pants drape lightly over shoe collars without swallowing the whole shoe.
 *  - Short skirts/shorts reveal natural legs and full shoes.
 *  - Chelsea Boots receive dedicated tall-shaft trouser draping.
 */

import type { StageBoxTransform, StudioGender } from '../data/studioLayerRegistry';

export type FootwearLayoutKey =
  | 'sneaker-trang'
  | 'loafer-den'
  | 'chunky'
  | 'loafer-khoa'
  | 'chelsea'
  | 'guoc-do'
  | 'mary-jane'
  | 'guoc-son-mai';

export type BottomHemStyle = 'short' | 'standard' | 'wide-baggy';

export interface StageBaseRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Exact bounding rectangles of the raw visible base PNGs (nam: 376×1220, nu: 347×1163)
 * inside our normalized 680×1280 stage PNGs (nam-stage.png, nu-stage.png).
 */
export const STUDIO_BASE_RECTS: Record<StudioGender, StageBaseRect> = {
  nam: { x: 153.0, y: 42.0, w: 374.0, h: 1207.9 },
  nu: { x: 161.9, y: 57.9, w: 356.2, h: 1192.2 },
};

/**
 * Exact mapping from catalog footwear IDs to footwear.mjs layout keys.
 */
export const CATALOG_FOOTWEAR_LAYOUT_KEY: Record<string, FootwearLayoutKey> = {
  footwear_sneaker_01: 'sneaker-trang',
  footwear_loafer_01: 'loafer-den',
  footwear_chunky_platform: 'chunky',
  footwear_loafer_metal_buckle: 'loafer-khoa',
  footwear_chelsea_boots: 'chelsea',
  footwear_guoc_01: 'guoc-do',
  footwear_mary_jane_double_strap: 'mary-jane',
  footwear_guoc_son_mai: 'guoc-son-mai',
};

const SHOE_DIMS: Record<FootwearLayoutKey, [number, number]> = {
  'sneaker-trang': [85, 76],
  'loafer-den': [82, 68],
  chunky: [91, 82],
  'loafer-khoa': [82, 68],
  chelsea: [86, 122],
  'guoc-do': [64, 66],
  'mary-jane': [64, 69],
  'guoc-son-mai': [64, 60],
};

export interface RawShoeFootRect {
  x: number;
  y: number;
  w: number;
  h: number;
  side: 0 | 1;
}

export interface RawShoeLayout {
  baseClip: number;
  hemMax: number;
  feet: [RawShoeFootRect, RawShoeFootRect];
}

/**
 * Exact footwear.mjs algorithm — coordinates relative to the visible base PNG.
 */
export function shoeLayout(gender: StudioGender, id: FootwearLayoutKey): RawShoeLayout {
  const male = gender === 'nam';
  const [w, h, x1, x2] = male ? [376, 1220, 123, 253] : [347, 1163, 141, 205];
  const dims = SHOE_DIMS[id];
  const width = male ? dims[0] : Math.min(59, dims[0]);
  const height = male ? dims[1] : Math.min(65, dims[1]);
  const sole = h - 2;
  const clip = h - (male ? 49 : id === 'guoc-do' ? 38 : 53);

  const feet = [x1, x2].map((x, i) => ({
    x: (x - width / 2) / w,
    y: (sole - height) / h,
    w: width / w,
    h: height / h,
    side: i as 0 | 1,
  })) as [RawShoeFootRect, RawShoeFootRect];

  return {
    baseClip: clip / h,
    hemMax: (sole - height * 0.54) / h,
    feet,
  };
}

export interface ResolvedStageFootwearLayout {
  shoeKey: FootwearLayoutKey;
  /** Exact Y on 680×1280 stage below which base mannequin bare feet are masked out */
  baseClipY: number;
  /** Exact Y ceiling on 680×1280 stage for trouser hems so shoes remain naturally visible */
  hemMaxY: number;
  /** Individual left shoe stage transform (viewer's left) */
  leftBox: StageBoxTransform;
  /** Individual right shoe stage transform (viewer's right) */
  rightBox: StageBoxTransform;
}

/**
 * Project footwear.mjs normalized coordinates directly into 680×1280 stage coordinates.
 */
export function resolveStageFootwearLayout(
  gender: StudioGender,
  footwearItemId?: string | null
): ResolvedStageFootwearLayout | null {
  if (!footwearItemId) return null;
  const shoeKey = CATALOG_FOOTWEAR_LAYOUT_KEY[footwearItemId];
  if (!shoeKey) return null;

  const raw = shoeLayout(gender, shoeKey);
  const rect = STUDIO_BASE_RECTS[gender];

  const toStageBox = (foot: RawShoeFootRect): StageBoxTransform => {
    const width = foot.w * rect.w;
    const height = foot.h * rect.h;
    const left = rect.x + foot.x * rect.w;
    const top = rect.y + foot.y * rect.h;
    return {
      cx: left + width / 2,
      y: top,
      width,
      height,
    };
  };

  return {
    shoeKey,
    baseClipY: rect.y + raw.baseClip * rect.h,
    hemMaxY: rect.y + raw.hemMax * rect.h,
    leftBox: toStageBox(raw.feet[0]),
    rightBox: toStageBox(raw.feet[1]),
  };
}

/**
 * Adjusts long trouser / wide-pant / cargo hem height cleanly around active footwear
 * so the real hem seam drapes lightly over the shoe collar without burying the shoe.
 * Short skirts/shorts are never modified.
 */
export function resolveBottomBoxForFootwear(
  baseBox: StageBoxTransform,
  hemStyle: BottomHemStyle = 'standard',
  footwearLayout?: ResolvedStageFootwearLayout | null
): StageBoxTransform {
  if (!footwearLayout || hemStyle === 'short') {
    return baseBox;
  }

  const defaultBottomY = baseBox.y + baseBox.height;
  const isChelsea = footwearLayout.shoeKey === 'chelsea';

  // Chelsea Boots have a taller shaft (height=122): allow trousers to drape neatly over the
  // elastic upper ankle while showcasing the glossy vamp & sole cleanly below.
  // Wide/baggy/cargo pants stop slightly higher than standard trousers so cuffs never hide shoes.
  const allowance = isChelsea
    ? hemStyle === 'wide-baggy'
      ? 10
      : 14
    : hemStyle === 'wide-baggy'
      ? 1
      : 5;

  const targetBottomY = Math.min(defaultBottomY, footwearLayout.hemMaxY + allowance);
  if (targetBottomY >= defaultBottomY - 0.5) {
    return baseBox;
  }

  const nextHeight = Math.max(200, targetBottomY - baseBox.y);
  return {
    ...baseBox,
    height: nextHeight,
  };
}
