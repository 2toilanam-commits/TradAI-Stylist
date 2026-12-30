/**
 * OutfitCanvas Component - Sân Khấu Xưởng Việt Phục & Bình Phong Giấy
 * Focal atelier stage featuring:
 * - Articulated 3-panel folded paper screen ("bình phong giấy") with crisp crease shadows & brass hinges
 * - Calm ivory center panel keeping collar, sleeves, hem & fabric hues crystal clear
 * - Bespoke outer-margin Vietnamese atelier props (silk fabric bolts, swatch stack, brass shears, lacquer seal)
 * - High-contrast wooden & woven silk desk surface with grounding contact shadow beneath the mannequin
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Compass,
  Eye,
  X,
} from 'lucide-react';
import { getStudioLayerEntry } from '../../data/studioLayerRegistry';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem } from '../../types';
import { ModalPortal } from '../common/ModalPortal';
import { OutfitRenderer } from '../avatar/OutfitRenderer';
import { ItemDetailView } from '../studio/ItemDetailView';
import { CanvasControls } from './CanvasControls';
import { CompareSlider } from './CompareSlider';

export const OutfitCanvas: React.FC = () => {
  const {
    currentOutfit,
    mannequinGender,
    studioNotice,
    setStudioNotice,
    clearStudioNotice,
    resetOutfit,
    saveCurrentOutfit,
    validationResult,
  } = useOutfitStore();

  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [activeHotspot, setActiveHotspot] = useState<FashionItem | null>(null);
  const [snapshotPreview, setSnapshotPreview] = useState<boolean>(false);
  const [snapshotFlash, setSnapshotFlash] = useState<boolean>(false);

  const garmentLayerEntry = getStudioLayerEntry(currentOutfit.garment?.id, mannequinGender);
  const dominantColor =
    currentOutfit.colorHex || garmentLayerEntry?.defaultColorHex || '#9E2A2B';
  const balance = currentOutfit.culturalBalance ?? 75;

  let styleTag = 'Cân bằng phong cách';
  if (balance >= 80) {
    styleTag = 'Thiên về truyền thống';
  } else if (balance <= 60) {
    styleTag = 'Thiên về hiện đại';
  }

  const handleSnapshot = () => {
    setSnapshotFlash(true);
    setTimeout(() => setSnapshotFlash(false), 200);
    setSnapshotPreview(true);
  };

  return (
    <div className="relative w-full flex flex-col gap-1.5">
      {isCompareOpen ? (
        <CompareSlider
          currentOutfit={currentOutfit}
          onClose={() => setIsCompareOpen(false)}
        />
      ) : (
        /* MAIN PAPER FOLDING SCREEN & ATELIER DESK STAGE */
        <div
          className={`relative w-full rounded-xl overflow-hidden border border-[#CBB99B] dark:border-[#3F3229] bg-[#EAE0CC] dark:bg-[#19130F] shadow-xs transition-all duration-200 ${
            isZoomed
              ? 'h-[350px] sm:h-[400px] md:h-[415px] lg:h-[clamp(420px,55vh,520px)]'
              : 'h-[290px] sm:h-[340px] md:h-[370px] lg:h-[clamp(370px,48vh,455px)]'
          }`}
        >
          {/* Ambient Back Studio Wall behind the folding screen */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 bottom-[21%] bg-gradient-to-b from-[#E5D7BE] via-[#EFE5D1] to-[#E2D2B6] dark:from-[#16110E] dark:via-[#1C1612] dark:to-[#130E0B] pointer-events-none"
          />

          {/* LAYER 1: 3-Panel Folded Paper Screen ("Bình phong giấy" with crease depth & cast shadows) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-2.5 sm:inset-x-5 top-2.5 sm:top-3.5 bottom-[19%] flex items-stretch pointer-events-none drop-shadow-[0_10px_18px_rgba(47,32,22,0.22)]"
          >
            {/* Left Folded Screen Wing (angled darker paper tone + lacquer wood frame) */}
            <div className="w-[19%] sm:w-[22%] h-full rounded-tl-xl border-y-[3px] border-l-[3px] border-[#6A4A32] dark:border-[#4E392B] bg-gradient-to-r from-[#DFD0B4] via-[#EAE0CB] to-[#D8C5A5] dark:from-[#1F1814] dark:via-[#261E18] dark:to-[#1A1410] relative overflow-hidden">
              <div className="absolute inset-1.5 rounded-sm border border-[#B5852B]/45 dark:border-[#D8A94E]/25" />
              {/* Vertical fold shadow at crease */}
              <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-[#2F2016]/18 to-transparent dark:from-black/45" />
              {/* Brass folding hinges */}
              <span className="absolute right-0 top-[22%] w-1.5 h-5 bg-gradient-to-r from-[#C89B42] to-[#8C651D] rounded-l-xs shadow-xs" />
              <span className="absolute right-0 bottom-[22%] w-1.5 h-5 bg-gradient-to-r from-[#C89B42] to-[#8C651D] rounded-l-xs shadow-xs" />
            </div>

            {/* Center Panel behind Mannequin — calm high-contrast ivory paper so collar, sleeves & fabric pop */}
            <div className="flex-1 h-full border-y-[3px] border-x border-[#6A4A32] dark:border-[#4E392B] bg-[#FCF8EE] dark:bg-[#2B221C] paper-grain relative overflow-hidden">
              <div className="absolute inset-2 sm:inset-2.5 rounded-sm border border-[#DFD2BC] dark:border-[#3E3128]" />
              {/* Subtle top lacquer beam shadow */}
              <div className="absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-[#2F2016]/8 to-transparent dark:from-black/25" />
              {/* Gentle responsive fabric color aura behind silhouette */}
              <div
                className="absolute inset-0 opacity-14 dark:opacity-20 transition-all duration-300"
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${dominantColor} 0%, transparent 60%)`,
                }}
              />
            </div>

            {/* Right Folded Screen Wing */}
            <div className="w-[19%] sm:w-[22%] h-full rounded-tr-xl border-y-[3px] border-r-[3px] border-[#6A4A32] dark:border-[#4E392B] bg-gradient-to-l from-[#DFD0B4] via-[#EAE0CB] to-[#D8C5A5] dark:from-[#1F1814] dark:via-[#261E18] dark:to-[#1A1410] relative overflow-hidden">
              <div className="absolute inset-1.5 rounded-sm border border-[#B5852B]/45 dark:border-[#D8A94E]/25" />
              {/* Vertical fold shadow at crease */}
              <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#2F2016]/18 to-transparent dark:from-black/45" />
              {/* Brass folding hinges */}
              <span className="absolute left-0 top-[22%] w-1.5 h-5 bg-gradient-to-l from-[#C89B42] to-[#8C651D] rounded-r-xs shadow-xs" />
              <span className="absolute left-0 bottom-[22%] w-1.5 h-5 bg-gradient-to-l from-[#C89B42] to-[#8C651D] rounded-r-xs shadow-xs" />
            </div>
          </div>

          {/* LAYER 2: Bespoke Botanical Cutouts on Outer Screen Wings ONLY */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 sm:inset-x-5 top-3.5 bottom-[19%] pointer-events-none overflow-hidden"
          >
            {/* Left wing lotus & cloud motif */}
            <svg
              viewBox="0 0 90 260"
              className="absolute left-1 bottom-1 h-[62%] w-auto text-[#5E7052] dark:text-[#7E9072] opacity-55 dark:opacity-40"
              fill="none"
            >
              <path
                d="M16 254 V168 M16 212 C30 198 38 184 38 166 M16 230 C28 222 36 213 40 202"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <path
                d="M38 166 C33 153 38 141 45 136 C49 146 47 158 38 166 Z"
                fill="#E8D3BD"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M30 165 C25 156 26 146 33 142 C36 150 35 159 30 165 Z"
                fill="#E8D3BD"
                stroke="currentColor"
                strokeWidth="1.1"
              />
              <ellipse cx="24" cy="244" rx="18" ry="6" fill="currentColor" fillOpacity="0.22" />
              <path
                d="M8 44 C15 37 25 39 29 45 C34 43 40 46 41 51 C41 55 36 58 30 58 H10"
                stroke="#B5852B"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.85"
              />
            </svg>

            {/* Right wing bamboo stalks */}
            <svg
              viewBox="0 0 90 260"
              className="absolute right-1 bottom-1 h-[66%] w-auto text-[#536648] dark:text-[#768A6A] opacity-55 dark:opacity-40"
              fill="none"
            >
              <path
                d="M68 254 L64 92 M54 254 L52 124"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <path
                d="M62 150 L70 150 M63 186 L71 186 M50 170 L57 170 M51 208 L58 208"
                stroke="#FAF5EA"
                strokeWidth="1.2"
              />
              <path
                d="M64 116 C52 110 44 102 42 94 C51 96 60 103 64 116 Z M65 136 C76 129 83 121 85 113 C76 115 68 123 65 136 Z M52 148 C40 142 33 134 31 126 C40 128 48 135 52 148 Z"
                fill="currentColor"
                fillOpacity="0.35"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* LAYER 3: High-Contrast Rosewood & Woven Silk Desk Surface + Craft Props */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[22%] desk-mat-surface border-t-[3px] border-[#6A4A32] dark:border-[#4E392B] pointer-events-none"
          >
            {/* Screen base shadow falling onto the tabletop */}
            <div className="absolute inset-x-4 top-0 h-3.5 bg-gradient-to-b from-[#2F2016]/25 to-transparent dark:from-black/55" />

            {/* Woven Brocade Silk Runner in center */}
            <div className="absolute inset-x-8 sm:inset-x-16 top-2 bottom-2 rounded-lg border border-[#9E2A2B]/30 dark:border-[#D8A94E]/25 bg-[#EBD9BA]/70 dark:bg-[#31241C]/80 shadow-inner" />

            {/* Grounding Contact Shadow directly beneath Mannequin Feet */}
            <div className="absolute left-1/2 top-[18%] -translate-x-1/2 w-36 sm:w-44 h-4 rounded-full bg-[#2F2016]/32 dark:bg-black/65 blur-[4px]" />

            {/* Left Desk Prop: Rolled Silk Fabric Bolts & Brass Shears (desktop / sm+) */}
            <svg
              viewBox="0 0 150 76"
              className="hidden sm:block absolute left-3 bottom-1.5 w-28 lg:w-36 h-auto drop-shadow-[0_4px_6px_rgba(47,32,22,0.28)]"
              fill="none"
            >
              {/* Shadow under fabric roll */}
              <ellipse cx="64" cy="64" rx="54" ry="7" fill="#2F2016" fillOpacity="0.22" />
              {/* Indigo/slate fabric bolt */}
              <rect x="24" y="34" width="76" height="22" rx="11" fill="#2B4162" stroke="#1A2940" strokeWidth="1.4" />
              <ellipse cx="28" cy="45" rx="6" ry="11" fill="#415C85" stroke="#1A2940" strokeWidth="1.2" />
              <circle cx="28" cy="45" r="2.2" fill="#E8DCC6" />
              {/* Vermilion silk bolt stacked on top */}
              <rect x="14" y="18" width="72" height="21" rx="10.5" fill="#9E2A2B" stroke="#6B191A" strokeWidth="1.4" />
              <ellipse cx="18" cy="28.5" rx="5.5" ry="10.5" fill="#BE3C3E" stroke="#6B191A" strokeWidth="1.2" />
              <circle cx="18" cy="28.5" r="2" fill="#F4ECDD" />
              {/* Ivory paper belly-band */}
              <rect x="46" y="17.5" width="12" height="22" rx="1.5" fill="#FAF5EA" stroke="#CBB99B" strokeWidth="1" />
              {/* Small gold swatch tucked beside */}
              <path d="M96 42 L126 36 L132 58 L102 62 Z" fill="#D4AF37" stroke="#8C651D" strokeWidth="1.2" />
            </svg>

            {/* Right Desk Prop: Folded Fabric Swatches Stack & Vermilion Seal */}
            <svg
              viewBox="0 0 140 76"
              className="hidden sm:block absolute right-3 bottom-1.5 w-26 lg:w-34 h-auto drop-shadow-[0_4px_6px_rgba(47,32,22,0.28)]"
              fill="none"
            >
              <ellipse cx="76" cy="64" rx="50" ry="7" fill="#2F2016" fillOpacity="0.22" />
              {/* Stack of 3 woven fabric swatches */}
              <rect x="34" y="42" width="66" height="16" rx="4" fill="#4F6D4A" stroke="#2F442C" strokeWidth="1.3" />
              <rect x="40" y="30" width="60" height="14" rx="4" fill="#D4AF37" stroke="#8C651D" strokeWidth="1.3" />
              <rect x="46" y="19" width="52" height="13" rx="3.5" fill="#FAF5EA" stroke="#B59F82" strokeWidth="1.3" />
              {/* Lacquer designer seal block */}
              <rect x="104" y="34" width="20" height="24" rx="3" fill="#6A4A32" stroke="#3E2A1B" strokeWidth="1.3" />
              <rect x="108" y="30" width="12" height="5" rx="1.5" fill="#9E2A2B" />
              <rect x="109" y="42" width="10" height="10" rx="1" stroke="#D8A94E" strokeWidth="1" />
            </svg>
          </div>

          {/* Camera Snapshot Flash Overlay */}
          {snapshotFlash && (
            <div className="absolute inset-0 bg-[#FAF5EA] z-50 animate-out fade-out duration-200 pointer-events-none" />
          )}

          {/* Floating Controls Bar at Top Right */}
          <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-30">
            <CanvasControls
              onReset={resetOutfit}
              onToggleCompare={() => setIsCompareOpen((prev) => !prev)}
              isCompareOpen={isCompareOpen}
              onToggleZoom={() => setIsZoomed((prev) => !prev)}
              isZoomed={isZoomed}
              onSnapshot={handleSnapshot}
            />
          </div>

          {/* Top Left: Style Alignment Tag & Hotspot Toggle */}
          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-30 flex items-center gap-1.5 flex-wrap max-w-[calc(100%-145px)]">
            <div className="hidden lg:flex px-2.5 py-1.5 rounded-xl bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 backdrop-blur-md border border-[#D9CCB6] dark:border-[#3B2F27] shadow-xs items-center gap-1.5 text-[11px] font-bold">
              <Compass className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
              <span className="text-[#2F2016] dark:text-[#F4ECDD]">
                {styleTag}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowHotspots((prev) => !prev)}
              title="Bật/Tắt nhãn món đồ"
              aria-pressed={showHotspots}
              className={`p-1.5 rounded-xl backdrop-blur-md border text-xs font-bold transition-colors cursor-pointer ${
                showHotspots
                  ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#7D1E1F] dark:border-[#E5736D]/40'
                  : 'bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 text-[#7A6352] dark:text-[#A5937F] border-[#D9CCB6] dark:border-[#3B2F27]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= UNIFIED LAYERED CHARACTER STAGE (Full Head-to-Toe Fit) ================= */}
          <div className="absolute inset-0 flex items-center justify-center pt-5 sm:pt-6 pb-8 sm:pb-9 px-4 z-10 select-none">
            <div className="relative h-full aspect-[3/4] max-w-[300px] sm:max-w-[330px] flex items-center justify-center">
              <OutfitRenderer
                outfit={currentOutfit}
                gender={mannequinGender}
                isZoomed={isZoomed}
                preferStudioCharacterAsset={true}
                onLayerError={(itemName) =>
                  setStudioNotice(
                    `Không tải được ảnh lớp cho “${itemName}”. Đang giữ nguyên bộ đồ hợp lệ gần nhất.`
                  )
                }
                className="w-full h-full max-h-full transition-all duration-200 drop-shadow-[0_6px_12px_rgba(47,32,22,0.16)]"
              />

              {/* Interactive Hotspot Pins */}
              {showHotspots && (
                <>
                  {currentOutfit.garment && (
                    <button
                      type="button"
                      onClick={() => setActiveHotspot(currentOutfit.garment!)}
                      className="absolute top-[34%] left-[12%] z-30 cursor-pointer hover:scale-110 transition-transform duration-150"
                      title={currentOutfit.garment.name}
                      aria-label={`Xem chi tiết ${currentOutfit.garment.name}`}
                    >
                      <span className="inline-flex rounded-full h-5 w-5 bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] text-[10px] font-bold items-center justify-center shadow-sm border border-[#FAF5EA]/85">
                        1
                      </span>
                    </button>
                  )}

                  {currentOutfit.bottom && (
                    <button
                      type="button"
                      onClick={() => setActiveHotspot(currentOutfit.bottom!)}
                      className="absolute bottom-[29%] right-[12%] z-30 cursor-pointer hover:scale-110 transition-transform duration-150"
                      title={currentOutfit.bottom.name}
                      aria-label={`Xem chi tiết ${currentOutfit.bottom.name}`}
                    >
                      <span className="inline-flex rounded-full h-5 w-5 bg-[#3D5A80] text-[#FAF5EA] text-[10px] font-bold items-center justify-center shadow-sm border border-[#FAF5EA]/85">
                        2
                      </span>
                    </button>
                  )}

                  {currentOutfit.footwear && (
                    <button
                      type="button"
                      onClick={() => setActiveHotspot(currentOutfit.footwear!)}
                      className="absolute bottom-[6%] left-[19%] z-30 cursor-pointer hover:scale-110 transition-transform duration-150"
                      title={currentOutfit.footwear.name}
                      aria-label={`Xem chi tiết ${currentOutfit.footwear.name}`}
                    >
                      <span className="inline-flex rounded-full h-5 w-5 bg-[#4F6D4A] text-[#FAF5EA] text-[10px] font-bold items-center justify-center shadow-sm border border-[#FAF5EA]/85">
                        3
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Unsupported Item / Layer Load Notice Banner */}
          {studioNotice && (
            <div
              role="alert"
              data-testid="studio-unsupported-notice"
              className="absolute top-12 inset-x-3 sm:inset-x-6 z-40 rounded-xl bg-[#FAF5EA]/98 dark:bg-[#2A1F1B]/98 border border-[#9E2A2B]/40 dark:border-[#E5736D]/45 px-3 py-2 shadow-md flex items-center justify-between gap-2 text-xs text-[#7D1E1F] dark:text-[#F8D0CE]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span className="font-medium leading-snug">{studioNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearStudioNotice}
                aria-label="Đóng thông báo"
                className="p-1 rounded-md hover:bg-[#9E2A2B]/10 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Bottom Desk Plaque: Outfit Name & Synced Color / Material */}
          <div className="absolute bottom-2 left-2.5 right-2.5 sm:left-4 sm:right-4 z-30 flex items-center justify-between gap-2 text-xs pointer-events-none">
            <div className="bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 backdrop-blur-md px-2.5 sm:px-3 py-1 rounded-xl border border-[#CBB99B] dark:border-[#3B2F27] shadow-xs pointer-events-auto min-w-0">
              <span className="font-editorial font-bold text-[11px] sm:text-xs text-[#2F2016] dark:text-[#F4ECDD] truncate block">
                {currentOutfit.garment?.name || currentOutfit.name}
              </span>
            </div>

            <div className="bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 backdrop-blur-md px-2.5 py-1 rounded-xl border border-[#CBB99B] dark:border-[#3B2F27] shadow-xs font-semibold text-[11px] sm:text-xs text-[#594233] dark:text-[#D8C9B4] pointer-events-auto shrink-0 flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs border border-black/15 dark:border-white/20 shrink-0 transition-colors duration-200"
                style={{ backgroundColor: dominantColor }}
              />
              <span className="truncate max-w-[130px] sm:max-w-[165px]">
                {currentOutfit.garment?.material || garmentLayerEntry?.defaultColorName || 'Lụa tơ tằm'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Studio Note */}
      <p className="text-[11px] text-[#7A6352] dark:text-[#A5937F] text-center italic">
        Phối độc lập áo, quần/váy, giày, mũ nón, phụ kiện và màu vải trực tiếp trên người mẫu — phom thực tế có thể khác nhẹ.
      </p>

      {/* HOTSPOT DETAIL MODAL POPUP (rendered in shared root ModalPortal above header & wardrobe) */}
      <ModalPortal
        isOpen={Boolean(activeHotspot)}
        onClose={() => setActiveHotspot(null)}
        ariaLabel={activeHotspot ? `Chi tiết ${activeHotspot.name}` : 'Chi tiết trang phục'}
        backdropClassName="bg-black/60 backdrop-blur-sm"
      >
        {activeHotspot && (
          <div
            data-testid="hotspot-detail-modal"
            className="bg-[#FAF5EA] dark:bg-[#221B17] text-[#2F2016] dark:text-[#F4ECDD] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] max-w-md w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 my-auto"
          >
            <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-[#D9CCB6] dark:border-[#3B2F27] bg-[#F5ECD9] dark:bg-[#1E1713] shrink-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D]">
                Chi tiết trang phục
              </span>
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                aria-label="Đóng chi tiết"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#E8DCC6] dark:hover:bg-[#2E241E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 flex-1 min-h-0">
              <ItemDetailView item={activeHotspot} compact />
            </div>

            <div className="px-5 py-3 border-t border-[#D9CCB6] dark:border-[#3B2F27] bg-[#FAF5EA] dark:bg-[#221B17] shrink-0">
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="w-full py-2.5 bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#9E2A2B] hover:text-[#FAF5EA] dark:hover:bg-[#D44D46] rounded-xl text-xs font-bold transition-colors border border-[#D9CCB6] dark:border-[#3B2F27] cursor-pointer"
              >
                Đóng chi tiết
              </button>
            </div>
          </div>
        )}
      </ModalPortal>

      {/* QUICK SNAPSHOT PREVIEW MODAL (rendered in shared root ModalPortal) */}
      <ModalPortal
        isOpen={snapshotPreview}
        onClose={() => setSnapshotPreview(false)}
        ariaLabel="Bản phác thảo Studio 2D"
        backdropClassName="bg-black/70 backdrop-blur-sm"
      >
        <div className="bg-[#FAF5EA] dark:bg-[#221B17] text-[#2F2016] dark:text-[#F4ECDD] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] max-w-sm w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative animate-in zoom-in-95 duration-150 text-center my-auto">
          <button
            type="button"
            onClick={() => setSnapshotPreview(false)}
            aria-label="Đóng bản xem trước"
            className="absolute top-4 right-4 text-[#7A6352] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] p-1.5 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D]">
            BẢN PHÁC THẢO STUDIO 2D
          </span>
          <h3 className="font-editorial text-lg font-bold mt-0.5 mb-3">
            {currentOutfit.name}
          </h3>

          <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#FCF8EE] dark:bg-[#1B1512] mb-3 border border-[#D9CCB6] dark:border-[#3B2F27] p-3 flex items-center justify-center">
            <OutfitRenderer
              outfit={currentOutfit}
              gender={mannequinGender}
              preferStudioCharacterAsset={true}
              className="w-full h-full"
            />
          </div>

          {!validationResult.isValid && (
            <div className="mb-3 p-3 bg-amber-500/10 dark:bg-amber-950/25 border border-amber-600/35 rounded-xl text-left flex items-start gap-2.5">
              <Compass className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                  Lưu ý cân bằng văn hóa
                </p>
                <p className="text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                  {validationResult.violations[0]?.reason ||
                    'Bản phối có yếu tố cần lưu tâm. Bạn có thể bấm "Áp dụng gợi ý thanh lịch" hoặc bật "Chế độ Phá cách" ở khung Cố vấn.'}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!validationResult.isValid}
              onClick={() => {
                if (!validationResult.isValid) return;
                saveCurrentOutfit();
                setSnapshotPreview(false);
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all ${
                validationResult.isValid
                  ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] hover:brightness-110 cursor-pointer'
                  : 'bg-[#E3D8C5] dark:bg-[#2F251E] text-[#8E7A66] cursor-not-allowed border border-[#D9CCB6] dark:border-[#3B2F27]'
              }`}
              title={!validationResult.isValid ? 'Xem gợi ý ở khung Cố Vấn Văn Hóa trước khi lưu' : 'Lưu bản phối'}
            >
              <Bookmark className="w-4 h-4" />
              {validationResult.isValid ? 'Lưu Vào Tủ Đồ' : 'Xem Cố Vấn Để Lưu'}
            </button>
            <button
              type="button"
              onClick={() => setSnapshotPreview(false)}
              className="px-4 py-2.5 bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] hover:bg-[#E3D6BE] dark:hover:bg-[#2D231D] rounded-xl text-xs font-bold border border-[#D9CCB6] dark:border-[#3B2F27] transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </ModalPortal>
    </div>
  );
};
