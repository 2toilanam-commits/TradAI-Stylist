/**
 * Masked Fabric Recolor Engine & Layered Outfit Canvas Exporter
 *
 * 1. Recolors ONLY primary garment fabric pixels identified by per-garment alpha masks
 *    (public/assets/studio-layers/masks/*.png), preserving embroidery, 5-color sleeve bands,
 *    buttons, sashes, belts, inner tops, shadows, highlights, and fabric folds.
 * 2. Renders the complete 680×1280 layered raster mannequin to an HTML5 Canvas for
 *    crisp Lookbook 9:16 PNG export.
 */

import { useEffect, useState } from 'react';
import {
  BaseArmOcclusionMode,
  BottomClipCorridor,
  getStudioBaseStageSrc,
  getStudioLayerEntry,
  STUDIO_STAGE_HEIGHT,
  STUDIO_STAGE_WIDTH,
  StudioGender,
  StageBoxTransform,
} from '../data/studioLayerRegistry';
import { Outfit } from '../types';
import {
  resolveBottomBoxForFootwear,
  resolveStageFootwearLayout,
} from './footwearLayout';

const recolorCache = new Map<string, string>();
const loadedImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = loadedImageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      loadedImageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });
  loadedImageCache.set(src, promise);
  return promise;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function normalizeHex(hex?: string | null): string {
  return (hex || '').trim().toLowerCase();
}

/**
 * Recolor only the masked primary fabric of a garment PNG using relative luminance shading
 * so folds, highlights, silk sheen, and jacquard micro-patterns stay crisp and natural.
 */
