/**
 * Việt Phục Remix - Main Application Entry
 * Powered by Vietnamese Cultural Editorial AppShell, Header, and Zustand Store.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  Dices,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { StyleBuilder } from './components/builder/StyleBuilder';
import { WardrobeFilterState, WardrobePanel } from './components/studio/WardrobePanel';
import { ItemDetailView } from './components/studio/ItemDetailView';
import { ColorPalettePicker, InlineFabricSwatchBar } from './components/studio/ColorPalettePicker';
import { OutfitRenderer } from './components/avatar/OutfitRenderer';
import { OutfitCanvas } from './components/canvas/OutfitCanvas';
import { CulturalBalanceBar } from './components/cultural/CulturalBalanceBar';
import { CulturalGuardrail } from './components/cultural/CulturalGuardrail';
import { CulturalInsightCard } from './components/cultural/CulturalInsightCard';
import { CulturalHandbookModal } from './components/cultural/CulturalHandbookModal';
import { GeminiStylistWidget } from './components/cultural/GeminiStylistWidget';
import { InspirationGallery } from './components/gallery/InspirationGallery';
import { HeritageQuiz } from './components/quiz/HeritageQuiz';
import { SavedLooks } from './components/gallery/SavedLooks';
import { LookbookExportModal } from './components/export/LookbookExportModal';
import { ContextScannerModal } from './components/ai/ContextScannerModal';
import { RealtimeCopilotWidget } from './components/studio/RealtimeCopilotWidget';
import { QuickChatDrawer } from './components/ai/QuickChatDrawer';
import { ToastNotification, ToastItem, ToastType } from './components/common/ToastNotification';
import {
  buildUnifiedHeritageLooks,
  findUnifiedHeritageLook,
  parseHeritageRoute,
} from './data/heritageGalleryCatalog';
import { useCatalogStore } from './store/useCatalogStore';
import { useOutfitStore } from './store/useOutfitStore';
import {
  FashionItem,
  Outfit,
} from './types';

type StudioControlTab = 'styling' | 'detail';

export default function App() {
  const {
    currentOutfit,
    savedOutfits,
    validationResult,
    viewMode,
    refreshKey,
    mannequinGender,
    setMannequinGender,
    setGarment,
    setBottom,
    setFootwear,
    setHeadwear,
    toggleAccessory,
    setOutfit,
    resetOutfit,
    generateRandomLook,
    setOccasion,
    setStyle,
    setOutfitName,
    saveCurrentOutfit,
    setViewMode,
    syncWithCatalog,
  } = useOutfitStore();

  const {
    allItems,
    culturalRules,
    occasionsMeta,
    stylesMeta,
    presets,
    status: catalogStatus,
    loadCatalog,
  } = useCatalogStore();

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    syncWithCatalog();
  }, [allItems, culturalRules, syncWithCatalog]);

  const [studioTab, setStudioTab] = useState<StudioControlTab>('styling');
  const [inspectedItem, setInspectedItem] = useState<FashionItem | null>(null);
  const [wardrobeFilterState, setWardrobeFilterState] = useState<WardrobeFilterState>({
    activeTab: 'garment',
    showFilters: false,
    searchQuery: '',
    selectedEra: 'all',
  });
  const [showContextControls, setShowContextControls] = useState<boolean>(false);
  const [mobileCanvasExpanded, setMobileCanvasExpanded] = useState<boolean>(false);
  const [handbookInitialItem, setHandbookInitialItem] = useState<FashionItem | null>(null);
  const [showInsightModal, setShowInsightModal] = useState<boolean>(false);

  const handleOpenFullHandbook = (item?: FashionItem | null) => {
    setHandbookInitialItem(item || currentOutfit.garment || allItems[0] || null);
    setShowInsightModal(true);
  };
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isContextScannerOpen, setIsContextScannerOpen] = useState<boolean>(false);
  const [isQuickChatOpen, setIsQuickChatOpen] = useState<boolean>(false);
  const [pendingGalleryLookId, setPendingGalleryLookId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const studioControlRef = useRef<HTMLDivElement | null>(null);
  const wardrobeScrollYRef = useRef<number | null>(null);
  const pendingRestoreScrollRef = useRef<number | null>(null);

  const addToast = (message: string, type: ToastType = 'success', subtitle?: string) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type, subtitle }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSave = () => {
    saveCurrentOutfit();
    addToast('Đã lưu bản phối vào Tủ đồ cá nhân!', 'success', 'Dữ liệu tồn tại bền vững qua localStorage.');
  };

  const handleNewLook = () => {
    generateRandomLook();
    const newLook = useOutfitStore.getState().currentOutfit;
    setViewMode('studio');
    const styleLabel =
      newLook.style === 'vintage'
        ? 'Vintage Di Sản Cổ Điển'
        : newLook.style === 'streetwear'
        ? 'Streetwear Phóng Khoáng'
        : newLook.style === 'y2k'
        ? 'Cyber Y2K Remix'
        : newLook.style === 'minimal'
        ? 'Tối Giản Thanh Lịch'
        : 'Remix Đương Đại';
    addToast(
      'Đã tạo bản phối ngẫu nhiên mới!',
      'success',
      `${newLook.name} • Phong cách ${styleLabel}`
    );
  };

  const scrollDetailPanelIntoView = () => {
    if (typeof window === 'undefined' || !studioControlRef.current) return;
    const rect = studioControlRef.current.getBoundingClientRect();
    const headerEl = document.querySelector('header');
    const mobilePreviewEl = document.querySelector('[data-testid="mobile-studio-preview"]');
    const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64;
    const mobilePreviewBottom =
      window.innerWidth < 768 && mobilePreviewEl
        ? mobilePreviewEl.getBoundingClientRect().bottom
        : 0;
    const stickyBottom = Math.max(headerBottom, mobilePreviewBottom) + 12;

    if (rect.top < stickyBottom || rect.top > window.innerHeight - 120) {
      const targetTop = Math.max(0, window.scrollY + rect.top - stickyBottom);
      window.scrollTo({ top: targetTop, behavior: 'auto' });
    }
  };

  const handleOpenDetailTab = (item?: FashionItem) => {
    if (studioTab === 'styling' && typeof window !== 'undefined') {
      wardrobeScrollYRef.current = window.scrollY;
    }
    if (item) {
      setInspectedItem(item);
    }
    setStudioTab('detail');
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        scrollDetailPanelIntoView();
      });
    }
  };

  const handleOpenItemDetail = (item: FashionItem) => {
    handleOpenDetailTab(item);
  };

  const handleCloseItemDetail = () => {
    if (studioTab === 'detail' && wardrobeScrollYRef.current !== null) {
      pendingRestoreScrollRef.current = wardrobeScrollYRef.current;
    }
    setStudioTab('styling');
    setInspectedItem(null);
  };

  useLayoutEffect(() => {
    if (studioTab === 'styling' && pendingRestoreScrollRef.current !== null) {
      const targetY = pendingRestoreScrollRef.current;
      pendingRestoreScrollRef.current = null;
      wardrobeScrollYRef.current = null;
      window.scrollTo({ top: targetY, behavior: 'auto' });
    }
  }, [studioTab]);

  const isItemEquipped = (item: FashionItem): boolean => {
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

  const handleToggleItemEquip = (item: FashionItem) => {
    switch (item.category) {
      case 'garment':
        setGarment(item);
        break;
      case 'bottom':
        setBottom(currentOutfit.bottom?.id === item.id ? undefined : item);
        break;
      case 'footwear':
        setFootwear(currentOutfit.footwear?.id === item.id ? undefined : item);
        break;
      case 'headwear':
        setHeadwear(currentOutfit.headwear?.id === item.id ? undefined : item);
        break;
      case 'accessory':
        toggleAccessory(item);
        break;
    }
  };

  // Build quick-switch list for "Chi tiết" tab (all worn items + currently inspected item if separate)
  const detailQuickItems = useMemo(() => {
    const items: FashionItem[] = [];
    const seen = new Set<string>();
    const addUnique = (it?: FashionItem | null) => {
      if (!it || seen.has(it.id)) return;
      seen.add(it.id);
      items.push(allItems.find((a) => a.id === it.id) || it);
    };
    addUnique(inspectedItem);
    addUnique(currentOutfit.garment);
    addUnique(currentOutfit.bottom);
    addUnique(currentOutfit.footwear);
    addUnique(currentOutfit.headwear);
    (currentOutfit.accessories || []).forEach(addUnique);
    return items;
  }, [inspectedItem, currentOutfit, allItems]);

  const rawDetailItem = inspectedItem || currentOutfit.garment;
  const activeDetailItem = rawDetailItem
    ? allItems.find((it) => it.id === rawDetailItem.id) || rawDetailItem
    : undefined;

  const shareUrlResolvedRef = useRef<boolean>(false);

  // Deep-link, Share URL & Legacy Lookbook Route parser
  useEffect(() => {
    if (typeof window === 'undefined' || shareUrlResolvedRef.current) return;

    try {
      const initialSearch = new URLSearchParams(window.location.search);
      const rawViewParam = initialSearch.get('view')?.trim().toLowerCase();
      if (rawViewParam === 'quiz' || window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/quiz') {
        shareUrlResolvedRef.current = true;
        setViewMode('quiz');
        return;
      }

      const unifiedLooks = buildUnifiedHeritageLooks(presets, allItems);
      const heritageRoute = parseHeritageRoute(window.location);

      // 1. Legacy Lookbook route (e.g. /lookbook, /lookbook/3, ?view=lookbook&id=3, #/lookbook/4)
      //    or canonical Gallery deep link (?view=gallery&look=...)
      if (heritageRoute.isLegacyLookbookRoute || heritageRoute.isGalleryDeepLink) {
        const matchedEntry = heritageRoute.lookIdentifier
          ? findUnifiedHeritageLook(unifiedLooks, heritageRoute.lookIdentifier)
          : undefined;

        if (heritageRoute.lookIdentifier && !matchedEntry && catalogStatus !== 'loaded' && catalogStatus !== 'error') {
          // Wait for catalog load before concluding no match
          return;
        }

        shareUrlResolvedRef.current = true;
        setViewMode('gallery');

        if (matchedEntry) {
          setPendingGalleryLookId(matchedEntry.id);
          if (heritageRoute.isLegacyLookbookRoute) {
            window.history.replaceState(
              null,
              '',
              `/?view=gallery&look=${encodeURIComponent(matchedEntry.id)}`
            );
            addToast(
              `Đã mở "${matchedEntry.outfit.name}" trong Cảm Hứng Di Sản`,
              'info',
              'Lookbook 2.5D Di Sản nay đã được gộp vào thư viện Cảm Hứng Di Sản.'
            );
          }
        } else {
          if (heritageRoute.isLegacyLookbookRoute) {
            window.history.replaceState(null, '', '/?view=gallery');
            addToast(
              'Đã chuyển về thư viện Cảm Hứng Di Sản',
              'info',
              'Lookbook 2.5D Di Sản nay đã được gộp chung vào Cảm Hứng Di Sản.'
            );
          }
        }
        return;
      }

      // 2. Standard shared outfit deep link (?look=, ?preset=, ?id=, or ?data=) -> opens in Studio
      const searchParams = new URLSearchParams(window.location.search);
      const lookParam = searchParams.get('look')?.trim();
      const presetParam = searchParams.get('preset')?.trim();
      const idParam = searchParams.get('id')?.trim();
      const dataParam = searchParams.get('data')?.trim();

      const targetIdentifier = lookParam || presetParam || idParam;

      if (!targetIdentifier && !dataParam) {
        shareUrlResolvedRef.current = true;
        return;
      }

      let matchedOutfit: Outfit | undefined;

      if (targetIdentifier) {
        const unifiedMatch = findUnifiedHeritageLook(unifiedLooks, targetIdentifier);
        if (unifiedMatch) {
          matchedOutfit = unifiedMatch.outfit;
        }

        if (!matchedOutfit && savedOutfits && savedOutfits.length > 0) {
          matchedOutfit = savedOutfits.find(
            (s) =>
              s.id.toLowerCase() === targetIdentifier.toLowerCase() ||
              s.name.toLowerCase() === targetIdentifier.toLowerCase() ||
              s.name.toLowerCase().includes(targetIdentifier.toLowerCase())
          );
        }
      }

      if (!matchedOutfit && dataParam) {
        try {
          const parsed = JSON.parse(decodeURIComponent(dataParam));
          if (parsed.garmentId) {
            const g = allItems.find((it) => it.id === parsed.garmentId);
            const b = allItems.find((it) => it.id === parsed.bottomId);
            const f = allItems.find((it) => it.id === parsed.footwearId);
            const h = allItems.find((it) => it.id === parsed.headwearId);
            const accs = Array.isArray(parsed.accIds)
              ? parsed.accIds
                  .map((id: string) => allItems.find((it) => it.id === id))
                  .filter((it: any): it is FashionItem => Boolean(it))
              : [];

            if (g) {
              matchedOutfit = {
                id: parsed.id || `shared_${Date.now()}`,
                name: parsed.name || 'Bản Phối Chia Sẻ',
                garment: g,
                bottom: b,
                footwear: f,
                headwear: h,
                accessories: accs,
                colorHex: parsed.colorHex || g.colorHex,
                occasion: parsed.occasion || 'du_xuan',
                style: parsed.style || 'y2k',
                culturalBalance: 75,
                tags: ['Được Chia Sẻ', 'Tết 2026'],
                createdAt: new Date().toISOString(),
              };
            }
          }
        } catch (e) {
          console.warn('Failed to parse shared outfit data param', e);
        }
      }

      if (matchedOutfit) {
        shareUrlResolvedRef.current = true;
        setOutfit(matchedOutfit);
        setViewMode('studio');
        addToast(
          'Đã nạp bản phối từ liên kết chia sẻ!',
          'info',
          `Bản phối: "${matchedOutfit.name}"`
        );
      } else if (catalogStatus === 'loaded' || catalogStatus === 'error') {
        shareUrlResolvedRef.current = true;
      }
    } catch (err) {
      console.error('Error parsing share URL:', err);
    }
  }, [presets, allItems, catalogStatus, savedOutfits, setOutfit, setViewMode]);

  const occasionMeta =
    occasionsMeta[currentOutfit.occasion] ||
    occasionsMeta.chup_anh_tet ||
    Object.values(occasionsMeta)[0];
  const styleMeta =
    stylesMeta[currentOutfit.style] ||
    stylesMeta.y2k ||
    Object.values(stylesMeta)[0];

  return (
    <AppShell
      onOpenScanner={() => setIsContextScannerOpen(true)}
      onRefreshNotice={(msg) =>
        addToast(msg, 'info', 'Dữ liệu giao diện đã được khôi phục trạng thái chuẩn.')
      }
    >
      {/* Toast Notification System */}
      <ToastNotification toasts={toasts} onDismiss={removeToast} />

      {/* VIEW MODE 1: STUDIO PHỐI ĐỒ ("Bàn phối Việt phục") */}
      {viewMode === 'studio' && (
        <div key={`studio-${refreshKey}`} className="flex flex-col gap-4 w-full min-w-0">
          {/* MOBILE STICKY COMPACT PREVIEW DOCK (< 768px): Mannequin + Fabric Swatches stay visible while scrolling wardrobe */}
          <div
            data-testid="mobile-studio-preview"
            className="md:hidden sticky top-[56px] sm:top-[64px] z-30 -mx-1 px-1"
          >
            <div className="bg-[#FAF5EA]/97 dark:bg-[#221B17]/97 backdrop-blur-md rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-2.5 shadow-sm transition-colors">
              {mobileCanvasExpanded ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={currentOutfit.name}
                      onChange={(e) => setOutfitName(e.target.value)}
                      className="bg-transparent font-editorial font-bold text-base text-[#2F2016] dark:text-[#F4ECDD] focus:outline-none min-w-0 flex-1"
                      placeholder="Tên bản phối..."
                    />
                    <button
                      type="button"
                      onClick={() => setMobileCanvasExpanded(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27] cursor-pointer shrink-0"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Thu gọn</span>
                    </button>
                  </div>

                  <OutfitCanvas />
                  <InlineFabricSwatchBar
                    variant="workbench"
                    onOpenFullPalette={() => {
                      setMobileCanvasExpanded(false);
                      handleOpenDetailTab();
                    }}
                  />
                </div>
              ) : (
                <div className="flex items-stretch gap-2.5">
                  {/* Compact Live Mannequin Preview */}
                  <button
                    type="button"
                    onClick={() => setMobileCanvasExpanded(true)}
                    aria-label="Mở rộng khung xem mannequin"
                    className="relative w-[92px] h-[142px] shrink-0 rounded-xl bg-[#FCF8EE] dark:bg-[#1B1512] paper-grain border border-[#DFD2BC] dark:border-[#3B2F27] p-1 flex items-center justify-center overflow-hidden cursor-pointer"
                  >
                    <OutfitRenderer
                      outfit={currentOutfit}
                      gender={mannequinGender}
                      preferStudioCharacterAsset={true}
                      className="w-full h-full drop-shadow-xs"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-1 right-1 w-5 h-5 rounded-md bg-[#FAF5EA]/90 dark:bg-[#221B17]/90 border border-[#D9CCB6] dark:border-[#3B2F27] flex items-center justify-center text-[#594233] dark:text-[#D8C9B4]"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </span>
                  </button>

                  {/* Right Quick Controls: Nam/Nữ + Fabric Swatches + Save/Share */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <div
                        role="group"
                        aria-label="Chọn giới tính người mẫu"
                        className="inline-flex items-center rounded-lg bg-[#EFE6D5] dark:bg-[#1B1512] p-0.5 border border-[#D9CCB6] dark:border-[#3B2F27]"
                      >
                        <button
                          type="button"
                          onClick={() => setMannequinGender('nu')}
                          aria-pressed={mannequinGender === 'nu'}
                          className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            mannequinGender === 'nu'
                              ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                              : 'text-[#594233] dark:text-[#D8C9B4]'
                          }`}
                        >
                          Nữ
                        </button>
                        <button
                          type="button"
                          onClick={() => setMannequinGender('nam')}
                          aria-pressed={mannequinGender === 'nam'}
                          className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            mannequinGender === 'nam'
                              ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA]'
                              : 'text-[#594233] dark:text-[#D8C9B4]'
                          }`}
                        >
                          Nam
                        </button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={handleNewLook}
                          title="Phối ngẫu nhiên"
                          aria-label="Phối ngẫu nhiên"
                          className="w-8 h-8 rounded-lg bg-[#EFE6D5] dark:bg-[#1B1512] text-[#9E2A2B] dark:text-[#E5736D] border border-[#D9CCB6] dark:border-[#3B2F27] flex items-center justify-center cursor-pointer active:scale-95"
                        >
                          <Dices className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={resetOutfit}
                          title="Đặt lại bản phối"
                          aria-label="Đặt lại bản phối"
                          className="w-8 h-8 rounded-lg bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] border border-[#D9CCB6] dark:border-[#3B2F27] flex items-center justify-center cursor-pointer active:scale-95"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 1-tap Fabric Swatch Strip right next to live Mannequin */}
                    <InlineFabricSwatchBar variant="compact" />

                    {/* Save & Share Actions */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={!validationResult.isValid}
                        className={`min-h-[34px] px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1 shrink-0 transition-all ${
                          validationResult.isValid
                            ? 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27] active:scale-[0.98] cursor-pointer'
                            : 'bg-[#E3D8C5] dark:bg-[#2F251E] text-[#8E7A66] cursor-not-allowed'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5 shrink-0" />
                        <span className="whitespace-nowrap">Lưu tủ đồ</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsExportModalOpen(true)}
                        disabled={!validationResult.isValid}
                        className={`flex-1 min-w-0 min-h-[34px] px-2 py-1.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1 transition-all ${
                          validationResult.isValid
                            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] active:scale-[0.98] cursor-pointer'
                            : 'bg-[#E3D8C5] dark:bg-[#2F251E] text-[#8E7A66] cursor-not-allowed'
                        }`}
                      >
                        <Share2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="whitespace-nowrap">Chia sẻ bản phối</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* UNIFIED WORKBENCH: Single Ivory Paper Surface with Mannequin (Left, Sticky) + Wardrobe (Right) */}
          <section
            aria-label="Bàn phối Việt phục"
            data-testid="studio-workbench"
            className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] shadow-xs transition-colors"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 md:divide-x md:divide-[#D9CCB6] dark:md:divide-[#3B2F27] items-start w-full min-w-0">
              {/* LEFT HALF (Desktop & Tablet Sticky): Focal Mannequin + Adjacent Fabric Swatches + Actions */}
              <div
                data-testid="desktop-mannequin-pane"
                className="hidden md:flex md:col-span-6 lg:col-span-7 md:sticky md:top-[76px] md:self-start flex-col gap-2.5 p-3.5 lg:p-5 min-w-0"
              >
                {/* Clean Top Row: Editable Name + Nam/Nữ + Random + Reset */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D9CCB6]/80 dark:border-[#3B2F27]">
                  <div className="flex-1 min-w-[175px]">
                    <p className="text-[11px] font-medium text-[#7A6352] dark:text-[#A5937F] truncate">
                      Bàn phối Việt phục · {occasionMeta.label}
                    </p>
                    <input
                      type="text"
                      value={currentOutfit.name}
                      onChange={(e) => setOutfitName(e.target.value)}
                      className="bg-transparent font-editorial font-bold text-lg text-[#2F2016] dark:text-[#F4ECDD] border-b border-transparent hover:border-[#D9CCB6] dark:hover:border-[#3B2F27] focus:border-[#9E2A2B] dark:focus:border-[#D44D46] focus:outline-none w-full transition-colors"
                      placeholder="Tên bản phối..."
                    />
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div
                      role="group"
                      aria-label="Chọn giới tính người mẫu"
                      className="inline-flex items-center rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] p-0.5 border border-[#D9CCB6] dark:border-[#3B2F27]"
                    >
                      <button
                        type="button"
                        onClick={() => setMannequinGender('nu')}
                        aria-pressed={mannequinGender === 'nu'}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          mannequinGender === 'nu'
                            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
                            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                        }`}
                      >
                        Nữ
                      </button>
                      <button
                        type="button"
                        onClick={() => setMannequinGender('nam')}
                        aria-pressed={mannequinGender === 'nam'}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          mannequinGender === 'nam'
                            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
                            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                        }`}
                      >
                        Nam
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleNewLook}
                      title="Phối ngẫu nhiên"
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] border border-[#D9CCB6] dark:border-[#3B2F27] transition-all cursor-pointer active:scale-95"
                    >
                      <Dices className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                      <span className="hidden lg:inline">Phối ngẫu nhiên</span>
                    </button>

                    <button
                      type="button"
                      onClick={resetOutfit}
                      title="Đặt lại bản phối"
                      aria-label="Đặt lại bản phối"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#7A6352] dark:text-[#A5937F] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] rounded-xl hover:bg-[#EFE6D5] dark:hover:bg-[#1B1512] transition-colors cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Focal Mannequin Stage */}
                <OutfitCanvas />

                {/* Fabric Swatch Strip directly beneath Mannequin for immediate 1-click color changes */}
                <InlineFabricSwatchBar
                  variant="workbench"
                  onOpenFullPalette={() => handleOpenDetailTab()}
                />

                {/* Active Cultural Rule Alert (only renders if conflict/warning exists) */}
                <CulturalGuardrail />

                {/* Primary Actions: Save + Share */}
                <div className="pt-2.5 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27]">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={!validationResult.isValid}
                      className={`min-h-[42px] py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                        validationResult.isValid
                          ? 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] border border-[#D9CCB6] dark:border-[#3B2F27] active:scale-[0.99] cursor-pointer'
                          : 'bg-[#E3D8C5] dark:bg-[#2F251E] text-[#8E7A66] cursor-not-allowed border border-[#D9CCB6] dark:border-[#3B2F27]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5 stroke-[2.2]" />
                      <span>Lưu tủ đồ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsExportModalOpen(true)}
                      disabled={!validationResult.isValid}
                      className={`min-h-[42px] py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                        validationResult.isValid
                          ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:brightness-110 text-[#FAF5EA] active:scale-[0.99] cursor-pointer'
                          : 'bg-[#E3D8C5] dark:bg-[#2F251E] text-[#8E7A66] cursor-not-allowed border border-[#D9CCB6] dark:border-[#3B2F27]'
                      }`}
                    >
                      <Share2 className="w-3.5 h-3.5 stroke-[2.2]" />
                      <span>Chia sẻ bản phối</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT HALF: Streamlined Wardrobe & "Chi tiết" Drawer directly on the same workbench */}
              <div
                ref={studioControlRef}
                data-testid="studio-wardrobe-pane"
                className="md:col-span-6 lg:col-span-5 flex flex-col gap-3 p-3.5 sm:p-4 lg:p-5 w-full min-w-0"
              >
                {/* Clean Mode Switcher: "Phối đồ" | "Chi tiết" + Occasion/Style Context */}
                <div className="pb-2.5 border-b border-[#D9CCB6]/80 dark:border-[#3B2F27] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div
                      role="tablist"
                      aria-label="Khu vực điều khiển Studio"
                      className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={studioTab === 'styling'}
                        onClick={handleCloseItemDetail}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          studioTab === 'styling'
                            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
                            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                        }`}
                      >
                        Tủ áo
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={studioTab === 'detail'}
                        onClick={() => handleOpenDetailTab()}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                          studioTab === 'detail'
                            ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] shadow-xs'
                            : 'text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD]'
                        }`}
                      >
                        <span>Chi tiết</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowContextControls((prev) => !prev)}
                      aria-expanded={showContextControls}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#1B1512] transition-colors cursor-pointer max-w-[190px]"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D] shrink-0" />
                      <span className="truncate">
                        {occasionMeta.label}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                          showContextControls ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {showContextControls && (
                    <div className="pt-2.5 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] space-y-2.5 animate-in fade-in duration-150">
                      <div>
                        <span className="text-xs font-semibold text-[#7A6352] dark:text-[#A5937F] flex items-center gap-1.5 mb-1.5">
                          <Palette className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                          Dịp xuất hiện
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.values(occasionsMeta).map((occ) => {
                            const isOccSelected = currentOutfit.occasion === occ.type;
                            return (
                              <button
                                key={occ.type}
                                type="button"
                                onClick={() => setOccasion(occ.type)}
                                className={`p-2 rounded-xl text-left border transition-colors cursor-pointer ${
                                  isOccSelected
                                    ? 'bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 border-[#9E2A2B] dark:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D]'
                                    : 'bg-[#EFE6D5] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] text-[#594233] dark:text-[#D8C9B4] hover:border-[#9E2A2B]/40'
                                }`}
                              >
                                <span className="font-bold text-xs block text-[#2F2016] dark:text-[#F4ECDD]">
                                  {occ.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-xs font-semibold text-[#7A6352] dark:text-[#A5937F] block mb-1.5">
                          Phong cách
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.values(stylesMeta).map((st) => {
                            const isStSelected = currentOutfit.style === st.vibe;
                            return (
                              <button
                                key={st.vibe}
                                type="button"
                                onClick={() => setStyle(st.vibe)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                  isStSelected
                                    ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-transparent'
                                    : 'bg-[#EFE6D5] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] text-[#594233] dark:text-[#D8C9B4] hover:border-[#9E2A2B]/40'
                                }`}
                              >
                                {st.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile-only Cultural Rule Alert if triggered */}
                <div className="md:hidden">
                  <CulturalGuardrail />
                </div>

                {/* TAB 1: TỦ ÁO */}
                {studioTab === 'styling' && (
                  <WardrobePanel
                    onSelectDetail={handleOpenItemDetail}
                    filterState={wardrobeFilterState}
                    onFilterStateChange={setWardrobeFilterState}
                  />
                )}

                {/* TAB 2: CHI TIẾT (Replaces Wardrobe grid in the same frame; preserves scroll & tab on return) */}
                {studioTab === 'detail' && (
                  <div
                    data-testid="studio-detail-panel"
                    className="flex flex-col gap-5 w-full min-w-0"
                  >
                    {activeDetailItem && (
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {detailQuickItems.map((it) => {
                              const isSelected = activeDetailItem.id === it.id;
                              return (
                                <button
                                  key={it.id}
                                  type="button"
                                  onClick={() => setInspectedItem(it)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer max-w-[150px] truncate ${
                                    isSelected
                                      ? 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-transparent'
                                      : 'bg-[#EFE6D5] dark:bg-[#1B1512] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]/40'
                                  }`}
                                >
                                  {it.name}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={handleCloseItemDetail}
                            className="text-xs font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
                          >
                            ← Quay lại tủ áo
                          </button>
                        </div>

                        <ItemDetailView
                          item={activeDetailItem}
                          isEquipped={isItemEquipped(activeDetailItem)}
                          onToggleEquip={handleToggleItemEquip}
                          onOpenFullHandbook={handleOpenFullHandbook}
                        />
                      </div>
                    )}

                    {/* Full Fabric Color Meanings tucked cleanly inside "Chi tiết" */}
                    <div className="pt-4 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27]">
                      <ColorPalettePicker />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* LOWER STUDIO SECTIONS (Normal page scroll below the Workbench Desk) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5">
              <CulturalBalanceBar />
            </div>

            <div className="lg:col-span-7">
              <details className="group bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-3.5 sm:p-4 shadow-xs transition-colors">
                <summary className="list-none flex items-center justify-between gap-2 cursor-pointer select-none">
                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#594233] dark:text-[#D8C9B4]">
                    <Sparkles className="w-4 h-4 text-[#9E2A2B] dark:text-[#E5736D]" />
                    Cẩm nang văn hóa & Đánh giá chuyên sâu
                  </span>
                  <ChevronDown className="w-4 h-4 text-[#7A6352] transition-transform duration-150 group-open:rotate-180" />
                </summary>

                <div className="mt-4 space-y-4">
                  <RealtimeCopilotWidget />
                  <GeminiStylistWidget />
                  <CulturalInsightCard onOpenFullHandbook={handleOpenFullHandbook} />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleOpenFullHandbook(currentOutfit.garment)}
                      className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Mở toàn bộ Cẩm nang văn hóa ({allItems.length} món)
                    </button>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: GỢI Ý NHANH (Sổ Việt Phục – Cuốn sách di sản) */}
      {viewMode === 'builder' && (
        <div key={`builder-${refreshKey}`} className="flex flex-col w-full">
          <StyleBuilder
            onComplete={(outfit) => {
              addToast(`Đã kiến tạo thành công: ${outfit.name}`, 'success', 'Bản phối đã được nạp vào Studio Canvas.');
            }}
          />
        </div>
      )}

      {/* VIEW MODE 3: CẢM HỨNG DI SẢN (Unified Inspiration Gallery + Lookbook 2.5D) */}
      {viewMode === 'gallery' && (
        <InspirationGallery
          key={`gallery-${refreshKey}`}
          initialLookId={pendingGalleryLookId}
          onLookOpened={() => setPendingGalleryLookId(null)}
          onOpenHandbook={handleOpenFullHandbook}
          onEquipOutfitSuccess={(name) => {
            addToast(
              `Đã mở "${name}" trong Studio!`,
              'success',
              'Bạn có thể tiếp tục đổi áo, màu sắc và phụ kiện ngay trên mannequin.'
            );
          }}
        />
      )}

      {/* VIEW MODE 4: QUIZ CỔ PHỤC */}
      {viewMode === 'quiz' && <HeritageQuiz key={`quiz-${refreshKey}`} />}

      {/* VIEW MODE 5: TỦ ĐỒ ĐÃ LƯU (Saved Looks) */}
      {viewMode === 'saved' && <SavedLooks key={`saved-${refreshKey}`} />}

      {/* Full 48-Item Verified Cultural Handbook Modal */}
      <CulturalHandbookModal
        isOpen={showInsightModal}
        onClose={() => setShowInsightModal(false)}
        allItems={allItems}
        initialItem={handbookInitialItem}
        isItemEquipped={isItemEquipped}
        onToggleEquip={handleToggleItemEquip}
      />

      {/* Lookbook 9:16 Social Export Modal */}
      <LookbookExportModal
        outfit={currentOutfit}
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onSaveWardrobe={() => {
          saveCurrentOutfit();
          addToast('Đã lưu bản phối vào Tủ đồ cá nhân!', 'success', 'Dữ liệu được lưu trữ an toàn.');
        }}
        onShowToast={(msg, type) => addToast(msg, type || 'success')}
      />

      {/* AI Context Scanner Modal */}
      <ContextScannerModal
        isOpen={isContextScannerOpen}
        onClose={() => setIsContextScannerOpen(false)}
        onApplyRecommendation={(analysis) => {
          const title =
            analysis.analysisSource === 'gemini_api'
              ? 'Đã phân tích bối cảnh bằng AI & áp dụng vào Studio!'
              : 'Đã áp dụng bản phối đề xuất vào Studio!';
          addToast(title, 'success', `Không gian: ${analysis.environment}`);
        }}
      />

      {/* Quick Ask AI Stylist Bar / Popup Drawer */}
      <QuickChatDrawer
        isOpen={isQuickChatOpen}
        onToggle={() => setIsQuickChatOpen(!isQuickChatOpen)}
        onShowToast={(msg, type) => addToast(msg, type || 'success')}
      />
    </AppShell>
  );
}
