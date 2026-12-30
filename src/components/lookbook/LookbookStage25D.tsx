/**
 * LookbookStage25D Component — Sân Khấu Lookbook 2.5D Di Sản Cao Cấp (PNG Thống Nhất)
 *
 * Replaces all legacy SVG character illustrations in "Cảm Hứng Di Sản – Lookbook 2.5D"
 * with the exact unified high-resolution PNG layered character system from Studio Phối Đồ
 * (`LayeredAvatarStage`), wrapped in a luxury Vietnamese editorial 2.5D stage:
 *  - Deep lacquer burgundy & warm bronze lighting tailored to the outfit's primary color
 *  - Subtle gilded geometric heritage frame on the back depth plane
 *  - Smooth two-plane 2.5D pointer parallax that moves background vs. composite character
 *    without ever detaching or misaligning individual garment/accessory layers
 *  - Soft grounded contact shadow right beneath the character's soles
 *  - Generous framing so tall hats (Nón Lá, Khăn Vấn), flowing hems, fans, and bags never clip
 */

import React, { useCallback, useRef, useState } from 'react';
import { StudioGender } from '../../data/studioLayerRegistry';
import { Outfit } from '../../types';
import { LayeredAvatarStage } from '../avatar/LayeredAvatarStage';

export interface LookbookStage25DProps {
  outfit: Partial<Outfit>;
  gender?: StudioGender;
  /** 'editorial-25d' = luxury dark lacquer Lookbook 2.5D backdrop; 'studio-stage' = warm heritage gallery backdrop */
  variant?: 'editorial-25d' | 'studio-stage';
  /** Enable subtle 2.5D hover parallax (auto-ignored on touch / reduced motion) */
  interactive?: boolean;
  /** Magnify upper/full character cleanly in detail modal */
  isZoomed?: boolean;
  /** Image loading hint for grid performance */
  loading?: 'eager' | 'lazy';
  className?: string;
}

export const LookbookStage25D: React.FC<LookbookStage25DProps> = ({
  outfit,
  gender: propGender,
  variant = 'editorial-25d',
  interactive = true,
  isZoomed = false,
  loading = 'lazy',
  className = 'w-full h-full',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; px: number; py: number; active: boolean }>({
    rx: 0,
    ry: 0,
    px: 0,
    py: 0,
    active: false,
  });

  const resolvedGender: StudioGender =
    propGender ||
    (outfit.gender === 'nam' || outfit.garment?.gender === 'nam' ? 'nam' : 'nu');
  const accentHex = outfit.colorHex || outfit.garment?.colorHex || '#9E2A2B';

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || e.pointerType === 'touch') return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1
      setTilt({
        rx: -ny * 2.4,
        ry: nx * 3.2,
        px: nx,
        py: ny,
        active: true,
      });
    },
    [interactive]
  );

  const handlePointerLeave = useCallback(() => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0, active: false });
  }, []);

  const isEditorial = variant === 'editorial-25d';

  return (
    <div
      ref={containerRef}
      data-testid="lookbook-25d-stage"
      data-lookbook-variant={variant}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden select-none flex items-center justify-center ${
        isEditorial
          ? 'bg-[#16090F]'
          : 'bg-[#F4ECDC] dark:bg-[#1B1512]'
      } ${className}`}
      style={{ perspective: '1000px' }}
    >
      {/* ================= DEPTH PLANE 1: EDITORIAL BACKDROP & LIGHTING ================= */}
      {isEditorial ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-6%] transition-transform duration-300 ease-out"
          style={{
            transform: tilt.active
              ? `translate3d(${(-tilt.px * 6).toFixed(1)}px, ${(-tilt.py * 5).toFixed(1)}px, 0)`
              : 'translate3d(0, 0, 0)',
          }}
        >
          {/* Deep Burgundy Lacquer Base */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 72% 62% at 50% 38%, #341621 0%, #1D0B13 54%, #0E060A 100%)',
            }}
          />

          {/* Outfit-Tinted Ambient Halo Behind Silhouette */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 42%, ${accentHex}40 0%, ${accentHex}14 38%, transparent 68%)`,
            }}
          />

          {/* Warm Bronze Key Rim Light */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 46% 36% at 50% 24%, rgba(236, 206, 152, 0.16) 0%, rgba(212, 175, 55, 0.05) 48%, transparent 74%)',
            }}
          />

          {/* Gilded Geometric Heritage Hairline Frame */}
          <svg
            viewBox="0 0 540 720"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full opacity-40"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g stroke="#C89B42" fill="none">
              <rect x="44" y="64" width="452" height="592" strokeWidth="0.9" opacity="0.55" />
              <rect
                x="56"
                y="76"
                width="428"
                height="568"
                strokeWidth="0.6"
                strokeDasharray="3 6"
                opacity="0.4"
              />
              <polygon
                points="270,84 468,360 270,636 72,360"
                strokeWidth="0.75"
                opacity="0.34"
              />
              <line x1="44" y1="360" x2="496" y2="360" strokeWidth="0.5" opacity="0.22" />
              <line
                x1="270"
                y1="52"
                x2="270"
                y2="668"
                strokeWidth="0.5"
                strokeDasharray="4 8"
                opacity="0.18"
              />
            </g>
            {/* Subtle 4-Point Specular Heritage Star */}
            <path
              d="M452 632 Q458 636 458 642 Q458 636 464 632 Q458 628 458 622 Q458 628 452 632 Z"
              fill="#EAD5B0"
              opacity="0.6"
            />
          </svg>

          {/* Subtle Floor Stage Gradient */}
          <div
            className="absolute inset-x-0 bottom-0 h-[18%]"
            style={{
              background:
                'linear-gradient(to top, rgba(9, 4, 7, 0.72) 0%, rgba(22, 9, 15, 0.25) 55%, transparent 100%)',
            }}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${accentHex}1A 0%, transparent 66%)`,
          }}
        />
      )}

      {/* ================= DEPTH PLANE 2: UNIFIED STUDIO PNG CHARACTER ================= */}
      {/* All clothing/accessory PNG layers stay locked inside LayeredAvatarStage as ONE rigid plane */}
      <div
        className="relative z-10 w-full h-full flex items-center justify-center px-3 pt-6 pb-3 transition-transform duration-300 ease-out"
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(${(tilt.px * 3.5).toFixed(1)}px, ${(tilt.py * 2.5).toFixed(1)}px, 0)`
            : 'rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)',
          willChange: interactive ? 'transform' : undefined,
        }}
      >
        <LayeredAvatarStage
          outfit={outfit}
          gender={resolvedGender}
          isZoomed={isZoomed}
          loading={loading}
          showGroundShadow={true}
          className="w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.42)]"
        />
      </div>

      {/* ================= DEPTH PLANE 3: SUBTLE EDITORIAL SPECULAR SWEEP ================= */}
      {isEditorial && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 0.9 : 0.35,
            background: `radial-gradient(circle 220px at ${(50 + tilt.px * 26).toFixed(1)}% ${(32 + tilt.py * 20).toFixed(1)}%, rgba(250, 240, 215, 0.08) 0%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
};
