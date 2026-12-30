/**
 * OutfitRenderer Component - Bộ Dựng Hình Dùng Chung Toàn Ứng Dụng
 *
 * When `preferStudioCharacterAsset` is true (Studio, Saved Looks, Compare Slider,
 * Mobile Preview, Export Modal, Item Cards & Detail View):
 *  - `mode="item"` renders the isolated high-resolution transparent PNG from studioLayerRegistry
 *    across ALL categories (Áo, Quần/Váy, Giày, Mũ/Khăn vấn, Phụ kiện).
 *  - `mode="avatar"` ALWAYS renders `<LayeredAvatarStage />` — zero fallback to legacy SVG mannequin.
 *
 * Quiz views that intentionally inspect legacy vector zoom crops keep their standalone SVG mode
 * when `preferStudioCharacterAsset` is false.
 */

import React, { useEffect } from 'react';
import {
  getStudioItemThumb,
  preloadStudioLayerAssets,
  StudioGender,
} from '../../data/studioLayerRegistry';
import { FashionItem, Outfit } from '../../types';
import { useOutfitStore } from '../../store/useOutfitStore';
import { AccessorySVG } from './AccessorySVG';
import { AvatarBase } from './AvatarBase';
import { BottomSVG } from './BottomSVG';
import { FootwearSVG } from './FootwearSVG';
import { GarmentSVG } from './GarmentSVG';
import { LayeredAvatarStage } from './LayeredAvatarStage';

export interface OutfitRendererProps {
  outfit?: Partial<Outfit>;
  item?: FashionItem;
  mode?: 'avatar' | 'item';
  className?: string;
  isZoomed?: boolean;
  gender?: StudioGender;
  svgRef?: React.Ref<SVGSVGElement>;
  /** Use unified high-res transparent PNG layered system (Studio, Compare, Saved, Export, Cards) */
  preferStudioCharacterAsset?: boolean;
  /** Image loading strategy for multi-card grids (defaults to eager for Studio) */
  loading?: 'eager' | 'lazy';
  /** Render subtle ground contact shadow under soles (Lookbook / Gallery) */
  showGroundShadow?: boolean;
  /** Optional alt override (e.g. generic non-spoiler alt in Quiz before checking) */
  altOverride?: string;
  /** Optional error callback when a raster layer image fails to load */
  onLayerError?: (itemName: string) => void;
}

