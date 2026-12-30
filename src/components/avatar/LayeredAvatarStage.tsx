/**
 * LayeredAvatarStage Component — Bộ Ghép Lớp Nhân Vật PNG Trong Suốt Thống Nhất
 *
 * Renders the single unified high-resolution layered dressing experience on a 680×1280 virtual stage:
 *   z=5  Back headwear (behind head/hair for wide hats like Nón Lá & Nón Quai Thao)
 *   z=10 Base mannequin (female/male, with anatomical occlusion mask for sleeves/shorts/feet)
 *   z=20 Footwear (grounded cleanly at y=1250, behind long trousers)
 *   z=30 Bottom / Skirt (waist-anchored cleanly, behind long garment hems)
 *   z=40 Garment (with pixel-accurate fabric-only masked color recoloring)
 *   z=50 Necklace / Choker
 *   z=55 Handheld / Bags (right hand fan, left hand bags — zero collision)
 *   z=65 Eyewear (aligned to eyes)
 *   z=70 Front headwear (crown/brim/ribbons, never covering face)
 *
 * Strict Error Guard: Never falls back to legacy 2D SVG mannequin. If any item image fails
 * to load, preserves the last valid layered outfit and notifies the caller.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BaseArmOcclusionMode,
  BottomClipCorridor,
  GarmentNeckCutout,
  getStudioBaseStageSrc,
  getStudioLayerEntry,
  preloadStudioLayerAssets,
  STUDIO_STAGE_HEIGHT,
  STUDIO_STAGE_WIDTH,
  StudioGender,
  StageBoxTransform,
} from '../../data/studioLayerRegistry';
import { Outfit } from '../../types';
import {
  getBaseOcclusionCutouts,
  getBottomClipPolygonPoints,
  useRecoloredGarmentSrc,
} from '../../utils/fabricRecolor';
import {
  resolveBottomBoxForFootwear,
  resolveStageFootwearLayout,
} from '../../utils/footwearLayout';

export interface LayeredAvatarStageProps {
  outfit?: Partial<Outfit>;
  gender: StudioGender;
  isZoomed?: boolean;
  className?: string;
  loading?: 'eager' | 'lazy';
  showGroundShadow?: boolean;
  onLayerError?: (itemName: string) => void;
}

interface ResolvedStageLayer {
  key: string;
  itemId: string;
  itemName: string;
  slotType:
    | 'headwear-back'
    | 'footwear'
    | 'footwear-left'
    | 'footwear-right'
    | 'bottom'
    | 'garment'
    | 'accessory'
    | 'headwear-front';
  src: string;
  zIndex: number;
  box: StageBoxTransform;
}

function buildSvgAlphaMaskDataUri(
  gender: StudioGender,
  options: {
    hasShoes: boolean;
    hasBottom: boolean;
    baseArmMode: BaseArmOcclusionMode;
    armEraseBottomY?: number;
    feetClipY?: number;
  }
): string | null {
  const { eraseRects, preserveRects } = getBaseOcclusionCutouts(gender, options);
  if (eraseRects.length === 0) return null;

  const eraseMarkup = eraseRects
    .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="black"/>`)
    .join('');
  const preserveMarkup = preserveRects
    .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="white"/>`)
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${STUDIO_STAGE_WIDTH} ${STUDIO_STAGE_HEIGHT}"><defs><mask id="m"><rect width="${STUDIO_STAGE_WIDTH}" height="${STUDIO_STAGE_HEIGHT}" fill="white"/>${eraseMarkup}${preserveMarkup}</mask></defs><rect width="${STUDIO_STAGE_WIDTH}" height="${STUDIO_STAGE_HEIGHT}" fill="white" mask="url(#m)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Builds an SVG alpha mask mapped directly onto the bottom layer's stage bounding box
 * so wide skirts/pants stay neatly tucked inside long robes above the robe hem.
 */
