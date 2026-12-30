/**
 * StyleBuilder Component — "Sổ Việt Phục – Cuốn sách di sản" (Gợi Ý Nhanh)
 *
 * Interactive 4-step Vietnamese heritage book experience:
 *  - Left page: Live Studio PNG character preview (`LayeredAvatarStage`) over the Huế watercolor spread
 *  - Right page: 4-step book navigation (01 Dịp mặc · 02 Việt phục · 03 Phong cách · 04 Bảng màu),
 *    tactile paper & silk swatch selectors, perspective page-turn transitions, and deterministic
 *    rule-compliant outfit synthesis via `buildRuleCompliantOutfit`.
 *
 * Strictly preserves Studio's active outfit until the user confirms "Tạo bản phối →",
 * and commits the exact previewed outfit to Studio with zero re-randomization.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Info,
  Users,
} from 'lucide-react';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { LayeredAvatarStage } from '../avatar/LayeredAvatarStage';
import { OutfitRenderer } from '../avatar/OutfitRenderer';
import { generateOutfitAdvice } from '../../services/geminiService';
import {
  buildRuleCompliantOutfit,
  computeCulturalCompositionRatio,
  isItemGenderCompatible,
} from '../../shared/stylingRuleEngine';
import {
  FashionItem,
  GarmentType,
  Gender,
  OccasionType,
  Outfit,
  StyleVibe,
} from '../../types';
import { GarmentChoice } from './SelectionSummaryDock';
import './so-viet-phuc.css';

export interface StyleBuilderProps {
  onComplete?: (outfit: Outfit) => void;
}

interface PaletteChoice {
  id: string;
  name: string;
  shortName: string;
  colorHex: string;
  badge: string;
  description: string;
  swatchSrc: string;
}

const TET_COLOR_PALETTES: PaletteChoice[] = [
  {
    id: 'red_vermilion',
    name: 'Đỏ Son May Mắn',
    shortName: 'Đỏ Son',
    colorHex: '#C53030',
    badge: 'Vượng Khí & Chiêu Tài',
    description:
      'Sắc đỏ chu sa rực rỡ tượng trưng cho vận đỏ, khởi sinh may mắn ngày đầu năm mới.',
    swatchSrc: '/so-viet-phuc/do-son.webp',
  },
  {
    id: 'pink_peach',
    name: 'Hồng Phấn Đào Phai',
    shortName: 'Hồng Phấn',
    colorHex: '#E29578',
    badge: 'Duyên Dáng & Tươi Trẻ',
    description:
      'Sắc hoa đào xứ Bắc e ấp trong sương sớm, mang năng lượng ngọt ngào và tươi mới.',
    swatchSrc: '/so-viet-phuc/hong-phan.webp',
  },
  {
    id: 'green_young',
    name: 'Xanh Cốm Non',
    shortName: 'Xanh Cốm',
    colorHex: '#83C5BE',
    badge: 'Sinh Sôi & Hy Vọng',
    description:
      'Màu chồi non lộc biếc và dòng sông mùa xuân phương Nam, thanh mát đầy sức sống.',
    swatchSrc: '/so-viet-phuc/xanh-com.webp',
  },
  {
    id: 'blue_indigo',
    name: 'Chàm Cổ Truyền',
    shortName: 'Chàm',
    colorHex: '#2B4162',
    badge: 'Đoan Chính & Tri Thức',
    description:
      'Sắc lam chàm hoàng gia triều Nguyễn, thể hiện cốt cách đĩnh đạc, tri thức và chiều sâu văn hóa.',
    swatchSrc: '/so-viet-phuc/cham.webp',
  },
  {
    id: 'cream_linen',
    name: 'Trắng Ngà Nhã Nhặn',
    shortName: 'Trắng Ngà',
    colorHex: '#E9D8A6',
    badge: 'Mộc Mạc & Thuần Khiết',
    description:
      'Màu sợi tơ tằm thô và vải đũi mộc tự nhiên, thanh tao, trang nhã và hướng đến sống xanh.',
    swatchSrc: '/so-viet-phuc/trang-nga.webp',
  },
];

const PALETTE_BY_ID: Record<string, PaletteChoice> = Object.fromEntries(
  TET_COLOR_PALETTES.map((p) => [p.id, p])
);

const PALETTE_BY_HEX: Record<string, PaletteChoice> = Object.fromEntries(
  TET_COLOR_PALETTES.map((p) => [p.colorHex.toLowerCase(), p])
);

const OCCASION_OPTIONS: Array<{
  id: OccasionType;
  title: string;
  summaryLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'chup_anh_tet',
    title: 'Chụp ảnh Tết',
    summaryLabel: 'Chụp ảnh Tết',
    desc: 'Phố ông đồ, chợ hoa xuân & studio concept Tết rực rỡ.',
    icon: Camera,
  },
  {
    id: 'du_xuan',
    title: 'Du xuân dạo phố',
    summaryLabel: 'Du xuân dạo phố',
    desc: 'Cà phê hội bạn, dạo phố cổ với phom dáng thoáng nhẹ.',
    icon: Compass,
  },
  {
    id: 'le_chua',
    title: 'Đi lễ đền chùa',
    summaryLabel: 'Đi lễ đền chùa',
    desc: 'Dâng hương đầu năm, trang nghiêm, kín cổ và kín gối.',
    icon: Flame,
  },
  {
    id: 'gap_ban_be',
    title: 'Gặp gỡ bạn bè',
    summaryLabel: 'Gặp gỡ bạn bè',
    desc: 'Họp lớp, gặp mặt tân niên, thoải mái phối phá cách.',
    icon: Users,
  },
];

const STYLE_OPTIONS: Array<{
  id: StyleVibe;
  name: string;
  summaryLabel: string;
  desc: string;
}> = [
  {
    id: 'vintage',
    name: 'Hoài cổ đoan trang',
    summaryLabel: 'Hoài cổ đoan trang',
    desc: 'Khăn vấn nhung, guốc mộc, quạt nan sen thanh tao.',
  },
  {
    id: 'feminine',
    name: 'Nữ tính dịu dàng',
    summaryLabel: 'Nữ tính dịu dàng',
    desc: 'Nón lá bài thơ, sắc xuân nhẹ nhàng duyên dáng.',
  },
  {
    id: 'minimal',
    name: 'Tối giản tinh tế',
    summaryLabel: 'Tối giản tinh tế',
    desc: 'Phom gọn gàng, giày loafer, tôn chất liệu tơ đũi.',
  },
  {
    id: 'streetwear',
    name: 'Streetwear phố',
    summaryLabel: 'Streetwear phố',
    desc: 'Quần jeans suông, sneaker, túi canvas năng động.',
  },
  {
    id: 'y2k',
    name: 'Cyber Y2K',
    summaryLabel: 'Cyber Y2K',
    desc: 'Kính mắt kim loại, phụ kiện nổi bật cá tính.',
  },
];

const STEP_TABS = [
  { step: 1, label: '01 Dịp mặc' },
  { step: 2, label: '02 Việt phục' },
  { step: 3, label: '03 Phong cách' },
  { step: 4, label: '04 Bảng màu' },
] as const;

function resolveTargetGarmentType(
  selectedGarment: GarmentChoice,
  selectedOccasion: OccasionType,
  selectedStyle: StyleVibe
): GarmentType {
  if (selectedGarment === 'auto') {
    if (selectedOccasion === 'le_chua') return 'ngu_than';
    if (selectedOccasion === 'gap_ban_be' || selectedStyle === 'streetwear') return 'ba_ba';
    return 'ao_dai';
  }
  return selectedGarment;
}

function formatGarmentCaptionName(garmentType: GarmentType | undefined, fallbackName?: string): string {
  switch (garmentType) {
    case 'ao_dai':
      return 'Áo Dài';
    case 'ngu_than':
      return 'Áo Ngũ Thân';
    case 'ba_ba':
      return 'Áo Bà Ba';
    case 'nhat_binh':
      return 'Áo Nhật Bình';
    case 'giao_linh':
      return 'Áo Giao Lĩnh';
    case 'tu_than':
      return 'Áo Tứ Thân';
    case 'vien_linh':
      return 'Áo Viên Lĩnh';
    default:
      return fallbackName || 'Việt Phục';
  }
}

export const StyleBuilder: React.FC<StyleBuilderProps> = ({ onComplete }) => {
  const { mannequinGender, setMannequinGender, setOutfit, setViewMode } = useOutfitStore();
  const {
    garments,
    bottoms,
    footwear: catalogFootwear,
    accessories: catalogAccessories,
    culturalRules,
    occasionsMeta,
    stylesMeta,
  } = useCatalogStore();

  const { builderStep, setBuilderStep } = useAppNavigation();
  const currentStep = Math.min(4, Math.max(1, builderStep || 1));

  // Local non-destructive selections (never overwrite Studio outfit until confirmed)
  const [selectedGender, setSelectedGender] = useState<'nam' | 'nu'>(
    mannequinGender === 'nam' ? 'nam' : 'nu'
  );
  const [selectedOccasion, setSelectedOccasion] = useState<OccasionType>('chup_anh_tet');
  const [selectedGarment, setSelectedGarment] = useState<GarmentChoice>('ao_dai');
  const [selectedStyle, setSelectedStyle] = useState<StyleVibe>('vintage');
  const [selectedColor, setSelectedColor] = useState<string>('#C53030');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [showColorMeaning, setShowColorMeaning] = useState<boolean>(false);
  const [mobilePreviewCollapsed, setMobilePreviewCollapsed] = useState<boolean>(false);

  // Track highest visited step & page-flip direction for natural right-page animation
  const [maxVisitedStep, setMaxVisitedStep] = useState<number>(currentStep);
  const prevStepRef = useRef<number>(currentStep);
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | null>(null);

  useEffect(() => {
    setSelectedGender(mannequinGender === 'nam' ? 'nam' : 'nu');
  }, [mannequinGender]);

  useEffect(() => {
    if (currentStep !== prevStepRef.current) {
      setTurnDir(currentStep > prevStepRef.current ? 'next' : 'prev');
      prevStepRef.current = currentStep;
    }
    setMaxVisitedStep((prev) => Math.max(prev, currentStep));
    if (currentStep !== 4) {
      setShowColorMeaning(false);
    }
  }, [currentStep]);

  const catalogSubset = useMemo(
    () => ({
      garments,
      bottoms,
      footwear: catalogFootwear,
      accessories: catalogAccessories,
    }),
    [garments, bottoms, catalogFootwear, catalogAccessories]
  );

  const resolvedTargetGarmentType = useMemo(
    () => resolveTargetGarmentType(selectedGarment, selectedOccasion, selectedStyle),
    [selectedGarment, selectedOccasion, selectedStyle]
  );

  // Deterministic live preview powered by shared stylingRuleEngine (ZERO API calls)
  const previewBuilt = useMemo(() => {
    if (garments.length === 0) return null;
    return buildRuleCompliantOutfit({
      occasion: selectedOccasion,
      style: selectedStyle,
      gender: selectedGender as Gender,
      garmentType: resolvedTargetGarmentType,
      preferredColorHex: selectedColor,
      catalog: catalogSubset,
      extraRules: culturalRules,
    });
  }, [
    garments.length,
    selectedOccasion,
    selectedStyle,
    selectedGender,
    resolvedTargetGarmentType,
    selectedColor,
    catalogSubset,
    culturalRules,
  ]);

  const previewOutfit = useMemo<Partial<Outfit>>(() => {
    if (!previewBuilt) return {};
    return {
      gender: selectedGender,
      garment: previewBuilt.garment,
      bottom: previewBuilt.bottom,
      footwear: previewBuilt.footwear,
      headwear: previewBuilt.headwear,
      accessories: previewBuilt.accessories,
      colorHex: selectedColor || previewBuilt.garment.colorHex,
      occasion: selectedOccasion,
      style: selectedStyle,
    };
  }, [previewBuilt, selectedGender, selectedColor, selectedOccasion, selectedStyle]);

  // Step 2: Gender-matched catalog garments so thumbnails ALWAYS show the right gender PNG
  const garmentOptions = useMemo(() => {
    const findGenderGarment = (type: GarmentType): FashionItem | undefined => {
      const compatible = garments.filter(
        (g) => g.garmentType === type && isItemGenderCompatible(g, selectedGender)
      );
      return compatible.find((g) => g.eraOrigin === 'traditional') || compatible[0];
    };

    const autoType = resolveTargetGarmentType('auto', selectedOccasion, selectedStyle);
    const autoName = formatGarmentCaptionName(autoType);

    return [
      {
        id: 'ao_dai' as GarmentChoice,
        name: selectedGender === 'nam' ? 'Áo Dài Nam' : 'Áo Dài Truyền Thống',
        sub: 'Thanh lịch · Biểu tượng',
        garmentItem: findGenderGarment('ao_dai'),
      },
      {
        id: 'ngu_than' as GarmentChoice,
        name: 'Áo Ngũ Thân',
        sub: 'Đoan chính · Cổ truyền',
        garmentItem: findGenderGarment('ngu_than'),
      },
      {
        id: 'ba_ba' as GarmentChoice,
        name: 'Áo Bà Ba Nam Bộ',
        sub: 'Phóng khoáng · Mộc mạc',
        garmentItem: findGenderGarment('ba_ba'),
      },
      {
        id: 'auto' as GarmentChoice,
        name: 'Gợi ý tự động',
        sub: `Đề xuất: ${autoName}`,
        garmentItem: undefined,
        isAuto: true,
      },
    ];
  }, [garments, selectedGender, selectedOccasion, selectedStyle]);

  // Step 3: Mini lookbook previews rendered with the real Studio PNG layered character
  const styleMiniPreviews = useMemo<Record<StyleVibe, Partial<Outfit>>>(() => {
    if (currentStep !== 3 || garments.length === 0) {
      return {} as Record<StyleVibe, Partial<Outfit>>;
    }
    const map = {} as Record<StyleVibe, Partial<Outfit>>;
    for (const opt of STYLE_OPTIONS) {
      const built = buildRuleCompliantOutfit({
        occasion: selectedOccasion,
        style: opt.id,
        gender: selectedGender as Gender,
        garmentType: resolveTargetGarmentType(selectedGarment, selectedOccasion, opt.id),
        preferredColorHex: selectedColor,
        catalog: catalogSubset,
        extraRules: culturalRules,
      });
      map[opt.id] = {
        gender: selectedGender,
        garment: built.garment,
        bottom: built.bottom,
        footwear: built.footwear,
        headwear: built.headwear,
        accessories: built.accessories,
        colorHex: selectedColor || built.garment.colorHex,
        occasion: selectedOccasion,
        style: opt.id,
      };
    }
    return map;
  }, [
    currentStep,
    garments.length,
    selectedOccasion,
    selectedGender,
    selectedGarment,
    selectedColor,
    catalogSubset,
    culturalRules,
  ]);

  // Active color & caption strings
  const activePalette = useMemo(
    () => PALETTE_BY_HEX[selectedColor.toLowerCase()] || PALETTE_BY_ID.red_vermilion,
    [selectedColor]
  );

  const activeGarmentCaption = formatGarmentCaptionName(
    previewBuilt?.garment.garmentType || resolvedTargetGarmentType,
    previewBuilt?.garment.name
  );

  const occasionSummary =
    OCCASION_OPTIONS.find((o) => o.id === selectedOccasion)?.summaryLabel ||
    occasionsMeta[selectedOccasion]?.label ||
    'Chụp ảnh Tết';

  const styleSummary =
    STYLE_OPTIONS.find((s) => s.id === selectedStyle)?.summaryLabel ||
    stylesMeta[selectedStyle]?.label ||
    'Hoài cổ đoan trang';

  const handleStepSelect = (targetStep: number) => {
    if (targetStep === currentStep || isGenerating) return;
    setBuilderStep(targetStep);
  };

  const handleBack = () => {
    if (currentStep > 1 && !isGenerating) {
      setBuilderStep(currentStep - 1);
    }
  };

  const handleNext = () => {
    if (currentStep < 4) {
      setBuilderStep(currentStep + 1);
    } else {
      handleGenerateRecommendation();
    }
  };

  /**
   * Commits the EXACT previewed outfit to Studio Phối Đồ without re-randomizing.
   */
  const handleGenerateRecommendation = async () => {
    if (!previewBuilt || isGenerating) return;
    setIsGenerating(true);

    try {
      const built = previewBuilt;
      const resolvedGarmentType = built.garment.garmentType || resolvedTargetGarmentType;
      const styleNameVi = stylesMeta[selectedStyle]?.label || styleSummary;
      const occasionNameVi = occasionsMeta[selectedOccasion]?.label || occasionSummary;
      const garmentNameShort =
        resolvedGarmentType === 'ao_dai'
          ? 'Áo Dài'
          : resolvedGarmentType === 'ngu_than'
          ? 'Ngũ Thân'
          : resolvedGarmentType === 'ba_ba'
          ? 'Áo Bà Ba'
          : built.garment.name;

      let outfitName = `${garmentNameShort} ${styleNameVi} • ${occasionNameVi}`;

      // Keep existing Gemini title enrichment on final confirmation only
      try {
        const advice = await generateOutfitAdvice(
          selectedOccasion,
          selectedStyle,
          resolvedGarmentType,
          outfitName,
          selectedGender
        );
        if (advice && advice.stylingTitle) {
          outfitName = advice.stylingTitle;
        }
      } catch (err) {
        console.warn('Gemini advice enrichment fallback:', err);
      }

      const generatedOutfit: Outfit = {
        id: `wizard_${Date.now()}`,
        name: outfitName,
        gender: selectedGender,
        garment: built.garment,
        bottom: built.bottom,
        footwear: built.footwear,
        headwear: built.headwear,
        accessories: built.accessories,
        colorHex: selectedColor || built.garment.colorHex,
        occasion: selectedOccasion,
        style: selectedStyle,
        culturalBalance: computeCulturalCompositionRatio({
          garment: built.garment,
          bottom: built.bottom,
          footwear: built.footwear,
          headwear: built.headwear,
          accessories: built.accessories,
        }),
        tags: ['Gemini Stylist AI', garmentNameShort, styleNameVi, occasionNameVi, 'Tết 2026'],
        createdAt: new Date().toISOString(),
      };

      setMannequinGender(selectedGender);
      setOutfit(generatedOutfit);
      setViewMode('studio');

      if (onComplete) {
        onComplete(generatedOutfit);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const pageTurnClass =
    turnDir === 'next' ? 'page-turn-next' : turnDir === 'prev' ? 'page-turn-prev' : '';

  return (
    <section className="svp" aria-label="Sổ Việt Phục – Gợi Ý Nhanh" data-testid="so-viet-phuc-book">
      <div className="book">
        {/* ================= LEFT PAGE: LIVE STUDIO PNG CHARACTER ================= */}
        <section
          className={`left${mobilePreviewCollapsed ? ' is-collapsed' : ''}`}
          aria-label="Xem trước Việt phục"
        >
          <button
            type="button"
            className="mobile-collapse-btn"
            onClick={() => setMobilePreviewCollapsed((v) => !v)}
            aria-expanded={!mobilePreviewCollapsed}
          >
            <span>{mobilePreviewCollapsed ? 'Hiện người mẫu' : 'Thu gọn'}</span>
            {mobilePreviewCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="stage" id="svp-avatar-stage">
            <div className="stage-avatar">
              <LayeredAvatarStage
                outfit={previewOutfit}
                gender={selectedGender}
                showGroundShadow={true}
                loading="eager"
                className="w-full h-full"
              />
            </div>
          </div>

          <p className="caption" aria-live="polite" data-testid="svp-caption">
            {activeGarmentCaption} · {activePalette.shortName}
          </p>
        </section>

        {/* ================= RIGHT PAGE: 4-STEP INTERACTIVE BOOK ================= */}
        <section className="right" aria-label="Các bước chọn Việt phục">
          {/* 4-Step Heritage Book Tabs */}
          <nav className="steps" aria-label="Tiến trình bốn bước">
            {STEP_TABS.map((tab) => {
              const isCurrent = currentStep === tab.step;
              const canJump = tab.step <= Math.max(maxVisitedStep, currentStep) || tab.step <= 4;
              return (
                <button
                  key={tab.step}
                  type="button"
                  className="step-tab"
                  aria-current={isCurrent ? 'step' : undefined}
                  disabled={!canJump || isGenerating}
                  onClick={() => handleStepSelect(tab.step)}
                  data-testid={`svp-step-${tab.step}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Animated Right Page Content (Never flips text backwards, left character stays steady) */}
          <div key={currentStep} className={`page-turn-wrap ${pageTurnClass}`}>
            {/* ================= STEP 1: DỊP MẶC ================= */}
            {currentStep === 1 && (
              <>
                <div className="page-heading">
                  <h2>Hôm nay bạn mặc gì?</h2>
                  <div className="summary-row">
                    <p className="summary">
                      Chọn một dịp để bắt đầu hành trình phối Việt phục.
                    </p>
                    <div className="gender-switch" role="group" aria-label="Chọn người mẫu">
                      <button
                        type="button"
                        className="gender-btn"
                        aria-pressed={selectedGender === 'nu'}
                        onClick={() => setSelectedGender('nu')}
                      >
                        Nữ
                      </button>
                      <button
                        type="button"
                        className="gender-btn"
                        aria-pressed={selectedGender === 'nam'}
                        onClick={() => setSelectedGender('nam')}
                      >
                        Nam
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className="choice-grid choice-grid-2x2 choice-grid-occasions"
                  role="group"
                  aria-label="Chọn dịp mặc"
                >
                  {OCCASION_OPTIONS.map((item) => {
                    const Icon = item.icon;
                    const isSelected = selectedOccasion === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="paper-card occasion-card"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedOccasion(item.id)}
                        data-testid={`svp-occasion-${item.id}`}
                      >
                        {isSelected && (
                          <span className="sample-check" aria-hidden="true">
                            ✓
                          </span>
                        )}
                        <div className="occasion-icon-seal" aria-hidden="true">
                          <Icon className="w-[52%] h-[52%] stroke-[1.75]" />
                        </div>
                        <div>
                          <p className="card-title">{item.title}</p>
                          <p className="card-desc">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ================= STEP 2: VIỆT PHỤC ================= */}
            {currentStep === 2 && (
              <>
                <div className="page-heading">
                  <h2>Chọn dáng Việt phục</h2>
                  <div className="summary-row">
                    <p className="summary">Mỗi dáng áo mang một câu chuyện riêng.</p>
                    <div className="gender-switch" role="group" aria-label="Chọn giới tính trang phục">
                      <button
                        type="button"
                        className="gender-btn"
                        aria-pressed={selectedGender === 'nu'}
                        onClick={() => setSelectedGender('nu')}
                      >
                        Nữ
                      </button>
                      <button
                        type="button"
                        className="gender-btn"
                        aria-pressed={selectedGender === 'nam'}
                        onClick={() => setSelectedGender('nam')}
                      >
                        Nam
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className="choice-grid choice-grid-2x2"
                  role="group"
                  aria-label="Chọn dáng Việt phục"
                >
                  {garmentOptions.map((item) => {
                    const isSelected = selectedGarment === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="paper-card garment-card"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedGarment(item.id)}
                        data-testid={`svp-garment-${item.id}`}
                      >
                        {isSelected && (
                          <span className="sample-check" aria-hidden="true">
                            ✓
                          </span>
                        )}

                        <div className="garment-thumb">
                          {item.isAuto ? (
                            <div className="garment-thumb-auto">
                              <img
                                src="/so-viet-phuc/sen.png"
                                alt=""
                                aria-hidden="true"
                                draggable={false}
                              />
                            </div>
                          ) : item.garmentItem ? (
                            <OutfitRenderer
                              item={item.garmentItem}
                              gender={selectedGender}
                              mode="item"
                              preferStudioCharacterAsset={true}
                              className="w-full h-full"
                            />
                          ) : null}
                        </div>

                        <div className="garment-meta">
                          <p className="card-title">{item.name}</p>
                          <p className="garment-sub">{item.sub}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ================= STEP 3: PHONG CÁCH ================= */}
            {currentStep === 3 && (
              <>
                <div className="page-heading">
                  <h2>Chọn nét riêng của bạn</h2>
                  <p className="summary">Khám phá cách bạn muốn thể hiện Việt phục.</p>
                </div>

                <div
                  className="choice-grid choice-grid-2x3 choice-grid-styles"
                  role="group"
                  aria-label="Chọn phong cách"
                >
                  {STYLE_OPTIONS.map((item) => {
                    const isSelected = selectedStyle === item.id;
                    const miniOutfit = styleMiniPreviews[item.id];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="paper-card style-card"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedStyle(item.id)}
                        data-testid={`svp-style-${item.id}`}
                      >
                        {isSelected && (
                          <span className="sample-check" aria-hidden="true">
                            ✓
                          </span>
                        )}

                        <div className="style-portrait" aria-hidden="true">
                          {miniOutfit && (
                            <LayeredAvatarStage
                              outfit={miniOutfit}
                              gender={selectedGender}
                              loading="lazy"
                              showGroundShadow={false}
                              className="w-full h-full"
                            />
                          )}
                        </div>

                        <div className="style-text">
                          <p className="card-title">{item.name}</p>
                          <p className="card-desc">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}

                  {/* 6th decorative heritage lotus slot balancing the 2x3 grid */}
                  <div className="lotus-cell" aria-hidden="true">
                    <img
                      src="/so-viet-phuc/sen.png"
                      alt=""
                      className="lotus"
                      draggable={false}
                    />
                  </div>
                </div>
              </>
            )}

            {/* ================= STEP 4: BẢNG MÀU (EXACT DEMO 2x3 SILK SWATCHES) ================= */}
            {currentStep === 4 && (
              <>
                <div className="page-heading">
                  <h2 className="svp-h2-hero">Chọn sắc lụa</h2>
                  <div className="summary-row">
                    <p className="summary" data-testid="svp-step4-summary">
                      {occasionSummary}　·　{activeGarmentCaption}　·　{styleSummary}
                    </p>
                    <button
                      type="button"
                      className="meaning-toggle"
                      aria-expanded={showColorMeaning}
                      aria-label="Xem ý nghĩa sắc lụa đang chọn"
                      onClick={() => setShowColorMeaning((v) => !v)}
                      title="Xem ý nghĩa sắc lụa đang chọn"
                    >
                      <Info className="w-[62%] h-[62%] shrink-0" />
                    </button>
                  </div>
                </div>

                {showColorMeaning && (
                  <div className="meaning-popover" role="note" data-testid="svp-color-meaning">
                    <strong>
                      {activePalette.name} ({activePalette.badge}):
                    </strong>{' '}
                    {activePalette.description}
                  </div>
                )}

                <div className="samples" role="group" aria-label="Chọn bảng màu sắc lụa">
                  {TET_COLOR_PALETTES.map((palette) => {
                    const isSelected =
                      selectedColor.toLowerCase() === palette.colorHex.toLowerCase();
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        className="sample"
                        aria-pressed={isSelected}
                        title={`${palette.name} — ${palette.badge}: ${palette.description}`}
                        onClick={() => setSelectedColor(palette.colorHex)}
                        data-testid={`svp-color-${palette.id}`}
                      >
                        <div className="sample-swatch-frame">
                          <img
                            src={palette.swatchSrc}
                            alt={palette.name}
                            draggable={false}
                          />
                        </div>
                        {isSelected && (
                          <span className="sample-check" aria-hidden="true">
                            ✓
                          </span>
                        )}
                        <span className="sample-label">{palette.name}</span>
                      </button>
                    );
                  })}

                  {/* Row 3, Col 2: Golden lotus ornament matching demo.png */}
                  <div className="lotus-cell" aria-hidden="true">
                    <img
                      src="/so-viet-phuc/sen.png"
                      alt=""
                      className="lotus"
                      draggable={false}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ================= FOOTER NAVIGATION ACTIONS ================= */}
          <div className="actions">
            <button
              type="button"
              onClick={handleBack}
              disabled={currentStep <= 1 || isGenerating}
              data-testid="svp-btn-back"
            >
              <span>←</span>
              <span>Quay lại</span>
            </button>

            {currentStep < 4 ? (
              <button
                type="button"
                className="primary"
                onClick={handleNext}
                disabled={isGenerating}
                data-testid="svp-btn-next"
              >
                <span>Tiếp tục</span>
                <span>→</span>
              </button>
            ) : (
              <button
                type="button"
                className="primary primary-final"
                onClick={handleGenerateRecommendation}
                disabled={isGenerating || !previewBuilt}
                data-testid="svp-btn-generate"
              >
                <span>{isGenerating ? 'Đang tạo bản phối...' : 'Tạo bản phối'}</span>
                {!isGenerating && <span>→</span>}
              </button>
            )}
          </div>
        </section>
      </div>
    </section>
  );
};