export const OutfitRenderer: React.FC<OutfitRendererProps> = ({
  outfit,
  item,
  mode = 'avatar',
  className = 'w-full h-full',
  isZoomed = false,
  gender: propGender,
  svgRef,
  preferStudioCharacterAsset = false,
  loading = 'eager',
  showGroundShadow = false,
  altOverride,
  onLayerError,
}) => {
  const storeGender = useOutfitStore((s) => s.mannequinGender);
  const rawId = React.useId();

  useEffect(() => {
    if (preferStudioCharacterAsset && mode === 'avatar' && loading === 'eager') {
      preloadStudioLayerAssets(propGender || storeGender);
    }
  }, [preferStudioCharacterAsset, mode, propGender, storeGender, loading]);

  // ================= MODE 1: STANDALONE ITEM THUMBNAIL =================
  if (mode === 'item' && item) {
    if (preferStudioCharacterAsset) {
      const itemGender: StudioGender =
        propGender ||
        (item.gender === 'nam' || item.gender === 'nu' ? item.gender : storeGender || 'nu');
      const thumbAsset = getStudioItemThumb(item.id, itemGender);
      if (thumbAsset) {
        return (
          <img
            src={thumbAsset.src}
            width={thumbAsset.naturalWidth}
            height={thumbAsset.naturalHeight}
            alt={altOverride ?? item.name}
            data-testid="studio-item-thumb"
            data-studio-item-id={thumbAsset.itemId}
            data-studio-category={thumbAsset.category}
            loading={loading}
            decoding="async"
            draggable={false}
            className={`object-contain object-center select-none pointer-events-none ${className}`}
          />
        );
      }
    }

    // Legacy standalone SVG rendering (used only when preferStudioCharacterAsset=false, e.g. Quiz detail crops)
    if (item.category === 'garment') {
      const gType = (item.garmentType || 'ao_dai') as string;
      const isShortTop =
        [
          'ba_ba',
          'baby_tee',
          'corset',
          'tanktop',
          'blazer',
          'cuban_shirt',
        ].includes(gType) ||
        item.id.includes('baba') ||
        item.id.includes('blazer') ||
        item.id.includes('tee') ||
        item.id.includes('corset');

      const isMidLength = gType === 'ngu_than';
      const viewBox = isShortTop
        ? '130 145 140 200'
        : isMidLength
        ? '125 140 150 340'
        : '120 135 160 410';

      return (
        <svg viewBox={viewBox} className={className} xmlns="http://www.w3.org/2000/svg">
          <GarmentSVG
            type={gType as any}
            garmentType={gType as any}
            colorHex={item.colorHex}
            gender={item.gender}
            itemId={item.id}
            isStandalone={true}
          />
        </svg>
      );
    }

    if (item.category === 'bottom') {
      const isSkirt = item.id.includes('skirt');
      const viewBox = isSkirt ? '140 250 120 250' : '140 245 120 355';
      return (
        <svg viewBox={viewBox} className={className} xmlns="http://www.w3.org/2000/svg">
          <BottomSVG id={item.id} colorHex={item.colorHex} />
        </svg>
      );
    }

    if (item.category === 'footwear') {
      return (
        <svg viewBox="150 540 100 55" className={className} xmlns="http://www.w3.org/2000/svg">
          <FootwearSVG id={item.id} colorHex={item.colorHex} />
        </svg>
      );
    }

    if (item.category === 'headwear') {
      let viewBox = '150 45 100 65';
      if (item.id === 'headwear_nonla_01') {
        viewBox = '120 20 160 100';
      } else if (item.id === 'headwear_nonquaithao_01') {
        viewBox = '110 32 180 252';
      } else if (item.id === 'headwear_khanvan_01') {
        viewBox = '152 38 96 56';
      } else if (item.id === 'headwear_beret_01') {
        viewBox = '154 42 92 52';
      }
      return (
        <svg viewBox={viewBox} className={className} xmlns="http://www.w3.org/2000/svg">
          <AccessorySVG id={item.id} colorHex={item.colorHex} />
        </svg>
      );
    }

    if (item.category === 'accessory') {
      let viewBox = '150 80 100 80';
      if (item.id === 'acc_kinhram_y2k') {
        viewBox = '165 88 70 30';
      } else if (item.id === 'acc_futuristic_cyber_shades') {
        viewBox = '156 97 88 22';
      } else if (item.id === 'acc_pearl_punk_choker') {
        viewBox = '182 146 36 30';
      } else if (item.id === 'acc_headphones_retro') {
        viewBox = '155 168 90 48';
      } else if (item.id === 'acc_daychuyen_ngoctrai') {
        viewBox = '180 180 40 30';
      } else if (item.id === 'acc_silver_shoulder_bag') {
        viewBox = '118 176 54 74';
      } else if (item.id === 'acc_quatxep_01') {
        viewBox = '232 286 86 134';
      } else if (item.id === 'acc_tote_01' || item.id === 'acc_tuicoi_01') {
        viewBox = '126 336 52 100';
      } else if (item.id === 'acc_vongngoc_01') {
        viewBox = '225 275 30 60';
      }

      return (
        <svg viewBox={viewBox} className={className} xmlns="http://www.w3.org/2000/svg">
          <AccessorySVG id={item.id} colorHex={item.colorHex} />
        </svg>
      );
    }
  }

  // ================= MODE 2: FULL DRESSED AVATAR =================
  const garment = outfit?.garment;
  const garmentColor = outfit?.colorHex || garment?.colorHex || '#C53030';
  const bottom = outfit?.bottom;
  const footwear = outfit?.footwear;
  const headwear = outfit?.headwear;
  const accessories = outfit?.accessories || [];
  const outfitGender =
    outfit?.gender === 'nam' || outfit?.gender === 'nu' ? outfit.gender : undefined;
  const garmentGender =
    garment?.gender === 'nam' || garment?.gender === 'nu' ? garment.gender : undefined;
  const gender: StudioGender = propGender || outfitGender || garmentGender || storeGender || 'nu';

  // UNIFIED LAYERED RASTER MANNEQUIN — Zero fallback to legacy SVG mannequin in Studio
  if (preferStudioCharacterAsset) {
    return (
      <LayeredAvatarStage
        outfit={outfit}
        gender={gender}
        isZoomed={isZoomed}
        className={className}
        loading={loading}
        showGroundShadow={showGroundShadow}
        onLayerError={onLayerError}
      />
    );
  }

  // Legacy 2D SVG Avatar (only when preferStudioCharacterAsset=false, e.g. Quiz occasion card)
  const viewBox = isZoomed ? '70 20 260 590' : '0 0 400 640';
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const glowId = `glow-${safeId}`;
  const clothingShadowId = `clothing-depth-shadow-${safeId}`;
  const accessoryShadowId = `accessory-contact-shadow-${safeId}`;

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={garmentColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor="transparent" stopOpacity="0" />
        </radialGradient>

        <filter id={clothingShadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#0A0812" floodOpacity="0.4" />
        </filter>

        <filter id={accessoryShadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#000000" floodOpacity="0.45" />
        </filter>
      </defs>

      <circle cx="200" cy="260" r="170" fill={`url(#${glowId})`} />

      <AvatarBase
        gender={gender}
        skinTone="#F6D2BD"
        hairColor="#1A1822"
        underwearColor="#242132"
        showUnderwear={!garment && !bottom}
        showHeadband={gender !== 'nam'}
      />

      {bottom && (
        <g className="layer-bottom">
          <BottomSVG id={bottom.id} colorHex={bottom.colorHex} />
        </g>
      )}

      {footwear && (
        <g className="layer-footwear">
          <FootwearSVG id={footwear.id} colorHex={footwear.colorHex} />
        </g>
      )}

      {garment && (
        <g className="layer-garment" filter={`url(#${clothingShadowId})`}>
          <GarmentSVG
            type={garment.garmentType || 'ao_dai'}
            garmentType={garment.garmentType || 'ao_dai'}
            colorHex={garmentColor}
            gender={garment.gender || (gender as any)}
            itemId={garment.id}
          />
        </g>
      )}

      {accessories.length > 0 && (
        <g className="layer-accessories" filter={`url(#${accessoryShadowId})`}>
          {accessories.map((acc) => (
            <AccessorySVG key={acc.id} id={acc.id} colorHex={acc.colorHex} />
          ))}
        </g>
      )}

      {headwear && (
        <g className="layer-headwear" filter={`url(#${accessoryShadowId})`}>
          <AccessorySVG id={headwear.id} colorHex={headwear.colorHex} />
        </g>
      )}
    </svg>
  );
};
