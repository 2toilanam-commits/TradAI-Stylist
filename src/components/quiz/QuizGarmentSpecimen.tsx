/**
 * QuizGarmentSpecimen Component — Ảnh Cổ Phục PNG Tách Nền Cho Quiz Cổ Phục
 *
 * Renders the exact isolated transparent garment PNG from `studioLayerRegistry.ts`
 * (matching Studio Phối Đồ's visual quality without placing the garment on a model),
 * with optional fabric-only masked recoloring and calibrated close-up zoom framing.
 *
 * Non-spoiler guarantee: defaults to generic `alt="Minh họa cổ phục Việt"` unless the
 * caller explicitly provides a revealed label after checking.
 */

import React from 'react';
import {
  getStudioItemThumb,
  StudioGender,
} from '../../data/studioLayerRegistry';
import {
  QUIZ_GARMENT_RECOLOR_OVERRIDES,
  QuizZoomTransform,
} from '../../data/quizVisualConfig';
import { useRecoloredGarmentSrc } from '../../utils/fabricRecolor';

export interface QuizGarmentSpecimenProps {
  garmentId: string;
  gender?: StudioGender;
  /** Optional explicit recolor hex; falls back to QUIZ_GARMENT_RECOLOR_OVERRIDES if omitted */
  colorHex?: string;
  /** Optional calibrated zoom focal transform for `garment_detail_zoom` questions */
  zoom?: QuizZoomTransform;
  /** Accessible alt text (must stay generic before answer check to avoid spoilers) */
  alt?: string;
  /** Image loading strategy */
  loading?: 'eager' | 'lazy';
  /** When true, fills an exact PNG-aspect-ratio parent container 1:1 (for hotspot pin overlays) */
  fillExactBox?: boolean;
  className?: string;
}

export const QuizGarmentSpecimen: React.FC<QuizGarmentSpecimenProps> = ({
  garmentId,
  gender = 'nu',
  colorHex,
  zoom,
  alt = 'Minh họa cổ phục Việt',
  loading = 'eager',
  fillExactBox = false,
  className = '',
}) => {
  const entry = getStudioItemThumb(garmentId, gender);
  const targetHex = colorHex || QUIZ_GARMENT_RECOLOR_OVERRIDES[garmentId];

  const resolvedSrc = useRecoloredGarmentSrc(
    entry?.src,
    entry?.fabricMaskSrc,
    targetHex,
    entry?.defaultColorHex
  );

  if (!entry || !resolvedSrc) {
    return null;
  }

  // Exact 1:1 box fill mode (used inside LocateDetailPanel's native-aspect-ratio stage)
  if (fillExactBox) {
    return (
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        draggable={false}
        data-quiz-garment-png={garmentId}
        className={`w-full h-full object-contain block select-none pointer-events-none drop-shadow-[0_6px_14px_rgba(32,18,12,0.16)] ${className}`}
      />
    );
  }

  // Magnified detail inspection mode (`garment_detail_zoom`)
  if (zoom) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden rounded-xl flex items-center justify-center ${className}`}
        data-quiz-garment-zoom={garmentId}
      >
        <div
          className="relative h-full max-w-full flex items-center justify-center"
          style={{
            aspectRatio: `${entry.naturalWidth} / ${entry.naturalHeight}`,
          }}
        >
          <img
            src={resolvedSrc}
            alt={alt}
            loading={loading}
            decoding="async"
            draggable={false}
            data-quiz-garment-png={garmentId}
            className="w-full h-full object-contain select-none pointer-events-none drop-shadow-[0_8px_16px_rgba(32,18,12,0.18)]"
            style={{
              transform: `scale(${zoom.scale})`,
              transformOrigin: `${zoom.originX}% ${zoom.originY}%`,
            }}
          />
        </div>
      </div>
    );
  }

  // Full standalone garment specimen mode (Overview cards, Bài 1, Bài 2 choices, Bài 3 match tiles)
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        draggable={false}
        data-quiz-garment-png={garmentId}
        className="w-full h-full object-contain object-center select-none pointer-events-none drop-shadow-[0_8px_16px_rgba(32,18,12,0.16)]"
      />
    </div>
  );
};
