/**
 * Unified Heritage Gallery Catalog & Legacy Lookbook Route Resolver
 * Merges Lookbook 2.5D Di Sản (BENCHMARK_CATALOG) into Cảm Hứng Di Sản (presets),
 * deduplicating cards that represent the exact same outfit while preserving 2.5D artwork,
 * rich descriptions, accurate Studio item references, and legacy Lookbook deep links.
 */

import {
  BENCHMARK_CATALOG,
  BenchmarkOutfitId,
  BenchmarkOutfitMeta,
} from '../components/lookbook/BenchmarkCharacterArt';
import { FashionItem, GarmentType, Outfit } from '../types';

export interface UnifiedHeritageLook {
  /** Canonical ID used for favorites, selection, and deep links */
  id: string;
  /** Complete Studio-ready outfit with catalog-backed FashionItem references */
  outfit: Outfit;
  /** Merged Lookbook 2.5D metadata & artwork reference, when available */
  benchmark?: BenchmarkOutfitMeta;
  /** Additional searchable terms (e.g. legacy Lookbook title, color name, category) */
  searchAliases: string[];
  /** Route/deep-link aliases (benchmark numeric ID, legacy IDs, normalized titles) */
  routeAliases: string[];
  /** Editorial narrative description for cards and inspection view */
  description: string;
}

interface BenchmarkSpec {
  garmentId: string;
  garmentType: GarmentType;
  colorHex: string;
  bottomId: string;
  footwearId: string;
  headwearId?: string;
  accessoryIds: string[];
  occasion: Outfit['occasion'];
  style: Outfit['style'];
  culturalBalance: number;
  tags: string[];
}

const BENCHMARK_SPECS: Record<BenchmarkOutfitId, BenchmarkSpec> = {
  1: {
    garmentId: 'garment_aodai_01',
    garmentType: 'ao_dai',
    colorHex: '#C53030',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_khanvan_01',
    accessoryIds: ['acc_quatxep_01'],
    occasion: 'le_chua',
    style: 'vintage',
    culturalBalance: 98,
    tags: ['Áo Dài', 'Khăn Vấn', 'Đỏ Son', 'Lookbook 2.5D'],
  },
  2: {
    garmentId: 'garment_aodai_01',
    garmentType: 'ao_dai',
    colorHex: '#C53030',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_sneaker_01',
    accessoryIds: ['acc_kinhram_y2k', 'acc_tote_01'],
    occasion: 'chup_anh_tet',
    style: 'y2k',
    culturalBalance: 65,
    tags: ['Áo Dài', 'Y2K', 'Sneaker', 'Lookbook 2.5D'],
  },
  3: {
    garmentId: 'garment_nguthan_01',
    garmentType: 'ngu_than',
    colorHex: '#2B4162',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_khanvan_01',
    accessoryIds: ['acc_quatxep_01'],
    occasion: 'le_chua',
    style: 'vintage',
    culturalBalance: 95,
    tags: ['Áo Ngũ Thân', 'Khăn Vấn', 'Guốc Mộc', 'Lookbook 2.5D'],
  },
  4: {
    garmentId: 'garment_nguthan_01',
    garmentType: 'ngu_than',
    colorHex: '#D4AF37',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_loafer_01',
    accessoryIds: ['acc_quatxep_01'],
    occasion: 'gap_ban_be',
    style: 'streetwear',
    culturalBalance: 75,
    tags: ['Áo Ngũ Thân', 'Quần Jeans', 'Loafer', 'Lookbook 2.5D'],
  },
  5: {
    garmentId: 'garment_baba_01',
    garmentType: 'ba_ba',
    colorHex: '#83C5BE',
    bottomId: 'bottom_silk_01',
    footwearId: 'footwear_guoc_01',
    headwearId: 'headwear_nonla_01',
    accessoryIds: ['acc_tuicoi_01'],
    occasion: 'du_xuan',
    style: 'minimal',
    culturalBalance: 90,
    tags: ['Áo Bà Ba', 'Nón Lá', 'Túi Cói', 'Lookbook 2.5D'],
  },
  6: {
    garmentId: 'garment_baba_01',
    garmentType: 'ba_ba',
    colorHex: '#EE9B00',
    bottomId: 'bottom_jeans_01',
    footwearId: 'footwear_sneaker_01',
    accessoryIds: ['acc_kinhram_y2k', 'acc_tote_01'],
    occasion: 'du_xuan',
    style: 'y2k',
    culturalBalance: 60,
    tags: ['Áo Bà Ba', 'Sneaker', 'Kính Y2K', 'Lookbook 2.5D'],
  },
};

function normalizeToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getOutfitMergeSignature(outfit: Pick<Outfit, 'garment' | 'bottom' | 'colorHex'>): string {
  const gType = outfit.garment?.garmentType || outfit.garment?.id || '';
  const color = (outfit.colorHex || outfit.garment?.colorHex || '').toUpperCase();
  const bottomEra = outfit.bottom?.eraOrigin || 'traditional';
  return `${gType}|${color}|${bottomEra}`;
}

function getBenchmarkMergeSignature(benchmark: BenchmarkOutfitMeta): string {
  const spec = BENCHMARK_SPECS[benchmark.id];
  const bottomEra = benchmark.theme === 'remix' ? 'modern' : 'traditional';
  return `${spec.garmentType}|${spec.colorHex.toUpperCase()}|${bottomEra}`;
}

function buildOutfitFromBenchmark(
  benchmark: BenchmarkOutfitMeta,
  allItems: FashionItem[]
): Outfit {
  const spec = BENCHMARK_SPECS[benchmark.id];
  const findItem = (id: string) => allItems.find((it) => it.id === id);

  const baseGarment =
    findItem(spec.garmentId) ||
    allItems.find((it) => it.category === 'garment' && it.garmentType === spec.garmentType) ||
    allItems.find((it) => it.category === 'garment') ||
    allItems[0];

  const garment: FashionItem = {
    ...baseGarment,
    colorHex: spec.colorHex,
  };

  const bottom = findItem(spec.bottomId);
  const footwear = findItem(spec.footwearId);
  const headwear = spec.headwearId ? findItem(spec.headwearId) : undefined;
  const accessories = spec.accessoryIds
    .map((id) => findItem(id))
    .filter((it): it is FashionItem => Boolean(it));

  return {
    id: `lookbook_${benchmark.id}`,
    name: benchmark.name,
    gender: garment.gender === 'nam' ? 'nam' : 'nu',
    garment,
    bottom,
    footwear,
    headwear,
    accessories,
    colorHex: spec.colorHex,
    occasion: spec.occasion,
    style: spec.style,
    culturalBalance: spec.culturalBalance,
    tags: spec.tags,
  };
}

function buildBenchmarkRouteAliases(benchmark: BenchmarkOutfitMeta): string[] {
  const slug = normalizeToken(benchmark.name).replace(/\s+/g, '-');
  return [
    String(benchmark.id),
    `0${benchmark.id}`,
    `benchmark_${benchmark.id}`,
    `benchmark_outfit_${benchmark.id}`,
    `lookbook_${benchmark.id}`,
    `lookbook-${benchmark.id}`,
    `benchmark-${benchmark.id}`,
    slug,
    benchmark.name,
  ];
}

/**
 * Builds the single unified "Cảm Hứng Di Sản" library by merging presets and Lookbook 2.5D outfits.
 * Cards representing the exact same outfit are merged into one entry; any Lookbook-only outfit is appended cleanly.
 */
