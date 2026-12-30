/**
 * Việt Phục Remix - Zustand Store
 * State management for outfit builder, cultural rule verification, and styling studio.
 */

import { create } from 'zustand';
import {
  getStudioLayerEntry,
  isItemSupportedInStudio,
} from '../data/studioLayerRegistry';
import { computeInstantHeuristic } from '../services/geminiService';
import {
  computeCulturalCompositionRatio,
  evaluateVerifiedCulturalRules,
} from '../shared/stylingRuleEngine';
import { useCatalogStore } from './useCatalogStore';
import {
  FashionItem,
  FilterState,
  Gender,
  OccasionType,
  Outfit,
  StyleVibe,
  ThemeMode,
  ValidationResult,
  ViewMode,
} from '../types';

export interface NavSnapshot {
  viewMode: ViewMode;
  builderStep?: number;
  activeTab?: string;
  title?: string;
  timestamp: number;
}

interface OutfitStoreState {
  // Core Outfit
  currentOutfit: Outfit;

  // Saved outfits
  savedOutfits: Outfit[];

  // Validation
  validationResult: ValidationResult;

  // UI state
  activeTab: string;
  viewMode: ViewMode;
  theme: ThemeMode;
  searchKeyword: string;
  selectedFilters: FilterState;

  // In-App Navigation History Stack
  navHistory: NavSnapshot[];
  navCurrentIndex: number;
  builderStep: number;
  refreshKey: number;
  isNavRefreshing: boolean;
  // Mannequin Model Gender ('nam' | 'nu')
  mannequinGender: 'nam' | 'nu';
  // Tracks which outfit slots the user explicitly selected (vs. initial mannequin draft)
  customizedSlots: Partial<Record<'garment' | 'bottom' | 'footwear' | 'headwear' | 'accessories' | 'color', boolean>>;
  // Notice shown if an item lacks a matching high-res layer or fails to load
  studioNotice: string | null;

  // Actions
  setMannequinGender: (gender?: 'nam' | 'nu') => void;
  setStudioNotice: (notice: string | null) => void;
  clearStudioNotice: () => void;
  applyFeedbackRemix: () => void;
  setGarment: (item: FashionItem | undefined) => void;
  updateColor: (colorHex: string) => void;
  setBottom: (item: FashionItem | undefined) => void;
  setFootwear: (item: FashionItem | undefined) => void;
  setHeadwear: (item: FashionItem | undefined) => void;
  toggleAccessory: (item: FashionItem) => void;
  removeAccessory: (itemId: string) => void;
  setOutfit: (outfit: Outfit) => void;
  clearOutfit: () => void;
  resetOutfit: () => void;
  generateRandomLook: (preferredGender?: Gender) => void;
  setOccasion: (occasion: OccasionType) => void;
  setStyle: (style: StyleVibe) => void;
  setOutfitName: (name: string) => void;
  saveCurrentOutfit: () => void;
  deleteSavedOutfit: (id: string) => void;
  setViewMode: (mode: ViewMode) => void;
  setActiveTab: (tab: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setSearchKeyword: (keyword: string) => void;
  setFilters: (filters: Partial<FilterState>) => void;
  resetFilters: () => void;
  setIntentionalRemix: (enabled: boolean) => void;
  validateCulturalRules: () => ValidationResult;
  calculateCulturalBalance: (outfit?: Partial<Outfit>) => number;
  syncWithCatalog: () => void;

  // Navigation Stack Controls
  canGoBack: () => boolean;
  canGoForward: () => boolean;
  goBack: () => void;
  goForward: () => void;
  refreshCurrentView: () => void;
  pushNavView: (snapshot: Partial<NavSnapshot> & { viewMode: ViewMode }) => void;
  setBuilderStep: (step: number) => void;
}

const getInitialOutfitFromCatalog = (): Outfit => {
  const { garments, bottoms, footwear } = useCatalogStore.getState();
  const initialGarment = garments[0];
  const initialEntry = getStudioLayerEntry(initialGarment?.id, 'nu');
  return {
    id: 'outfit_current_draft',
    name: 'Khởi Đầu Sắc Xuân',
    gender: 'nu',
    garment: initialGarment,
    bottom: bottoms[0],
    footwear: footwear[0],
    accessories: [],
    colorHex: initialEntry?.defaultColorHex || initialGarment?.colorHex || '#9E2A2B',
    occasion: 'chup_anh_tet',
    style: 'vintage',
    culturalBalance: 95,
    tags: ['Tết Bính Ngọ 2026', 'Truyền Thống', 'Đỏ May Mắn'],
    createdAt: new Date().toISOString(),
  };
};

const isItemCompatibleWithGender = (
  item: FashionItem | undefined,
  gender: 'nam' | 'nu'
): boolean => {
  if (!item) return true;
  if (!item.gender || item.gender === 'unisex') return true;
  return item.gender === gender;
};

const pickCompatibleGarment = (
  currentGarment: FashionItem | undefined,
  targetGender: 'nam' | 'nu'
): FashionItem => {
  const { garments } = useCatalogStore.getState();
  if (currentGarment && isItemCompatibleWithGender(currentGarment, targetGender)) {
    return currentGarment;
  }
  const sameTypeMatch = currentGarment?.garmentType
    ? garments.find(
        (g) => g.garmentType === currentGarment.garmentType && isItemCompatibleWithGender(g, targetGender)
      )
    : undefined;
  if (sameTypeMatch) return sameTypeMatch;

  return (
    garments.find(
      (g) => g.eraOrigin === 'traditional' && isItemCompatibleWithGender(g, targetGender)
    ) ||
    garments.find((g) => isItemCompatibleWithGender(g, targetGender)) ||
    garments[0]
  );
};

const reconcileOutfitForGender = (
  outfit: Outfit,
  targetGender: 'nam' | 'nu'
): Outfit => {
  const { bottoms, footwear } = useCatalogStore.getState();
  const nextGarment = outfit.garment
    ? pickCompatibleGarment(outfit.garment, targetGender)
    : undefined;
  const garmentChanged = nextGarment?.id !== outfit.garment?.id;

  let nextBottom = outfit.bottom;
  if (nextBottom && !isItemCompatibleWithGender(nextBottom, targetGender)) {
    nextBottom =
      bottoms.find(
        (b) => b.id === 'bottom_silk_01' && isItemCompatibleWithGender(b, targetGender)
      ) || bottoms.find((b) => isItemCompatibleWithGender(b, targetGender));
  }

  let nextFootwear = outfit.footwear;
  if (nextFootwear && nextFootwear.category !== 'footwear') {
    nextFootwear = undefined;
  }
  if (
    nextFootwear &&
    (!isItemCompatibleWithGender(nextFootwear, targetGender) ||
      !isItemSupportedInStudio(nextFootwear.id, targetGender))
  ) {
    const preferredId = targetGender === 'nam' ? 'footwear_loafer_01' : 'footwear_guoc_01';
    nextFootwear =
      footwear.find(
        (f) =>
          f.id === preferredId &&
          isItemCompatibleWithGender(f, targetGender) &&
          isItemSupportedInStudio(f.id, targetGender)
      ) ||
      footwear.find(
        (f) =>
          isItemCompatibleWithGender(f, targetGender) &&
          isItemSupportedInStudio(f.id, targetGender)
      );
  }

  let nextHeadwear = outfit.headwear;
  if (nextHeadwear && !isItemCompatibleWithGender(nextHeadwear, targetGender)) {
    nextHeadwear = undefined;
  }

  // Strictly guarantee no footwear item ever leaks into accessories array
  const nextAccessories = (outfit.accessories || []).filter(
    (acc) =>
      acc &&
      acc.category !== 'footwear' &&
      isItemCompatibleWithGender(acc, targetGender)
  );

  const nextGarmentEntry = nextGarment ? getStudioLayerEntry(nextGarment.id, targetGender) : undefined;
  const updated: Outfit = {
    ...outfit,
    gender: targetGender,
    garment: nextGarment,
    bottom: nextBottom,
    footwear: nextFootwear,
    headwear: nextHeadwear,
    accessories: nextAccessories,
    colorHex:
      garmentChanged && nextGarment
        ? nextGarmentEntry?.defaultColorHex || nextGarment.colorHex
        : outfit.colorHex,
  };
  updated.culturalBalance = computeCulturalScore(updated);
  return updated;
};

const DEFAULT_FILTERS: FilterState = {
  occasion: 'all',
  style: 'all',
  category: 'all',
  era: 'all',
  searchKeyword: '',
};

/**
 * Calculates traditional-vs-modern composition ratio (0 - 100).
 * Explicitly measures composition style balance, NOT outfit quality.
 */
const computeCulturalScore = (outfit: Partial<Outfit>): number => {
  return computeCulturalCompositionRatio(outfit);
};

/**
 * Evaluates verified cultural rules & occasion dress codes using the single shared rule engine.
 */
const evaluateRules = (outfit: Outfit): ValidationResult => {
  const { culturalRules } = useCatalogStore.getState();
  return evaluateVerifiedCulturalRules(outfit, culturalRules);
};

const getInitialTheme = (): ThemeMode => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('vietphuc_theme') as ThemeMode | null;
    if (saved === 'light' || saved === 'dark') {
      if (saved === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return saved;
    }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial: ThemeMode = prefersDark ? 'dark' : 'light';
    if (initial === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return initial;
  }
  return 'light';
};

const reconcileOutfitItemsWithCatalog = (
  outfit: Outfit,
  allItems: FashionItem[]
): Outfit => {
  const itemMap = new Map<string, FashionItem>(allItems.map((it) => [it.id, it]));
  const nextGarment = (outfit.garment?.id && itemMap.get(outfit.garment.id)) || outfit.garment;
  const nextBottom = outfit.bottom?.id ? itemMap.get(outfit.bottom.id) || outfit.bottom : undefined;
  const nextFootwear = outfit.footwear?.id
    ? itemMap.get(outfit.footwear.id) || outfit.footwear
    : undefined;
  const nextHeadwear = outfit.headwear?.id
    ? itemMap.get(outfit.headwear.id) || outfit.headwear
    : undefined;
  const nextAccessories = (outfit.accessories || []).map(
    (acc) => (acc?.id && itemMap.get(acc.id)) || acc
  );

  return {
    ...outfit,
    garment: nextGarment,
    bottom: nextBottom,
    footwear: nextFootwear,
    headwear: nextHeadwear,
    accessories: nextAccessories,
  };
};

const getInitialSavedOutfits = (): Outfit[] => {
  const { garments, bottoms, footwear, accessories, presets } = useCatalogStore.getState();
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('vietphuc_saved_outfits');
      if (stored !== null) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          if (parsed.length === 0) {
            return [];
          }

          const validated = parsed.map((outfit: any) => {
            let garment = garments.find((g) => g.id === outfit.garment?.id);
            if (!garment && outfit.garment?.garmentType) {
              garment = garments.find((g) => g.garmentType === outfit.garment.garmentType);
            }
            if (!garment) garment = garments[0];

            const bottom = outfit.bottom
              ? bottoms.find((b) => b.id === outfit.bottom?.id) || bottoms[0]
              : undefined;
            const foot = outfit.footwear
              ? footwear.find((f) => f.id === outfit.footwear?.id) || footwear[0]
              : undefined;
            const headwear = outfit.headwear
              ? accessories.find((h) => h.id === outfit.headwear?.id) || outfit.headwear
              : undefined;

            return {
              ...outfit,
              garment,
              bottom,
              footwear: foot,
              headwear,
              colorHex: outfit.colorHex || garment.colorHex,
              accessories: Array.isArray(outfit.accessories)
                ? outfit.accessories.filter((a: any) => a && a.category !== 'footwear')
                : [],
            };
          });
          return validated;
        }
      }
    } catch (e) {
      console.error('Error loading saved outfits from localStorage, resetting to presets', e);
    }
  }
  return presets.slice(0, 4);
};

