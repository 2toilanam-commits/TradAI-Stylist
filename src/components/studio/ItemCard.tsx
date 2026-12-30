/**
 * ItemCard Component - Thẻ Mẫu Trang Phục Trên Bàn Phối Việt Phục
 * Displays isolated high-resolution PNG product thumbnails across ALL wardrobe categories
 * (Áo, Quần/Váy, Giày, Mũ/Khăn vấn, Phụ kiện) with zero cropping or distortion.
 */

import React from 'react';
import { BookOpen, Check } from 'lucide-react';
import { isItemSupportedInStudio } from '../../data/studioLayerRegistry';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem } from '../../types';
import { OutfitRenderer } from '../avatar/OutfitRenderer';

interface ItemCardProps {
  item: FashionItem;
  isEquipped: boolean;
  onToggle: (item: FashionItem) => void;
  onSelectDetail?: (item: FashionItem) => void;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  isEquipped,
  onToggle,
  onSelectDetail,
}) => {
  const mannequinGender = useOutfitStore((s) => s.mannequinGender);
  const isTallSpecimen = item.category === 'garment' || item.category === 'bottom';
  const isSupported = isItemSupportedInStudio(item.id, mannequinGender);

  return (
    <div
      className={`group relative rounded-xl overflow-hidden border transition-all duration-150 ease-out flex flex-col select-none ${
        isEquipped
          ? 'bg-[#FDF6F4] dark:bg-[#2E1E1B] border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46] shadow-xs'
          : 'bg-[#FCF8EE] dark:bg-[#1C1613] border-[#DFD2BC] dark:border-[#352A23] hover:border-[#9E2A2B]/60 dark:hover:border-[#D44D46]/60'
      }`}
    >
      {/* Primary Tap Area: Isolated PNG Illustration + Short Name */}
      <button
        type="button"
        onClick={() => onToggle(item)}
        aria-pressed={isEquipped}
        data-item-id={item.id}
        data-item-supported={isSupported ? 'true' : 'false'}
        className="flex-1 flex flex-col text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9E2A2B]"
      >
        {/* Specimen Illustration */}
        <div
          className={`w-full relative overflow-hidden bg-[#F4ECDC] dark:bg-[#17120F] paper-grain flex items-center justify-center border-b border-[#E5DAC6] dark:border-[#2E241E] ${
            isTallSpecimen
              ? 'aspect-[3/4] max-h-48 sm:max-h-52 p-2'
              : 'aspect-[4/3] p-2.5'
          }`}
        >
          <div className="w-full h-full flex items-center justify-center group-hover:scale-[1.03] transition-transform duration-150">
            <OutfitRenderer
              item={item}
              mode="item"
              gender={mannequinGender}
              preferStudioCharacterAsset={true}
              className="w-full h-full drop-shadow-xs"
            />
          </div>

          {isEquipped && (
            <span
              aria-label="Đang mặc"
              className="absolute top-1.5 right-1.5 bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] rounded-full w-6 h-6 flex items-center justify-center shadow-xs border border-[#FAF5EA]/85"
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          )}

          {!isSupported && (
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#2F2016]/80 text-[#FAF5EA] text-[9px] font-bold">
              Chưa hỗ trợ
            </span>
          )}
        </div>

        {/* Short Name Only (long details live in "Chi tiết") */}
        <div className="px-2.5 py-2 w-full">
          <h4
            className={`font-bold text-xs leading-snug line-clamp-2 min-h-[2rem] transition-colors ${
              isEquipped
                ? 'text-[#9E2A2B] dark:text-[#F09A95]'
                : 'text-[#2F2016] dark:text-[#F4ECDD]'
            }`}
          >
            {item.name}
          </h4>
        </div>
      </button>

      {/* Subtle Corner Trigger to Open Long Details in "Chi tiết" */}
      {onSelectDetail && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectDetail(item);
          }}
          title={`Xem chi tiết ${item.name}`}
          aria-label={`Xem chi tiết ${item.name}`}
          className="absolute top-1.5 left-1.5 w-7 h-7 rounded-lg bg-[#FAF5EA]/90 dark:bg-[#221B17]/90 backdrop-blur-xs text-[#7A6352] dark:text-[#B9A791] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] border border-[#D9CCB6]/90 dark:border-[#3B2F27] flex items-center justify-center transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