export function buildUnifiedHeritageLooks(
  presets: Outfit[],
  allItems: FashionItem[]
): UnifiedHeritageLook[] {
  const matchedBenchmarkIds = new Set<BenchmarkOutfitId>();
  const benchmarkBySig = new Map<string, BenchmarkOutfitMeta>();

  for (const bm of BENCHMARK_CATALOG) {
    benchmarkBySig.set(getBenchmarkMergeSignature(bm), bm);
  }

  const unified: UnifiedHeritageLook[] = presets.map((preset) => {
    const sig = getOutfitMergeSignature(preset);
    const matchedBenchmark = benchmarkBySig.get(sig);

    const normalizedOutfit: Outfit = {
      ...preset,
      gender: preset.gender || (preset.garment?.gender === 'nam' ? 'nam' : 'nu'),
      colorHex: preset.colorHex || preset.garment?.colorHex || '#C53030',
    };

    if (matchedBenchmark) {
      matchedBenchmarkIds.add(matchedBenchmark.id);
      const mergedTags = Array.from(
        new Set([...(normalizedOutfit.tags || []), 'Lookbook 2.5D'])
      );
      const presetSlug = normalizeToken(normalizedOutfit.name).replace(/\s+/g, '-');
      return {
        id: normalizedOutfit.id,
        outfit: {
          ...normalizedOutfit,
          tags: mergedTags,
        },
        benchmark: matchedBenchmark,
        searchAliases: [
          matchedBenchmark.name,
          matchedBenchmark.categoryName,
          matchedBenchmark.colorName,
          matchedBenchmark.description,
          matchedBenchmark.theme === 'traditional' ? 'Truyền Thống Cổ Truyền' : 'Remix Đương Đại',
          'Lookbook 2.5D',
        ],
        routeAliases: [
          normalizedOutfit.id,
          presetSlug,
          normalizedOutfit.name,
          ...buildBenchmarkRouteAliases(matchedBenchmark),
        ],
        description: matchedBenchmark.description,
      };
    }

    const presetSlug = normalizeToken(normalizedOutfit.name).replace(/\s+/g, '-');
    return {
      id: normalizedOutfit.id,
      outfit: normalizedOutfit,
      searchAliases: [
        normalizedOutfit.garment?.description || '',
        normalizedOutfit.bottom?.name || '',
        normalizedOutfit.footwear?.name || '',
      ].filter(Boolean),
      routeAliases: [normalizedOutfit.id, presetSlug, normalizedOutfit.name],
      description:
        normalizedOutfit.garment?.description ||
        `${normalizedOutfit.garment?.name} phối cùng ${normalizedOutfit.bottom?.name || 'quần dáng suông'}.`,
    };
  });

  // Append any Lookbook-exclusive outfits not represented in presets
  for (const bm of BENCHMARK_CATALOG) {
    if (matchedBenchmarkIds.has(bm.id)) continue;
    const outfit = buildOutfitFromBenchmark(bm, allItems);
    unified.push({
      id: outfit.id,
      outfit,
      benchmark: bm,
      searchAliases: [
        bm.name,
        bm.categoryName,
        bm.colorName,
        bm.description,
        bm.theme === 'traditional' ? 'Truyền Thống Cổ Truyền' : 'Remix Đương Đại',
        'Lookbook 2.5D',
      ],
      routeAliases: buildBenchmarkRouteAliases(bm),
      description: bm.description,
    });
  }

  return unified;
}

/**
 * Resolves any preset ID, benchmark ID (e.g. "3", "benchmark_outfit_3_123", "lookbook_3"),
 * or Vietnamese/slugged title against the unified heritage library.
 */
export function findUnifiedHeritageLook(
  looks: UnifiedHeritageLook[],
  rawIdentifier?: string | null
): UnifiedHeritageLook | undefined {
  if (!rawIdentifier || !rawIdentifier.trim()) return undefined;
  const trimmed = rawIdentifier.trim();
  const lower = trimmed.toLowerCase();
  const normalized = normalizeToken(trimmed);

  // Handle timestamped benchmark IDs from older shared links (e.g. "benchmark_outfit_3_17399...")
  const benchmarkNumMatch = lower.match(
    /^(?:benchmark(?:_outfit)?|lookbook)[_-]?0?([1-6])(?:[_-]\d+)?$/
  );
  const extractedBenchmarkNum = benchmarkNumMatch ? benchmarkNumMatch[1] : null;

  // 1. Exact ID / alias match
  for (const entry of looks) {
    if (entry.id.toLowerCase() === lower) return entry;
    if (
      extractedBenchmarkNum &&
      entry.benchmark &&
      String(entry.benchmark.id) === extractedBenchmarkNum
    ) {
      return entry;
    }
    if (
      entry.routeAliases.some(
        (alias) => alias.toLowerCase() === lower || normalizeToken(alias) === normalized
      )
    ) {
      return entry;
    }
  }

  // 2. Partial title/alias match
  if (normalized.length >= 3) {
    for (const entry of looks) {
      const candidates = [entry.outfit.name, entry.benchmark?.name || ''].map(normalizeToken);
      if (
        candidates.some(
          (cand) =>
            cand &&
            (cand === normalized || cand.includes(normalized) || normalized.includes(cand))
        )
      ) {
        return entry;
      }
    }
  }

  return undefined;
}

