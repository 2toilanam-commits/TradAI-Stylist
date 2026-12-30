/**
 * ActiveLayerPills Component - Hàng Tóm Tắt Các Lớp Đang Mặc Có Thể Mở Rộng
 * Compact single-row summary by default so garment swatches appear higher up,
 * expandable on click for quick layer inspection and detach [X] controls.
 */

import React, { useState } from 'react';
import { ChevronDown, Layers, X } from 'lucide-react';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem } from '../../types';

interface ActiveLayerPillsProps {
  onInspectItem?: (item: FashionItem) => void;
}

export const ActiveLayerPills: React.FC<ActiveLayerPillsProps> = ({ onInspectItem }) => {
  const {
    currentOutfit,
    setGarment,
    setBottom,
    setFootwear,
    setHeadwear,
    removeAccessory,
    clearOutfit,
  } = useOutfitStore();

  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const totalLayers =
    (currentOutfit.garment ? 1 : 0) +
    (currentOutfit.bottom ? 1 : 0) +
    (currentOutfit.footwear ? 1 : 0) +
    (currentOutfit.headwear ? 1 : 0) +
    (currentOutfit.accessories?.length || 0);

  const summaryParts = [
    currentOutfit.garment?.name,
    currentOutfit.bottom?.name,
    currentOutfit.footwear?.name,
    currentOutfit.headwear?.name,
    ...(currentOutfit.accessories || []).map((a) => a.name),
  ].filter(Boolean) as string[];

  return (
    <div className="pb-2.5 border-b border-[#D9CCB6]/80 dark:border-[#3B2F27] transition-colors">
      {/* Compact Single Row */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9E2A2B] dark:text-[#E5736D] shrink-0">
            <Layers className="w-3.5 h-3.5" />
            <span>Đang mặc ({totalLayers})</span>
          </span>

          {currentOutfit.garment && (
            <span
              className="w-2.5 h-2.5 rounded-xs border border-black/15 shrink-0"
              style={{
                backgroundColor: currentOutfit.colorHex || currentOutfit.garment.colorHex,
              }}
            />
          )}

          <span className="text-xs text-[#594233] dark:text-[#D8C9B4] truncate font-medium">
            {summaryParts.length > 0 ? summaryParts.join(' · ') : 'Chưa chọn trang phục'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#594233] dark:text-[#D8C9B4] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] hover:bg-[#EFE6D5] dark:hover:bg-[#1B1512] cursor-pointer shrink-0 transition-colors"
        >
          <span>{isExpanded ? 'Thu gọn' : 'Chỉnh lớp'}</span>
          <ChevronDown
            className={`w-3 h-3 transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Expandable Detachable Layer Pills */}
      {isExpanded && (
        <div className="mt-2 pt-2 border-t border-[#D9CCB6] dark:border-[#3B2F27] flex flex-wrap items-center gap-1.5 animate-in fade-in duration-150">
          {totalLayers === 0 && (
            <span className="text-[11px] text-[#7A6352] dark:text-[#A5937F]">
              Người mẫu đang mặc lớp lót mặc định. Chọn áo, quần/váy và giày/dép bên dưới để tạo bản phối.
            </span>
          )}

          {currentOutfit.garment && (
            <span className="inline-flex items-center gap-1 text-[11px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] pl-2 pr-1 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] font-semibold">
              <button
                type="button"
                onClick={() => onInspectItem?.(currentOutfit.garment!)}
                className="inline-flex items-center gap-1.5 hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs border border-black/15 shrink-0"
                  style={{ backgroundColor: currentOutfit.colorHex || currentOutfit.garment.colorHex }}
                />
                <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] uppercase">Áo:</span>
                <span className="truncate max-w-[120px]">{currentOutfit.garment.name}</span>
              </button>
              <button
                type="button"
                onClick={() => setGarment(undefined)}
                title="Gỡ áo"
                aria-label={`Gỡ ${currentOutfit.garment.name}`}
                className="p-0.5 rounded-md text-[#7A6352] hover:text-[#FAF5EA] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            </span>
          )}

          {currentOutfit.bottom && (
            <span className="inline-flex items-center gap-1 text-[11px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] pl-2 pr-1 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] font-semibold">
              <button
                type="button"
                onClick={() => onInspectItem?.(currentOutfit.bottom!)}
                className="inline-flex items-center gap-1 hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
              >
                <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] uppercase">Quần:</span>
                <span className="truncate max-w-[115px]">{currentOutfit.bottom.name}</span>
              </button>
              <button
                type="button"
                onClick={() => setBottom(undefined)}
                title="Gỡ quần/váy"
                aria-label={`Gỡ ${currentOutfit.bottom.name}`}
                className="p-0.5 rounded-md text-[#7A6352] hover:text-[#FAF5EA] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            </span>
          )}

          {currentOutfit.footwear && (
            <span className="inline-flex items-center gap-1 text-[11px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] pl-2 pr-1 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] font-semibold">
              <button
                type="button"
                onClick={() => onInspectItem?.(currentOutfit.footwear!)}
                className="inline-flex items-center gap-1 hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
              >
                <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] uppercase">Giày:</span>
                <span className="truncate max-w-[115px]">{currentOutfit.footwear.name}</span>
              </button>
              <button
                type="button"
                onClick={() => setFootwear(undefined)}
                title="Gỡ giày dép"
                aria-label={`Gỡ ${currentOutfit.footwear.name}`}
                className="p-0.5 rounded-md text-[#7A6352] hover:text-[#FAF5EA] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            </span>
          )}

          {currentOutfit.headwear && (
            <span className="inline-flex items-center gap-1 text-[11px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] pl-2 pr-1 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] font-semibold">
              <button
                type="button"
                onClick={() => onInspectItem?.(currentOutfit.headwear!)}
                className="inline-flex items-center gap-1 hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
              >
                <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] uppercase">Nón:</span>
                <span className="truncate max-w-[115px]">{currentOutfit.headwear.name}</span>
              </button>
              <button
                type="button"
                onClick={() => setHeadwear(undefined)}
                title="Gỡ mũ/khăn vấn"
                aria-label={`Gỡ ${currentOutfit.headwear.name}`}
                className="p-0.5 rounded-md text-[#7A6352] hover:text-[#FAF5EA] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            </span>
          )}

          {currentOutfit.accessories &&
            currentOutfit.accessories.map((acc) => (
              <span
                key={acc.id}
                className="inline-flex items-center gap-1 text-[11px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] pl-2 pr-1 py-1 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] font-semibold"
              >
                <button
                  type="button"
                  onClick={() => onInspectItem?.(acc)}
                  className="truncate max-w-[115px] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] cursor-pointer"
                >
                  {acc.name}
                </button>
                <button
                  type="button"
                  onClick={() => removeAccessory(acc.id)}
                  title="Gỡ phụ kiện này"
                  aria-label={`Gỡ ${acc.name}`}
                  className="p-0.5 rounded-md text-[#7A6352] hover:text-[#FAF5EA] hover:bg-[#9E2A2B] transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3 stroke-[2.5]" />
                </button>
              </span>
            ))}

          {totalLayers > 0 && (
            <button
              type="button"
              onClick={() => clearOutfit()}
              className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:bg-[#9E2A2B]/10 transition-colors cursor-pointer"
              title="Gỡ toàn bộ trang phục về người mẫu mặc định"
            >
              <X className="w-3 h-3" />
              <span>Gỡ hết</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
