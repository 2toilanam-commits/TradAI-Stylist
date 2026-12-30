/**
 * CulturalGuardrail Component - Cố Vấn Văn Hóa & Sửa Phối Đồ Một Chạm
 * Restyled in warm ivory paper, amber parchment, and vermilion lacquer.
 */

import React, { useState } from 'react';
import {
  Check,
  Compass,
  Flame,
  Info,
} from 'lucide-react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { CulturalRule } from '../../types';
import { CulturalGuardrailModal } from './CulturalGuardrailModal';

export const CulturalGuardrail: React.FC = () => {
  const {
    currentOutfit,
    mannequinGender,
    validationResult,
    setGarment,
    setBottom,
    setHeadwear,
    removeAccessory,
    setIntentionalRemix,
  } = useOutfitStore();
  const { garments, bottoms, accessories } = useCatalogStore();

  const [fixSuccessMsg, setFixSuccessMsg] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedRule, setSelectedRule] = useState<CulturalRule | null>(null);

  const handleApplySafePath = (rule?: CulturalRule) => {
    const isMale = (currentOutfit.gender || mannequinGender) === 'nam';
    const incompatible: string[] = rule?.incompatibleIds ? [...rule.incompatibleIds] : [];
    const safeBottom =
      bottoms.find((b) => b.id === (isMale ? 'bottom_silk_02' : 'bottom_silk_01')) ||
      bottoms[0];

    // 1. Headwear regional / court conflicts (e.g. Nón Quai Thao + Áo Bà Ba / Áo Nhật Bình)
    if (
      incompatible.includes('headwear_nonquaithao_01') ||
      currentOutfit.headwear?.id === 'headwear_nonquaithao_01'
    ) {
      if (currentOutfit.garment?.id === 'garment_baba_01') {
        const nonLa = !isMale ? accessories.find((a) => a.id === 'headwear_nonla_01') : undefined;
        setHeadwear(nonLa);
        setFixSuccessMsg(
          nonLa
            ? 'Đã đổi sang Nón Lá Xứ Huế đồng bộ vùng miền Nam Bộ!'
            : 'Đã gỡ Nón Quai Thao để đồng bộ tinh thần Áo Bà Ba!'
        );
      } else if (currentOutfit.garment?.id === 'garment_nhatbinh_01') {
        const khanVan = accessories.find((a) => a.id === 'headwear_khanvan_01');
        setHeadwear(khanVan);
        setFixSuccessMsg('Đã đổi sang Khăn Vấn đồng bộ cùng Áo Nhật Bình cung đình!');
      } else {
        setHeadwear(undefined);
        setFixSuccessMsg('Đã gỡ phụ kiện đầu không tương thích vùng miền!');
      }
      setTimeout(() => setFixSuccessMsg(null), 3000);
      return;
    }

    // 2. Sunglasses at temple
    if (
      incompatible.includes('acc_kinhram_y2k') ||
      incompatible.includes('acc_futuristic_cyber_shades')
    ) {
      if (currentOutfit.accessories?.some((a) => a.id === 'acc_kinhram_y2k')) {
        removeAccessory('acc_kinhram_y2k');
      }
      if (currentOutfit.accessories?.some((a) => a.id === 'acc_futuristic_cyber_shades')) {
        removeAccessory('acc_futuristic_cyber_shades');
      }
      setFixSuccessMsg('Đã tháo kính râm để giữ nét trang nghiêm nơi đền chùa!');
      setTimeout(() => setFixSuccessMsg(null), 3000);
      return;
    }

    // 3. Revealing top at temple
    if (
      incompatible.includes('garment_corset_satin') ||
      incompatible.includes('garment_baby_tee') ||
      incompatible.includes('garment_tanktop_yem')
    ) {
      const safeGarment =
        garments.find((g) => g.id === (isMale ? 'garment_nguthan_nam_01' : 'garment_nguthan_01')) ||
        garments.find((g) => g.id === 'garment_aodai_01') ||
        garments[0];
      if (safeGarment) setGarment(safeGarment);
      setFixSuccessMsg(`Đã chuyển sang ${safeGarment?.name || 'Áo Ngũ Thân'} kín đáo chuẩn lễ chùa!`);
      setTimeout(() => setFixSuccessMsg(null), 3000);
      return;
    }

    // 4. Short skirts or oversized parachute pants conflicting with temple/long robes
    if (
      incompatible.includes('bottom_parachute_cargo') ||
      incompatible.includes('bottom_skirt_cargo_a_line') ||
      incompatible.includes('bottom_skirt_balloon_bubble') ||
      currentOutfit.bottom?.id === 'bottom_parachute_cargo' ||
      currentOutfit.bottom?.id === 'bottom_skirt_cargo_a_line' ||
      currentOutfit.bottom?.id === 'bottom_skirt_balloon_bubble'
    ) {
      if (safeBottom) setBottom(safeBottom);
      setFixSuccessMsg(`Đã thay bằng ${safeBottom?.name || 'Quần Lụa Dáng Suông'} thanh lịch!`);
      setTimeout(() => setFixSuccessMsg(null), 3000);
      return;
    }

    if (safeBottom) setBottom(safeBottom);
    setFixSuccessMsg('Đã điều chỉnh trang phục hài hòa chuẩn mực di sản!');
    setTimeout(() => setFixSuccessMsg(null), 3000);
  };

  const handleEnableCreativePath = () => {
    setIntentionalRemix(true);
    setFixSuccessMsg('Đã kích hoạt chế độ "Phá Cách Có Chủ Đích"!');
    setTimeout(() => setFixSuccessMsg(null), 3000);
  };

  if (currentOutfit.isIntentionalRemix) {
    return (
      <div className="mb-3 rounded-xl bg-[#EFE6D5] dark:bg-[#2A201A] border border-[#9E2A2B]/40 dark:border-[#D44D46]/40 p-3 text-[#2F2016] dark:text-[#F4ECDD] transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] flex items-center justify-center shrink-0">
              <Flame className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D] block">
                Biến Tấu Đương Đại • Phá Cách Có Chủ Đích
              </span>
              <p className="text-xs text-[#594233] dark:text-[#D8C9B4] mt-0.5">
                Đã mở khóa lưu trữ và xuất Lookbook cho bản phối sáng tạo này.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIntentionalRemix(false)}
            className="text-[11px] font-bold text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] px-2.5 py-1 rounded-lg bg-[#FAF5EA] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] transition-colors cursor-pointer whitespace-nowrap self-end sm:self-auto"
          >
            Quay lại chuẩn mực
          </button>
        </div>
      </div>
    );
  }

  const hasViolations = validationResult.violations.length > 0;
  const hasWarnings = validationResult.warnings.length > 0;

  if (hasViolations || hasWarnings) {
    const activeRule = hasViolations
      ? validationResult.violations[0]
      : validationResult.warnings[0];

    return (
      <>
        <div className="mb-3 rounded-xl bg-[#FBF2DC] dark:bg-[#2B2216] border border-[#C89B42]/50 dark:border-[#B5852B]/45 p-3.5 transition-colors animate-in fade-in duration-150">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#B5852B]/20 text-[#8C651D] dark:text-[#D8A94E] flex items-center justify-center shrink-0 mt-0.5 border border-[#B5852B]/30">
              <Compass className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C651D] dark:text-[#D8A94E]">
                  Lưu ý chuẩn mực phối đồ
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRule(activeRule);
                    setIsModalOpen(true);
                  }}
                  className="text-[11px] font-bold text-[#8C651D] dark:text-[#D8A94E] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                  <span>Xem chi tiết</span>
                </button>
              </div>

              <p className="text-xs text-[#2F2016] dark:text-[#F4ECDD] leading-relaxed mb-2.5">
                {activeRule.reason}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C89B42]/25">
                <button
                  type="button"
                  onClick={() => handleApplySafePath(activeRule)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF5EA] bg-[#4F6D4A] hover:brightness-110 transition-all cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Sửa phối đồ một chạm</span>
                </button>

                <button
                  type="button"
                  onClick={handleEnableCreativePath}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#FAF5EA] bg-[#9E2A2B] dark:bg-[#D44D46] hover:brightness-110 transition-all cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Giữ nguyên & Phá Cách</span>
                </button>

                {fixSuccessMsg && (
                  <span className="text-xs font-bold text-[#4F6D4A] dark:text-[#9BC494] flex items-center gap-1 ml-auto">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>{fixSuccessMsg}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <CulturalGuardrailModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          rule={selectedRule}
        />
      </>
    );
  }

  return null;
};
