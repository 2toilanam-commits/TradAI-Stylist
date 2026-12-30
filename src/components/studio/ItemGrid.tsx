/**
 * ItemGrid Component - Bảng Mẫu Trang Phục Của Nhà Thiết Kế
 * 2-column mobile / 3-column desktop responsive grid of tactile garment swatch cards.
 */

import React from 'react';
import { PackageOpen } from 'lucide-react';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem } from '../../types';
import { ItemCard } from './ItemCard';

interface ItemGridProps {
  items: FashionItem[];
  onSelectDetail?: (item: FashionItem) => void;
}

export const ItemGrid: React.FC<ItemGridProps> = ({ items, onSelectDetail }) => {
  const {
    currentOutfit,
    setGarment,
    setBottom,
    setFootwear,
    setHeadwear,
    toggleAccessory,
  } = useOutfitStore();

  const isEquipped = (item: FashionItem): boolean => {
    switch (item.category) {
      case 'garment':
        return currentOutfit.garment?.id === item.id;
      case 'bottom':
        return currentOutfit.bottom?.id === item.id;
      case 'footwear':
        return currentOutfit.footwear?.id === item.id;
      case 'headwear':
        return currentOutfit.headwear?.id === item.id;
      case 'accessory':
        return currentOutfit.accessories?.some((a) => a.id === item.id) ?? false;
      default:
        return false;
    }
  };

  const handleToggle = (item: FashionItem) => {
    switch (item.category) {
      case 'garment':
        if (currentOutfit.garment?.id === item.id) {
          setGarment(undefined);
        } else {
          setGarment(item);
        }
        break;
      case 'bottom':
        if (currentOutfit.bottom?.id === item.id) {
          setBottom(undefined);
        } else {
          setBottom(item);
        }
        break;
      case 'footwear':
        if (currentOutfit.footwear?.id === item.id) {
          setFootwear(undefined);
        } else {
          setFootwear(item);
        }
        break;
      case 'headwear':
        if (currentOutfit.headwear?.id === item.id) {
          setHeadwear(undefined);
        } else {
          setHeadwear(item);
        }
        break;
      case 'accessory':
        toggleAccessory(item);
        break;
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-8 text-center flex flex-col items-center justify-center gap-2">
        <PackageOpen className="w-9 h-9 text-[#7A6352] stroke-1" />
        <h4 className="font-editorial text-base font-bold text-[#2F2016] dark:text-[#F4ECDD]">
          Không tìm thấy món đồ phù hợp
        </h4>
        <p className="text-xs text-[#7A6352] dark:text-[#A5937F] max-w-xs">
          Vui lòng thử từ khóa tìm kiếm khác hoặc chuyển sang danh mục khác.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 gap-2.5 animate-in fade-in duration-150 pb-1">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          isEquipped={isEquipped(item)}
          onToggle={handleToggle}
          onSelectDetail={onSelectDetail}
        />
      ))}
    </div>
  );
};
