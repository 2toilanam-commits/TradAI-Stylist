/**
 * BenchmarkCharacterArt Component - Nghệ Thuật Tạo Hình Lookbook 2.5D Di Sản
 *
 * Preserves the exact 6-outfit BENCHMARK_CATALOG metadata (names, themes, colors,
 * descriptions, item summaries) while upgrading character rendering from legacy 2.5D SVG
 * to the unified Studio PNG layered character system (`LookbookStage25D` / `LayeredAvatarStage`).
 */

import React, { useMemo } from 'react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { Outfit } from '../../types';
import { LookbookStage25D } from './LookbookStage25D';

export type BenchmarkOutfitId = 1 | 2 | 3 | 4 | 5 | 6;

export interface BenchmarkOutfitMeta {
  id: BenchmarkOutfitId;
  name: string;
  categoryName: string;
  theme: 'traditional' | 'remix';
  primaryColor: string;
  colorName: string;
  description: string;
  itemsSummary: {
    top: string;
    bottom: string;
    headwear?: string;
    footwear: string;
    accessory?: string;
  };
}

export const BENCHMARK_CATALOG: BenchmarkOutfitMeta[] = [
  {
    id: 1,
    name: 'Áo Dài Đỏ Son Cổ Điển',
    categoryName: 'Áo Dài Cung Đình',
    theme: 'traditional',
    primaryColor: '#C53030',
    colorName: 'Đỏ Chu Sa Cát Tường',
    description: 'Áo dài lụa đỏ thướt tha, cổ đứng ôm khít, vạt xẻ hông cao, khăn vấn nhung và quần lụa trắng muốt.',
    itemsSummary: {
      top: 'Áo dài lụa đỏ chu sa (#C53030)',
      bottom: 'Quần lụa trắng xếp ly rủ mềm (#F8F9FA)',
      headwear: 'Khăn vấn nhung đỏ hoàng triều (#9E2A2B)',
      footwear: 'Hài nhung đỏ mũi nhọn thanh nhã',
    },
  },
  {
    id: 2,
    name: 'Áo Dài Remix Cyber Y2K',
    categoryName: 'Áo Dài Remix Đương Đại',
    theme: 'remix',
    primaryColor: '#C53030',
    colorName: 'Đỏ Son × Denim Blue',
    description: 'Áo dài đỏ kết hợp quần jeans ống suông, sneaker retro trắng, kính râm oval kim loại và túi canvas Sài Gòn.',
    itemsSummary: {
      top: 'Áo dài lụa đỏ ôm phom (#C53030)',
      bottom: 'Quần jeans denim wash ống suông (#3D688E)',
      headwear: 'Tóc buông thẳng tự nhiên phóng khoáng',
      footwear: 'Sneaker chunky trắng retro low-top',
      accessory: 'Kính râm oval kim loại Y2K & Túi canvas Sài Gòn',
    },
  },
  {
    id: 3,
    name: 'Áo Ngũ Thân Lam Chàm Triều Nguyễn',
    categoryName: 'Quốc Phục Ngũ Thân',
    theme: 'traditional',
    primaryColor: '#2B4162',
    colorName: 'Xanh Lam Chàm Hoàng Gia',
    description: 'Áo ngũ thân tay chẽn xanh lam chàm, 5 khuy xà cừ ngũ thường, quần lụa, guốc mộc và quạt trầm hương hoa sen.',
    itemsSummary: {
      top: 'Áo ngũ thân tay chẽn xanh lam chàm (#2B4162)',
      bottom: 'Quần lụa trắng ngà dáng suông (#F8F9FA)',
      headwear: 'Khăn vấn lụa đỏ nhung (#9E2A2B)',
      footwear: 'Guốc mộc truyền thống quai nhung đỏ (#9B2226)',
      accessory: 'Quạt nan tre khắc họa sen vàng hoàng kim (#D4AF37)',
    },
  },
  {
    id: 4,
    name: 'Áo Ngũ Thân Hoàng Kim Streetwear',
    categoryName: 'Ngũ Thân Phố Thị',
    theme: 'remix',
    primaryColor: '#D4AF37',
    colorName: 'Vàng Hoàng Kim Gấm Hoa',
    description: 'Áo ngũ thân gấm vàng hoàng kim, quần jeans tối màu, giày da loafer đen bóng và quạt nan tre gấp gọn.',
    itemsSummary: {
      top: 'Áo ngũ thân gấm hoa vàng hoàng gia (#D4AF37)',
      bottom: 'Quần denim indigo dáng đứng suông (#273549)',
      headwear: 'Tóc chải mượt tự nhiên thanh lịch',
      footwear: 'Giày da loafer đen bóng gót thấp (#18181B)',
      accessory: 'Quạt nan xếp gọn phong thái sĩ tử hiện đại',
    },
  },
  {
    id: 5,
    name: 'Áo Bà Ba Nam Bộ Mộc Mạc Du Xuân',
    categoryName: 'Áo Bà Ba Dân Gian',
    theme: 'traditional',
    primaryColor: '#83C5BE',
    colorName: 'Xanh Bạc Hà Sông Nước',
    description: 'Áo bà ba lụa xanh ngọc dịu mát, hai túi đắp, hàng cúc ngọc trai, nón lá bài thơ xứ Huế và túi cói đan tay.',
    itemsSummary: {
      top: 'Áo bà ba lụa tơ tằm xanh bạc hà (#83C5BE)',
      bottom: 'Quần lụa trắng ống rộng bay bổng (#F8F9FA)',
      headwear: 'Nón lá chóp nhọn xứ Huế quai lụa đỏ (#E9ECEF)',
      footwear: 'Guốc mộc mạc quai nhung êm chân',
      accessory: 'Túi cói đan thủ công Nam Bộ mộc mạc (#CCA43B)',
    },
  },
  {
    id: 6,
    name: 'Áo Bà Ba Nắng Sớm Remix',
    categoryName: 'Áo Bà Ba Gen Z',
    theme: 'remix',
    primaryColor: '#EE9B00',
    colorName: 'Vàng Cam Nắng Sớm Hổ Phách',
    description: 'Áo bà ba vàng cam rực rỡ, quần jeans cạp cao ống rộng, sneaker thể thao trắng và kính mát Y2K năng động.',
    itemsSummary: {
      top: 'Áo bà ba lụa vàng cam nắng sớm (#EE9B00)',
      bottom: 'Quần jeans xanh cạp cao ống rộng (#416788)',
      headwear: 'Tóc đen mượt buông xõa cá tính',
      footwear: 'Sneaker trắng đế bánh mì êm ái',
      accessory: 'Kính râm gọng bạc Y2K & Túi tote vải canvas',
    },
  },
];