function buildBottomClipMaskDataUri(
  bottomBox: StageBoxTransform,
  corridor: BottomClipCorridor
): string {
  const left = bottomBox.cx - bottomBox.width / 2;
  const pts = getBottomClipPolygonPoints(corridor)
    .map(([x, y]) => `${x},${y}`)
    .join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${bottomBox.y} ${bottomBox.width} ${bottomBox.height}" preserveAspectRatio="none"><polygon points="${pts}" fill="white"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Builds an SVG alpha mask mapped directly onto a garment's stage bounding box
 * that softly knocks out opaque ghost-mannequin back-collar fabric so the model's
 * real neck sits naturally inside the collar opening.
 */
function buildGarmentNeckMaskDataUri(
  garmentBox: StageBoxTransform,
  cutout: GarmentNeckCutout
): string {
  const left = garmentBox.cx - garmentBox.width / 2;
  const w = garmentBox.width;
  const h = garmentBox.height;
  const cx = (cutout.cx ?? 340) - left;
  const topY = Math.min(-4, cutout.topY - garmentBox.y - 6);
  const botY = cutout.bottomY - garmentBox.y;
  const hw = cutout.halfW;
  const bhw = cutout.bottomHalfW ?? hw * 0.72;
  const midY = topY + (botY - topY) * 0.65;

  const d = [
    `M ${(cx - hw).toFixed(1)} ${topY.toFixed(1)}`,
    `L ${(cx + hw).toFixed(1)} ${topY.toFixed(1)}`,
    `Q ${(cx + hw).toFixed(1)} ${midY.toFixed(1)} ${(cx + bhw).toFixed(1)} ${(botY - 3).toFixed(1)}`,
    `Q ${cx.toFixed(1)} ${(botY + 5).toFixed(1)} ${(cx - bhw).toFixed(1)} ${(botY - 3).toFixed(1)}`,
    `Q ${(cx - hw).toFixed(1)} ${midY.toFixed(1)} ${(cx - hw).toFixed(1)} ${topY.toFixed(1)}`,
    'Z',
  ].join(' ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="none"><defs><mask id="nm"><rect width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="white"/><path d="${d}" fill="black"/></mask></defs><rect width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="white" mask="url(#nm)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function boxToPercentageStyle(
  box: StageBoxTransform,
  zIndex: number
): React.CSSProperties {
  const leftPct = ((box.cx - box.width / 2) / STUDIO_STAGE_WIDTH) * 100;
  const topPct = (box.y / STUDIO_STAGE_HEIGHT) * 100;
  const widthPct = (box.width / STUDIO_STAGE_WIDTH) * 100;
  const heightPct = (box.height / STUDIO_STAGE_HEIGHT) * 100;

  return {
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    height: `${heightPct}%`,
    zIndex,
    transform: box.rotate ? `rotate(${box.rotate}deg)` : undefined,
    transformOrigin: 'center center',
  };
}

export const LayeredAvatarStage: React.FC<LayeredAvatarStageProps> = ({
  outfit,
  gender,
  isZoomed = false,
  className = 'w-full h-full',
  loading = 'eager',
  showGroundShadow = false,
  onLayerError,
}) => {
  const [failedSrcs, setFailedSrcs] = useState<Set<string>>(() => new Set());
  const lastValidOutfitRef = useRef<{ gender: StudioGender; outfit: Partial<Outfit> } | null>(null);

  useEffect(() => {
    if (loading === 'eager') {
      preloadStudioLayerAssets(gender);
    }
  }, [gender, loading]);

  // Determine effective outfit — if current garment is unmapped or failed, preserve last valid outfit of same gender
  const rawGarmentEntry = getStudioLayerEntry(outfit?.garment?.id, gender);
  const garmentFailed = Boolean(rawGarmentEntry && failedSrcs.has(rawGarmentEntry.src));

  const effectiveOutfit = useMemo<Partial<Outfit>>(() => {
    if (outfit && (!outfit.garment || (rawGarmentEntry && !garmentFailed))) {
      lastValidOutfitRef.current = { gender, outfit };
      return outfit;
    }
    if (lastValidOutfitRef.current && lastValidOutfitRef.current.gender === gender) {
      return lastValidOutfitRef.current.outfit;
    }
    return outfit || {};
  }, [outfit, gender, rawGarmentEntry, garmentFailed]);

  const garmentEntry = getStudioLayerEntry(effectiveOutfit.garment?.id, gender);
  const bottomEntry = getStudioLayerEntry(effectiveOutfit.bottom?.id, gender);
  const footwearEntry = getStudioLayerEntry(effectiveOutfit.footwear?.id, gender);
  const headwearEntry = getStudioLayerEntry(effectiveOutfit.headwear?.id, gender);

  const recoloredGarmentSrc = useRecoloredGarmentSrc(
    garmentEntry?.src,
    garmentEntry?.fabricMaskSrc,
    effectiveOutfit.colorHex,
    garmentEntry?.defaultColorHex
  );

  const baseArmMode: BaseArmOcclusionMode = garmentEntry?.baseArmMode || 'none';
  const baseStageSrc = getStudioBaseStageSrc(gender, baseArmMode);

  const hasValidShoes = Boolean(
    footwearEntry &&
      (footwearEntry.leftSrc && footwearEntry.rightSrc
        ? !failedSrcs.has(footwearEntry.leftSrc) && !failedSrcs.has(footwearEntry.rightSrc)
        : !failedSrcs.has(footwearEntry.src))
  );

  const footwearLayout = useMemo(
    () => (hasValidShoes ? resolveStageFootwearLayout(gender, footwearEntry?.itemId) : null),
    [gender, footwearEntry?.itemId, hasValidShoes]
  );

  const resolvedBottomBox = useMemo(() => {
    const rawBox = bottomEntry?.placements[gender];
    if (!rawBox) return null;
    return resolveBottomBoxForFootwear(rawBox, bottomEntry?.bottomHemStyle, footwearLayout);
  }, [bottomEntry, gender, footwearLayout]);

  const baseMaskUri = useMemo(
    () =>
      buildSvgAlphaMaskDataUri(gender, {
        hasShoes: hasValidShoes,
        hasBottom: Boolean(bottomEntry && !failedSrcs.has(bottomEntry.src)),
        baseArmMode,
        armEraseBottomY: garmentEntry?.armEraseBottomY,
        feetClipY: footwearLayout?.baseClipY,
      }),
    [
      gender,
      hasValidShoes,
      bottomEntry,
      baseArmMode,
      garmentEntry?.armEraseBottomY,
      footwearLayout?.baseClipY,
      failedSrcs,
    ]
  );

  const bottomMaskUri = useMemo(() => {
    if (!resolvedBottomBox || !garmentEntry?.bottomClipCorridor) return null;
    return buildBottomClipMaskDataUri(resolvedBottomBox, garmentEntry.bottomClipCorridor);
  }, [resolvedBottomBox, garmentEntry?.bottomClipCorridor]);

  const garmentMaskUri = useMemo(() => {
    const gBox = garmentEntry?.placements[gender];
    if (!gBox || !garmentEntry?.neckCutout) return null;
    return buildGarmentNeckMaskDataUri(gBox, garmentEntry.neckCutout);
  }, [garmentEntry, gender]);

  const layers = useMemo<ResolvedStageLayer[]>(() => {
    const list: ResolvedStageLayer[] = [];

    if (headwearEntry?.backSrc && headwearEntry.placements[gender] && !failedSrcs.has(headwearEntry.backSrc)) {
      list.push({
        key: `hw-back-${headwearEntry.itemId}`,
        itemId: headwearEntry.itemId,
        itemName: effectiveOutfit.headwear?.name || 'Mũ nón',
        slotType: 'headwear-back',
        src: headwearEntry.backSrc,
        zIndex: headwearEntry.backZIndex ?? 5,
        box: headwearEntry.placements[gender]!,
      });
    }

    // Strictly single active footwear pair — split into left & right shoes aligned per ankle
    if (
      footwearEntry &&
      footwearLayout &&
      footwearEntry.leftSrc &&
      footwearEntry.rightSrc &&
      !failedSrcs.has(footwearEntry.leftSrc) &&
      !failedSrcs.has(footwearEntry.rightSrc)
    ) {
      const shoeLabel = effectiveOutfit.footwear?.name || 'Giày dép';
      list.push(
        {
          key: `fw-left-${footwearEntry.itemId}-${gender}`,
          itemId: footwearEntry.itemId,
          itemName: `${shoeLabel} (trái)`,
          slotType: 'footwear-left',
          src: footwearEntry.leftSrc,
          zIndex: footwearEntry.zIndex,
          box: footwearLayout.leftBox,
        },
        {
          key: `fw-right-${footwearEntry.itemId}-${gender}`,
          itemId: footwearEntry.itemId,
          itemName: `${shoeLabel} (phải)`,
          slotType: 'footwear-right',
          src: footwearEntry.rightSrc,
          zIndex: footwearEntry.zIndex,
          box: footwearLayout.rightBox,
        }
      );
    } else if (footwearEntry?.placements[gender] && !failedSrcs.has(footwearEntry.src)) {
      list.push({
        key: `fw-${footwearEntry.itemId}`,
        itemId: footwearEntry.itemId,
        itemName: effectiveOutfit.footwear?.name || 'Giày dép',
        slotType: 'footwear',
        src: footwearEntry.src,
        zIndex: footwearEntry.zIndex,
        box: footwearEntry.placements[gender]!,
      });
    }

    if (bottomEntry && resolvedBottomBox && !failedSrcs.has(bottomEntry.src)) {
      list.push({
        key: `bt-${bottomEntry.itemId}`,
        itemId: bottomEntry.itemId,
        itemName: effectiveOutfit.bottom?.name || 'Quần / Váy',
        slotType: 'bottom',
        src: bottomEntry.src,
        zIndex: bottomEntry.zIndex,
        box: resolvedBottomBox,
      });
    }

    if (garmentEntry?.placements[gender] && recoloredGarmentSrc && !failedSrcs.has(garmentEntry.src)) {
      list.push({
        key: `gm-${garmentEntry.itemId}-${gender}`,
        itemId: garmentEntry.itemId,
        itemName: effectiveOutfit.garment?.name || 'Áo chính',
        slotType: 'garment',
        src: recoloredGarmentSrc,
        zIndex: garmentEntry.zIndex,
        box: garmentEntry.placements[gender]!,
      });
    }

    const accessories = effectiveOutfit.accessories || [];
    for (const acc of accessories) {
      const entry = getStudioLayerEntry(acc.id, gender);
      // Enforce single-footwear rule: never render footwear entries through accessories
      if (!entry || entry.category === 'footwear' || !entry.placements[gender] || failedSrcs.has(entry.src)) {
        continue;
      }
      list.push({
        key: `acc-${entry.itemId}`,
        itemId: entry.itemId,
        itemName: acc.name,
        slotType: 'accessory',
        src: entry.src,
        zIndex: entry.zIndex,
        box: entry.placements[gender]!,
      });
    }

    if (headwearEntry?.placements[gender]) {
      const frontSrc = headwearEntry.frontSrc || headwearEntry.src;
      if (!failedSrcs.has(frontSrc)) {
        list.push({
          key: `hw-front-${headwearEntry.itemId}`,
          itemId: headwearEntry.itemId,
          itemName: effectiveOutfit.headwear?.name || 'Mũ / Khăn vấn',
          slotType: 'headwear-front',
          src: frontSrc,
          zIndex: headwearEntry.frontZIndex ?? headwearEntry.zIndex,
          box: headwearEntry.placements[gender]!,
        });
      }
    }

    return list;
  }, [
    headwearEntry,
    footwearEntry,
    footwearLayout,
    bottomEntry,
    resolvedBottomBox,
    garmentEntry,
    recoloredGarmentSrc,
    effectiveOutfit,
    gender,
    failedSrcs,
  ]);

  const handleImgError = (src: string, itemName: string) => {
    setFailedSrcs((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });
    onLayerError?.(itemName);
  };

  return (
    <div
      data-testid="studio-layered-stage"
      data-gender={gender}
      data-garment-id={effectiveOutfit.garment?.id || ''}
      data-bottom-id={effectiveOutfit.bottom?.id || ''}
      data-footwear-id={effectiveOutfit.footwear?.id || ''}
      data-headwear-id={effectiveOutfit.headwear?.id || ''}
      data-color-hex={effectiveOutfit.colorHex || ''}
      className={`relative flex items-center justify-center select-none ${className}`}
    >
      {/* Unified 680×1280 stage box with generous top padding room for tall hats (Nón Lá / Nón Quai Thao) */}
      <div
        className={`relative h-full max-w-full aspect-[680/1280] pt-[4.2%] overflow-visible transition-transform duration-200 ${
          isZoomed ? 'scale-[1.18] origin-[50%_20%]' : 'scale-100 origin-center'
        }`}
      >
        <div className="relative w-full h-full overflow-visible">
          {/* Soft Ground Contact Shadow beneath soles (enabled in Lookbook / Gallery views) */}
          {showGroundShadow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full"
              style={{
                bottom: '1.1%',
                width: gender === 'nam' ? '50%' : '42%',
                height: '3.2%',
                zIndex: 2,
                background:
                  'radial-gradient(ellipse at center, rgba(10, 6, 4, 0.58) 0%, rgba(10, 6, 4, 0.24) 52%, rgba(10, 6, 4, 0) 78%)',
              }}
            />
          )}

          {/* Base Character Layer (z=10) with anatomical occlusion cutouts */}
          <img
            src={baseStageSrc}
            width={STUDIO_STAGE_WIDTH}
            height={STUDIO_STAGE_HEIGHT}
            alt={gender === 'nam' ? 'Người mẫu nam TradAI Stylist' : 'Người mẫu nữ TradAI Stylist'}
            data-layer-slot="base"
            data-base-mode={baseArmMode}
            loading={loading}
            decoding={loading === 'lazy' ? 'async' : 'sync'}
            draggable={false}
            style={{
              zIndex: 10,
              maskImage: baseMaskUri || undefined,
              WebkitMaskImage: baseMaskUri || undefined,
              maskSize: baseMaskUri ? '100% 100%' : undefined,
              WebkitMaskSize: baseMaskUri ? '100% 100%' : undefined,
              maskRepeat: baseMaskUri ? 'no-repeat' : undefined,
              WebkitMaskRepeat: baseMaskUri ? 'no-repeat' : undefined,
            }}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
          />

          {/* Individual Transparent PNG Clothing & Accessory Layers */}
          {layers.map((layer) => {
            const layerMask =
              layer.slotType === 'bottom'
                ? bottomMaskUri
                : layer.slotType === 'garment'
                ? garmentMaskUri
                : null;
            return (
              <img
                key={layer.key}
                src={layer.src}
                alt={layer.itemName}
                data-layer-slot={layer.slotType}
                data-layer-item-id={layer.itemId}
                loading={loading}
                decoding="async"
                draggable={false}
                onError={() => handleImgError(layer.src, layer.itemName)}
                style={{
                  ...boxToPercentageStyle(layer.box, layer.zIndex),
                  maskImage: layerMask || undefined,
                  WebkitMaskImage: layerMask || undefined,
                  maskSize: layerMask ? '100% 100%' : undefined,
                  WebkitMaskSize: layerMask ? '100% 100%' : undefined,
                  maskRepeat: layerMask ? 'no-repeat' : undefined,
                  WebkitMaskRepeat: layerMask ? 'no-repeat' : undefined,
                }}
                className="absolute max-w-none pointer-events-none select-none"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
