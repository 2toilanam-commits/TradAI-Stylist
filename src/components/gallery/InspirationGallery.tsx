/**
 * InspirationGallery Component - Thư Viện Cảm Hứng Di Sản (Hợp nhất Lookbook 2.5D Di Sản)
 * Unified heritage library combining curated presets and 2.5D Lookbook looks without duplicates.
 * Supports search, tag & category filters, favorite persistence, solo detail inspection, and 1-click Studio editing.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  Heart,
  Layers,
  Palette,
  Search,
  Shirt,
  Sparkles,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildUnifiedHeritageLooks,
  UnifiedHeritageLook,
} from '../../data/heritageGalleryCatalog';
import {
  CLASSIFICATION_META,
  getHandbookEntry,
} from '../../shared/culturalHandbookData';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem, Outfit } from '../../types';
import { LookbookStage25D } from '../lookbook/LookbookStage25D';
import { EmptyStateView } from './EmptyStateView';

interface InspirationGalleryProps {
  initialLookId?: string | null;
  onLookOpened?: () => void;
  onOpenHandbook?: (item: FashionItem) => void;
  onEquipOutfitSuccess?: (outfitName: string) => void;
}

export const InspirationGallery: React.FC<InspirationGalleryProps> = ({
  initialLookId,
  onLookOpened,
  onOpenHandbook,
  onEquipOutfitSuccess,
}) => {
  const { setOutfit, setViewMode, setMannequinGender } = useOutfitStore();
  const presets = useCatalogStore((s) => s.presets);
  const allItems = useCatalogStore((s) => s.allItems);
  const occasionsMeta = useCatalogStore((s) => s.occasionsMeta);
  const stylesMeta = useCatalogStore((s) => s.stylesMeta);

  const unifiedLooks = useMemo(
    () => buildUnifiedHeritageLooks(presets, allItems),
    [presets, allItems]
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [inspectedLookId, setInspectedLookId] = useState<string | null>(initialLookId || null);
  const [previewArtMode, setPreviewArtMode] = useState<'2.5d' | '2d'>('2.5d');
  const [isDetailZoomed, setIsDetailZoomed] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('vietphuc_liked_outfits');
        if (stored) return new Set(JSON.parse(stored));
      } catch (e) {
        console.error(e);
      }
    }
    return new Set(['preset_01', 'preset_02']);
  });

  useEffect(() => {
    if (initialLookId) {
      setInspectedLookId(initialLookId);
      setPreviewArtMode('2.5d');
      setIsDetailZoomed(false);
      onLookOpened?.();
    }
  }, [initialLookId, onLookOpened]);

  const inspectedLook = useMemo(
    () => (inspectedLookId ? unifiedLooks.find((item) => item.id === inspectedLookId) || null : null),
    [inspectedLookId, unifiedLooks]
  );

  useEffect(() => {
    if (!inspectedLook) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedLookId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectedLook]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('vietphuc_liked_outfits', JSON.stringify(Array.from(next)));
        } catch (e) {
          console.error(e);
        }
      }
      return next;
    });
  };

  const lookbookCount = useMemo(
    () => unifiedLooks.filter((item) => Boolean(item.benchmark)).length,
    [unifiedLooks]
  );

  const filterChips: { id: string; label: string }[] = [
    { id: 'all', label: `Tất Cả (${unifiedLooks.length})` },
    { id: 'lookbook_25d', label: `Lookbook 2.5D (${lookbookCount})` },
    { id: 'traditional', label: 'Truyền Thống' },
    { id: 'remix', label: 'Remix Đương Đại' },
    { id: 'Áo Dài', label: 'Áo Dài' },
    { id: 'Áo Ngũ Thân', label: 'Áo Ngũ Thân' },
    { id: 'Áo Bà Ba', label: 'Áo Bà Ba' },
    { id: 'Y2K', label: 'Y2K' },
    { id: 'Streetwear', label: 'Streetwear' },
    { id: 'Đi Lễ Chùa', label: 'Đi Lễ Chùa' },
    { id: 'favorites', label: `Yêu Thích (${favorites.size})` },
  ];

  const filteredLooks = useMemo(() => {
    return unifiedLooks.filter((entry) => {
      const { outfit, benchmark, searchAliases } = entry;

      // 1. Tag / Category filter
      if (selectedTag !== 'all') {
        if (selectedTag === 'lookbook_25d') {
          if (!benchmark) return false;
        } else if (selectedTag === 'traditional') {
          const isTrad =
            benchmark?.theme === 'traditional' || outfit.culturalBalance >= 80;
          if (!isTrad) return false;
        } else if (selectedTag === 'remix') {
          const isRemix =
            benchmark?.theme === 'remix' || outfit.culturalBalance < 80;
          if (!isRemix) return false;
        } else if (selectedTag === 'favorites') {
          if (!favorites.has(entry.id)) return false;
        } else {
          const hasTag = outfit.tags.some(
            (t) => t.toLowerCase() === selectedTag.toLowerCase()
          );
          const hasGarmentType =
            selectedTag === 'Áo Dài' && outfit.garment?.garmentType === 'ao_dai';
          const hasNguThan =
            selectedTag === 'Áo Ngũ Thân' && outfit.garment?.garmentType === 'ngu_than';
          const hasBaBa =
            selectedTag === 'Áo Bà Ba' && outfit.garment?.garmentType === 'ba_ba';
          const hasOccasion =
            selectedTag === 'Đi Lễ Chùa' && outfit.occasion === 'le_chua';
          const hasStyle =
            selectedTag === 'Y2K' && outfit.style === 'y2k';
          const hasStreet =
            selectedTag === 'Streetwear' && outfit.style === 'streetwear';

          if (
            !hasTag &&
            !hasGarmentType &&
            !hasNguThan &&
            !hasBaBa &&
            !hasOccasion &&
            !hasStyle &&
            !hasStreet
          ) {
            return false;
          }
        }
      }

      // 2. Search query filter
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchName = outfit.name.toLowerCase().includes(q);
        const matchGarment = (outfit.garment?.name || '').toLowerCase().includes(q);
        const matchTags = outfit.tags.some((t) => t.toLowerCase().includes(q));
        const matchStyle = stylesMeta[outfit.style]?.label.toLowerCase().includes(q) ?? false;
        const matchOccasion =
          occasionsMeta[outfit.occasion]?.label.toLowerCase().includes(q) ?? false;
        const matchAlias = searchAliases.some((a) => a.toLowerCase().includes(q));

        if (
          !matchName &&
          !matchGarment &&
          !matchTags &&
          !matchStyle &&
          !matchOccasion &&
          !matchAlias
        ) {
          return false;
        }
      }

      return true;
    });
  }, [unifiedLooks, occasionsMeta, stylesMeta, searchQuery, selectedTag, favorites]);

  const handleOpenInStudio = (outfit: Outfit) => {
    const targetGender =
      outfit.gender === 'nam' || outfit.garment?.gender === 'nam' ? 'nam' : 'nu';
    setMannequinGender(targetGender);
    setOutfit({
      ...outfit,
      gender: targetGender,
      garment: outfit.garment
        ? {
            ...outfit.garment,
            colorHex: outfit.colorHex || outfit.garment.colorHex,
          }
        : undefined,
    });
    setInspectedLookId(null);
    setViewMode('studio');
    onEquipOutfitSuccess?.(outfit.name);
  };

  const openLookDetail = (entry: UnifiedHeritageLook) => {
    setInspectedLookId(entry.id);
    setPreviewArtMode(entry.benchmark ? '2.5d' : '2d');
    setIsDetailZoomed(false);
  };

  const navigateInspectedLook = (direction: -1 | 1) => {
    if (!inspectedLook) return;
    const pool = filteredLooks.length > 0 ? filteredLooks : unifiedLooks;
    const currentIdx = pool.findIndex((item) => item.id === inspectedLook.id);
    if (currentIdx === -1) return;
    const nextIdx = (currentIdx + direction + pool.length) % pool.length;
    const nextEntry = pool[nextIdx];
    setInspectedLookId(nextEntry.id);
    setPreviewArtMode(nextEntry.benchmark ? '2.5d' : '2d');
    setIsDetailZoomed(false);
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full min-w-0">
      {/* Editorial Header Banner */}
      <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm transition-colors">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D] bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 px-3 py-1 rounded-full border border-[#9E2A2B]/20 dark:border-[#D44D46]/30">
              CẢM HỨNG DI SẢN & LOOKBOOK 2.5D
            </span>
            <span className="text-xs text-[#7A6352] dark:text-[#A5937F]">
              • {unifiedLooks.length} Bản Phối Tuyển Chọn ({lookbookCount} Tạo Hình 2.5D)
            </span>
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#2F2016] dark:text-[#F4ECDD]">
            Thư Viện Cảm Hứng Di Sản
          </h2>

          <p className="text-xs sm:text-sm text-[#594233] dark:text-[#D8C9B4] max-w-2xl leading-relaxed">
            Hợp nhất các bộ phối cổ phục đương đại và bộ sưu tập Lookbook 2.5D Di Sản trong một thư viện duy nhất. Bấm vào từng thẻ để xem chi tiết cấu thành, lưu yêu thích hoặc nhấn{' '}
            <strong className="text-[#9E2A2B] dark:text-[#E5736D]">Mở trong Studio</strong> để tiếp tục biến tấu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode('studio')}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-[#FAF5EA] bg-[#9E2A2B] dark:bg-[#D44D46] hover:brightness-110 shadow-sm transition-all whitespace-nowrap self-start md:self-auto cursor-pointer active:scale-95"
        >
          <Wand2 className="w-4 h-4" />
          <span>Vào Studio Tự Phối</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 shadow-sm transition-colors flex flex-col gap-3.5 min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Realtime Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7A6352] dark:text-[#A5937F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên bản phối, Lookbook 2.5D, dòng áo (Áo Dài, Ngũ Thân, Bà Ba)..."
              className="w-full bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] placeholder:text-[#7A6352] dark:placeholder:text-[#A5937F] text-xs rounded-xl pl-9 pr-8 py-2.5 border border-[#D9CCB6] dark:border-[#3B2F27] focus:outline-none focus:border-[#9E2A2B] dark:focus:border-[#D44D46] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7A6352] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <span className="text-xs text-[#7A6352] dark:text-[#A5937F] self-end sm:self-auto font-medium">
            Hiển thị <strong className="text-[#2F2016] dark:text-[#F4ECDD]">{filteredLooks.length}</strong> / {unifiedLooks.length} bản phối
          </span>
        </div>

        {/* Filter Chips Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar border-t border-[#D9CCB6] dark:border-[#3B2F27] pt-3">
          {filterChips.map((chip) => {
            const isActive = selectedTag === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedTag(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-sm'
                    : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Curated Outfits Grid or Empty State */}
      {filteredLooks.length === 0 ? (
        <EmptyStateView
          type="search"
          onAction={() => {
            setSearchQuery('');
            setSelectedTag('all');
          }}
          actionLabel="Xóa bộ lọc tìm kiếm"
          customMessage={
            selectedTag === 'favorites'
              ? 'Bạn chưa lưu yêu thích bản phối nào. Nhấn biểu tượng trái tim trên thẻ để lưu lại.'
              : `Không tìm thấy bản phối nào phù hợp với từ khóa "${searchQuery}".`
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredLooks.map((entry, idx) => {
            const { outfit, benchmark } = entry;
            const isFav = favorites.has(entry.id);
            const cardLoading = idx < 4 ? 'eager' : 'lazy';

            return (
              <article
                key={entry.id}
                data-look-id={entry.id}
                className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] overflow-hidden flex flex-col justify-between hover:border-[#9E2A2B]/55 dark:hover:border-[#D44D46]/55 transition-all group shadow-sm hover:shadow-md"
              >
                {/* Outfit Preview Stage (Unified Studio PNG Character in Lookbook 2.5D or Gallery Stage) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openLookDetail(entry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openLookDetail(entry);
                    }
                  }}
                  aria-label={`Xem chi tiết ${outfit.name}`}
                  className={`aspect-[3/4] relative overflow-hidden flex items-center justify-center border-b border-[#D9CCB6] dark:border-[#3B2F27] cursor-pointer ${
                    benchmark
                      ? 'bg-[#16090F]'
                      : 'bg-[#F4ECDC] dark:bg-[#1B1512]'
                  }`}
                >
                  <LookbookStage25D
                    outfit={outfit}
                    gender={outfit.gender === 'nam' ? 'nam' : 'nu'}
                    variant={benchmark ? 'editorial-25d' : 'studio-stage'}
                    interactive={Boolean(benchmark)}
                    loading={cardLoading}
                    className="w-full h-full"
                  />

                  {/* Top-Left Badges: Lookbook 2.5D & Style Alignment */}
                  <div className="absolute top-3 left-3 right-12 flex flex-col items-start gap-1.5 pointer-events-none">
                    {benchmark && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-[#9E2A2B]/90 text-[#FAF5EA] border border-[#FAF5EA]/20 shadow-sm backdrop-blur-md">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>Lookbook 2.5D</span>
                      </span>
                    )}
                    <div className="bg-[#18181B]/80 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] font-bold text-amber-300 border border-amber-500/30 flex items-center gap-1 shadow-sm">
                      <Compass className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="truncate">
                        {outfit.culturalBalance >= 80
                          ? 'Thiên về truyền thống'
                          : outfit.culturalBalance <= 60
                          ? 'Thiên về hiện đại'
                          : 'Cân bằng phong cách'}
                      </span>
                    </div>
                  </div>

                  {/* Favorite Heart Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(entry.id);
                    }}
                    title={isFav ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
                    aria-label={isFav ? `Bỏ yêu thích ${outfit.name}` : `Lưu yêu thích ${outfit.name}`}
                    aria-pressed={isFav}
                    className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all shadow-md cursor-pointer ${
                      isFav
                        ? 'bg-rose-600 text-white scale-105'
                        : 'bg-black/55 text-white/85 hover:text-white hover:bg-black/75'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {/* Hover Inspection Hint */}
                  <div className="absolute bottom-3 inset-x-3 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                    <span className="px-3 py-1.5 rounded-xl bg-[#FAF5EA]/95 dark:bg-[#221B17]/95 text-[#2F2016] dark:text-[#F4ECDD] text-[11px] font-bold shadow-md border border-[#D9CCB6] dark:border-[#3B2F27] flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                      <span>Xem chi tiết bản phối</span>
                    </span>
                  </div>
                </div>

                {/* Card Details */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 text-[#9E2A2B] dark:text-[#E5736D] uppercase border border-[#9E2A2B]/20 dark:border-[#D44D46]/30">
                        {stylesMeta[outfit.style]?.label || outfit.style}
                      </span>
                      <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] font-semibold">
                        • {occasionsMeta[outfit.occasion]?.label || outfit.occasion}
                      </span>
                    </div>

                    <h3
                      onClick={() => openLookDetail(entry)}
                      className="font-editorial font-bold text-base text-[#2F2016] dark:text-[#F4ECDD] leading-snug cursor-pointer hover:text-[#9E2A2B] dark:hover:text-[#E5736D] transition-colors"
                    >
                      {outfit.name}
                    </h3>

                    {benchmark && benchmark.name.toLowerCase() !== outfit.name.toLowerCase() && (
                      <p className="text-[11px] font-semibold text-[#9E2A2B] dark:text-[#E5736D] mt-0.5 line-clamp-1">
                        {benchmark.name}
                      </p>
                    )}

                    <p className="text-[11px] text-[#594233] dark:text-[#D8C9B4] line-clamp-2 mt-1.5 mb-2.5 leading-relaxed">
                      {entry.description}
                    </p>

                    {/* Component breakdown */}
                    <div className="text-xs text-[#7A6352] dark:text-[#A5937F] space-y-1 mb-3">
                      <p className="line-clamp-1">
                        <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">Áo:</span>{' '}
                        {outfit.garment?.name || 'Chưa chọn áo'}
                      </p>
                      {outfit.bottom && (
                        <p className="line-clamp-1">
                          <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">Quần:</span>{' '}
                          {outfit.bottom.name}
                        </p>
                      )}
                      {outfit.footwear && (
                        <p className="line-clamp-1">
                          <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">Giày:</span>{' '}
                          {outfit.footwear.name}
                        </p>
                      )}
                    </div>

                    {/* Cultural tags */}
                    <div className="flex flex-wrap gap-1">
                      {outfit.tags
                        .filter((t) => t !== 'Lookbook 2.5D')
                        .slice(0, 3)
                        .map((tag, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] px-1.5 py-0.5 rounded border border-[#D9CCB6] dark:border-[#3B2F27] font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                    </div>
                  </div>

                  {/* Card Actions: Detail + Open in Studio */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openLookDetail(entry)}
                      title="Xem chi tiết bản phối"
                      aria-label={`Xem chi tiết ${outfit.name}`}
                      className="p-2.5 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27] transition-colors cursor-pointer shrink-0"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenInStudio(outfit)}
                      className="flex-1 py-2.5 px-3 bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#9E2A2B] hover:text-[#FAF5EA] dark:hover:bg-[#D44D46] dark:hover:text-[#FAF5EA] text-[#2F2016] dark:text-[#F4ECDD] rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-[#D9CCB6] dark:border-[#3B2F27] group-hover:border-[#9E2A2B] dark:group-hover:border-[#D44D46] cursor-pointer active:scale-[0.98]"
                    >
                      <Wand2 className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Mở trong Studio</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* SOLO DETAIL INSPECTION MODAL (Unified Lookbook 2.5D & Gallery Detail View) */}
      {inspectedLook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="heritage-look-detail-title"
          onClick={() => setInspectedLookId(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF5EA] dark:bg-[#221B17] text-[#2F2016] dark:text-[#F4ECDD] rounded-3xl border border-[#D9CCB6] dark:border-[#3B2F27] max-w-4xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setInspectedLookId(null)}
              aria-label="Đóng chi tiết bản phối"
              className="absolute top-3.5 right-3.5 z-20 p-2 rounded-xl text-[#7A6352] dark:text-[#A5937F] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#1B1512] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Column: Full-Height Lookbook 2.5D or Studio Stage Visual (100% Unified PNG) */}
            <div className="lg:col-span-5 flex flex-col items-center gap-3">
              <div
                className={`w-full max-w-[320px] aspect-[3/4] rounded-2xl overflow-hidden shadow-xl border border-[#D9CCB6] dark:border-[#3B2F27] relative flex items-center justify-center ${
                  inspectedLook.benchmark && previewArtMode === '2.5d'
                    ? 'bg-[#16090F]'
                    : 'bg-[#F4ECDC] dark:bg-[#1B1512]'
                }`}
              >
                <LookbookStage25D
                  outfit={inspectedLook.outfit}
                  gender={inspectedLook.outfit.gender === 'nam' ? 'nam' : 'nu'}
                  variant={
                    inspectedLook.benchmark && previewArtMode === '2.5d'
                      ? 'editorial-25d'
                      : 'studio-stage'
                  }
                  interactive={true}
                  isZoomed={isDetailZoomed}
                  loading="eager"
                  className="w-full h-full"
                />

                {inspectedLook.benchmark && (
                  <div className="absolute top-3 left-3 z-30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/65 text-[#FAF5EA] border border-white/15 backdrop-blur-md pointer-events-none">
                    Lookbook 2.5D #{String(inspectedLook.benchmark.id).padStart(2, '0')}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsDetailZoomed((prev) => !prev)}
                  title={isDetailZoomed ? 'Thu nhỏ toàn thân' : 'Phóng to chi tiết'}
                  aria-label={isDetailZoomed ? 'Thu nhỏ toàn thân' : 'Phóng to chi tiết'}
                  aria-pressed={isDetailZoomed}
                  className="absolute bottom-3 right-3 z-30 p-2 rounded-xl bg-black/60 hover:bg-black/80 text-[#FAF5EA] border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                >
                  {isDetailZoomed ? (
                    <ZoomOut className="w-4 h-4" />
                  ) : (
                    <ZoomIn className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Art Mode Switcher when Lookbook 2.5D exists */}
              {inspectedLook.benchmark && (
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewArtMode('2.5d')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                      previewArtMode === '2.5d'
                        ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                        : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Minh họa 2.5D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewArtMode('2d')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                      previewArtMode === '2d'
                        ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                        : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Mannequin Studio</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Narrative, Breakdown & Actions */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5 pr-1">
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap pr-8">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 text-[#9E2A2B] dark:text-[#E5736D] uppercase border border-[#9E2A2B]/20 dark:border-[#D44D46]/30">
                    {stylesMeta[inspectedLook.outfit.style]?.label || inspectedLook.outfit.style}
                  </span>
                  <span className="text-xs text-[#7A6352] dark:text-[#A5937F] font-semibold">
                    • {occasionsMeta[inspectedLook.outfit.occasion]?.label || inspectedLook.outfit.occasion}
                  </span>
                </div>

                <div>
                  <h3
                    id="heritage-look-detail-title"
                    className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#2F2016] dark:text-[#F4ECDD] leading-tight"
                  >
                    {inspectedLook.outfit.name}
                  </h3>
                  {inspectedLook.benchmark &&
                    inspectedLook.benchmark.name.toLowerCase() !==
                      inspectedLook.outfit.name.toLowerCase() && (
                      <p className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D] mt-1">
                        Tên bộ Lookbook 2.5D: {inspectedLook.benchmark.name}
                      </p>
                    )}
                </div>

                <div className="flex items-center gap-2 text-xs text-[#594233] dark:text-[#D8C9B4] font-semibold">
                  <Palette className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                  <span
                    className="w-3 h-3 rounded-xs border border-black/15 dark:border-white/20 inline-block"
                    style={{ backgroundColor: inspectedLook.outfit.colorHex }}
                  />
                  <span>
                    Sắc độ chủ đạo:{' '}
                    {inspectedLook.benchmark?.colorName || inspectedLook.outfit.colorHex}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                  <p className="text-xs sm:text-sm text-[#2F2016] dark:text-[#F4ECDD] leading-relaxed">
                    {inspectedLook.description}
                  </p>
                </div>

                {/* Deconstructed Items */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#7A6352] dark:text-[#A5937F] flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                    <span>Thành phần bản phối</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                      <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] block font-bold uppercase">
                        Áo chính
                      </span>
                      <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                        {inspectedLook.outfit.garment?.name || 'Chưa chọn áo'}
                      </span>
                    </div>

                    {inspectedLook.outfit.bottom && (
                      <div className="p-2.5 rounded-xl bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                        <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] block font-bold uppercase">
                          Quần / Váy
                        </span>
                        <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                          {inspectedLook.outfit.bottom.name}
                        </span>
                      </div>
                    )}

                    {inspectedLook.outfit.footwear && (
                      <div className="p-2.5 rounded-xl bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                        <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] block font-bold uppercase">
                          Giày dép
                        </span>
                        <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                          {inspectedLook.outfit.footwear.name}
                        </span>
                      </div>
                    )}

                    {inspectedLook.outfit.headwear && (
                      <div className="p-2.5 rounded-xl bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                        <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] block font-bold uppercase">
                          Mũ / Khăn vấn
                        </span>
                        <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                          {inspectedLook.outfit.headwear.name}
                        </span>
                      </div>
                    )}

                    {inspectedLook.outfit.accessories.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] sm:col-span-2">
                        <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] block font-bold uppercase">
                          Phụ kiện
                        </span>
                        <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                          {inspectedLook.outfit.accessories.map((a) => a.name).join(' • ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Verified Cultural Handbook Link for Primary Garment */}
                {inspectedLook.outfit.garment && (() => {
                  const g = inspectedLook.outfit.garment;
                  const hb = getHandbookEntry(g);
                  if (!hb) return null;
                  const meta = CLASSIFICATION_META[hb.classification];
                  return (
                    <div className="pt-2.5 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27] flex items-center justify-between gap-3 flex-wrap text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D]">
                          Cẩm nang văn hóa · {meta.shortLabel}
                        </span>
                        <p className="text-[11px] text-[#594233] dark:text-[#C9B9A4] line-clamp-1 mt-0.5">
                          {hb.sources.length > 0
                            ? `${hb.sources.length} nguồn tham khảo học thuật trực tiếp cho ${g.name}`
                            : `Hồ sơ thiết kế & gợi ý phối đồ cho ${g.name}`}
                        </p>
                      </div>
                      {onOpenHandbook && (
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedLookId(null);
                            onOpenHandbook(g);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D] font-bold text-[11px] transition-colors cursor-pointer shrink-0"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Đọc hồ sơ văn hóa</span>
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Bottom Modal Actions */}
              <div className="pt-4 border-t border-[#D9CCB6] dark:border-[#3B2F27] flex flex-wrap items-center justify-between gap-3">
                {/* Prev / Next */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigateInspectedLook(-1)}
                    aria-label="Bản phối trước"
                    className="p-2 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] hover:border-[#9E2A2B] border border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateInspectedLook(1)}
                    aria-label="Bản phối tiếp theo"
                    className="p-2 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] hover:border-[#9E2A2B] border border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Favorite + Open in Studio */}
                <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(inspectedLook.id)}
                    aria-pressed={favorites.has(inspectedLook.id)}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      favorites.has(inspectedLook.id)
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${favorites.has(inspectedLook.id) ? 'fill-current' : ''}`}
                    />
                    <span>{favorites.has(inspectedLook.id) ? 'Đã yêu thích' : 'Yêu thích'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenInStudio(inspectedLook.outfit)}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:brightness-110 text-[#FAF5EA] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" />
                    <span>Mở trong Studio để phối tiếp</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
