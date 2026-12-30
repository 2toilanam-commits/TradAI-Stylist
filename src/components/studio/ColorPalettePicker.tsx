/**
 * ColorPalettePicker Component - Bảng Miếng Vải Mẫu Sắc Độ Việt
 * Displays available colors as clickable physical fabric swatch mounts ("miếng vải mẫu").
 * Recolors ONLY the primary fabric of the active garment via pixel-accurate fabric masks.
 */

import React from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { getStudioLayerEntry } from '../../data/studioLayerRegistry';
import { useOutfitStore } from '../../store/useOutfitStore';

export interface VietnameseColor {
  id: string;
  name: string;
  colorHex: string;
  meaning: string;
  badge: string;
  textColorClass?: string;
}

export const VIETNAMESE_PALETTES: VietnameseColor[] = [
  {
    id: 'do_chu_sa',
    name: 'Đỏ Chu Sa',
    colorHex: '#9E2A2B',
    meaning: 'Sắc son kinh điển của hỷ sự, vượng khí và may mắn ngày đầu năm.',
    badge: 'Kinh Điển Tết',
  },
  {
    id: 'vang_hoang_yen',
    name: 'Vàng Hoàng Yến',
    colorHex: '#D4AF37',
    meaning: 'Màu ánh kim vương giả triều Nguyễn, đại diện cho phù sa trù phú.',
    badge: 'Vương Giả',
  },
  {
    id: 'xanh_cham_co',
    name: 'Xanh Chàm Cổ',
    colorHex: '#1E3A5F',
    meaning: 'Sắc chàm đoan chính của giới trí thức xưa, sâu thẳm và nho nhã.',
    badge: 'Nho Nhã',
  },
  {
    id: 'hong_canh_sen',
    name: 'Hồng Cánh Sen',
    colorHex: '#D97D8F',
    meaning: 'Sắc hoa sen thanh khiết và hoa đào e ấp, tôn vinh nét duyên ngầm.',
    badge: 'Duyên Dáng',
  },
  {
    id: 'trang_nga',
    name: 'Trắng Ngà Tơ Tằm',
    colorHex: '#F4F1EA',
    meaning: 'Màu tơ lụa thô mộc tự nhiên, thuần khiết và thanh thoát bền vững.',
    badge: 'Thuần Khiết',
    textColorClass: 'text-[#2F2016]',
  },
  {
    id: 'den_tuyen',
    name: 'Đen Tuyền Lãnh Mỹ A',
    colorHex: '#1A1A1A',
    meaning: 'Huyền thoại lụa Nam Bộ nhuộm mủ trái mặc nưa, đen bóng như huyền ngọc.',
    badge: 'Huyền Thoại',
  },
  {
    id: 'xanh_ngoc_bich',
    name: 'Xanh Ngọc Bích',
    colorHex: '#83C5BE',
    meaning: 'Màu ngọc cẩm thạch và dòng sông xuân phương Nam, tươi mới trẻ trung.',
    badge: 'Sinh Khí',
    textColorClass: 'text-[#2F2016]',
  },
  {
    id: 'tim_hoang_gia',
    name: 'Tím Cố Đô',
    colorHex: '#5C3D75',
    meaning: 'Sắc tím xứ Huế thâm trầm, mang chiều sâu hoài niệm đầy chất thơ.',
    badge: 'Thơ Mộng',
  },
];

const FALLBACK_COLOR_NAMES: Record<string, string> = {
  '#c53030': 'Đỏ Son',
  '#c5222e': 'Đỏ Son',
  '#b91c1c': 'Đỏ Thắm',
  '#2c3e50': 'Xanh Lam Chàm',
  '#2b4162': 'Lam Chàm',
  '#1b6b5e': 'Xanh Ngọc Cung Đình',
  '#8b4a2b': 'Nâu Gụ Kinh Bắc',
  '#4e352b': 'Nâu Trầm Nam Bộ',
  '#d5b99a': 'Be Cát Phố Biển',
  '#1f2937': 'Than Chì',
  '#a67c52': 'Nâu Đất Kinh Bắc',
  '#7bbcb0': 'Xanh Ngọc Nam Bộ',
  '#f472b6': 'Hồng Phấn',
  '#fdf6e3': 'Trắng Kem',
};

