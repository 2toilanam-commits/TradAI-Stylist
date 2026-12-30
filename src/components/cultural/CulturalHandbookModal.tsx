/**
 * CulturalHandbookModal Component - Cẩm Nang Văn Hóa & Thư Mục 48 Món Trang Phục
 *
 * Full-catalog museum/editorial explorer covering all 48 TradAI Stylist items
 * (male & female) with 4-tier heritage classification filters, category filters,
 * instant search, high-res PNG thumbnails, full verified articles with inline [n]
 * citations, and 1-click "Thử món này" Studio integration. Zero runtime API calls.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search, X } from 'lucide-react';
import {
  CLASSIFICATION_META,
  getHandbookEntry,
} from '../../shared/culturalHandbookData';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem, HeritageClassification } from '../../types';
import { OutfitRenderer } from '../avatar/OutfitRenderer';
import { ItemDetailView } from '../studio/ItemDetailView';
import { ModalPortal } from '../common/ModalPortal';

interface CulturalHandbookModalProps {
  isOpen: boolean;
  onClose: () => void;
  allItems: FashionItem[];
  initialItem?: FashionItem | null;
  isItemEquipped: (item: FashionItem) => boolean;
  onToggleEquip: (item: FashionItem) => void;
}

type ClassificationFilter = 'all' | HeritageClassification;
type CategoryFilter = 'all' | 'garment' | 'bottom' | 'footwear' | 'accessories';

export const CulturalHandbookModal: React.FC<CulturalHandbookModalProps> = ({
  isOpen,
  onClose,
  allItems,
  initialItem,
  isItemEquipped,
  onToggleEquip,
}) => {
  const mannequinGender = useOutfitStore((s) => s.mannequinGender);

  const [classificationFilter, setClassificationFilter] =
    useState<ClassificationFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedItemId, setSelectedItemId] = useState<string>(
    initialItem?.id || allItems[0]?.id || ''
  );
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(Boolean(initialItem));

  useEffect(() => {
    if (isOpen) {
      if (initialItem) {
        setSelectedItemId(initialItem.id);
        setClassificationFilter('all');
        setCategoryFilter('all');
        setSearchQuery('');
        setMobileShowDetail(true);
      } else if (!selectedItemId && allItems.length > 0) {
        setSelectedItemId(allItems[0].id);
        setMobileShowDetail(false);
      }
    }
  }, [isOpen, initialItem, allItems, selectedItemId]);

  const enrichedItems = useMemo(() => {
    return allItems
      .map((item) => ({
        item,
        entry: getHandbookEntry(item),
      }))
      .filter((row): row is { item: FashionItem; entry: NonNullable<ReturnType<typeof getHandbookEntry>> } =>
        Boolean(row.entry)
      );
  }, [allItems]);

  const classificationCounts = useMemo(() => {
    const counts: Record<ClassificationFilter, number> = {
      all: enrichedItems.length,
      traditional: 0,
      modernized: 0,
      heritage_inspired: 0,
      modern: 0,
    };
    enrichedItems.forEach(({ entry }) => {
      counts[entry.classification] += 1;
    });
    return counts;
  }, [enrichedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedItems.filter(({ item, entry }) => {
      if (classificationFilter !== 'all' && entry.classification !== classificationFilter) {
        return false;
      }
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'accessories') {
          if (item.category !== 'headwear' && item.category !== 'accessory') return false;
        } else if (item.category !== categoryFilter) {
          return false;
        }
      }
      if (q) {
        const hay = [
          item.name,
          item.description,
          ...(item.tags || []),
          entry.shortIntro,
          entry.originAndHistory || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedItems, classificationFilter, categoryFilter, searchQuery]);

  const activeItem = useMemo(() => {
    return (
      allItems.find((it) => it.id === selectedItemId) ||
      filteredItems[0]?.item ||
      allItems[0] ||
      null
    );
  }, [allItems, filteredItems, selectedItemId]);

  const handleSelectItem = (item: FashionItem) => {
    setSelectedItemId(item.id);
    setMobileShowDetail(true);
  };

  const classificationTabs: Array<{ id: ClassificationFilter; label: string }> = [
    { id: 'all', label: `Tất cả (${classificationCounts.all})` },
    { id: 'traditional', label: `Truyền thống (${classificationCounts.traditional})` },
    { id: 'modernized', label: `Cách tân (${classificationCounts.modernized})` },
    {
      id: 'heritage_inspired',
      label: `Cảm hứng di sản (${classificationCounts.heritage_inspired})`,
    },
    { id: 'modern', label: `Hiện đại (${classificationCounts.modern})` },
  ];

  const categoryTabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: 'Mọi nhóm đồ' },
    { id: 'garment', label: 'Áo' },
    { id: 'bottom', label: 'Quần & Váy' },
    { id: 'footwear', label: 'Giày & Guốc' },
    { id: 'accessories', label: 'Khăn, Nón & Phụ kiện' },
  ];

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Cẩm nang văn hóa và thư mục trang phục TradAI Stylist"
      backdropClassName="bg-black/75 backdrop-blur-sm"
    >
      <div
        data-testid="cultural-handbook-modal"
        className="bg-[#FAF5EA] dark:bg-[#221B17] text-[#2F2016] dark:text-[#F4ECDD] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto"
      >
        {/* Museum Header */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-[#D9CCB6] dark:border-[#3B2F27] bg-[#F5ECD9] dark:bg-[#1B1512] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#9E2A2B]/12 dark:bg-[#D44D46]/20 text-[#9E2A2B] dark:text-[#E5736D] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7A6352] dark:text-[#A5937F]">
                Tư liệu di sản & thiết kế · {allItems.length} hạng mục
              </p>
              <h2 className="font-editorial text-lg sm:text-xl font-bold truncate">
                Cẩm Nang Văn Hóa TradAI Stylist
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cẩm nang văn hóa"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#E8DCC6] dark:hover:bg-[#2E241E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Filter Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#D9CCB6] dark:border-[#3B2F27] bg-[#FAF5EA] dark:bg-[#221B17] space-y-2.5 shrink-0">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {/* Classification underline/segmented tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {classificationTabs.map((tab) => {
                const active = classificationFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setClassificationFilter(tab.id);
                      setMobileShowDetail(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                        : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#7A6352] dark:text-[#A5937F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setMobileShowDetail(false);
                }}
                placeholder="Tìm tên món, họa tiết, vùng miền..."
                className="w-full bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] placeholder:text-[#7A6352] dark:placeholder:text-[#A5937F] text-xs rounded-lg pl-8 pr-7 py-2 border border-[#D9CCB6] dark:border-[#3B2F27] focus:outline-none focus:border-[#9E2A2B] dark:focus:border-[#D44D46]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7A6352] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Secondary category hairline filter strip */}
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar text-[11px] pt-0.5">
            <span className="text-[#7A6352] dark:text-[#A5937F] font-semibold shrink-0">
              Danh mục:
            </span>
            {categoryTabs.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat.id);
                    setMobileShowDetail(false);
                  }}
                  className={`whitespace-nowrap pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#9E2A2B] dark:border-[#E5736D] font-bold text-[#9E2A2B] dark:text-[#E5736D]'
                      : 'border-transparent font-medium text-[#594233] dark:text-[#C9B9A4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Pane Archival Body (List + Detail) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Column: Catalog List */}
          <aside
            className={`${
              mobileShowDetail ? 'hidden lg:flex' : 'flex'
            } lg:col-span-4 xl:col-span-4 flex-col border-r border-[#D9CCB6] dark:border-[#3B2F27] bg-[#F6EFE0]/60 dark:bg-[#1C1612] min-h-0 overflow-hidden`}
          >
            <div className="px-4 py-2 border-b border-[#D9CCB6]/70 dark:border-[#3B2F27] text-[11px] font-semibold text-[#7A6352] dark:text-[#A5937F] flex items-center justify-between shrink-0">
              <span>Hiển thị {filteredItems.length} hạng mục</span>
              <span>Chọn món để tra cứu</span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#D9CCB6]/60 dark:divide-[#3B2F27]/70">
              {filteredItems.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#7A6352] dark:text-[#A5937F] space-y-2">
                  <p>Không tìm thấy món trang phục phù hợp.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setClassificationFilter('all');
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              ) : (
                filteredItems.map(({ item, entry }) => {
                  const isSelected = activeItem?.id === item.id;
                  const meta = CLASSIFICATION_META[entry.classification];
                  const thumbGender =
                    item.gender === 'nam' ? 'nam' : item.gender === 'nu' ? 'nu' : mannequinGender;
                  const genderShort =
                    item.gender === 'nam' ? 'Nam' : item.gender === 'nu' ? 'Nữ' : 'Unisex';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFE2CA] dark:bg-[#2B221C] border-l-3 border-l-[#9E2A2B] dark:border-l-[#E5736D]'
                          : 'hover:bg-[#EFE6D5]/70 dark:hover:bg-[#241C17]'
                      }`}
                    >
                      <div className="w-12 h-14 rounded-lg overflow-hidden bg-[#FAF5EA] dark:bg-[#17120F] border border-[#D9CCB6] dark:border-[#3B2F27] shrink-0 p-0.5 flex items-center justify-center">
                        <OutfitRenderer
                          item={item}
                          mode="item"
                          gender={thumbGender}
                          preferStudioCharacterAsset={true}
                          className="w-full h-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D] truncate">
                          {meta.shortLabel}
                          <span className="mx-1 text-[#7A6352] dark:text-[#A5937F]">·</span>
                          <span className="font-semibold text-[#7A6352] dark:text-[#A5937F]">
                            {genderShort}
                          </span>
                        </p>
                        <p className="font-editorial text-xs sm:text-[13px] font-bold text-[#2F2016] dark:text-[#F4ECDD] line-clamp-1 mt-0.5">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#6E5847] dark:text-[#B5A38F] line-clamp-1 mt-0.5">
                          {entry.sources.length > 0
                            ? `${entry.sources.length} nguồn tham khảo`
                            : 'Thiết kế đương đại'}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Column: Full Verified Detail Sheet */}
          <main
            className={`${
              mobileShowDetail ? 'flex' : 'hidden lg:flex'
            } lg:col-span-8 xl:col-span-8 flex-col min-h-0 overflow-hidden bg-[#FAF5EA] dark:bg-[#221B17]`}
          >
            {/* Mobile back button */}
            <div className="lg:hidden px-4 py-2.5 border-b border-[#D9CCB6] dark:border-[#3B2F27] bg-[#F5ECD9]/70 dark:bg-[#1B1512] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E2A2B] dark:text-[#E5736D] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Danh sách ({filteredItems.length} món)</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {activeItem ? (
                <ItemDetailView
                  item={activeItem}
                  isEquipped={isItemEquipped(activeItem)}
                  onToggleEquip={onToggleEquip}
                  defaultExpandAll={true}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#7A6352]">
                  Chọn một món trang phục để xem thông tin chi tiết.
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </ModalPortal>
  );
};
