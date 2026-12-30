/**
 * WardrobePanel Component - Phần Tủ Áo Trên Bàn Phối Việt Phục
 * Lives directly on the right half of the unified ivory workbench (no nested outer boxes):
 *  - Clean single-row category tabs (Áo, Quần/Váy, Giày, Phụ kiện) + subtle Bộ lọc toggle
 *  - Flat active-layer strip with quick detach controls
 *  - Garment-first specimen grid (natural page scroll while Mannequin stays sticky beside it)
 */

import React, { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { EraOrigin, FashionItem } from '../../types';
import { ActiveLayerPills } from './ActiveLayerPills';
import { ItemGrid } from './ItemGrid';

export type WardrobeTab = 'garment' | 'bottom' | 'footwear' | 'accessories';

export interface WardrobeFilterState {
  activeTab: WardrobeTab;
  showFilters: boolean;
  searchQuery: string;
  selectedEra: 'all' | EraOrigin;
}

interface TabItem {
  id: WardrobeTab;
  label: string;
  count: number;
}

interface WardrobePanelProps {
  onSelectDetail?: (item: FashionItem) => void;
  filterState?: WardrobeFilterState;
  onFilterStateChange?: React.Dispatch<React.SetStateAction<WardrobeFilterState>>;
}

export const WardrobePanel: React.FC<WardrobePanelProps> = ({
  onSelectDetail,
  filterState,
  onFilterStateChange,
}) => {
  const { mannequinGender } = useOutfitStore();
  const allItems = useCatalogStore((s) => s.allItems);

  const [internalFilterState, setInternalFilterState] = useState<WardrobeFilterState>({
    activeTab: 'garment',
    showFilters: false,
    searchQuery: '',
    selectedEra: 'all',
  });

  const currentFilterState = filterState ?? internalFilterState;
  const updateFilterState = onFilterStateChange ?? setInternalFilterState;

  const { activeTab, showFilters, searchQuery, selectedEra } = currentFilterState;

  const setActiveTab = (next: WardrobeTab) =>
    updateFilterState((prev) => ({ ...prev, activeTab: next }));
  const setShowFilters = (updater: boolean | ((prev: boolean) => boolean)) =>
    updateFilterState((prev) => ({
      ...prev,
      showFilters: typeof updater === 'function' ? updater(prev.showFilters) : updater,
    }));
  const setSearchQuery = (next: string) =>
    updateFilterState((prev) => ({ ...prev, searchQuery: next }));
  const setSelectedEra = (next: 'all' | EraOrigin) =>
    updateFilterState((prev) => ({ ...prev, selectedEra: next }));

  const activeFilterCount =
    (searchQuery.trim() !== '' ? 1 : 0) + (selectedEra !== 'all' ? 1 : 0);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (activeTab === 'garment' && item.category !== 'garment') return false;
      if (activeTab === 'bottom' && item.category !== 'bottom') return false;
      if (activeTab === 'footwear' && item.category !== 'footwear') return false;
      if (
        activeTab === 'accessories' &&
        item.category !== 'accessory' &&
        item.category !== 'headwear'
      ) {
        return false;
      }

      const itemGender = item.gender;
      if (itemGender && itemGender !== 'unisex' && itemGender !== mannequinGender) {
        return false;
      }

      if (selectedEra !== 'all' && item.eraOrigin !== selectedEra) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchName = item.name.toLowerCase().includes(q);
        const matchTags = item.tags.some((t) => t.toLowerCase().includes(q));
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchMaterial = item.material?.toLowerCase().includes(q) ?? false;
        if (!matchName && !matchTags && !matchDesc && !matchMaterial) return false;
      }

      return true;
    });
  }, [allItems, activeTab, mannequinGender, selectedEra, searchQuery]);

  const counts = useMemo(() => {
    const matchFilters = (item: FashionItem) => {
      const itemGender = item.gender;
      if (itemGender && itemGender !== 'unisex' && itemGender !== mannequinGender) {
        return false;
      }
      if (selectedEra !== 'all' && item.eraOrigin !== selectedEra) {
        return false;
      }
      return true;
    };

    return {
      garment: allItems.filter((i) => i.category === 'garment' && matchFilters(i)).length,
      bottom: allItems.filter((i) => i.category === 'bottom' && matchFilters(i)).length,
      footwear: allItems.filter((i) => i.category === 'footwear' && matchFilters(i)).length,
      accessories: allItems.filter(
        (i) => (i.category === 'accessory' || i.category === 'headwear') && matchFilters(i)
      ).length,
    };
  }, [allItems, mannequinGender, selectedEra]);

  const tabs: TabItem[] = [
    { id: 'garment', label: 'Áo', count: counts.garment },
    { id: 'bottom', label: 'Quần/Váy', count: counts.bottom },
    { id: 'footwear', label: 'Giày', count: counts.footwear },
    { id: 'accessories', label: 'Phụ kiện', count: counts.accessories },
  ];

  return (
    <div className="flex flex-col gap-3 w-full min-w-0">
      {/* 1. Category Tabs + Collapsible "Bộ lọc" (directly on workbench, no nested box) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Danh mục tủ đồ"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full no-scrollbar flex-1 min-w-0"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
                      : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      isActive ? 'text-[#FAF5EA]/85' : 'text-[#7A6352] dark:text-[#A5937F]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            aria-expanded={showFilters}
            aria-label="Mở bộ lọc tủ đồ"
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#9E2A2B]/12 dark:bg-[#D44D46]/20 text-[#9E2A2B] dark:text-[#E5736D]'
                : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lọc</span>
            {activeFilterCount > 0 && (
              <span className="text-[11px] font-bold tabular-nums">({activeFilterCount})</span>
            )}
          </button>
        </div>

        {/* Collapsible Search & Era Filter Row */}
        {showFilters && (
          <div className="pt-2 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 animate-in fade-in duration-150">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#7A6352] dark:text-[#A5937F] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên áo, guốc, chất liệu..."
                className="w-full bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] placeholder:text-[#8E7A66] dark:placeholder:text-[#7F6E5D] text-xs rounded-xl pl-8 pr-7 py-2 border border-[#D9CCB6] dark:border-[#3B2F27] focus:outline-none focus:border-[#9E2A2B] dark:focus:border-[#D44D46] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#7A6352] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 flex-wrap shrink-0">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'traditional', label: 'Truyền thống' },
                  { id: 'modern', label: 'Hiện đại' },
                ] as const
              ).map((eraOpt) => {
                const isSelected = selectedEra === eraOpt.id;
                return (
                  <button
                    key={eraOpt.id}
                    type="button"
                    onClick={() => setSelectedEra(eraOpt.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                        : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016]'
                    }`}
                  >
                    {eraOpt.label}
                  </button>
                );
              })}

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedEra('all');
                  }}
                  className="px-2 py-1 text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Flat Active Layer Summary Strip */}
      <ActiveLayerPills onInspectItem={onSelectDetail} />

      {/* 3. Garment Specimen Grid (flows naturally while Mannequin stays sticky beside it) */}
      <ItemGrid items={filteredItems} onSelectDetail={onSelectDetail} />
    </div>
  );
};