function getColorDisplayName(hex?: string, defaultName?: string, defaultHex?: string): string {
  if (!hex) return defaultName || 'Đỏ Chu Sa';
  const normalized = hex.toLowerCase();
  if (defaultHex && normalized === defaultHex.toLowerCase() && defaultName) {
    return defaultName;
  }
  const palette = VIETNAMESE_PALETTES.find((p) => p.colorHex.toLowerCase() === normalized);
  if (palette) return palette.name;
  return FALLBACK_COLOR_NAMES[normalized] || hex;
}

/**
 * Compact clickable fabric swatch tiles ("Miếng vải mẫu") mounted right beside the mannequin
 * so users can recolor the garment's primary fabric in 1 tap while preserving embroidery and trims.
 */
export const InlineFabricSwatchBar: React.FC<{
  onOpenFullPalette?: () => void;
  variant?: 'workbench' | 'compact';
}> = ({ onOpenFullPalette, variant = 'workbench' }) => {
  const { currentOutfit, mannequinGender, updateColor } = useOutfitStore();
  const garmentEntry = getStudioLayerEntry(currentOutfit.garment?.id, mannequinGender);
  const defaultHex = garmentEntry?.defaultColorHex;
  const currentColor = (
    currentOutfit.colorHex ||
    defaultHex ||
    '#9E2A2B'
  ).toLowerCase();
  const isModifiedFromDefault = Boolean(
    defaultHex && currentColor !== defaultHex.toLowerCase()
  );
  const displayName = getColorDisplayName(
    currentOutfit.colorHex,
    garmentEntry?.defaultColorName,
    defaultHex
  );

  if (variant === 'compact') {
    return (
      <div className="flex flex-col gap-1 min-w-0 w-full">
        <div className="flex items-center justify-between gap-1.5 text-[11px] leading-none">
          <span className="font-semibold text-[#7A6352] dark:text-[#A5937F] truncate">
            Màu vải:{' '}
            <strong className="text-[#2F2016] dark:text-[#F4ECDD]">
              {displayName}
            </strong>
          </span>
          {isModifiedFromDefault && defaultHex && (
            <button
              type="button"
              onClick={() => updateColor(defaultHex)}
              title="Trở về màu vải gốc của mẫu áo"
              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Gốc</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-8 gap-1 w-full py-0.5">
          {VIETNAMESE_PALETTES.map((palette) => {
            const isSelected = currentColor === palette.colorHex.toLowerCase();
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => updateColor(palette.colorHex)}
                title={`Nhuộm màu vải ${palette.name} (${palette.colorHex})`}
                aria-label={`Chọn màu vải ${palette.name}`}
                aria-pressed={isSelected}
                className={`relative w-full aspect-square max-w-[28px] rounded-md p-[2px] border transition-all duration-150 cursor-pointer flex items-center justify-center ${
                  isSelected
                    ? 'border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46] scale-105'
                    : 'border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]/60'
                }`}
              >
                <span
                  className="w-full h-full rounded-[4px] border border-black/15 dark:border-white/20 flex items-center justify-center"
                  style={{ backgroundColor: palette.colorHex }}
                >
                  {isSelected && (
                    <Check
                      className={`w-2.5 h-2.5 stroke-[3] ${palette.textColorClass || 'text-white'}`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="pt-2.5 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27] transition-colors">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0 text-xs">
          <span className="font-semibold text-[#7A6352] dark:text-[#A5937F] shrink-0">
            Màu vải chính
          </span>
          <span aria-hidden="true" className="text-[#B8A58B]">·</span>
          <span className="font-bold text-[#2F2016] dark:text-[#F4ECDD] truncate">
            {displayName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isModifiedFromDefault && defaultHex && (
            <button
              type="button"
              onClick={() => updateColor(defaultHex)}
              title="Khôi phục màu vải gốc"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A6352] dark:text-[#B9A791] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Màu gốc</span>
            </button>
          )}
          {onOpenFullPalette && (
            <button
              type="button"
              onClick={onOpenFullPalette}
              className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
            >
              Ý nghĩa màu
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
        {VIETNAMESE_PALETTES.map((palette) => {
          const isSelected = currentColor === palette.colorHex.toLowerCase();
          return (
            <button
              key={palette.id}
              type="button"
              onClick={() => updateColor(palette.colorHex)}
              title={`Nhuộm màu vải ${palette.name} (${palette.colorHex})`}
              aria-label={`Chọn màu vải ${palette.name}`}
              aria-pressed={isSelected}
              className={`group relative shrink-0 p-1 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-center ${
                isSelected
                  ? 'bg-[#FCF8EE] dark:bg-[#2E241E] border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46]'
                  : 'bg-[#F2E9D6]/75 dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]/60'
              }`}
            >
              <div
                className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg border border-dashed border-black/20 dark:border-white/25 flex items-center justify-center shadow-inner transition-transform duration-150 group-hover:scale-105"
                style={{ backgroundColor: palette.colorHex }}
              >
                {isSelected && (
                  <Check
                    className={`w-3.5 h-3.5 stroke-[3] ${palette.textColorClass || 'text-white'}`}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ColorPalettePicker: React.FC = () => {
  const { currentOutfit, mannequinGender, updateColor } = useOutfitStore();
  const garmentEntry = getStudioLayerEntry(currentOutfit.garment?.id, mannequinGender);
  const defaultHex = garmentEntry?.defaultColorHex;
  const currentColor = (
    currentOutfit.colorHex ||
    defaultHex ||
    '#9E2A2B'
  ).toLowerCase();
  const isModifiedFromDefault = Boolean(
    defaultHex && currentColor !== defaultHex.toLowerCase()
  );

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-150">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D]">
            BẢNG MẪU VẢI NHÀ THIẾT KẾ
          </span>
          <h3 className="font-editorial text-base font-bold text-[#2F2016] dark:text-[#F4ECDD]">
            Miếng Vải Mẫu & Sắc Độ Truyền Thống
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {isModifiedFromDefault && defaultHex && (
            <button
              type="button"
              onClick={() => updateColor(defaultHex)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 px-2.5 py-1 rounded-lg hover:brightness-110 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Màu gốc</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-[#594233] dark:text-[#D8C9B4] bg-[#EFE6D5] dark:bg-[#1B1512] px-2.5 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27]">
            <span
              className="w-3.5 h-3.5 rounded-xs border border-black/15 dark:border-white/20"
              style={{ backgroundColor: currentColor }}
            />
            <span className="font-mono text-[11px] font-bold">
              {getColorDisplayName(
                currentOutfit.colorHex,
                garmentEntry?.defaultColorName,
                defaultHex
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {VIETNAMESE_PALETTES.map((palette) => {
          const isSelected = currentColor === palette.colorHex.toLowerCase();

          return (
            <button
              key={palette.id}
              type="button"
              onClick={() => updateColor(palette.colorHex)}
              aria-pressed={isSelected}
              className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between group cursor-pointer ${
                isSelected
                  ? 'border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46] bg-[#FCF8EE] dark:bg-[#2A221C] shadow-md -translate-y-0.5'
                  : 'border-[#D9CCB6] dark:border-[#3B2F27] bg-[#FAF5EA] dark:bg-[#221B17] hover:border-[#9E2A2B]/50 dark:hover:border-[#D44D46]/50'
              }`}
            >
              <div>
                {/* Stitched Fabric Swatch Square */}
                <div className="relative mb-2.5 p-1.5 rounded-lg bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                  <div
                    className="w-full h-12 rounded-md border border-dashed border-black/20 dark:border-white/25 flex items-center justify-center shadow-inner transition-transform duration-150 group-hover:scale-[1.02]"
                    style={{ backgroundColor: palette.colorHex }}
                  >
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-black/20 backdrop-blur-xs flex items-center justify-center">
                        <Check
                          className={`w-3.5 h-3.5 stroke-[3] ${palette.textColorClass || 'text-white'}`}
                        />
                      </span>
                    )}
                  </div>
                </div>

                <h4 className="font-bold text-xs text-[#2F2016] dark:text-[#F4ECDD] mb-0.5">
                  {palette.name}
                </h4>
                <p className="text-[11px] text-[#7A6352] dark:text-[#A5937F] line-clamp-2 leading-relaxed">
                  {palette.meaning}
                </p>
              </div>

              <div className="mt-2 pt-1.5 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-between text-[10px]">
                <span className="font-mono text-[#7A6352] dark:text-[#A5937F]">{palette.colorHex}</span>
                <span
                  className={`font-bold ${
                    isSelected
                      ? 'text-[#9E2A2B] dark:text-[#E5736D]'
                      : 'text-[#7A6352] dark:text-[#A5937F]'
                  }`}
                >
                  {isSelected ? 'Đang dùng' : palette.badge}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