export interface LegacyLookbookRouteInfo {
  isLegacyLookbookRoute: boolean;
  isGalleryDeepLink: boolean;
  lookIdentifier?: string;
}

/**
 * Detects legacy Lookbook URLs (pathname, hash, or query params) and canonical gallery deep links.
 * Examples handled:
 * - /lookbook, /lookbook/3, /lookbook/benchmark_outfit_4, /lookbook/preset_02
 * - #lookbook, #/lookbook, #/lookbook/3, #lookbook=3
 * - ?view=lookbook, ?tab=lookbook&id=3, ?mode=lookbook&look=..., ?lookbook=3
 * - ?view=gallery&look=preset_02
 */
export function parseHeritageRoute(loc: {
  pathname: string;
  search: string;
  hash: string;
}): LegacyLookbookRouteInfo {
  const searchParams = new URLSearchParams(loc.search || '');
  const rawPath = (loc.pathname || '/').replace(/\/+$/, '') || '/';
  const rawHash = (loc.hash || '').replace(/^#/, '');

  const viewParam = (
    searchParams.get('view') ||
    searchParams.get('tab') ||
    searchParams.get('mode') ||
    searchParams.get('page') ||
    searchParams.get('section') ||
    ''
  )
    .trim()
    .toLowerCase();

  const lookbookQueryParam =
    searchParams.get('lookbook')?.trim() ||
    searchParams.get('benchmark')?.trim() ||
    undefined;

  const genericLookParam =
    searchParams.get('outfit')?.trim() ||
    searchParams.get('look')?.trim() ||
    searchParams.get('preset')?.trim() ||
    searchParams.get('id')?.trim() ||
    searchParams.get('item')?.trim() ||
    undefined;

  // 1. Pathname /lookbook or /lookbook/:id
  const pathMatch = rawPath.match(/^\/lookbook(?:[-_]2\.?5d)?(?:\/([^/]+))?$/i);
  if (pathMatch) {
    const pathTarget = pathMatch[1] ? decodeURIComponent(pathMatch[1]) : undefined;
    return {
      isLegacyLookbookRoute: true,
      isGalleryDeepLink: false,
      lookIdentifier: pathTarget || lookbookQueryParam || genericLookParam,
    };
  }

  // 2. Hash #lookbook, #/lookbook/:id, #lookbook=:id
  const hashClean = rawHash.replace(/^\/+/, '');
  const hashPathMatch = hashClean.match(/^lookbook(?:[-_]2\.?5d)?(?:[=/]([^?&/]+))?/i);
  if (hashPathMatch) {
    const hashTarget = hashPathMatch[1] ? decodeURIComponent(hashPathMatch[1]) : undefined;
    return {
      isLegacyLookbookRoute: true,
      isGalleryDeepLink: false,
      lookIdentifier: hashTarget || lookbookQueryParam || genericLookParam,
    };
  }

  // 3. Query params ?view=lookbook, ?tab=lookbook, or ?lookbook=3 / ?benchmark=3
  if (viewParam === 'lookbook' || viewParam === 'lookbook-2.5d' || Boolean(lookbookQueryParam)) {
    return {
      isLegacyLookbookRoute: true,
      isGalleryDeepLink: false,
      lookIdentifier: lookbookQueryParam || genericLookParam,
    };
  }

  // 4. Canonical gallery deep link: ?view=gallery(&look=...)
  if (viewParam === 'gallery' || viewParam === 'inspiration') {
    return {
      isLegacyLookbookRoute: false,
      isGalleryDeepLink: true,
      lookIdentifier: genericLookParam,
    };
  }

  return {
    isLegacyLookbookRoute: false,
    isGalleryDeepLink: false,
  };
}
