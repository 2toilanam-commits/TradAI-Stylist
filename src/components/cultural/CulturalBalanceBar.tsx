/**
 * CulturalBalanceBar Component - Thanh Đo Cân Bằng Di Sản & Remix
 * Restyled in ivory paper, antique gold, and vermilion lacquer with long advice collapsed by default.
 */

import React, { useState } from 'react';
import { ChevronDown, Compass } from 'lucide-react';
import { useOutfitStore } from '../../store/useOutfitStore';

export const CulturalBalanceBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { currentOutfit } = useOutfitStore();
  const [showAdvice, setShowAdvice] = useState<boolean>(false);

  const allItems = [
    currentOutfit.garment,
    currentOutfit.bottom,
    currentOutfit.footwear,
    currentOutfit.headwear,
    ...(currentOutfit.accessories || []),
  ].filter(Boolean);

  const traditionalCount = allItems.filter((i) => i?.eraOrigin === 'traditional').length;
  const modernCount = allItems.filter((i) => i?.eraOrigin === 'modern').length;
  const hasAnyItem = allItems.length > 0;

  const balance = hasAnyItem
    ? Math.min(100, Math.max(0, currentOutfit.culturalBalance ?? 0))
    : 0;
  const heritagePercent = hasAnyItem ? balance : 0;
  const remixPercent = hasAnyItem ? 100 - balance : 0;
  const sliderPositionPercent = hasAnyItem ? remixPercent : 50;

  let zoneLabel = 'Giao Thoa Hài Hòa';
  let zoneColorHex = '#9E2A2B';
  let zoneTextColor = 'text-[#9E2A2B] dark:text-[#E5736D]';
  let zoneBgClass = 'bg-[#9E2A2B]/10 border-[#9E2A2B]/30';
  let advice =
    'Thanh này thể hiện tỷ lệ giữa món truyền thống và hiện đại (không đánh giá chất lượng cao hay thấp). Bản phối đang giao thoa hài hòa giữa phom cổ phục và chi tiết đương đại.';

  if (!hasAnyItem) {
    zoneLabel = 'Chưa chọn trang phục';
    zoneColorHex = '#7A6352';
    zoneTextColor = 'text-[#7A6352] dark:text-[#A5937F]';
    zoneBgClass = 'bg-[#EFE6D5] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27]';
    advice =
      'Chọn áo, quần/váy và giày/dép trong tủ đồ để xem tỷ lệ giữa yếu tố truyền thống và đương đại của bản phối.';
  } else if (balance >= 75) {
    zoneLabel = 'Nghiêng Về Truyền Thống';
    zoneColorHex = '#B5852B';
    zoneTextColor = 'text-[#8C651D] dark:text-[#D8A94E]';
    zoneBgClass = 'bg-[#B5852B]/12 border-[#B5852B]/35';
    advice =
      'Tỷ lệ trang phục nghiêng rõ về cổ phục truyền thống (đây là chỉ số phong cách, không đồng nghĩa truyền thống nhiều hơn là đẹp hơn remix).';
  } else if (balance < 40) {
    zoneLabel = 'Nghiêng Về Đương Đại';
    zoneColorHex = '#7B341E';
    zoneTextColor = 'text-[#7B341E] dark:text-[#E08A6D]';
    zoneBgClass = 'bg-[#7B341E]/12 border-[#7B341E]/35';
    advice =
      'Bản phối mang sắc thái đương đại/remix chủ đạo. Phối hiện đại vẫn rất thẩm mỹ nếu hài hòa màu sắc, phom dáng và phù hợp bối cảnh sử dụng.';
  }

  return (
    <div
      className={`rounded-2xl bg-[#FAF5EA] dark:bg-[#221B17] border border-[#D9CCB6] dark:border-[#3B2F27] p-3.5 sm:p-4 shadow-xs transition-colors ${className}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold border border-[#D9CCB6] dark:border-[#3B2F27]"
            style={{ backgroundColor: `${zoneColorHex}1A`, color: zoneColorHex }}
          >
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A6352] dark:text-[#A5937F] block leading-none">
              TỶ LỆ TRUYỀN THỐNG – HIỆN ĐẠI
            </span>
            <h4 className="font-editorial text-sm font-bold text-[#2F2016] dark:text-[#F4ECDD]">
              {zoneLabel}
            </h4>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${zoneBgClass} ${zoneTextColor}`}
        >
          <span>{heritagePercent}% Di sản • {remixPercent}% Hiện đại</span>
        </div>
      </div>

      {/* 3 Zone Labels */}
      <div className="grid grid-cols-3 text-center text-[10px] font-bold uppercase tracking-tight mb-1.5">
        <div
          className={`text-left ${
            balance >= 75 ? 'text-[#8C651D] dark:text-[#D8A94E]' : 'text-[#7A6352] dark:text-[#A5937F]'
          }`}
        >
          Truyền thống
        </div>
        <div
          className={
            balance >= 40 && balance < 75
              ? 'text-[#9E2A2B] dark:text-[#E5736D]'
              : 'text-[#7A6352] dark:text-[#A5937F]'
          }
        >
          Hài hòa
        </div>
        <div
          className={`text-right ${
            balance < 40 ? 'text-[#7B341E] dark:text-[#E08A6D]' : 'text-[#7A6352] dark:text-[#A5937F]'
          }`}
        >
          Remix
        </div>
      </div>

      {/* Visual Gauge Track */}
      <div className="relative py-2">
        <div className="relative h-2.5 w-full bg-[#EFE6D5] dark:bg-[#1B1512] rounded-full overflow-hidden border border-[#D9CCB6] dark:border-[#3B2F27]">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-[#B5852B] via-[#9E2A2B] to-[#594233]" />
        </div>

        <div className="absolute top-2 left-[25%] -translate-x-1/2 w-0.5 h-2.5 bg-[#FAF5EA]/70 pointer-events-none" />
        <div className="absolute top-2 left-[60%] -translate-x-1/2 w-0.5 h-2.5 bg-[#FAF5EA]/70 pointer-events-none" />

        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#FAF5EA] dark:bg-[#221B17] border-2 transition-all duration-300 ease-out z-10 flex items-center justify-center shadow-sm"
          style={{
            left: `${sliderPositionPercent}%`,
            borderColor: zoneColorHex,
          }}
          title={`${zoneLabel} (${heritagePercent}% Di sản - ${remixPercent}% Remix)`}
        >
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: zoneColorHex }}
          />
        </div>
      </div>

      {/* Compact Footer + Collapsible Advice */}
      <div className="mt-2 pt-2 border-t border-[#D9CCB6] dark:border-[#3B2F27]">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[#7A6352] dark:text-[#A5937F] font-semibold">
            {traditionalCount} món truyền thống · {modernCount} món hiện đại
          </span>
          <button
            type="button"
            onClick={() => setShowAdvice((prev) => !prev)}
            aria-expanded={showAdvice}
            className="inline-flex items-center gap-1 font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
          >
            <span>{showAdvice ? 'Thu gọn nhận xét' : 'Xem nhận xét'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                showAdvice ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {showAdvice && (
          <p className="mt-2 text-xs text-[#594233] dark:text-[#D8C9B4] leading-relaxed animate-in fade-in duration-150">
            {advice}
          </p>
        )}
      </div>
    </div>
  );
};
