/**
 * GeminiStylistWidget Component - Trợ Lý Cố Vấn Thời Trang Cổ Phục AI
 * Restyled in ivory paper, ink-brown, and vermilion designer atelier aesthetic.
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  Check,
  RefreshCw,
  Palette,
} from 'lucide-react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { generateOutfitAdvice, OutfitAdvice } from '../../services/geminiService';
import { filterRuleCompliantSuggestedIds } from '../../shared/stylingRuleEngine';
import { FashionItem } from '../../types';

export const GeminiStylistWidget: React.FC = () => {
  const {
    currentOutfit,
    mannequinGender,
    setGarment,
    setBottom,
    setFootwear,
    setHeadwear,
    toggleAccessory,
  } = useOutfitStore();
  const { allItems, culturalRules } = useCatalogStore();

  const [advice, setAdvice] = useState<OutfitAdvice | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const activeGender = currentOutfit.gender || mannequinGender || 'nu';

  const fetchAdvice = async () => {
    if (!currentOutfit.garment) {
      setAdvice(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const garmentType = currentOutfit.garment.garmentType || 'ao_dai';
      const occasion = currentOutfit.occasion || 'du_xuan';
      const style = currentOutfit.style || 'vintage';
      const outfitName = currentOutfit.name;

      const res = await generateOutfitAdvice(occasion, style, garmentType, outfitName, activeGender);
      setAdvice(res);
    } catch {
      // Graceful fallback is handled within generateOutfitAdvice
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvice();
  }, [currentOutfit.garment?.id, currentOutfit.occasion, currentOutfit.style, activeGender]);

  const handleEquipSuggested = (item: FashionItem) => {
    if (item.category === 'garment') setGarment(item);
    else if (item.category === 'bottom') setBottom(item);
    else if (item.category === 'footwear') setFootwear(item);
    else if (item.category === 'headwear') setHeadwear(item);
    else if (item.category === 'accessory') toggleAccessory(item);
  };

  const isEquipped = (itemId: string): boolean => {
    if (currentOutfit.garment?.id === itemId) return true;
    if (currentOutfit.bottom?.id === itemId) return true;
    if (currentOutfit.footwear?.id === itemId) return true;
    if (currentOutfit.headwear?.id === itemId) return true;
    return Boolean(currentOutfit.accessories?.some((a) => a.id === itemId));
  };

  const safeSuggestedIds = filterRuleCompliantSuggestedIds(advice?.suggestedItemIds || [], {
    occasion: currentOutfit.occasion,
    garment: currentOutfit.garment,
    gender: activeGender,
    allItems,
    extraRules: culturalRules,
  });

  const suggestedItems: FashionItem[] = safeSuggestedIds
    .map((id) => allItems.find((it) => it.id === id))
    .filter((it): it is FashionItem => Boolean(it));

  return (
    <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 shadow-xs relative transition-colors">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-editorial text-sm font-bold text-[#2F2016] dark:text-[#F4ECDD]">
              Cố Vấn Stylist AI
            </h3>
            <p className="text-[11px] text-[#7A6352] dark:text-[#A5937F]">
              Giám tuyển phom dáng & triết lý phối cổ phục di sản
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchAdvice}
          disabled={loading || !currentOutfit.garment}
          title="Lấy phân tích mới từ AI"
          className="p-1.5 rounded-lg border border-[#D9CCB6] dark:border-[#3B2F27] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#2A221C] transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {!currentOutfit.garment && (
        <div className="rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] p-3 text-[11px] text-[#594233] dark:text-[#D8C9B4] leading-relaxed">
          Hãy chọn ít nhất một mẫu áo trong tủ đồ để Cố Vấn Stylist AI phân tích phom dáng và gợi ý phối hợp hài hòa theo quy tắc di sản.
        </div>
      )}

      {loading && (
        <div className="space-y-2.5 py-2 animate-pulse">
          <div className="h-4 bg-[#EFE6D5] dark:bg-[#3B2F27] rounded w-3/4" />
          <div className="h-12 bg-[#EFE6D5] dark:bg-[#3B2F27] rounded-xl w-full" />
        </div>
      )}

      {!loading && currentOutfit.garment && advice && (
        <div className="space-y-3 text-xs">
          <h4 className="font-editorial text-xs font-bold text-[#9E2A2B] dark:text-[#E5736D]">
            {advice.stylingTitle}
          </h4>

          <p className="text-[#594233] dark:text-[#D8C9B4] leading-relaxed text-[11px]">
            {advice.recommendationReason}
          </p>

          <div className="bg-[#EFE6D5] dark:bg-[#1B1512] p-3 rounded-xl border border-[#D9CCB6] dark:border-[#3B2F27] flex items-start gap-2.5">
            <BookOpen className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D] block mb-0.5">
                Quy Tắc Di Sản
              </span>
              <p className="text-[11px] text-[#594233] dark:text-[#D8C9B4] leading-relaxed">
                {advice.culturalTip}
              </p>
            </div>
          </div>

          {advice.auspiciousColors && advice.auspiciousColors.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] font-bold text-[#7A6352] dark:text-[#A5937F] flex items-center gap-1">
                <Palette className="w-3 h-3 text-[#9E2A2B] dark:text-[#E5736D]" />
                Sắc màu hài hòa:
              </span>
              {advice.auspiciousColors.map((c, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27]"
                >
                  {c}
                </span>
              ))}
            </div>
          )}

          {suggestedItems.length > 0 && (
            <div className="pt-2 border-t border-[#D9CCB6] dark:border-[#3B2F27]">
              <span className="text-[10px] font-bold text-[#7A6352] dark:text-[#A5937F] block mb-1.5 uppercase tracking-wider">
                Gợi ý món đồ hòa hợp
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestedItems.map((item) => {
                  const equipped = isEquipped(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleEquipSuggested(item)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1.5 border cursor-pointer ${
                        equipped
                          ? 'bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 text-[#9E2A2B] dark:text-[#E5736D] border-[#9E2A2B]/35'
                          : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]/40'
                      }`}
                    >
                      {equipped && <Check className="w-3 h-3 text-[#9E2A2B] dark:text-[#E5736D]" />}
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface GeminiStylistFABProps {
  onClick?: () => void;
  className?: string;
  hasNotification?: boolean;
}

export const GeminiStylistFAB: React.FC<GeminiStylistFABProps> = ({
  onClick,
  className = '',
  hasNotification = true,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Hỏi nhanh Gemini"
      className={`group relative w-12 h-12 rounded-full bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform duration-150 cursor-pointer ring-2 ring-[#FAF5EA]/70 dark:ring-[#221B17] z-40 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 fill-current"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
      </svg>

      {hasNotification && (
        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#B5852B] border-2 border-[#FAF5EA] dark:border-[#221B17]" />
      )}

      <div className="absolute right-full top-1/2 -translate-y-1/2 mr-3 px-3 py-1.5 rounded-xl bg-[#2F2016] dark:bg-[#FAF5EA] text-[#FAF5EA] dark:text-[#2F2016] text-xs font-semibold whitespace-nowrap shadow-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center gap-1.5 z-50">
        <span>Hỏi nhanh Stylist</span>
      </div>
    </button>
  );
};