const BENCHMARK_FALLBACK_IDS: Record<
  BenchmarkOutfitId,
  {
    garmentId: string;
    colorHex: string;
    bottomId: string;
    footwearId: string;
    headwearId?: string;
    accessoryIds: string[];
  }
> = {
  1: {
    garmentId: 'garment_aodai_01',
    colorHex: '#C53030',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_khanvan_01',
    accessoryIds: ['acc_quatxep_01'],
  },
  2: {
    garmentId: 'garment_aodai_01',
    colorHex: '#C53030',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_sneaker_01',
    accessoryIds: ['acc_kinhram_y2k', 'acc_tote_01'],
  },
  3: {
    garmentId: 'garment_nguthan_01',
    colorHex: '#2B4162',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_khanvan_01',
    accessoryIds: ['acc_quatxep_01'],
  },
  4: {
    garmentId: 'garment_nguthan_01',
    colorHex: '#D4AF37',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_loafer_01',
    accessoryIds: ['acc_quatxep_01'],
  },
  5: {
    garmentId: 'garment_baba_01',
    colorHex: '#83C5BE',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_nonla_01',
    accessoryIds: ['acc_tuicoi_01'],
  },
  6: {
    garmentId: 'garment_baba_01',
    colorHex: '#EE9B00',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_sneaker_01',
    accessoryIds: ['acc_kinhram_y2k', 'acc_tote_01'],
  },
};

interface BenchmarkCharacterArtProps {
  outfitId: BenchmarkOutfitId;
  outfit?: Partial<Outfit>;
  className?: string;
  showBackground?: boolean;
  interactive?: boolean;
  isZoomed?: boolean;
  loading?: 'eager' | 'lazy';
}

export const BenchmarkCharacterArt: React.FC<BenchmarkCharacterArtProps> = ({
  outfitId = 1,
  outfit: propOutfit,
  className = 'w-full h-full',
  showBackground = true,
  interactive = true,
  isZoomed = false,
  loading = 'lazy',
}) => {
  const allItems = useCatalogStore((s) => s.allItems);

  const resolvedOutfit = useMemo<Partial<Outfit>>(() => {
    if (propOutfit && propOutfit.garment) {
      return propOutfit;
    }
    const spec = BENCHMARK_FALLBACK_IDS[outfitId] || BENCHMARK_FALLBACK_IDS[1];
    const findItem = (id: string) => allItems.find((it) => it.id === id);
    const garment = findItem(spec.garmentId);
    return {
      id: `lookbook_${outfitId}`,
      gender: garment?.gender === 'nam' ? 'nam' : 'nu',
      garment: garment ? { ...garment, colorHex: spec.colorHex } : undefined,
      bottom: findItem(spec.bottomId),
      footwear: findItem(spec.footwearId),
      headwear: spec.headwearId ? findItem(spec.headwearId) : undefined,
      accessories: spec.accessoryIds
        .map((id) => findItem(id))
        .filter((it): it is NonNullable<typeof it> => Boolean(it)),
      colorHex: spec.colorHex,
    };
  }, [outfitId, propOutfit, allItems]);

  return (
    <LookbookStage25D
      outfit={resolvedOutfit}
      gender={resolvedOutfit.gender === 'nam' ? 'nam' : 'nu'}
      variant={showBackground ? 'editorial-25d' : 'studio-stage'}
      interactive={interactive}
      isZoomed={isZoomed}
      loading={loading}
      className={className}
    />
  );
};