export async function recolorGarmentFabric(
  garmentSrc: string,
  maskSrc: string,
  targetHex: string,
  defaultHex?: string
): Promise<string> {
  const normTarget = normalizeHex(targetHex);
  const normDefault = normalizeHex(defaultHex);
  if (!normTarget || !maskSrc || (normDefault && normTarget === normDefault)) {
    return garmentSrc;
  }

  const rgb = parseHexRgb(normTarget);
  if (!rgb) return garmentSrc;

  const cacheKey = `${garmentSrc}::${maskSrc}::${normTarget}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const [garmentImg, maskImg] = await Promise.all([
    loadImage(garmentSrc),
    loadImage(maskSrc),
  ]);

  const width = garmentImg.naturalWidth || garmentImg.width;
  const height = garmentImg.naturalHeight || garmentImg.height;
  if (!width || !height) return garmentSrc;

  const garmentCanvas = document.createElement('canvas');
  garmentCanvas.width = width;
  garmentCanvas.height = height;
  const gCtx = garmentCanvas.getContext('2d');
  if (!gCtx) return garmentSrc;
  gCtx.drawImage(garmentImg, 0, 0, width, height);
  const gImgData = gCtx.getImageData(0, 0, width, height);
  const gData = gImgData.data;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return garmentSrc;
  mCtx.drawImage(maskImg, 0, 0, width, height);
  const mData = mCtx.getImageData(0, 0, width, height).data;

  // Compute mean luminance of masked fabric region to preserve exact shading contrast
  let sumLum = 0;
  let weightSum = 0;
  for (let i = 0; i < gData.length; i += 4) {
    const mAlpha = mData[i + 3];
    const gAlpha = gData[i + 3];
    if (mAlpha > 128 && gAlpha > 20) {
      const lum = (0.299 * gData[i] + 0.587 * gData[i + 1] + 0.114 * gData[i + 2]) / 255;
      sumLum += lum;
      weightSum += 1;
    }
  }
  const meanLum = weightSum > 0 ? Math.max(0.18, Math.min(0.85, sumLum / weightSum)) : 0.45;

  const [tr, tg, tb] = rgb;
  const targetLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
  const isVeryLightTarget = targetLum > 0.78;
  const isVeryDarkTarget = targetLum < 0.18;

  for (let i = 0; i < gData.length; i += 4) {
    const mAlpha = mData[i + 3];
    const gAlpha = gData[i + 3];
    if (mAlpha === 0 || gAlpha === 0) continue;

    const blend = mAlpha / 255;
    const origR = gData[i];
    const origG = gData[i + 1];
    const origB = gData[i + 2];
    const origLum = (0.299 * origR + 0.587 * origG + 0.114 * origB) / 255;

    // Relative shading factor around fabric mean luminance
    const rawRel = origLum / meanLum;
    let factor: number;
    if (isVeryLightTarget) {
      // Gentle shading for ivory/white silk so it stays bright with crisp folds
      factor = 0.78 + Math.min(0.32, Math.max(-0.24, (rawRel - 1) * 0.35));
    } else if (isVeryDarkTarget) {
      // Lift dark shadows slightly so silk folds remain legible in Lãnh Mỹ A black
      factor = 0.65 + Math.min(1.45, Math.max(0, rawRel * 0.75));
    } else {
      factor = Math.max(0.28, Math.min(1.55, Math.pow(rawRel, 0.88)));
    }

    // Subtle specular lift on silk highlights
    const highlightLift = rawRel > 1.2 ? (rawRel - 1.2) * (isVeryDarkTarget ? 28 : 42) : 0;

    const newR = Math.max(0, Math.min(255, Math.round(tr * factor + highlightLift)));
    const newG = Math.max(0, Math.min(255, Math.round(tg * factor + highlightLift)));
    const newB = Math.max(0, Math.min(255, Math.round(tb * factor + highlightLift)));

    gData[i] = Math.round(origR * (1 - blend) + newR * blend);
    gData[i + 1] = Math.round(origG * (1 - blend) + newG * blend);
    gData[i + 2] = Math.round(origB * (1 - blend) + newB * blend);
  }

  gCtx.putImageData(gImgData, 0, 0);
  const dataUrl = garmentCanvas.toDataURL('image/png');
  recolorCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/**
 * React hook returning either the original garment PNG (if at default fabric color)
 * or the masked-recolored data URL (cached, race-safe).
 */
export function useRecoloredGarmentSrc(
  garmentSrc?: string,
  maskSrc?: string,
  targetHex?: string,
  defaultHex?: string
): string | undefined {
  const normTarget = normalizeHex(targetHex);
  const normDefault = normalizeHex(defaultHex);
  const needsRecolor = Boolean(
    garmentSrc && maskSrc && normTarget && (!normDefault || normTarget !== normDefault)
  );

  const cacheKey = needsRecolor ? `${garmentSrc}::${maskSrc}::${normTarget}` : '';
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!garmentSrc) return undefined;
    if (!needsRecolor) return garmentSrc;
    return recolorCache.get(cacheKey) || garmentSrc;
  });

  useEffect(() => {
    if (!garmentSrc) {
      setResolvedSrc(undefined);
      return;
    }
    if (!needsRecolor || !maskSrc || !targetHex) {
      setResolvedSrc(garmentSrc);
      return;
    }

    const cached = recolorCache.get(cacheKey);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    let cancelled = false;
    recolorGarmentFabric(garmentSrc, maskSrc, targetHex, defaultHex)
      .then((url) => {
        if (!cancelled) setResolvedSrc(url);
      })
      .catch(() => {
        if (!cancelled) setResolvedSrc(garmentSrc);
      });

    return () => {
      cancelled = true;
    };
  }, [garmentSrc, maskSrc, targetHex, defaultHex, needsRecolor, cacheKey]);

  return resolvedSrc;
}

/**
 * Shared occlusion cutout rectangles on the 680×1280 base mannequin so bare toes,
 * beige base shorts, or beige t-shirt sleeves never peek out from beneath clothing layers.
 */
export interface OcclusionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getBaseOcclusionCutouts(
  gender: StudioGender,
  options: {
    hasShoes: boolean;
    hasBottom: boolean;
    baseArmMode: BaseArmOcclusionMode;
    armEraseBottomY?: number;
    feetClipY?: number;
  }
): { eraseRects: OcclusionRect[]; preserveRects: OcclusionRect[] } {
  const eraseRects: OcclusionRect[] = [];
  const preserveRects: OcclusionRect[] = [];

  if (options.hasShoes) {
    const feetY = options.feetClipY ?? (gender === 'nu' ? 1196 : 1201);
    eraseRects.push({ x: 0, y: feetY, w: STUDIO_STAGE_WIDTH, h: STUDIO_STAGE_HEIGHT - feetY });
  }

  if (options.hasBottom) {
    if (gender === 'nu') {
      eraseRects.push({ x: 252, y: 495, w: 176, h: 220 });
    } else {
      eraseRects.push({ x: 232, y: 505, w: 216, h: 250 });
    }
  }

  if (options.baseArmMode === 'long-sleeve') {
    if (gender === 'nu') {
      const topY = 246;
      const bottomY = options.armEraseBottomY ?? 604;
      eraseRects.push({ x: 0, y: topY, w: STUDIO_STAGE_WIDTH, h: Math.max(0, bottomY - topY) });
      preserveRects.push({ x: 304, y: 240, w: 72, h: 32 });
    } else {
      const topY = 232;
      const bottomY = options.armEraseBottomY ?? 595;
      eraseRects.push({ x: 0, y: topY, w: STUDIO_STAGE_WIDTH, h: Math.max(0, bottomY - topY) });
      preserveRects.push({ x: 304, y: 228, w: 72, h: 44 });
    }
  } else if (options.baseArmMode === 'short-sleeve-male' && gender === 'nam') {
    const topY = 232;
    const bottomY = options.armEraseBottomY ?? 404;
    eraseRects.push({ x: 0, y: topY, w: STUDIO_STAGE_WIDTH, h: Math.max(0, bottomY - topY) });
    preserveRects.push({ x: 304, y: 228, w: 72, h: 40 });
  }

  return { eraseRects, preserveRects };
}

/**
 * Compute stage-space polygon points for clipping wide bottoms/skirts neatly inside
 * long robe silhouettes above the robe hem, while allowing full natural flare below the hem.
 */
export function getBottomClipPolygonPoints(
  corridor: BottomClipCorridor
): Array<[number, number]> {
  const cx = corridor.cx ?? 340;
  const ankleHalfW = corridor.hemHalfW + 12;
  return [
    [cx - corridor.waistHalfW, 0],
    [cx + corridor.waistHalfW, 0],
    [cx + corridor.waistHalfW, corridor.waistY],
    [cx + corridor.hemHalfW, corridor.hemY],
    [cx + ankleHalfW, STUDIO_STAGE_HEIGHT],
    [cx - ankleHalfW, STUDIO_STAGE_HEIGHT],
    [cx - corridor.hemHalfW, corridor.hemY],
    [cx - corridor.waistHalfW, corridor.waistY],
  ];
}

/**
 * Draw a placed layer onto a 680×1280 CanvasRenderingContext2D.
 */
function drawLayerOnStage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  box: StageBoxTransform
): void {
  ctx.save();
  const left = box.cx - box.width / 2;
  if (box.rotate) {
    const centerY = box.y + box.height / 2;
    ctx.translate(box.cx, centerY);
    ctx.rotate((box.rotate * Math.PI) / 180);
    ctx.drawImage(img, -box.width / 2, -box.height / 2, box.width, box.height);
  } else {
    ctx.drawImage(img, left, box.y, box.width, box.height);
  }
  ctx.restore();
}

/**
 * Composite the entire high-resolution layered raster outfit onto an offscreen 680×1280 canvas
 * (with extra 36px top bleed so tall Nón Lá / Nón Quai Thao never clip) for PNG Lookbook export.
 */
export async function renderLayeredOutfitToCanvas(
  outfit: Partial<Outfit>,
  gender: StudioGender
): Promise<HTMLCanvasElement> {
  const topBleed = 48;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = STUDIO_STAGE_WIDTH;
  outCanvas.height = STUDIO_STAGE_HEIGHT + topBleed;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return outCanvas;

  ctx.save();
  ctx.translate(0, topBleed);

  const garmentEntry = getStudioLayerEntry(outfit.garment?.id, gender);
  const bottomEntry = getStudioLayerEntry(outfit.bottom?.id, gender);
  const footwearEntry = getStudioLayerEntry(outfit.footwear?.id, gender);
  const headwearEntry = getStudioLayerEntry(outfit.headwear?.id, gender);
  const accEntries = (outfit.accessories || [])
    .map((acc) => getStudioLayerEntry(acc.id, gender))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const baseArmMode: BaseArmOcclusionMode = garmentEntry?.baseArmMode || 'none';
  const baseSrc = getStudioBaseStageSrc(gender, baseArmMode);
  const footwearLayout = footwearEntry
    ? resolveStageFootwearLayout(gender, footwearEntry.itemId)
    : null;

  // 1. Back headwear layer (behind head/shoulders)
  if (headwearEntry?.backSrc && headwearEntry.placements[gender]) {
    const backImg = await loadImage(headwearEntry.backSrc);
    drawLayerOnStage(ctx, backImg, headwearEntry.placements[gender]!);
  }

  // 2. Masked base character layer (with exact footwear.mjs baseClipY)
  const baseImg = await loadImage(baseSrc);
  const baseBuffer = document.createElement('canvas');
  baseBuffer.width = STUDIO_STAGE_WIDTH;
  baseBuffer.height = STUDIO_STAGE_HEIGHT;
  const bCtx = baseBuffer.getContext('2d');
  if (bCtx) {
    bCtx.drawImage(baseImg, 0, 0, STUDIO_STAGE_WIDTH, STUDIO_STAGE_HEIGHT);
    const { eraseRects, preserveRects } = getBaseOcclusionCutouts(gender, {
      hasShoes: Boolean(footwearEntry),
      hasBottom: Boolean(bottomEntry),
      baseArmMode,
      armEraseBottomY: garmentEntry?.armEraseBottomY,
      feetClipY: footwearLayout?.baseClipY,
    });
    if (eraseRects.length > 0) {
      bCtx.save();
      bCtx.globalCompositeOperation = 'destination-out';
      for (const r of eraseRects) {
        bCtx.fillRect(r.x, r.y, r.w, r.h);
      }
      bCtx.restore();
      // Restore preserved neck region from original base
      for (const p of preserveRects) {
        bCtx.drawImage(baseImg, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h);
      }
    }
    ctx.drawImage(baseBuffer, 0, 0);
  }

  // 3. Footwear (z=20) — individual left & right shoe aligned to each ankle
  if (footwearEntry && footwearLayout && footwearEntry.leftSrc && footwearEntry.rightSrc) {
    const [leftImg, rightImg] = await Promise.all([
      loadImage(footwearEntry.leftSrc),
      loadImage(footwearEntry.rightSrc),
    ]);
    drawLayerOnStage(ctx, leftImg, footwearLayout.leftBox);
    drawLayerOnStage(ctx, rightImg, footwearLayout.rightBox);
  } else if (footwearEntry?.placements[gender]) {
    const img = await loadImage(footwearEntry.src);
    drawLayerOnStage(ctx, img, footwearEntry.placements[gender]!);
  }

  // 4. Bottom / Skirt (z=30) — adapt hem height to active footwear + clip inside long robes
  if (bottomEntry?.placements[gender]) {
    const img = await loadImage(bottomEntry.src);
    const bottomBox = resolveBottomBoxForFootwear(
      bottomEntry.placements[gender]!,
      bottomEntry.bottomHemStyle,
      footwearLayout
    );
    if (garmentEntry?.bottomClipCorridor) {
      const pts = getBottomClipPolygonPoints(garmentEntry.bottomClipCorridor);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.clip();
      drawLayerOnStage(ctx, img, bottomBox);
      ctx.restore();
    } else {
      drawLayerOnStage(ctx, img, bottomBox);
    }
  }

  // 5. Primary Garment (z=40, with masked fabric recolor & optional collar neck cutout)
  if (garmentEntry?.placements[gender]) {
    const garmentBox = garmentEntry.placements[gender]!;
    const garmentUrl =
      garmentEntry.fabricMaskSrc && outfit.colorHex
        ? await recolorGarmentFabric(
            garmentEntry.src,
            garmentEntry.fabricMaskSrc,
            outfit.colorHex,
            garmentEntry.defaultColorHex
          )
        : garmentEntry.src;
    const img = await loadImage(garmentUrl);
    if (garmentEntry.neckCutout) {
      const gBuf = document.createElement('canvas');
      gBuf.width = STUDIO_STAGE_WIDTH;
      gBuf.height = STUDIO_STAGE_HEIGHT;
      const gCtx = gBuf.getContext('2d');
      if (gCtx) {
        drawLayerOnStage(gCtx, img, garmentBox);
        const c = garmentEntry.neckCutout;
        const cx = c.cx ?? 340;
        const hw = c.halfW;
        const bhw = c.bottomHalfW ?? hw * 0.72;
        const midY = c.topY + (c.bottomY - c.topY) * 0.65;
        gCtx.save();
        gCtx.globalCompositeOperation = 'destination-out';
        gCtx.beginPath();
        gCtx.moveTo(cx - hw, c.topY - 4);
        gCtx.lineTo(cx + hw, c.topY - 4);
        gCtx.quadraticCurveTo(cx + hw, midY, cx + bhw, c.bottomY - 3);
        gCtx.quadraticCurveTo(cx, c.bottomY + 5, cx - bhw, c.bottomY - 3);
        gCtx.quadraticCurveTo(cx - hw, midY, cx - hw, c.topY - 4);
        gCtx.closePath();
        gCtx.fill();
        gCtx.restore();
        ctx.drawImage(gBuf, 0, 0);
      } else {
        drawLayerOnStage(ctx, img, garmentBox);
      }
    } else {
      drawLayerOnStage(ctx, img, garmentBox);
    }
  }

  // 6. Accessories sorted by zIndex (necklace z=50, bags/fan z=55, eyewear z=65)
  const sortedAcc = [...accEntries].sort((a, b) => a.zIndex - b.zIndex);
  for (const entry of sortedAcc) {
    const box = entry.placements[gender];
    if (!box) continue;
    const img = await loadImage(entry.src);
    drawLayerOnStage(ctx, img, box);
  }

  // 7. Front headwear layer (z=70)
  if (headwearEntry?.placements[gender]) {
    const frontSrc = headwearEntry.frontSrc || headwearEntry.src;
    const frontImg = await loadImage(frontSrc);
    drawLayerOnStage(ctx, frontImg, headwearEntry.placements[gender]!);
  }

  ctx.restore();
  return outCanvas;
}
