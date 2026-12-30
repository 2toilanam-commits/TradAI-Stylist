/**
 * Unified Frontend Catalog Store
 * Single entrypoint for garment catalog, cultural insights, cultural rules,
 * occasions/styles metadata, and preset outfits.
 *
 * Initialized synchronously with bundled seed data (src/data/mockData.ts) as
 * immediate fallback, and refreshed dynamically from GET /api/catalog on mount
 * without requiring frontend rebuilds.
 */

import { create } from 'zustand';
import {
  ALL_FASHION_ITEMS,
  CULTURAL_INSIGHTS,
  CULTURAL_RULES,
  MOCK_ACCESSORIES,
  MOCK_BOTTOMS,
  MOCK_FOOTWEAR,
  MOCK_GARMENTS,
  OCCASIONS_META,
  PRESET_OUTFITS,
  STYLES_META,
} from '../data/mockData';
import {
  CatalogPayload,
  CulturalInsight,
  CulturalRule,
  FashionItem,
  OccasionMeta,
  Outfit,
  StyleMeta,
} from '../types';

export type CatalogStatus = 'fallback' | 'loading' | 'loaded' | 'error';
export type CatalogSourceType = 'bundled_fallback' | 'local_json_file' | 'remote_url';

interface CatalogStoreState {
  garments: FashionItem[];
  bottoms: FashionItem[];
  footwear: FashionItem[];
  accessories: FashionItem[];
  allItems: FashionItem[];
  culturalInsights: CulturalInsight[];
  culturalRules: CulturalRule[];
  occasionsMeta: Record<string, OccasionMeta>;
  stylesMeta: Record<string, StyleMeta>;
  presets: Outfit[];
  status: CatalogStatus;
  source: CatalogSourceType;
  updatedAt?: string;
  error?: string | null;

  loadCatalog: (baseUrl?: string) => Promise<boolean>;
  resetToFallback: () => void;
}

const isNonEmptyItems = (arr: unknown): arr is FashionItem[] =>
  Array.isArray(arr) &&
  arr.length > 0 &&
  arr.every(
    (item: any) =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.id.trim().length > 0 &&
      typeof item.name === 'string' &&
      item.name.trim().length > 0
  );

const buildMergedPresets = (
  rawPresets: unknown,
  allItems: FashionItem[]
): Outfit[] => {
  if (!Array.isArray(rawPresets) || rawPresets.length === 0) {
    return PRESET_OUTFITS;
  }

  const itemMap = new Map<string, FashionItem>(allItems.map((it) => [it.id, it]));

  return rawPresets
    .filter((p: any) => p && typeof p === 'object' && typeof p.id === 'string')
    .map((p: any) => {
      const garment =
        (p.garment?.id && itemMap.get(p.garment.id)) ||
        p.garment ||
        allItems[0];
      const bottom = p.bottom?.id ? itemMap.get(p.bottom.id) || p.bottom : undefined;
      const footwear = p.footwear?.id ? itemMap.get(p.footwear.id) || p.footwear : undefined;
      const headwear = p.headwear?.id ? itemMap.get(p.headwear.id) || p.headwear : undefined;
      const accessories = Array.isArray(p.accessories)
        ? p.accessories
            .map((a: any) => (a?.id ? itemMap.get(a.id) || a : a))
            .filter((a: any): a is FashionItem => Boolean(a && a.id))
        : [];

      return {
        ...p,
        garment,
        bottom,
        footwear,
        headwear,
        accessories,
      } as Outfit;
    });
};

export const useCatalogStore = create<CatalogStoreState>((set, get) => ({
  garments: MOCK_GARMENTS,
  bottoms: MOCK_BOTTOMS,
  footwear: MOCK_FOOTWEAR,
  accessories: MOCK_ACCESSORIES,
  allItems: ALL_FASHION_ITEMS,
  culturalInsights: CULTURAL_INSIGHTS,
  culturalRules: CULTURAL_RULES,
  occasionsMeta: OCCASIONS_META,
  stylesMeta: STYLES_META,
  presets: PRESET_OUTFITS,
  status: 'fallback',
  source: 'bundled_fallback',
  updatedAt: undefined,
  error: null,

  loadCatalog: async (baseUrl = '') => {
    set((state) => ({
      status: state.status === 'loaded' ? 'loaded' : 'loading',
      error: null,
    }));

    try {
      const endpoint = `${baseUrl}/api/catalog`;
      const res = await fetch(endpoint, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const body = await res.json();
      const payload = body?.data as CatalogPayload | undefined;

      if (
        !body?.success ||
        !payload ||
        !isNonEmptyItems(payload.garments) ||
        !isNonEmptyItems(payload.bottoms) ||
        !isNonEmptyItems(payload.footwear) ||
        !isNonEmptyItems(payload.accessories)
      ) {
        throw new Error('Dữ liệu danh mục từ máy chủ không đúng định dạng.');
      }

      const garments = payload.garments;
      const bottoms = payload.bottoms;
      const footwear = payload.footwear;
      const accessories = payload.accessories;
      const allItems = [...garments, ...bottoms, ...footwear, ...accessories];

      const culturalInsights =
        Array.isArray(payload.culturalInsights) && payload.culturalInsights.length > 0
          ? payload.culturalInsights
          : get().culturalInsights;

      const culturalRules = Array.isArray(payload.culturalRules)
        ? payload.culturalRules
        : get().culturalRules;

      const occasionsMeta =
        payload.occasionsMeta && typeof payload.occasionsMeta === 'object'
          ? payload.occasionsMeta
          : get().occasionsMeta;

      const stylesMeta =
        payload.stylesMeta && typeof payload.stylesMeta === 'object'
          ? payload.stylesMeta
          : get().stylesMeta;

      const presets = buildMergedPresets(payload.presets, allItems);

      set({
        garments,
        bottoms,
        footwear,
        accessories,
        allItems,
        culturalInsights,
        culturalRules,
        occasionsMeta,
        stylesMeta,
        presets,
        status: 'loaded',
        source:
          body.source === 'remote_url' ? 'remote_url' : 'local_json_file',
        updatedAt: body.updatedAt || payload.updatedAt || new Date().toISOString(),
        error: null,
      });

      return true;
    } catch (err: any) {
      set({
        status: 'error',
        source: 'bundled_fallback',
        error: err?.message || 'Không thể tải danh mục động, đang dùng dữ liệu dự phòng.',
      });
      return false;
    }
  },

  resetToFallback: () => {
    set({
      garments: MOCK_GARMENTS,
      bottoms: MOCK_BOTTOMS,
      footwear: MOCK_FOOTWEAR,
      accessories: MOCK_ACCESSORIES,
      allItems: ALL_FASHION_ITEMS,
      culturalInsights: CULTURAL_INSIGHTS,
      culturalRules: CULTURAL_RULES,
      occasionsMeta: OCCASIONS_META,
      stylesMeta: STYLES_META,
      presets: PRESET_OUTFITS,
      status: 'fallback',
      source: 'bundled_fallback',
      updatedAt: undefined,
      error: null,
    });
  },
}));
