/**
 * ContextScannerModal Component - AI Context Scanner
 * Vietnamese Scholar's Study Aesthetic ("Thư phòng Việt Nam")
 * - Ivory traditional paper, deep jade brocade frame, antique brass corners, crimson silk bookmark ribbon,
 *   ink-wash landscape backdrop & golden lotus watermark.
 * - Reuses the exact Studio `<LayeredAvatarStage />` PNG renderer with 100% preview-to-Studio parity.
 * - Preserves 100% of existing Hybrid AI / Gemini / Vietnamese NLU / constraint / stale-state / race-guard logic.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Info,
  Mic,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { analyzeContextAndPrompt } from '../../services/geminiService';
import { StudioGender } from '../../data/studioLayerRegistry';
import {
  buildRuleCompliantOutfit,
  computeCulturalCompositionRatio,
} from '../../shared/stylingRuleEngine';
import {
  OCCASION_LABELS_VI_MAP,
  STYLE_LABELS_VI_MAP,
  getVietnameseColorName,
} from '../../shared/vietnameseNlu';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import {
  AiResponseSource,
  ContextAnalysisResult,
  FashionItem,
  Gender,
  OccasionType,
  Outfit,
  StyleVibe,
} from '../../types';
import { LayeredAvatarStage } from '../avatar/LayeredAvatarStage';
import { ModalPortal } from '../common/ModalPortal';

interface ContextScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyRecommendation?: (analysis: ContextAnalysisResult, gender: Gender) => void;
}

interface QuickPromptChip {
  shortLabel: string;
  fullPrompt: string;
  icon: 'temple' | 'street' | 'aodai' | 'nguthan';
}

const QUICK_PROMPTS: QuickPromptChip[] = [
  {
    shortLabel: 'Đi lễ chùa',
    fullPrompt: 'Đi lễ chùa đầu năm cầu bình an, kín đáo trang nhã',
    icon: 'temple',
  },
  {
    shortLabel: 'Dạo phố Y2K',
    fullPrompt: 'Dạo phố Y2K năng động, đi bộ nhiều, không đi guốc gỗ',
    icon: 'street',
  },
  {
    shortLabel: 'Áo dài đỏ + jeans',
    fullPrompt: 'Áo dài đỏ phối quần jeans đi chơi Tết, không đeo kính, không mặc áo bà ba',
    icon: 'aodai',
  },
  {
    shortLabel: 'Ngũ thân xanh chàm',
    fullPrompt: 'Nam mặc Áo Ngũ Thân màu xanh chàm, không phụ kiện',
    icon: 'nguthan',
  },
];

// ================= BESPOKE FINE-LINE HERITAGE SVG ICONS =================

const CornerTrienOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className={`w-5 h-5 sm:w-6 sm:h-6 pointer-events-none select-none text-[#B39052] dark:text-[#C4A366]/75 ${className}`}
  >
    <path
      d="M2 26V2H26M2 10H10V2M10 10H18V18H10V14H14"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  </svg>
);

const BrassPhotoCorner: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => {
  const posMap = {
    tl: '-top-[3px] -left-[3px]',
    tr: '-top-[3px] -right-[3px] rotate-90',
    br: '-bottom-[3px] -right-[3px] rotate-180',
    bl: '-bottom-[3px] -left-[3px] -rotate-90',
  };
  return (
    <svg
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute z-20 w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_1px_2px_rgba(40,24,10,0.45)] ${posMap[position]}`}
    >
      <defs>
        <linearGradient id={`brassCorner_${position}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C987" />
          <stop offset="50%" stopColor="#C19A4E" />
          <stop offset="100%" stopColor="#8E692A" />
        </linearGradient>
      </defs>
      <path d="M1 1 H25 L1 25 Z" fill={`url(#brassCorner_${position})`} stroke="#7B5921" strokeWidth="1" />
      <path d="M4 4 H17 L4 17 Z" fill="none" stroke="#F7E4B4" strokeWidth="0.85" strokeOpacity="0.7" />
    </svg>
  );
};

const ViewfinderIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <path
      d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

const TempleRoofIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M5 12.5C8.5 11.2 11.6 9.3 14 6.5C16.4 9.3 19.5 11.2 23 12.5M3.5 16.5C7.6 15.6 11.1 14 14 11.5C16.9 14 20.4 15.6 24.5 16.5M7 16.5V22.5M11.5 16.5V22.5M16.5 16.5V22.5M21 16.5V22.5M4.5 22.5H23.5M14 4.2V6.5"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const HeritageRobeIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M11 6.5H17L19 9L23 11.5L21 15.5L18.5 14V23H9.5V14L7 15.5L5 11.5L9 9L11 6.5Z"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.5 6.5C12.3 8.2 15.7 8.2 16.5 6.5M16.5 9.5L18 14.5"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

const LotusOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
    <path
      d="M14 6.5C16.5 9.8 17.2 13.5 14 18.5C10.8 13.5 11.5 9.8 14 6.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M14 18.5C17.5 17 20.4 13.8 21.5 10C18.5 10.6 16.3 12.2 15.2 14.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 18.5C10.5 17 7.6 13.8 6.5 10C9.5 10.6 11.7 12.2 12.8 14.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 19C18.6 19 22 17.5 24 14.8C22 19.2 18.2 21.5 14 21.5C9.8 21.5 6 19.2 4 14.8C6 17.5 9.4 19 14 19Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const WalkOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    <circle cx="13" cy="5" r="2" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M9.5 11.5L12 9L14.8 11.5L17.5 12.5M12 9L11 15L8.5 20M12.8 14.2L15.5 20"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ================= HONEST SOURCE LABEL MAPPER =================

function getHonestSourceMeta(source?: AiResponseSource): {
  label: string;
  colorClass: string;
  isAi: boolean;
} {
  switch (source) {
    case 'gemini_api':
      return {
        label: 'Đã phân tích bằng AI',
        colorClass: 'text-[#154A37] dark:text-[#6EE7B7]',
        isAi: true,
      };
    case 'rule_engine':
    case 'local_context':
      return {
        label: 'Gợi ý từ mô tả',
        colorClass: 'text-[#6A4A1C] dark:text-[#E7C684]',
        isAi: false,
      };
    case 'knowledge_base':
    case 'curated_fallback':
    case 'cached_response':
      return {
        label: 'Gợi ý từ dữ liệu Việt phục',
        colorClass: 'text-[#734A1B] dark:text-[#E7C684]',
        isAi: false,
      };
    case 'unavailable':
      return {
        label: 'Cần bổ sung thông tin',
        colorClass: 'text-[#8E241E] dark:text-[#F29C96]',
        isAi: false,
      };
    default:
      return {
        label: 'Gợi ý từ mô tả',
        colorClass: 'text-[#6A4A1C] dark:text-[#E7C684]',
        isAi: false,
      };
  }
}

function formatVibeVi(vibe?: string): string {
  if (!vibe) return STYLE_LABELS_VI_MAP.vintage;
  const key = vibe.toLowerCase() as StyleVibe;
  return STYLE_LABELS_VI_MAP[key] || vibe;
}

export const ContextScannerModal: React.FC<ContextScannerModalProps> = ({
  isOpen,
  onClose,
  onApplyRecommendation,
}) => {
  const { currentOutfit, setOutfit, setViewMode } = useOutfitStore();
  const {
    garments,
    bottoms,
    footwear: catalogFootwear,
    accessories: catalogAccessories,
    culturalRules,
    occasionsMeta,
    stylesMeta,
  } = useCatalogStore();

  const [prompt, setPrompt] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [gender, setGender] = useState<Gender>(currentOutfit.gender === 'nam' ? 'nam' : 'nu');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<ContextAnalysisResult | null>(null);
  const [lastScannedSignature, setLastScannedSignature] = useState<string | null>(null);
  const [excludeSignatures, setExcludeSignatures] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsSectionRef = useRef<HTMLDivElement>(null);
  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<any>(null);

  // Sync default gender with Studio when modal opens; abort pending requests when closing
  useEffect(() => {
    if (isOpen) {
      setGender(currentOutfit.gender === 'nam' ? 'nam' : 'nu');
    } else {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      requestSeqRef.current += 1;
      setIsScanning(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
        setIsListening(false);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Deterministic input signature for stale-state invalidation
  const currentInputSignature = useMemo(() => {
    const imgSig = imageBase64
      ? `${imageBase64.length}:${imageBase64.slice(0, 32)}:${imageBase64.slice(-24)}`
      : 'no_image';
    return `${prompt.trim()}|${imgSig}|${gender}`;
  }, [prompt, imageBase64, gender]);

  useEffect(() => {
    setExcludeSignatures([]);
  }, [currentInputSignature]);

  const isResultStale = Boolean(
    analysisResult && lastScannedSignature !== null && currentInputSignature !== lastScannedSignature
  );

  // Build exact Studio-compatible Outfit object from `analysisResult.resolvedOutfit`
  // Used identically for BOTH `<LayeredAvatarStage />` preview AND `handleApplyToStudio()`
  const resolvedStudioBundle = useMemo<{
    outfit: Outfit;
    gender: StudioGender;
    colorName: string;
  } | null>(() => {
    if (!analysisResult || analysisResult.imageAnalysisStatus === 'unavailable_image_only') {
      return null;
    }

    const resolved = analysisResult.resolvedOutfit;
    const finalGender: StudioGender =
      resolved?.gender ||
      (gender === 'nam' ? 'nam' : gender === 'nu' ? 'nu' : currentOutfit.gender === 'nam' ? 'nam' : 'nu');
    const finalOccasion: OccasionType = resolved?.occasion || analysisResult.occasion || 'du_xuan';
    const finalStyle: StyleVibe =
      resolved?.style ||
      ((['vintage', 'minimal', 'feminine', 'streetwear', 'y2k'].includes(
        (analysisResult.recommendedVibe || '').toLowerCase()
      )
        ? (analysisResult.recommendedVibe || '').toLowerCase()
        : 'vintage') as StyleVibe);

    let chosenGarment: FashionItem | undefined;
    let chosenBottom: FashionItem | undefined;
    let chosenFootwear: FashionItem | undefined;
    let chosenHeadwear: FashionItem | undefined;
    let chosenAccessories: FashionItem[] = [];
    let chosenColorHex: string | undefined;

    if (resolved) {
      chosenGarment = resolved.garmentId
        ? garments.find((g) => g.id === resolved.garmentId)
        : undefined;
      chosenBottom = resolved.bottomId
        ? bottoms.find((b) => b.id === resolved.bottomId)
        : undefined;
      chosenFootwear = resolved.footwearId
        ? catalogFootwear.find((f) => f.id === resolved.footwearId)
        : undefined;
      chosenHeadwear = resolved.headwearId
        ? catalogAccessories.find((a) => a.id === resolved.headwearId)
        : undefined;
      chosenAccessories = (resolved.accessoryIds || [])
        .map((id) => catalogAccessories.find((a) => a.id === id))
        .filter((item): item is FashionItem => Boolean(item));
      chosenColorHex = resolved.colorHex || chosenGarment?.colorHex;
    }

    if (!chosenGarment) {
      const built = buildRuleCompliantOutfit({
        occasion: finalOccasion,
        style: finalStyle,
        gender: finalGender,
        garmentType: analysisResult.recommendedGarments?.[0],
        catalog: {
          garments,
          bottoms,
          footwear: catalogFootwear,
          accessories: catalogAccessories,
        },
        extraRules: culturalRules,
        currentOutfit,
      });
      chosenGarment = built.garment;
      chosenBottom = built.bottom;
      chosenFootwear = built.footwear;
      chosenHeadwear = built.headwear;
      chosenAccessories = built.accessories;
      chosenColorHex = built.colorHex || built.garment.colorHex;
    }

    const finalColorHex = chosenColorHex || chosenGarment.colorHex || '#9E2A2B';
    const finalColorName = resolved?.colorName || getVietnameseColorName(finalColorHex);

    const outfit: Outfit = {
      id: `ai_scan_${resolved?.signature || chosenGarment.id}`,
      name: `${chosenGarment.name} • ${stylesMeta[finalStyle]?.label || formatVibeVi(finalStyle)}`,
      gender: finalGender,
      garment: chosenGarment,
      bottom: chosenBottom,
      footwear: chosenFootwear,
      headwear: chosenHeadwear,
      accessories: chosenAccessories,
      colorHex: finalColorHex,
      occasion: finalOccasion,
      style: finalStyle,
      culturalBalance: computeCulturalCompositionRatio({
        garment: chosenGarment,
        bottom: chosenBottom,
        footwear: chosenFootwear,
        headwear: chosenHeadwear,
        accessories: chosenAccessories,
      }),
      tags: [
        'AI Context Scanner',
        chosenGarment.name,
        occasionsMeta[finalOccasion]?.label || OCCASION_LABELS_VI_MAP[finalOccasion],
        stylesMeta[finalStyle]?.label || formatVibeVi(finalStyle),
      ],
    };

    return { outfit, gender: finalGender, colorName: finalColorName };
  }, [
    analysisResult,
    gender,
    currentOutfit,
    garments,
    bottoms,
    catalogFootwear,
    catalogAccessories,
    culturalRules,
    occasionsMeta,
    stylesMeta,
  ]);

  // Handle Drag & Drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMessage('Ảnh vượt quá 6MB. Vui lòng chọn ảnh nhẹ hơn để quét nhanh hơn.');
      return;
    }
    setImageName(file.name);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      setImageBase64(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleRemoveImage = () => {
    setImageBase64(null);
    setImageName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Real browser Speech Recognition (never overwrites user prompt with fake text)
  const handleVoiceToggle = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        'Trình duyệt hiện tại chưa hỗ trợ nhập giọng nói tiếng Việt. Bạn hãy gõ mô tả trực tiếp vào ô bên trên.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'vi-VN';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setErrorMessage(null);
        setIsListening(true);
      };
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        }
        setIsListening(false);
      };
      recognition.onerror = () => {
        setIsListening(false);
        setErrorMessage(
          'Không thể thu âm lúc này. Bạn hãy kiểm tra quyền micro hoặc nhập trực tiếp bằng bàn phím.'
        );
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMessage('Không khởi chạy được nhận diện giọng nói. Bạn hãy gõ mô tả trực tiếp.');
    }
  };

  // Core scan runner with race-condition cancellation & mobile auto-scroll to result
  const executeScan = async (nextExcludes: string[]) => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt && !imageBase64) {
      setErrorMessage('Vui lòng tải ảnh không gian hoặc nhập mô tả nhu cầu của bạn.');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const mySeq = ++requestSeqRef.current;
    const scanSignature = currentInputSignature;

    setErrorMessage(null);
    setIsScanning(true);

    try {
      const result = await analyzeContextAndPrompt(trimmedPrompt, imageBase64 || undefined, {
        gender,
        currentOutfit,
        excludeSignatures: nextExcludes,
        signal: controller.signal,
      });

      if (mySeq !== requestSeqRef.current) return;

      setAnalysisResult(result);
      setLastScannedSignature(scanSignature);

      // On mobile single-column layout, scroll the newly generated results cleanly into view
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        window.setTimeout(() => {
          resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || mySeq !== requestSeqRef.current) return;
      setErrorMessage(
        err?.message || 'Không thể phân tích ngữ cảnh lúc này. Bạn hãy thử lại sau giây lát.'
      );
    } finally {
      if (mySeq === requestSeqRef.current) {
        setIsScanning(false);
      }
    }
  };

  const handleScan = () => {
    if (isScanning) return;
    setExcludeSignatures([]);
    void executeScan([]);
  };

  const handleTryAlternative = () => {
    if (!analysisResult?.resolvedOutfit?.signature || isScanning) return;
    const nextExcludes = Array.from(
      new Set([...excludeSignatures, analysisResult.resolvedOutfit.signature])
    );
    setExcludeSignatures(nextExcludes);
    void executeScan(nextExcludes);
  };

  const handleApplyToStudio = () => {
    if (!analysisResult || !resolvedStudioBundle || isResultStale) return;
    if (analysisResult.imageAnalysisStatus === 'unavailable_image_only') return;

    const appliedOutfit: Outfit = {
      ...resolvedStudioBundle.outfit,
      id: `ai_scan_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    setOutfit(appliedOutfit);
    setViewMode('studio');

    if (onApplyRecommendation) {
      onApplyRecommendation(analysisResult, resolvedStudioBundle.gender);
    }

    onClose();
  };

  const sourceMeta = getHonestSourceMeta(analysisResult?.analysisSource);
  const isImageOnlyUnavailable =
    analysisResult?.imageAnalysisStatus === 'unavailable_image_only';
  const resolvedOutfit = analysisResult?.resolvedOutfit || null;

  const renderChipIcon = (icon: QuickPromptChip['icon']) => {
    if (icon === 'temple') return <TempleRoofIcon className="w-3.5 h-3.5 text-[#8A1F18] dark:text-[#E59C8C] shrink-0" />;
    if (icon === 'street') return <WalkOutlineIcon className="w-3.5 h-3.5 text-[#8A1F18] dark:text-[#E59C8C] shrink-0" />;
    if (icon === 'aodai') return <LotusOutlineIcon className="w-3.5 h-3.5 text-[#8A1F18] dark:text-[#E59C8C] shrink-0" />;
    return <HeritageRobeIcon className="w-3.5 h-3.5 text-[#8A1F18] dark:text-[#E59C8C] shrink-0" />;
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Quét bối cảnh - TradAI AI Scanner"
      backdropClassName="bg-[#160F0A]/80 backdrop-blur-[3px] !items-start sm:!items-center !p-2 sm:!p-4 lg:!p-6"
    >
      {/* Subtle Wooden Study Desk Backdrop Layer */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 -z-10 opacity-45 dark:opacity-30 bg-cover bg-center"
        style={{ backgroundImage: "url('/so-viet-phuc/go.webp')" }}
      />

      {/* ================= OUTER JADE BROCADE FRAME (MAX 1200PX) ================= */}
      <div
        className="relative w-full max-w-[1200px] my-auto rounded-[20px] p-[8px] sm:p-[13px] shadow-[0_28px_72px_rgba(8,5,3,0.72)] ring-1 ring-[#C6A769]/35"
        style={{
          backgroundColor: '#173429',
          backgroundImage:
            "linear-gradient(145deg, rgba(16,42,32,0.52), rgba(10,27,20,0.68)), url('/assets/scanner/gam.webp')",
          backgroundSize: 'cover',
        }}
      >
        {/* Top-Left Crimson Vermilion Silk Bookmark Ribbon (hangs over the top brocade border like demo.png) */}
        <div
          aria-hidden="true"
          className="absolute -top-[2px] left-[32px] sm:left-[56px] z-30 w-[46px] sm:w-[56px] h-[88px] sm:h-[110px] flex items-center justify-center pb-3 drop-shadow-[0_7px_12px_rgba(32,10,6,0.52)]"
          style={{
            backgroundColor: '#8B1A16',
            backgroundImage:
              "linear-gradient(180deg, rgba(164,36,26,0.34) 0%, rgba(88,14,11,0.58) 100%), url('/assets/scanner/son.webp')",
            backgroundSize: 'cover',
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 84%, 0 100%)',
          }}
        >
          <div className="pointer-events-none absolute inset-x-[4px] top-0 bottom-[16%] border-x border-[#DFBE7D]/45" />
          <ViewfinderIcon className="w-6 h-6 sm:w-7 sm:h-7 text-[#F4D99B] drop-shadow-xs mt-2" />
        </div>

        {/* ================= INNER TRADITIONAL IVORY PAPER SHEET ================= */}
        <div
          className="relative w-full rounded-[12px] overflow-x-hidden bg-[#F5EEDD] dark:bg-[#1E1814] text-[#2F1E14] dark:text-[#EFE4D2] shadow-[inset_0_0_24px_rgba(72,46,20,0.12)]"
          style={{
            backgroundImage: "url('/assets/scanner/giay.webp')",
            backgroundSize: '520px auto',
            backgroundRepeat: 'repeat',
          }}
        >
          {/* Dark-mode warm lacquer paper veil preserving tactile paper grain */}
          <div
            aria-hidden="true"
            className="hidden dark:block pointer-events-none absolute inset-0 bg-[#1B1511]/90 rounded-[12px]"
          />

          {/* Fine Antique Brass Inner Frame + 4 Vietnamese "Triện" Corners */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[8px] sm:inset-[11px] rounded-[6px] border border-[#B79557]/80 dark:border-[#C29E5E]/40 z-10"
          >
            <CornerTrienOrnament className="absolute -top-[1px] -left-[1px]" />
            <CornerTrienOrnament className="absolute -top-[1px] -right-[1px] rotate-90" />
            <CornerTrienOrnament className="absolute -bottom-[1px] -right-[1px] rotate-180" />
            <CornerTrienOrnament className="absolute -bottom-[1px] -left-[1px] -rotate-90" />
          </div>

          {/* Main Content Wrapper inside Brass Border */}
          <div className="relative z-10 px-5 sm:px-9 lg:px-10 pt-5 sm:pt-6 pb-6 sm:pb-8">
            {/* ================= HEADER ================= */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#B79557]/75 dark:border-[#C29E5E]/35">
              <div className="pl-[66px] sm:pl-[88px] min-w-0">
                <div className="text-[11px] sm:text-xs font-bold tracking-[0.2em] text-[#8E261D] dark:text-[#DF8E7E] uppercase">
                  TRADAI <span className="mx-1.5 opacity-60">/</span> AI SCANNER
                </div>
                <h2
                  id="scanner-modal-title"
                  className="font-editorial text-[26px] sm:text-[36px] font-bold tracking-tight leading-[1.12] text-[#5B1A14] dark:text-[#F4E6CE] mt-0.5"
                >
                  Quét bối cảnh
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cửa sổ quét bối cảnh"
                className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#AE8C4E] dark:border-[#C29E5E]/55 bg-[#FBF6EA]/80 dark:bg-[#2A211B]/80 text-[#6B4B22] dark:text-[#E7D4B5] hover:bg-[#EFE2C6] dark:hover:bg-[#382C23] hover:text-[#5B1A14] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1A16]"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.6} />
              </button>
            </div>

            {/* ================= TWO-COLUMN BODY (45% / 55% DESKTOP, 1-COL MOBILE) ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-[45%_55%] pt-5 sm:pt-6 gap-y-7 lg:gap-y-0">
              {/* ================= LEFT COLUMN (45%): INPUTS ================= */}
              <div className="flex flex-col gap-4 lg:pr-7 lg:border-r lg:border-[#B79557]/60 dark:lg:border-[#C29E5E]/30 min-w-0">
                {/* 1. Gender Segmented Selector (centered cleanly like demo.png) */}
                <div
                  role="radiogroup"
                  aria-label="Chọn đối tượng diện đồ"
                  className="grid grid-cols-3 w-full max-w-[390px] mx-auto p-1 rounded-full border border-[#B79557] dark:border-[#C29E5E]/50 bg-[#F9F3E4]/90 dark:bg-[#261E19]/90 shadow-[inset_0_1px_2px_rgba(80,50,20,0.08)]"
                >
                  {(
                    [
                      { key: 'nam' as Gender, label: 'Nam' },
                      { key: 'nu' as Gender, label: 'Nữ' },
                      { key: 'unisex' as Gender, label: 'Linh hoạt' },
                    ] as const
                  ).map((opt, idx) => {
                    const active = gender === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setGender(opt.key)}
                        style={
                          active
                            ? {
                                backgroundColor: '#8B1A16',
                                backgroundImage:
                                  "linear-gradient(180deg, rgba(162,36,28,0.28), rgba(102,16,13,0.48)), url('/assets/scanner/son.webp')",
                                backgroundSize: 'cover',
                              }
                            : undefined
                        }
                        className={`relative py-2 px-3 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1A16] ${
                          active
                            ? 'text-[#FDF7EA] shadow-sm'
                            : 'text-[#4E3624] dark:text-[#DFD0B9] hover:text-[#8B1A16] dark:hover:text-[#F4E6CE]'
                        } ${
                          !active && idx === 1
                            ? 'border-x border-[#D4BD90]/60 dark:border-[#534232]/50 rounded-none'
                            : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* 2. Postcard Photo Upload Frame with 4 Antique Brass Photo Corners + Ivory Photo Mat */}
                <div className="relative p-[5px]">
                  <BrassPhotoCorner position="tl" />
                  <BrassPhotoCorner position="tr" />
                  <BrassPhotoCorner position="bl" />
                  <BrassPhotoCorner position="br" />

                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => {
                      if (!imageBase64) fileInputRef.current?.click();
                    }}
                    className={`relative w-full aspect-[16/10] rounded-[6px] p-[3px] overflow-hidden border transition-all bg-[#FAF5E7] dark:bg-[#2B221B] shadow-[0_7px_20px_rgba(62,39,18,0.16)] ${
                      dragActive
                        ? 'border-[#8B1A16] ring-2 ring-[#C9A45B]'
                        : 'border-[#C6A86E] dark:border-[#6A553B]'
                    } ${!imageBase64 ? 'cursor-pointer hover:bg-[#F3EBDA] dark:hover:bg-[#332921]' : ''}`}
                  >
                    <div className="relative w-full h-full rounded-[4px] overflow-hidden bg-[#EFE6D2] dark:bg-[#231C17]">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileChange}
                    />

                    {/* Gentle Golden Scan Light Sweep while Analyzing */}
                    {isScanning && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 h-14 z-30 animate-gold-scan"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(235,200,115,0) 0%, rgba(235,200,115,0.45) 48%, rgba(255,244,205,0.85) 52%, rgba(235,200,115,0) 100%)',
                        }}
                      />
                    )}

                    {imageBase64 ? (
                      <>
                        <img
                          src={imageBase64}
                          alt={imageName || 'Ảnh bối cảnh đã tải lên'}
                          className="w-full h-full object-cover object-center select-none"
                        />
                        {/* Soft vignette along bottom for control legibility */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
                        />

                        {/* Bottom-Right Floating "Đổi ảnh" & "Xóa ảnh" Controls (matches demo.png) */}
                        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              fileInputRef.current?.click();
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-full bg-[#FAF4E6]/95 dark:bg-[#251E19]/95 text-[#3A2516] dark:text-[#F2E6D2] border border-[#C3A364] text-xs font-semibold shadow-md hover:bg-white dark:hover:bg-[#322821] transition-colors cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-[#7A5622] dark:text-[#DFBD78]" strokeWidth={1.6} />
                            <span>Đổi ảnh</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage();
                            }}
                            aria-label="Xóa ảnh bối cảnh"
                            title="Xóa ảnh"
                            className="w-9 h-9 rounded-full bg-[#FAF4E6]/95 dark:bg-[#251E19]/95 text-[#7C231D] dark:text-[#F09A93] border border-[#C3A364] shadow-md hover:bg-[#FDECE9] dark:hover:bg-[#3E2421] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-center px-5 py-4 gap-2">
                        <div className="w-12 h-12 rounded-full border border-[#B79557] dark:border-[#C29E5E]/55 bg-[#FAF4E7] dark:bg-[#2F251E] flex items-center justify-center text-[#8A1F18] dark:text-[#E5B869]">
                          <Camera className="w-5 h-5" strokeWidth={1.5} />
                        </div>
                        <p className="text-sm font-semibold text-[#472D1C] dark:text-[#EFE4D2]">
                          Tải ảnh không gian hoặc kéo thả vào đây
                        </p>
                        <p className="text-xs text-[#785E47] dark:text-[#BAA890] max-w-[300px] leading-relaxed">
                          Sân chùa đầu năm, phố cổ, đám cưới Huế, vườn hoa xuân (PNG, JPG, WebP)
                        </p>
                      </div>
                    )}
                    </div>
                  </div>
                </div>

                {/* 3. User Desire Input ("Mong muốn của bạn") + Mic */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="scanner-desire-input"
                    className="text-sm font-bold text-[#4A2516] dark:text-[#F0DFC2]"
                  >
                    Mong muốn của bạn
                  </label>
                  <div className="relative">
                    <textarea
                      id="scanner-desire-input"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ví dụ: Đi lễ đầu năm, thích áo ngũ thân xanh chàm, không đeo kính..."
                      rows={2}
                      className="w-full rounded-[12px] border border-[#B79557] dark:border-[#C29E5E]/50 bg-[#FBF7EC]/95 dark:bg-[#261E19]/95 px-3.5 py-2.5 pr-12 text-sm text-[#2F1E14] dark:text-[#F5EAD8] placeholder-[#8E765F] dark:placeholder-[#9A8874] focus:outline-none focus:border-[#8B1A16] focus:ring-1 focus:ring-[#8B1A16]/40 transition-colors resize-none leading-relaxed"
                    />
                    <button
                      type="button"
                      onClick={handleVoiceToggle}
                      aria-label={isListening ? 'Đang nghe, bấm để dừng' : 'Nhập bằng giọng nói tiếng Việt'}
                      title={isListening ? 'Đang nghe... bấm để dừng' : 'Nhập bằng giọng nói'}
                      className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        isListening
                          ? 'bg-[#8B1A16] text-white ring-4 ring-[#8B1A16]/25'
                          : 'text-[#6A4A24] dark:text-[#DFBD78] hover:bg-[#EFE2C6] dark:hover:bg-[#352A22]'
                      }`}
                    >
                      <Mic className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                  </div>
                </div>

                {/* 4. Quick Suggestion Chips */}
                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_PROMPTS.map((chip) => {
                    const isSelected = prompt.trim() === chip.fullPrompt;
                    return (
                      <button
                        key={chip.shortLabel}
                        type="button"
                        onClick={() => setPrompt(chip.fullPrompt)}
                        title={chip.fullPrompt}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#8B1A16] bg-[#8B1A16]/10 dark:bg-[#8B1A16]/25 text-[#6F1713] dark:text-[#F6D5C7]'
                            : 'border-[#BFA065] dark:border-[#7B6544] bg-[#F8F1E1] dark:bg-[#28201B] text-[#4C3220] dark:text-[#E5D5BE] hover:bg-[#EFE3C8] dark:hover:bg-[#342921]'
                        }`}
                      >
                        {renderChipIcon(chip.icon)}
                        <span>{chip.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Error Notice */}
                {errorMessage && (
                  <div
                    role="alert"
                    className="p-3 rounded-[10px] bg-[#8B1A16]/10 dark:bg-[#8B1A16]/25 border border-[#8B1A16]/40 text-xs text-[#7B1813] dark:text-[#F5B7B1] flex items-start gap-2 leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.7} />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* 5. Primary Crimson Vermilion CTA Button */}
                <button
                  type="button"
                  onClick={handleScan}
                  disabled={isScanning}
                  style={{
                    backgroundColor: '#8B1A16',
                    backgroundImage:
                      "linear-gradient(180deg, rgba(168,38,29,0.34), rgba(98,16,12,0.56)), url('/assets/scanner/son.webp')",
                    backgroundSize: 'cover',
                  }}
                  className="mt-auto w-full min-h-[48px] py-3 px-5 rounded-[12px] border-[1.5px] border-[#C9A35B] shadow-[0_6px_18px_rgba(92,20,15,0.28),inset_0_0_0_1px_rgba(246,222,168,0.35)] hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 text-sm sm:text-[15px] font-bold text-[#FDF7EB] cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A35B]"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#F3D89A]" strokeWidth={1.8} />
                      <span>Đang phân tích bối cảnh...</span>
                    </>
                  ) : (
                    <>
                      <ViewfinderIcon className="w-5 h-5 text-[#F3D89A]" />
                      <span>
                        {analysisResult
                          ? isResultStale
                            ? 'Quét lại theo thông tin mới'
                            : 'Quét lại'
                          : 'Quét bối cảnh'}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* ================= RIGHT COLUMN (55%): RESULTS & LIVE LAYERED STAGE ================= */}
              <div
                ref={resultsSectionRef}
                className="relative flex flex-col justify-between lg:pl-7 min-w-0 min-h-[430px] sm:min-h-[470px]"
              >
                {/* Golden Lotus Botanical Watermark (Bottom-Right Corner) */}
                <img
                  src="/so-viet-phuc/sen.png"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none select-none absolute bottom-12 right-0 w-36 sm:w-44 opacity-65 dark:opacity-25 z-0"
                />

                {/* Top Header of Right Column */}
                <div className="relative z-10 flex flex-col gap-1 mb-3">
                  {analysisResult && (
                    <div className={`flex items-center gap-2 text-xs sm:text-[13px] font-semibold ${sourceMeta.colorClass}`}>
                      {sourceMeta.isAi ? (
                        <span className="inline-flex items-center justify-center w-[18px] h-[18px] rounded-full bg-[#164A36] dark:bg-[#34D399] text-[#FBF6EB] dark:text-[#0B291E] shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </span>
                      ) : (
                        <Info className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      )}
                      <span>{sourceMeta.label}</span>
                    </div>
                  )}
                  <h3 className="font-editorial text-[26px] sm:text-[32px] font-bold leading-tight text-[#4D1A13] dark:text-[#F4E6CE]">
                    Gợi ý cho bạn
                  </h3>
                </div>

                {/* Stale-State Invalidation Notice */}
                {isResultStale && (
                  <div className="relative z-10 mb-3 p-3 rounded-[10px] bg-[#C8963E]/15 dark:bg-[#C8963E]/20 border border-[#B78734]/55 text-xs text-[#613E10] dark:text-[#F2D59A] flex items-start gap-2 leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#9A681A] dark:text-[#E7BE6F]" strokeWidth={1.7} />
                    <span>
                      Thông tin đầu vào đã thay đổi — bấm <strong>Quét lại theo thông tin mới</strong> để cập nhật bản phối trước khi mở trong Studio.
                    </span>
                  </div>
                )}

                {/* Honest Vision Unavailable Notice (when text was used or image-only failed) */}
                {analysisResult?.noticeMessage && (
                  <div className="relative z-10 mb-3 p-3 rounded-[10px] bg-[#EFE4CC]/90 dark:bg-[#2B221B]/95 border border-[#B79557]/70 text-xs text-[#4F3219] dark:text-[#EADBC3] flex items-start gap-2 leading-relaxed">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#8B1A16] dark:text-[#E59E8D]" strokeWidth={1.7} />
                    <span>{analysisResult.noticeMessage}</span>
                  </div>
                )}

                {/* ================= BODY STATES OF RIGHT COLUMN ================= */}
                {!analysisResult || isImageOnlyUnavailable ? (
                  /* EMPTY STATE OR IMAGE-ONLY UNAVAILABLE: Tranquil Ink-Wash Landscape, ZERO Fake Results */
                  <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center py-6 px-4">
                    <div className="relative w-full max-w-[340px] aspect-square flex items-center justify-center">
                      <img
                        src="/assets/scanner/thuy-mac.webp"
                        alt="Tranh thủy mặc phong cảnh Việt Nam"
                        draggable={false}
                        className="w-full h-full object-contain select-none opacity-85 dark:opacity-45 mix-blend-multiply dark:mix-blend-screen"
                      />
                    </div>
                    {!isImageOnlyUnavailable && (
                      <div className="max-w-[360px] -mt-3 space-y-1.5">
                        <p className="font-editorial text-lg font-bold text-[#5A2418] dark:text-[#F1E0C4]">
                          {isScanning
                            ? 'Đang quan sát không gian và chọn Việt phục phù hợp...'
                            : 'Bắt đầu từ không gian hoặc mong muốn của bạn'}
                        </p>
                        <p className="text-xs sm:text-[13px] text-[#6D5642] dark:text-[#BBA992] leading-relaxed">
                          Tải ảnh địa điểm hoặc nhập mô tả ngắn bên trái (hỗ trợ cả yêu cầu loại trừ như “không đeo kính”, “không đi guốc”), rồi nhấn <strong>Quét bối cảnh</strong>.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  /* RESULT STATE: Live LayeredAvatarStage (Left) + 3 Editorial Insights (Right) */
                  <div
                    className={`relative z-10 flex-1 flex flex-col justify-between gap-4 transition-opacity duration-200 ${
                      isResultStale ? 'opacity-60' : 'opacity-100'
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-[46%_54%] gap-4 sm:gap-5 items-center flex-1">
                      {/* LEFT: Ink-Wash Landscape Backdrop + Exact Studio LayeredAvatarStage */}
                      <div className="relative flex flex-col items-center justify-center">
                        <div className="relative w-full h-[350px] sm:h-[385px] lg:h-[405px] flex items-center justify-center overflow-visible">
                          {/* Soft Ink-Wash Landscape Behind Mannequin */}
                          <img
                            src="/assets/scanner/thuy-mac.webp"
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="pointer-events-none select-none absolute inset-0 w-full h-full object-contain opacity-60 dark:opacity-25 mix-blend-multiply dark:mix-blend-screen scale-105"
                          />

                          {/* Exact Studio LayeredAvatarStage PNG Character (Zero SVG, Zero Cutout Clipping) */}
                          {resolvedStudioBundle && (
                            <LayeredAvatarStage
                              outfit={resolvedStudioBundle.outfit}
                              gender={resolvedStudioBundle.gender}
                              showGroundShadow
                              loading="eager"
                              className="relative z-10 w-full h-full"
                            />
                          )}
                        </div>

                        {/* Italic Serif Caption Underneath Shoes (e.g. "Ngũ thân · Xanh chàm") */}
                        {resolvedStudioBundle && (
                          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-center px-2">
                            <span className="font-editorial italic text-[15px] sm:text-base font-semibold text-[#4B1F16] dark:text-[#F3E4CB]">
                              {resolvedOutfit?.garmentName || resolvedStudioBundle.outfit.garment?.name}
                            </span>
                            <span aria-hidden="true" className="text-[#9E7C44]">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-editorial italic text-[15px] sm:text-base text-[#5E3824] dark:text-[#DFC9A7]">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-[#8E6F3A]/60 inline-block shrink-0"
                                style={{ backgroundColor: resolvedStudioBundle.outfit.colorHex }}
                              />
                              <span>{resolvedStudioBundle.colorName}</span>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* RIGHT: 3 Hairline-Separated Editorial Insight Rows + Concrete Outfit List */}
                      <div className="flex flex-col justify-center gap-3.5 sm:pr-1">
                        {/* Row 1: Bối cảnh */}
                        <div className="flex items-start gap-3 pb-3.5 border-b border-[#B79557]/55 dark:border-[#C29E5E]/25">
                          <TempleRoofIcon className="w-7 h-7 text-[#8B1A16] dark:text-[#E59787] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-editorial text-[16px] font-bold text-[#6E1A14] dark:text-[#F1D5B5]">
                              Bối cảnh
                            </div>
                            <p className="text-xs sm:text-[13.5px] text-[#352318] dark:text-[#E8DAC5] leading-relaxed mt-0.5">
                              {analysisResult.environment}
                            </p>
                          </div>
                        </div>

                        {/* Row 2: Phong cách */}
                        <div className="flex items-start gap-3 pb-3.5 border-b border-[#B79557]/55 dark:border-[#C29E5E]/25">
                          <HeritageRobeIcon className="w-7 h-7 text-[#8B1A16] dark:text-[#E59787] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-editorial text-[16px] font-bold text-[#6E1A14] dark:text-[#F1D5B5]">
                              Phong cách
                            </div>
                            <p className="text-xs sm:text-[13.5px] font-semibold text-[#2E1E14] dark:text-[#F5E9D6] mt-0.5">
                              {formatVibeVi(analysisResult.recommendedVibe)}
                            </p>
                            {analysisResult.userIntent && (
                              <p className="text-xs text-[#634B37] dark:text-[#C8B7A0] leading-relaxed mt-0.5">
                                {analysisResult.userIntent}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Row 3: Lưu ý văn hóa */}
                        <div className="flex items-start gap-3 pb-3 border-b border-[#B79557]/55 dark:border-[#C29E5E]/25">
                          <LotusOutlineIcon className="w-7 h-7 text-[#8B1A16] dark:text-[#E59787] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-editorial text-[16px] font-bold text-[#6E1A14] dark:text-[#F1D5B5]">
                              Lưu ý
                            </div>
                            <p className="text-xs sm:text-[13.5px] text-[#352318] dark:text-[#E8DAC5] leading-relaxed mt-0.5">
                              {analysisResult.culturalBoundary}
                            </p>
                          </div>
                        </div>

                        {/* Concrete Paired Items Summary (Vietnamese names, 100% synced with Studio) */}
                        {resolvedOutfit && (
                          <div className="text-[12px] text-[#5B4532] dark:text-[#CEBEA8] space-y-1 leading-relaxed">
                            <div>
                              <span className="font-semibold text-[#4A2616] dark:text-[#EDD9BA]">
                                Phối kèm:{' '}
                              </span>
                              <span>
                                {[
                                  resolvedOutfit.bottomName,
                                  resolvedOutfit.footwearName,
                                  resolvedOutfit.headwearName || null,
                                  ...(resolvedOutfit.accessoryNames || []),
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            </div>
                            {(!resolvedOutfit.headwearName ||
                              !resolvedOutfit.accessoryNames?.length) && (
                              <div className="text-[11px] text-[#7D644D] dark:text-[#A99680]">
                                {[
                                  !resolvedOutfit.headwearName ? 'Không đội mũ/khăn' : null,
                                  !resolvedOutfit.accessoryNames?.length ? 'Không dùng phụ kiện' : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Unresolved Constraints Notice */}
                        {analysisResult.unresolvedConstraints &&
                          analysisResult.unresolvedConstraints.length > 0 && (
                            <div className="p-2.5 rounded-[8px] bg-[#C8963E]/12 border border-[#B78734]/45 text-[11.5px] text-[#664113] dark:text-[#EED094] leading-relaxed">
                              <span className="font-semibold">Lưu ý kho đồ: </span>
                              {analysisResult.unresolvedConstraints.join(' ')}
                            </div>
                          )}
                      </div>
                    </div>

                    {/* Bottom Action Row: "Phương án khác" + "Mở trong Studio →" */}
                    <div className="grid grid-cols-1 sm:grid-cols-[42%_58%] gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleTryAlternative}
                        disabled={isScanning || isResultStale || !resolvedOutfit}
                        className="min-h-[48px] py-3 px-4 rounded-[12px] border-[1.5px] border-[#AE8B4D] dark:border-[#C29E5E]/60 bg-[#FAF4E7] dark:bg-[#2A211B] text-[#4C2615] dark:text-[#F2E4CC] hover:bg-[#EFE2C6] dark:hover:bg-[#372B22] text-sm font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#AE8B4D]"
                      >
                        Phương án khác
                      </button>

                      <button
                        type="button"
                        onClick={handleApplyToStudio}
                        disabled={isResultStale || isScanning || !resolvedStudioBundle}
                        style={{
                          backgroundColor: '#163D2E',
                          backgroundImage:
                            "linear-gradient(180deg, rgba(24,74,55,0.45), rgba(14,42,31,0.72)), url('/assets/scanner/gam.webp')",
                          backgroundSize: 'cover',
                        }}
                        className="group min-h-[48px] py-3 px-5 rounded-[12px] border-[1.5px] border-[#BFA065] shadow-[0_6px_18px_rgba(14,42,31,0.28),inset_0_0_0_1px_rgba(235,212,160,0.28)] hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-sm sm:text-[15px] font-bold text-[#FBF6EB] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA065]"
                      >
                        <span>Mở trong Studio</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
