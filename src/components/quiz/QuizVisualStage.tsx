/**
 * QuizVisualStage Component - Khung Minh Họa Trang Phục Trong Quiz Cổ Phục
 * Renders authentic garment illustrations directly from the app's catalog & SVG renderer:
 *  - garment_item: Full standalone garment illustration (Lesson 1)
 *  - garment_detail_zoom: Magnified viewBox focusing on collar, lapel, buttons, or waist (Lesson 2)
 *  - occasion_outfit: Full-body mannequin outfit for occasion styling scenarios (Lesson 3)
 */

import React, { useMemo } from 'react';
import { ZoomIn } from 'lucide-react';
import { QuizVisualSpec } from '../../data/heritageQuizData';
import { getQuizZoomTransform } from '../../data/quizVisualConfig';
import { useCatalogStore } from '../../store/useCatalogStore';
import { FashionItem, Outfit } from '../../types';
import { OutfitRenderer } from '../avatar/OutfitRenderer';
import { QuizGarmentSpecimen } from './QuizGarmentSpecimen';

interface QuizVisualStageProps {
  visual: QuizVisualSpec;
  compact?: boolean;
  className?: string;
}

export const QuizVisualStage: React.FC<QuizVisualStageProps> = ({
  visual,
  compact = false,
  className = '',
}) => {
  const garments = useCatalogStore((s) => s.garments);
  const bottoms = useCatalogStore((s) => s.bottoms);
  const footwear = useCatalogStore((s) => s.footwear);
  const accessories = useCatalogStore((s) => s.accessories);

  const resolvedGarment: FashionItem | undefined = useMemo(
    () => garments.find((g) => g.id === visual.garmentId),
    [garments, visual.garmentId]
  );

  const resolvedOutfit: Partial<Outfit> | null = useMemo(() => {
    if (visual.kind !== 'occasion_outfit') return null;
    const garment =
      resolvedGarment ||
      garments[0];
    if (!garment) return null;

    const bottom = visual.bottomId
      ? bottoms.find((b) => b.id === visual.bottomId)
      : undefined;
    const foot = visual.footwearId
      ? footwear.find((f) => f.id === visual.footwearId)
      : undefined;
    const headwear = visual.headwearId
      ? accessories.find((a) => a.id === visual.headwearId)
      : undefined;
    const accList = (visual.accessoryIds || [])
      .map((id) => accessories.find((a) => a.id === id))
      .filter((item): item is FashionItem => Boolean(item));

    return {
      id: `quiz_preview_${visual.garmentId}`,
      name: garment.name,
      gender: visual.gender || garment.gender || 'nu',
      garment,
      bottom,
      footwear: foot,
      headwear,
      accessories: accList,
      colorHex: garment.colorHex,
      occasion: 'du_xuan',
      style: 'vintage',
      culturalBalance: 90,
      tags: [],
    };
  }, [visual, resolvedGarment, garments, bottoms, footwear, accessories]);

  const specimenGender = resolvedGarment?.gender === 'nam' ? 'nam' : 'nu';
  const zoomTransform =
    visual.kind === 'garment_detail_zoom'
      ? getQuizZoomTransform(visual.garmentId, visual.viewBox)
      : undefined;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl bg-[#F3EAD7] dark:bg-[#1B1512] paper-grain border border-[#D9CCB6] dark:border-[#3B2F27] flex flex-col items-center justify-center select-none ${
        compact ? 'h-44 sm:h-48 p-3' : 'h-60 sm:h-72 lg:h-full lg:min-h-[350px] p-4 sm:p-5'
      } ${className}`}
    >
      {/* Subtle parchment corner marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t border-l border-[#C5B293] dark:border-[#4A3B31]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t border-r border-[#C5B293] dark:border-[#4A3B31]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b border-l border-[#C5B293] dark:border-[#4A3B31]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b border-r border-[#C5B293] dark:border-[#4A3B31]"
      />

      {/* Visual Content */}
      <div className="w-full h-full flex items-center justify-center min-h-0">
        {visual.kind === 'garment_item' && (
          <QuizGarmentSpecimen
            garmentId={visual.garmentId}
            gender={specimenGender}
            loading={compact ? 'lazy' : 'eager'}
            alt="Minh họa cổ phục Việt"
            className={compact ? 'w-full h-full max-h-[160px]' : 'w-full h-full max-h-[300px]'}
          />
        )}

        {visual.kind === 'garment_detail_zoom' && zoomTransform && (
          <QuizGarmentSpecimen
            garmentId={visual.garmentId}
            gender={specimenGender}
            zoom={zoomTransform}
            loading={compact ? 'lazy' : 'eager'}
            alt={`Cận cảnh chi tiết: ${visual.focusLabel}`}
            className={compact ? 'w-full h-full max-h-[155px]' : 'w-full h-full max-h-[290px]'}
          />
        )}

        {visual.kind === 'occasion_outfit' && resolvedOutfit && (
          <OutfitRenderer
            outfit={resolvedOutfit}
            mode="avatar"
            gender={visual.gender === 'nam' ? 'nam' : 'nu'}
            preferStudioCharacterAsset={true}
            showGroundShadow={true}
            loading={compact ? 'lazy' : 'eager'}
            altOverride={`Trang phục bối cảnh: ${visual.occasionLabel}`}
            className={compact ? 'w-full h-full max-h-[168px]' : 'w-full h-full max-h-[325px]'}
          />
        )}
      </div>

      {/* Quiet typographic bottom caption (no pill clutter) */}
      {!compact && visual.kind === 'garment_detail_zoom' && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#7A6352] dark:text-[#B9A791]">
          <ZoomIn className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D] shrink-0" />
          <span>{visual.focusLabel}</span>
        </div>
      )}

      {!compact && visual.kind === 'occasion_outfit' && (
        <div className="mt-2 text-[11px] font-medium text-[#7A6352] dark:text-[#B9A791]">
          Bối cảnh: <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">{visual.occasionLabel}</span>
        </div>
      )}
    </div>
  );
};