export const useOutfitStore = create<OutfitStoreState>((set, get) => {
  const initialOutfit = getInitialOutfitFromCatalog();
  const initialValidation = evaluateRules(initialOutfit);
  const initialTheme = getInitialTheme();
  const initialSavedOutfits = getInitialSavedOutfits();

  return {
    currentOutfit: initialOutfit,
    savedOutfits: initialSavedOutfits,
    validationResult: initialValidation,
    activeTab: 'all',
    viewMode: 'studio',
    theme: initialTheme,
    searchKeyword: '',
    selectedFilters: DEFAULT_FILTERS,

    // In-App Navigation History Stack
    navHistory: [
      {
        viewMode: 'studio',
        builderStep: 1,
        title: 'Studio Phối Đồ',
        timestamp: Date.now(),
      },
    ],
    navCurrentIndex: 0,
    builderStep: 1,
    refreshKey: 0,
    isNavRefreshing: false,
    mannequinGender: 'nu',
    customizedSlots: {},
    studioNotice: null,

    setStudioNotice: (notice: string | null) => set({ studioNotice: notice }),
    clearStudioNotice: () => set({ studioNotice: null }),

    setMannequinGender: (gender?: 'nam' | 'nu') => {
      set((state) => {
        const targetGender: 'nam' | 'nu' =
          gender === 'nam' ? 'nam' : gender === 'nu' ? 'nu' : state.mannequinGender;
        const reconciledOutfit = reconcileOutfitForGender(state.currentOutfit, targetGender);
        const garmentEntry = getStudioLayerEntry(reconciledOutfit.garment?.id, targetGender);
        const garmentChanged = reconciledOutfit.garment?.id !== state.currentOutfit.garment?.id;
        const syncedOutfit: Outfit =
          garmentChanged && garmentEntry?.defaultColorHex
            ? { ...reconciledOutfit, colorHex: garmentEntry.defaultColorHex }
            : reconciledOutfit;
        const val = evaluateRules(syncedOutfit);
        return {
          mannequinGender: targetGender,
          studioNotice: null,
          currentOutfit: syncedOutfit,
          validationResult: val,
        };
      });
    },

    applyFeedbackRemix: () => set((state) => ({ mannequinGender: state.mannequinGender })),

    setGarment: (item: FashionItem | undefined) => {
      set((state) => {
        if (!item) {
          const updated: Outfit = {
            ...state.currentOutfit,
            garment: undefined,
          };
          updated.culturalBalance = computeCulturalScore(updated);
          const val = evaluateRules(updated);
          return {
            studioNotice: null,
            currentOutfit: updated,
            validationResult: val,
          };
        }

        const targetGender: 'nam' | 'nu' =
          item.gender === 'nam' || item.gender === 'nu'
            ? item.gender
            : state.mannequinGender;

        if (!isItemSupportedInStudio(item.id, targetGender)) {
          return {
            studioNotice: `Món “${item.name}” chưa có ảnh lớp phù hợp cho người mẫu ${
              targetGender === 'nam' ? 'Nam' : 'Nữ'
            }. Đang giữ nguyên bộ đồ hiện tại.`,
          };
        }

        const layerEntry = getStudioLayerEntry(item.id, targetGender);
        const baseUpdated: Outfit = {
          ...state.currentOutfit,
          gender: targetGender,
          garment: item,
          colorHex: layerEntry?.defaultColorHex || item.colorHex || state.currentOutfit.colorHex,
        };
        const updated =
          targetGender !== state.mannequinGender
            ? reconcileOutfitForGender(baseUpdated, targetGender)
            : { ...baseUpdated, culturalBalance: computeCulturalScore(baseUpdated) };
        if (layerEntry?.defaultColorHex) {
          updated.colorHex = layerEntry.defaultColorHex;
        }
        const val = evaluateRules(updated);
        return {
          mannequinGender: targetGender,
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
          customizedSlots: { ...state.customizedSlots, garment: true },
        };
      });
    },

    updateColor: (colorHex: string) => {
      set((state) => ({
        studioNotice: null,
        currentOutfit: {
          ...state.currentOutfit,
          colorHex,
        },
        customizedSlots: { ...state.customizedSlots, color: true },
      }));
    },

    setBottom: (item: FashionItem | undefined) => {
      set((state) => {
        if (item && !isItemSupportedInStudio(item.id, state.mannequinGender)) {
          return {
            studioNotice: `Món “${item.name}” chưa có ảnh lớp phù hợp cho người mẫu ${
              state.mannequinGender === 'nam' ? 'Nam' : 'Nữ'
            }. Đang giữ nguyên bộ đồ hiện tại.`,
          };
        }
        const updated: Outfit = {
          ...state.currentOutfit,
          bottom: item,
        };
        updated.culturalBalance = computeCulturalScore(updated);
        const val = evaluateRules(updated);
        return {
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
          customizedSlots: { ...state.customizedSlots, bottom: true },
        };
      });
    },

    setFootwear: (item: FashionItem | undefined) => {
      set((state) => {
        if (item && !isItemSupportedInStudio(item.id, state.mannequinGender)) {
          return {
            studioNotice: `Món “${item.name}” chưa có ảnh lớp phù hợp cho người mẫu ${
              state.mannequinGender === 'nam' ? 'Nam' : 'Nữ'
            }. Đang giữ nguyên bộ đồ hiện tại.`,
          };
        }
        const updated: Outfit = {
          ...state.currentOutfit,
          footwear: item,
        };
        updated.culturalBalance = computeCulturalScore(updated);
        const val = evaluateRules(updated);
        return {
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
          customizedSlots: { ...state.customizedSlots, footwear: true },
        };
      });
    },

    setHeadwear: (item: FashionItem | undefined) => {
      set((state) => {
        if (item && !isItemSupportedInStudio(item.id, state.mannequinGender)) {
          return {
            studioNotice: `Món “${item.name}” chưa có ảnh lớp phù hợp cho người mẫu ${
              state.mannequinGender === 'nam' ? 'Nam' : 'Nữ'
            }. Đang giữ nguyên bộ đồ hiện tại.`,
          };
        }
        const updated: Outfit = {
          ...state.currentOutfit,
          headwear: item,
        };
        updated.culturalBalance = computeCulturalScore(updated);
        const val = evaluateRules(updated);
        return {
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
          customizedSlots: { ...state.customizedSlots, headwear: true },
        };
      });
    },

    toggleAccessory: (item: FashionItem) => {
      set((state) => {
        const currentAccs = state.currentOutfit.accessories || [];
        const exists = currentAccs.some((a) => a.id === item.id);
        let nextAccs: FashionItem[];

        if (exists) {
          nextAccs = currentAccs.filter((a) => a.id !== item.id);
        } else {
          if (!isItemSupportedInStudio(item.id, state.mannequinGender)) {
            return {
              studioNotice: `Phụ kiện “${item.name}” chưa có ảnh lớp phù hợp cho người mẫu ${
                state.mannequinGender === 'nam' ? 'Nam' : 'Nữ'
              }. Đang giữ nguyên bộ đồ hiện tại.`,
            };
          }

          const newSlot = getStudioLayerEntry(item.id, state.mannequinGender)?.slot;
          const filtered = currentAccs.filter((a) => {
            const existingSlot = getStudioLayerEntry(a.id, state.mannequinGender)?.slot;
            if (newSlot && existingSlot && newSlot === existingSlot) {
              return false;
            }
            return true;
          });

          nextAccs = [...filtered, item];
        }

        const updated: Outfit = {
          ...state.currentOutfit,
          accessories: nextAccs,
        };
        updated.culturalBalance = computeCulturalScore(updated);
        const val = evaluateRules(updated);

        return {
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
          customizedSlots: { ...state.customizedSlots, accessories: true },
        };
      });
    },

    removeAccessory: (itemId: string) => {
      set((state) => {
        const currentAccs = state.currentOutfit.accessories || [];
        const nextAccs = currentAccs.filter((a) => a.id !== itemId);
        const updated: Outfit = {
          ...state.currentOutfit,
          accessories: nextAccs,
        };
        updated.culturalBalance = computeCulturalScore(updated);
        const val = evaluateRules(updated);

        return {
          studioNotice: null,
          currentOutfit: updated,
          validationResult: val,
        };
      });
    },

    setOutfit: (outfit: Outfit) => {
      const currentGender = get().mannequinGender;
      const targetGender: 'nam' | 'nu' =
        outfit.gender === 'nam' || outfit.gender === 'nu'
          ? outfit.gender
          : outfit.garment?.gender === 'nam' || outfit.garment?.gender === 'nu'
          ? outfit.garment.gender
          : currentGender;
      const updated = reconcileOutfitForGender(outfit, targetGender);
      const val = evaluateRules(updated);
      set({
        currentOutfit: updated,
        validationResult: val,
        mannequinGender: targetGender,
        studioNotice: null,
        customizedSlots: {
          garment: Boolean(updated.garment),
          bottom: Boolean(updated.bottom),
          footwear: Boolean(updated.footwear),
          headwear: Boolean(updated.headwear),
          accessories: (updated.accessories || []).length > 0,
          color: true,
        },
      });
    },

    clearOutfit: () => {
      set((state) => {
        const emptyOutfit: Outfit = {
          ...state.currentOutfit,
          name: 'Chưa chọn trang phục',
          garment: undefined,
          bottom: undefined,
          footwear: undefined,
          headwear: undefined,
          accessories: [],
          culturalBalance: 0,
        };
        const val = evaluateRules(emptyOutfit);
        return {
          currentOutfit: emptyOutfit,
          validationResult: val,
          studioNotice: null,
          customizedSlots: {},
        };
      });
    },

    resetOutfit: () => {
      const { garments, bottoms, footwear } = useCatalogStore.getState();
      const baseOutfit = getInitialOutfitFromCatalog();
      const activeGender = get().mannequinGender;
      if (activeGender === 'nam') {
        const maleGarment =
          garments.find((g) => g.id === 'garment_nguthan_nam_01') || garments[0];
        const maleEntry = getStudioLayerEntry(maleGarment?.id, 'nam');
        const maleBase = reconcileOutfitForGender(
          {
            ...baseOutfit,
            name: 'Ngũ Thân Nam Đĩnh Đạc',
            garment: maleGarment,
            bottom: bottoms[0],
            footwear:
              footwear.find((f) => f.id === 'footwear_loafer_01') ||
              footwear[2] ||
              footwear[0],
            headwear: undefined,
            accessories: [],
          },
          'nam'
        );
        maleBase.colorHex = maleEntry?.defaultColorHex || maleBase.garment?.colorHex || '#2B4162';
        const val = evaluateRules(maleBase);
        set({
          currentOutfit: maleBase,
          validationResult: val,
          mannequinGender: 'nam',
          studioNotice: null,
        });
        return;
      }

      const val = evaluateRules(baseOutfit);
      set({
        currentOutfit: baseOutfit,
        validationResult: val,
        mannequinGender: 'nu',
        studioNotice: null,
      });
    },

    generateRandomLook: (preferredGender?: Gender) => {
      const {
        garments: catalogGarments,
        bottoms: catalogBottoms,
        footwear: catalogFootwear,
        accessories: catalogAccessories,
      } = useCatalogStore.getState();
      const state = get();
      const currentGarmentId = state.currentOutfit?.garment?.id;
      const activeGender: 'nam' | 'nu' =
        preferredGender === 'nam' || preferredGender === 'nu'
          ? preferredGender
          : state.mannequinGender;

      // 1. Danh sách áo cổ phục & di sản cách tân xoay vòng phong phú cho cả Nam & Nữ
      const CURATED_GARMENT_IDS =
        activeGender === 'nam'
          ? [
              'garment_nguthan_nam_01',
              'garment_giaolinh_nam_01',
              'garment_vienlinh_nam_01',
              'garment_nguthan_rong_nam_01',
              'garment_aodai_truc_nam_01',
              'garment_baba_01',
              'garment_somi_linen_nam_01',
              'garment_blazer_nam_01',
              'garment_thun_dongson_nam_01',
              'garment_cuban_shirt',
            ]
          : [
              'garment_nhatbinh_01',
              'garment_giaolinh_nu_01',
              'garment_tuthan_01',
              'garment_baba_01',
              'garment_aodai_01',
              'garment_nguthan_01',
            ];

      let availableGarments = catalogGarments.filter(
        (g) =>
          CURATED_GARMENT_IDS.includes(g.id) &&
          isItemCompatibleWithGender(g, activeGender)
      );

      if (availableGarments.length === 0) {
        availableGarments = catalogGarments.filter((g) =>
          isItemCompatibleWithGender(g, activeGender)
        );
      }

      // Xoay vòng tránh lặp lại chính xác mẫu áo vừa tạo trước đó
      const poolWithoutCurrent = availableGarments.filter((g) => g.id !== currentGarmentId);
      const garmentPool = poolWithoutCurrent.length > 0 ? poolWithoutCurrent : availableGarments;
      const selectedGarment =
        garmentPool[Math.floor(Math.random() * garmentPool.length)] ||
        pickCompatibleGarment(undefined, activeGender);

      const isMale = activeGender === 'nam';
      const gType = selectedGarment.garmentType || 'ao_dai';
      const targetGender: 'nam' | 'nu' = activeGender;

      // Ma trận tiêu đề nghệ thuật cho từng dòng cổ phục
      const titleMatrix: Record<string, { vintage: string[]; remix: string[] }> = {
        garment_nhatbinh_01: {
          vintage: [
            'Nhật Bình Vương Giả • Dạ Tiệc Hoàng Cung',
            'Nhật Bình Cung Đình • Du Xuân Đoan Trang',
            'Nhật Bình Đài Các • Đắc Lộc Đầu Xuân',
          ],
          remix: [
            'Nhật Bình Vương Giả • Dạ Tiệc Đương Đại',
            'Nhật Bình Cung Đình • Phố Thị Hoàng Kim',
            'Nhật Bình Cách Tân • Tuyên Ngôn Bản Sắc',
          ],
        },
        garment_nguthan_nam_01: {
          vintage: [
            'Ngũ Thân Đĩnh Đạc • Quý Anh Tràng An',
            'Ngũ Thân Phong Nhã • Lễ Nghi Cổ Truyền',
            'Ngũ Thân Tay Chẽn • Khí Phách Sĩ Phu',
          ],
          remix: [
            'Ngũ Thân Đĩnh Đạc • Dạo Phố Tân Thời',
            'Ngũ Thân Nam • Cyber Gentrification',
            'Ngũ Thân Tân Thời • Phong Thái Đĩnh Đạc',
          ],
        },
        garment_nguthan_01: {
          vintage: [
            'Ngũ Thân Phong Nhã • Quý Cô Đắc Lộc',
            'Ngũ Thân Thanh Lịch • Thưởng Trà Đầu Năm',
            'Ngũ Thân Đoan Chính • Du Xuân Phố Hoa',
          ],
          remix: [
            'Ngũ Thân Nữ • New Heritage Dạo Phố',
            'Ngũ Thân Tinh Tế • Minimalist Chic',
            'Ngũ Thân Đương Đại • Sắc Phố Trẻ Trung',
          ],
        },
        garment_aodai_01: {
          vintage: [
            'Áo Dài Tơ Tằm • Sắc Đỏ Khởi Xuân',
            'Áo Dài Thướt Tha • Du Xuân Trẩy Hội',
            'Áo Dài Truyền Thống • Duyên Dáng Đầu Năm',
          ],
          remix: [
            'Áo Dài Sneaker • Gen Z Dạo Phố',
            'Áo Dài Denim Remix • Phố Hoa Trẻ Trung',
            'Áo Dài Y2K • Năng Động Sành Điệu',
          ],
        },
        garment_giaolinh_nu_01: {
          vintage: [
            'Giao Lĩnh Đại Việt • Cốt Cách Thoát Tục',
            'Giao Lĩnh Cổ Kính • Phong Thái Phong Lưu',
            'Giao Lĩnh Hoàng Cung • Mỹ Cảm Thăng Long',
          ],
          remix: [
            'Giao Lĩnh Remix • Phong Lưu Hiện Đại',
            'Giao Lĩnh Tân Thời • Khí Chất Độc Bản',
            'Giao Lĩnh Phố Cổ • Nét Đẹp Đương Đại',
          ],
        },
        garment_tuthan_01: {
          vintage: [
            'Tứ Thân Kinh Bắc • Nét Duyên Quan Họ',
            'Tứ Thân Yếm Đào • E Ấp Hội Xuân',
            'Tứ Thân Dân Gian • Nét Duyên Bắc Bộ',
          ],
          remix: [
            'Tứ Thân Hiện Đại • Duyên Dáng Phố Phường',
            'Tứ Thân Remix • Sắc Màu Dân Gian Mới',
            'Tứ Thân Yếm Đào • Phá Cách Trẻ Trung',
          ],
        },
        garment_baba_01: {
          vintage: [
            'Bà Ba Nam Bộ • Duyên Dáng Sông Nước',
            'Bà Ba Mộc Mạc • Hương Sắc Miền Tây',
            'Bà Ba Chợ Hoa • Nét Xuân Bình Dị',
          ],
          remix: [
            'Bà Ba Phóng Khoáng • Dạo Phố Trẻ Trung',
            'Bà Ba Remix • Streetwear Phóng Khoáng',
            'Bà Ba Đương Đại • Năng Động Đón Tết',
          ],
        },
        garment_giaolinh_nam_01: {
          vintage: [
            'Giao Lĩnh Xanh Rêu • Phong Thái Khoan Thai',
            'Giao Lĩnh Nam • Cổ Chéo Đoan Trang',
          ],
          remix: [
            'Giao Lĩnh Nam • Phố Cổ Đương Đại',
            'Giao Lĩnh Xanh Rêu • Sắc Xuân Trầm Tĩnh',
          ],
        },
        garment_vienlinh_nam_01: {
          vintage: [
            'Viên Lĩnh Đỏ Rượu • Khí Chất Nghiêm Trang',
            'Viên Lĩnh Cổ Tròn • Lễ Tết Trang Trọng',
          ],
          remix: [
            'Viên Lĩnh Nam • Giao Thoa Tân Thời',
            'Viên Lĩnh Đỏ Trầm • Điểm Nhấn Đầu Xuân',
          ],
        },
        garment_nguthan_rong_nam_01: {
          vintage: [
            'Ngũ Thân Gấm Vàng • Dáng Lễ Nghi Rộng Rãi',
            'Áo Tấc Gấm Vàng • Khí Phách Khai Xuân',
          ],
          remix: [
            'Ngũ Thân Tay Rộng • Phố Thị Tân Thời',
            'Gấm Vàng Cổ Điển • Bản Phối Hiện Đại',
          ],
        },
        garment_aodai_truc_nam_01: {
          vintage: [
            'Áo Dài Thêu Trúc • Thanh Nhã Du Xuân',
            'Áo Dài Nam Trắng Ngà • Nét Trúc Thanh Cao',
          ],
          remix: [
            'Áo Dài Cách Tân • Dạo Phố Lịch Thiệp',
            'Thêu Trúc Đương Đại • Smart Casual Ngày Xuân',
          ],
        },
        garment_somi_linen_nam_01: {
          vintage: [
            'Sơ Mi Linen Cổ Trụ • Tối Giản Mộc Mạc',
            'Linen Xanh Ô Liu • Thư Thái Đầu Năm',
          ],
          remix: [
            'Linen Cổ Trụ • Dạo Phố Hiện Đại',
            'Sơ Mi Cổ Trụ • Minimalist Du Xuân',
          ],
        },
        garment_blazer_nam_01: {
          vintage: [
            'Blazer Xanh Navy • Quý Ông Lịch Lãm',
            'Blazer Đứng Phom • Chỉn Chu Ngày Hội',
          ],
          remix: [
            'Blazer Navy & Chelsea • Phố Thị Đương Đại',
            'Smart Casual Navy • Tối Giản Lịch Thiệp',
          ],
        },
        garment_thun_dongson_nam_01: {
          vintage: [
            'Họa Tiết Đông Sơn • Cảm Hứng Di Sản',
            'Trống Đồng Đông Sơn • Streetwear Bản Sắc',
          ],
          remix: [
            'Đông Sơn Streetwear • Năng Động Dạo Phố',
            'Áo Thun Đông Sơn • Trẻ Trung Phóng Khoáng',
          ],
        },
        garment_cuban_shirt: {
          vintage: [
            'Cuban Shirt Retro • Lãng Tử Phố Biển',
            'Sơ Mi Cuban • Phóng Khoáng Cuối Tuần',
          ],
          remix: [
            'Cuban Shirt & Sneaker • Dạo Phố Trẻ Trung',
            'Retro Cuban • Streetwear Năng Động',
          ],
        },
      };

      // Hàm xây dựng bản phối tuân thủ triệt để Quy tắc Vùng Miền & Quy tắc Màu Sắc
      const buildCuratedOutfit = (attemptIndex: number): Outfit => {
        const isVintage = attemptIndex > 1 ? true : Math.random() < 0.65;
        const style: StyleVibe = isVintage
          ? 'vintage'
          : (['streetwear', 'y2k', 'minimal'][Math.floor(Math.random() * 3)] as StyleVibe);

        const occasion: OccasionType = isVintage
          ? (['chup_anh_tet', 'le_chua', 'du_xuan'][Math.floor(Math.random() * 3)] as OccasionType)
          : (['du_xuan', 'gap_ban_be', 'chup_anh_tet'][Math.floor(Math.random() * 3)] as OccasionType);

        // ================= 1. QUY TẮC PHỐI MÀU TƯƠNG SINH HÀI HÒA =================
        const gHex = (selectedGarment.colorHex || '').toUpperCase();
        const isBlueShade = ['#2B4162', '#1E293B', '#3A506B', '#0D3B66'].includes(gHex) || gType === 'ngu_than';
        const isRedShade = ['#C53030', '#9E2A2B', '#800E13', '#BA3745'].includes(gHex) || gType === 'nhat_binh';
        const isYellowShade = ['#EE9B00', '#D4AF37', '#E9C46A', '#F4A261'].includes(gHex);
        const isMintShade = ['#83C5BE', '#06D6A0'].includes(gHex) || gType === 'ba_ba';
        const isBrownShade = ['#B08968', '#6F4E37'].includes(gHex) || gType === 'tu_than';

        let bottomId: string;

        if (gType === 'tu_than') {
          // Áo Tứ Thân Kinh Bắc: Quần lụa đen (kinh điển), quần lụa trắng, hoặc chân váy maxi be
          const tuThanBottomPool = ['bottom_silk_02', 'bottom_silk_01', 'bottom_skirt_pleated_maxi'];
          bottomId = tuThanBottomPool[Math.floor(Math.random() * tuThanBottomPool.length)];
        } else if (gType === 'ba_ba') {
          // Áo Bà Ba: Quần lụa trắng mềm mại hoặc quần lụa đen
          bottomId = Math.random() < 0.65 ? 'bottom_silk_01' : 'bottom_silk_02';
        } else if (isRedShade) {
          // Áo đỏ/son: Phối cùng quần lụa trắng hoặc chân váy be
          const redBottomPool = isMale
            ? ['bottom_silk_01', 'bottom_tailored_trousers']
            : ['bottom_silk_01', 'bottom_skirt_pleated_maxi', 'bottom_draping_silk_pants'];
          bottomId = redBottomPool[Math.floor(Math.random() * redBottomPool.length)];
        } else if (isBlueShade) {
          // Áo tông xanh lam/chàm: Phối cùng quần lụa trắng hoặc quần be/đen. KHÔNG phối quần xanh lá cây đậm.
          const blueBottomPool = isMale
            ? ['bottom_silk_01', 'bottom_tailored_trousers', 'bottom_silk_02']
            : ['bottom_silk_01', 'bottom_draping_silk_pants', 'bottom_silk_02', 'bottom_skirt_pleated_maxi'];
          bottomId = blueBottomPool[Math.floor(Math.random() * blueBottomPool.length)];
        } else if (isYellowShade) {
          // Áo vàng/hoàng kim: Phối cùng quần đen hoặc quần âu
          bottomId = isMale ? 'bottom_tailored_trousers' : 'bottom_silk_02';
        } else if (isBrownShade) {
          // Áo nâu gụ/thảo mộc: Phối cùng quần lụa đen hoặc quần lụa trắng
          bottomId = 'bottom_silk_02';
        } else if (isMintShade) {
          // Áo xanh mint: Quần lụa trắng sáng
          bottomId = 'bottom_silk_01';
        } else {
          // Tiêu chuẩn an toàn: Quần lụa trắng hoặc quần âu
          bottomId = isMale ? 'bottom_tailored_trousers' : 'bottom_silk_01';
        }

        const bottom = catalogBottoms.find((b) => b.id === bottomId) || catalogBottoms[0];

        // ================= 2. QUY TẮC ĐỒNG BỘ VĂN HÓA VÙNG MIỀN =================
        let headwear: FashionItem | undefined = undefined;
        let accessories: FashionItem[] = [];
        let footwear: FashionItem | undefined = undefined;

        if (gType === 'tu_than') {
          headwear = catalogAccessories.find((a) => a.id === 'headwear_nonquaithao_01');
          const guocMoc = catalogFootwear.find((f) => f.id === 'footwear_guoc_01') || catalogFootwear[0];
          const guocSonMai = catalogFootwear.find((f) => f.id === 'footwear_guoc_son_mai');
          footwear = Math.random() < 0.5 ? guocMoc : (guocSonMai || guocMoc);
          const quatNan = catalogAccessories.find((a) => a.id === 'acc_quatxep_01');
          if (quatNan) accessories = [quatNan];
        } else if (gType === 'ba_ba') {
          if (isMale) {
            headwear = undefined;
            const quatOrTote = catalogAccessories.find(
              (a) => a.id === (isVintage ? 'acc_quatxep_01' : 'acc_tote_01')
            );
            if (quatOrTote) accessories = [quatOrTote];
            footwear = isVintage
              ? catalogFootwear.find((f) => f.id === 'footwear_loafer_01') || catalogFootwear[2]
              : catalogFootwear.find((f) => f.id === 'footwear_sneaker_01') || catalogFootwear[1];
          } else {
            headwear = catalogAccessories.find((a) => a.id === 'headwear_nonla_01');
            const tuiCoi = catalogAccessories.find((a) => a.id === 'acc_tuicoi_01');
            if (tuiCoi) accessories = [tuiCoi];

            if (isVintage) {
              footwear = catalogFootwear.find((f) => f.id === 'footwear_guoc_01') || catalogFootwear[0];
            } else {
              footwear = catalogFootwear.find((f) => f.id === 'footwear_sneaker_01') || catalogFootwear[1];
            }
          }
        } else if (
          gType === 'ngu_than' ||
          gType === 'ao_dai' ||
          gType === 'nhat_binh' ||
          gType === 'giao_linh' ||
          gType === 'vien_linh'
        ) {
          const isModernMaleAoDai = selectedGarment.id === 'garment_aodai_truc_nam_01';
          headwear = isModernMaleAoDai
            ? isVintage
              ? catalogAccessories.find((a) => a.id === 'headwear_khanvan_01')
              : undefined
            : catalogAccessories.find((a) => a.id === 'headwear_khanvan_01');
          const quatNan = catalogAccessories.find((a) => a.id === 'acc_quatxep_01');
          if (quatNan) accessories = [quatNan];

          if (isMale) {
            const maleShoes = isModernMaleAoDai
              ? ['footwear_loafer_01', 'footwear_loafer_metal_buckle', 'footwear_sneaker_01']
              : ['footwear_loafer_01', 'footwear_chelsea_boots', 'footwear_loafer_metal_buckle'];
            const pick = maleShoes[Math.floor(Math.random() * maleShoes.length)];
            footwear = catalogFootwear.find((f) => f.id === pick) || catalogFootwear[2];
          } else {
            if (isVintage) {
              const femaleShoes = ['footwear_guoc_01', 'footwear_guoc_son_mai'];
              const pick = femaleShoes[Math.floor(Math.random() * femaleShoes.length)];
              footwear = catalogFootwear.find((f) => f.id === pick) || catalogFootwear[0];
            } else {
              const remixShoes = ['footwear_sneaker_01', 'footwear_mary_jane_double_strap', 'footwear_guoc_son_mai'];
              const pick = remixShoes[Math.floor(Math.random() * remixShoes.length)];
              footwear = catalogFootwear.find((f) => f.id === pick) || catalogFootwear[1];
            }
          }
        } else if (gType === 'blazer' && isMale) {
          headwear = undefined;
          const blazerShoes = ['footwear_chelsea_boots', 'footwear_loafer_01', 'footwear_loafer_metal_buckle'];
          const pick = blazerShoes[Math.floor(Math.random() * blazerShoes.length)];
          footwear = catalogFootwear.find((f) => f.id === pick) || catalogFootwear[2];
          const shade = catalogAccessories.find((a) => a.id === 'acc_kinhram_y2k');
          if (shade && !isVintage && occasion !== 'le_chua') accessories = [shade];
        } else if (gType === 'so_mi_linen' || gType === 'thun_dong_son' || gType === 'cuban_shirt') {
          headwear = undefined;
          const casualShoes =
            gType === 'so_mi_linen'
              ? ['footwear_loafer_01', 'footwear_sneaker_01', 'footwear_chelsea_boots']
              : ['footwear_sneaker_01', 'footwear_chunky_platform', 'footwear_loafer_01'];
          const pick = casualShoes[Math.floor(Math.random() * casualShoes.length)];
          footwear = catalogFootwear.find((f) => f.id === pick) || catalogFootwear[1];
          const tote = catalogAccessories.find((a) => a.id === 'acc_tote_01');
          if (tote) accessories = [tote];
        } else {
          const quatNan = catalogAccessories.find((a) => a.id === 'acc_quatxep_01');
          if (quatNan) accessories = [quatNan];
          footwear = catalogFootwear.find((f) => f.id === 'footwear_sneaker_01') || catalogFootwear[0];
        }

        const garmentKey = selectedGarment.id;
        const titles = titleMatrix[garmentKey]
          ? (isVintage ? titleMatrix[garmentKey].vintage : titleMatrix[garmentKey].remix)
          : [
              `${selectedGarment.name} • ${isVintage ? 'Di Sản Hoài Niệm' : 'Dạo Phố Tân Thời'}`,
              `${selectedGarment.name} • ${isVintage ? 'Tết Bính Ngọ' : 'Remix Đương Đại'}`,
            ];
        const outfitName = titles[Math.floor(Math.random() * titles.length)];

        return {
          id: `outfit_look_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          name: outfitName,
          gender: targetGender,
          garment: selectedGarment,
          bottom,
          footwear,
          headwear,
          accessories,
          colorHex: selectedGarment.colorHex,
          occasion,
          style,
          culturalBalance: 90,
          tags: [
            selectedGarment.name,
            isVintage ? 'Vintage Cổ Điển' : 'Remix Hiện Đại',
            occasion === 'chup_anh_tet' ? 'Chụp ảnh Tết' : occasion === 'le_chua' ? 'Lễ chùa' : 'Du xuân dạo phố',
            'Tết 2026',
          ],
          createdAt: new Date().toISOString(),
        };
      };

      // ================= 3. RÀNG BUỘC TUÂN THỦ QUY TẮC VĂN HÓA & ĐIỂM ĐÁNH GIÁ THỰC =================
      let finalOutfit = buildCuratedOutfit(0);
      let ruleCheck = evaluateRules(finalOutfit);
      let feedback = computeInstantHeuristic(finalOutfit);

      let attempts = 0;
      while (
        (ruleCheck.violations.length > 0 || ruleCheck.warnings.length > 0 || feedback.matchScore < 82) &&
        attempts < 10
      ) {
        attempts++;
        finalOutfit = buildCuratedOutfit(attempts);
        ruleCheck = evaluateRules(finalOutfit);
        feedback = computeInstantHeuristic(finalOutfit);
      }

      if (ruleCheck.violations.length > 0 || ruleCheck.warnings.length > 0) {
        finalOutfit.bottom = catalogBottoms.find((b) => b.id === 'bottom_silk_01') || catalogBottoms[0];
        if (gType === 'tu_than') {
          finalOutfit.headwear = catalogAccessories.find((a) => a.id === 'headwear_nonquaithao_01');
          finalOutfit.footwear = catalogFootwear.find((f) => f.id === 'footwear_guoc_01') || catalogFootwear[0];
          finalOutfit.accessories = [catalogAccessories.find((a) => a.id === 'acc_quatxep_01')!].filter(Boolean);
        } else if (gType === 'ba_ba') {
          if (isMale) {
            finalOutfit.headwear = undefined;
            finalOutfit.footwear = catalogFootwear.find((f) => f.id === 'footwear_loafer_01') || catalogFootwear[2];
            finalOutfit.accessories = [catalogAccessories.find((a) => a.id === 'acc_quatxep_01')!].filter(Boolean);
          } else {
            finalOutfit.headwear = catalogAccessories.find((a) => a.id === 'headwear_nonla_01');
            finalOutfit.footwear = catalogFootwear.find((f) => f.id === 'footwear_guoc_01') || catalogFootwear[0];
            finalOutfit.accessories = [catalogAccessories.find((a) => a.id === 'acc_tuicoi_01')!].filter(Boolean);
          }
        } else {
          finalOutfit.headwear = catalogAccessories.find((a) => a.id === 'headwear_khanvan_01');
          finalOutfit.footwear = isMale
            ? (catalogFootwear.find((f) => f.id === 'footwear_loafer_01') || catalogFootwear[2])
            : (catalogFootwear.find((f) => f.id === 'footwear_guoc_01') || catalogFootwear[0]);
          finalOutfit.accessories = [catalogAccessories.find((a) => a.id === 'acc_quatxep_01')!].filter(Boolean);
        }
      }

      finalOutfit = reconcileOutfitForGender(finalOutfit, targetGender);
      const randomEntry = getStudioLayerEntry(finalOutfit.garment?.id, targetGender);
      if (randomEntry?.defaultColorHex) {
        finalOutfit.colorHex = randomEntry.defaultColorHex;
      }
      finalOutfit.culturalBalance = computeCulturalScore(finalOutfit);
      const val = evaluateRules(finalOutfit);
      const finalEval = computeInstantHeuristic(finalOutfit);
      finalOutfit.matchScore = finalEval.matchScore;

      set({
        currentOutfit: finalOutfit,
        validationResult: val,
        mannequinGender: targetGender,
        studioNotice: null,
      });
    },

    setOccasion: (occasion: OccasionType) => {
      set((state) => {
        const updated: Outfit = {
          ...state.currentOutfit,
          occasion,
        };
        const val = evaluateRules(updated);
        return {
          currentOutfit: updated,
          validationResult: val,
        };
      });
    },

    setStyle: (style: StyleVibe) => {
      set((state) => ({
        currentOutfit: {
          ...state.currentOutfit,
          style,
        },
      }));
    },

    setOutfitName: (name: string) => {
      set((state) => ({
        currentOutfit: {
          ...state.currentOutfit,
          name,
        },
      }));
    },

    saveCurrentOutfit: () => {
      set((state) => {
        const newOutfit: Outfit = {
          ...state.currentOutfit,
          id: `saved_${Date.now()}`,
          name: state.currentOutfit.name || `Phối đồ ${new Date().toLocaleDateString('vi-VN')}`,
          createdAt: new Date().toISOString(),
        };
        const updated = [newOutfit, ...state.savedOutfits];
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('vietphuc_saved_outfits', JSON.stringify(updated));
          } catch (e) {
            console.error('Error persisting saved outfits', e);
          }
        }
        return {
          savedOutfits: updated,
        };
      });
    },

    deleteSavedOutfit: (id: string) => {
      set((state) => {
        const updated = state.savedOutfits.filter((item) => item.id !== id);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('vietphuc_saved_outfits', JSON.stringify(updated));
          } catch (e) {
            console.error('Error persisting saved outfits', e);
          }
        }
        return {
          savedOutfits: updated,
        };
      });
    },

    setViewMode: (viewMode: ViewMode) => {
      set((state) => {
        if (state.viewMode === viewMode) return { viewMode };

        const currentHistory = state.navHistory.slice(0, state.navCurrentIndex + 1);
        const titleMap: Record<ViewMode, string> = {
          studio: 'Studio Phối Đồ',
          builder: 'Gợi Ý Nhanh',
          gallery: 'Cảm Hứng Di Sản',
          quiz: 'Quiz Cổ Phục',
          saved: 'Tủ Đồ Đã Lưu',
        };

        const newSnapshot: NavSnapshot = {
          viewMode,
          builderStep: state.builderStep || 1,
          title: titleMap[viewMode] || 'Trang Chủ',
          timestamp: Date.now(),
        };

        const updatedHistory = [...currentHistory, newSnapshot].slice(-50);

        return {
          viewMode,
          navHistory: updatedHistory,
          navCurrentIndex: updatedHistory.length - 1,
        };
      });
    },

    canGoBack: () => {
      return get().navCurrentIndex > 0;
    },

    canGoForward: () => {
      const state = get();
      return state.navCurrentIndex < state.navHistory.length - 1;
    },

    goBack: () => {
      set((state) => {
        if (state.navCurrentIndex <= 0) return {};
        const targetIndex = state.navCurrentIndex - 1;
        const targetSnapshot = state.navHistory[targetIndex];
        return {
          navCurrentIndex: targetIndex,
          viewMode: targetSnapshot.viewMode,
          builderStep: targetSnapshot.builderStep || state.builderStep,
          activeTab: targetSnapshot.activeTab || state.activeTab,
        };
      });
    },

    goForward: () => {
      set((state) => {
        if (state.navCurrentIndex >= state.navHistory.length - 1) return {};
        const targetIndex = state.navCurrentIndex + 1;
        const targetSnapshot = state.navHistory[targetIndex];
        return {
          navCurrentIndex: targetIndex,
          viewMode: targetSnapshot.viewMode,
          builderStep: targetSnapshot.builderStep || state.builderStep,
          activeTab: targetSnapshot.activeTab || state.activeTab,
        };
      });
    },

    pushNavView: (snapshot: Partial<NavSnapshot> & { viewMode: ViewMode }) => {
      set((state) => {
        const currentHistory = state.navHistory.slice(0, state.navCurrentIndex + 1);
        const titleMap: Record<ViewMode, string> = {
          studio: 'Studio Phối Đồ',
          builder: 'Gợi Ý Nhanh',
          gallery: 'Cảm Hứng Di Sản',
          quiz: 'Quiz Cổ Phục',
          saved: 'Tủ Đồ Đã Lưu',
        };

        const newSnapshot: NavSnapshot = {
          viewMode: snapshot.viewMode,
          builderStep: snapshot.builderStep ?? state.builderStep,
          activeTab: snapshot.activeTab ?? state.activeTab,
          title: snapshot.title ?? titleMap[snapshot.viewMode] ?? 'Trang Chủ',
          timestamp: Date.now(),
        };

        const updatedHistory = [...currentHistory, newSnapshot].slice(-50);
        return {
          viewMode: snapshot.viewMode,
          builderStep: newSnapshot.builderStep ?? 1,
          navHistory: updatedHistory,
          navCurrentIndex: updatedHistory.length - 1,
        };
      });
    },

    setBuilderStep: (step: number) => {
      set((state) => {
        if (state.builderStep === step) return {};
        if (state.viewMode === 'builder') {
          const currentHistory = state.navHistory.slice(0, state.navCurrentIndex + 1);
          const newSnapshot: NavSnapshot = {
            viewMode: 'builder',
            builderStep: step,
            title: `Gợi Ý Nhanh - Bước ${step}`,
            timestamp: Date.now(),
          };
          const updatedHistory = [...currentHistory, newSnapshot].slice(-50);
          return {
            builderStep: step,
            navHistory: updatedHistory,
            navCurrentIndex: updatedHistory.length - 1,
          };
        }
        return { builderStep: step };
      });
    },

    refreshCurrentView: () => {
      set((state) => {
        const updates: Partial<OutfitStoreState> = {
          refreshKey: state.refreshKey + 1,
          isNavRefreshing: true,
        };

        if (state.viewMode === 'studio') {
          updates.searchKeyword = '';
          updates.activeTab = 'all';
          updates.selectedFilters = DEFAULT_FILTERS;
        } else if (state.viewMode === 'builder') {
          updates.builderStep = 1;
        } else if (state.viewMode === 'saved') {
          updates.searchKeyword = '';
          if (typeof window !== 'undefined') {
            try {
              const raw = localStorage.getItem('vietphuc_saved_outfits');
              if (raw) {
                updates.savedOutfits = JSON.parse(raw);
              }
            } catch (e) {
              console.error('Error reloading saved outfits', e);
            }
          }
        } else if (state.viewMode === 'gallery') {
          updates.searchKeyword = '';
        }

        return updates;
      });

      setTimeout(() => {
        set({ isNavRefreshing: false });
      }, 500);
    },

    setActiveTab: (activeTab: string) => {
      set({ activeTab });
    },

    setTheme: (theme: ThemeMode) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('vietphuc_theme', theme);
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      set({ theme });
    },

    setSearchKeyword: (searchKeyword: string) => {
      set((state) => ({
        searchKeyword,
        selectedFilters: {
          ...state.selectedFilters,
          searchKeyword,
        },
      }));
    },

    setFilters: (filters: Partial<FilterState>) => {
      set((state) => ({
        selectedFilters: {
          ...state.selectedFilters,
          ...filters,
        },
      }));
    },

    resetFilters: () => {
      set({
        selectedFilters: DEFAULT_FILTERS,
        searchKeyword: '',
      });
    },

    setIntentionalRemix: (enabled: boolean) => {
      set((state) => {
        const currentTags = state.currentOutfit.tags || [];
        const updatedTags = enabled
          ? Array.from(new Set([...currentTags, 'Experimental Remix', 'Biến Tấu Đương Đại']))
          : currentTags.filter((t) => t !== 'Experimental Remix' && t !== 'Biến Tấu Đương Đại');

        const updatedOutfit: Outfit = {
          ...state.currentOutfit,
          isIntentionalRemix: enabled,
          tags: updatedTags,
        };

        const validation = evaluateRules(updatedOutfit);

        return {
          currentOutfit: updatedOutfit,
          validationResult: validation,
        };
      });
    },

    validateCulturalRules: () => {
      const result = evaluateRules(get().currentOutfit);
      set({ validationResult: result });
      return result;
    },

    calculateCulturalBalance: (outfit?: Partial<Outfit>) => {
      return computeCulturalScore(outfit || get().currentOutfit);
    },

    syncWithCatalog: () => {
      const { allItems } = useCatalogStore.getState();
      set((state) => {
        const syncedCurrent = reconcileOutfitItemsWithCatalog(state.currentOutfit, allItems);
        const syncedSaved = state.savedOutfits.map((o) =>
          reconcileOutfitItemsWithCatalog(o, allItems)
        );
        const validation = evaluateRules(syncedCurrent);
        return {
          currentOutfit: syncedCurrent,
          savedOutfits: syncedSaved,
          validationResult: validation,
        };
      });
    },
  };
});
