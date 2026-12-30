/**
 * CulturalInsightCard Component - Thẻ Tóm Lược Cẩm Nang Văn Hóa (Studio Sidebar)
 * Pulls directly from the unified verified culturalHandbookData repository (zero API calls)
 * with inline citations, clickable verified institutional sources, and a 1-click jump to the full handbook.
 */

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Lightbulb,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import {
  CLASSIFICATION_META,
  getHandbookEntry,
  getHandbookEntryByGarmentType,
  VERIFICATION_STATUS_META,
} from '../../shared/culturalHandbookData';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem, GarmentType } from '../../types';
import { CitationText } from './CitationText';

interface CulturalInsightCardProps {
  onOpenFullHandbook?: (item?: FashionItem) => void;
}

export const CulturalInsightCard: React.FC<CulturalInsightCardProps> = ({
  onOpenFullHandbook,
}) => {
  const { currentOutfit } = useOutfitStore();
  const activeGarment = currentOutfit.garment;
  const currentGarmentType: GarmentType = activeGarment?.garmentType || 'ao_dai';

  const entry = useMemo(() => {
    if (activeGarment) return getHandbookEntry(activeGarment);
    return getHandbookEntryByGarmentType(currentGarmentType);
  }, [activeGarment, currentGarmentType]);

  const [activeSection, setActiveSection] = useState<'heritage' | 'features' | 'styling' | null>(
    'heritage'
  );

  if (!entry) return null;

  const classificationMeta = CLASSIFICATION_META[entry.classification];
  const verificationMeta = VERIFICATION_STATUS_META[entry.verificationStatus];

  const toggleSection = (section: 'heritage' | 'features' | 'styling') => {
    setActiveSection((prev) => (prev === section ? null : section));
  };

  return (
    <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 shadow-xs transition-colors">
      <div className="flex items-start justify-between gap-2 pb-3 mb-3 border-b border-[#D9CCB6] dark:border-[#3B2F27]">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 text-[#9E2A2B] dark:text-[#E5736D] flex items-center justify-center shrink-0 mt-0.5">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A6352] dark:text-[#A5937F] leading-snug">
              <span>{classificationMeta.label}</span>
              <span className="mx-1.5 opacity-60">·</span>
              <span>{verificationMeta.label}</span>
            </p>
            <h4 className="font-editorial text-sm font-bold text-[#2F2016] dark:text-[#F4ECDD] truncate">
              {activeGarment?.name || entry.itemName}
            </h4>
          </div>
        </div>

        {onOpenFullHandbook && (
          <button
            type="button"
            onClick={() => onOpenFullHandbook(activeGarment)}
            className="text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline shrink-0 cursor-pointer"
          >
            Xem đầy đủ →
          </button>
        )}
      </div>

      <div className="space-y-2">
        {/* Section 1: Origin & Cultural Value (or Design Summary for Modern) */}
        <div className="rounded-xl border border-[#D9CCB6] dark:border-[#3B2F27] overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('heritage')}
            className="w-full p-2.5 flex items-center justify-between text-left bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#E7DAC2] dark:hover:bg-[#2A221C] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#2F2016] dark:text-[#F4ECDD]">
              <ScrollText className="w-4 h-4 text-[#9E2A2B] dark:text-[#E5736D]" />
              <span>
                {entry.classification === 'modern'
                  ? 'Tổng quan thiết kế & ứng dụng'
                  : 'Nguồn gốc & giá trị văn hóa'}
              </span>
            </div>
            {activeSection === 'heritage' ? (
              <ChevronUp className="w-4 h-4 text-[#7A6352]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7A6352]" />
            )}
          </button>

          {activeSection === 'heritage' && (
            <div className="p-3 text-xs text-[#4D392B] dark:text-[#D8C9B4] space-y-2 bg-[#FAF5EA] dark:bg-[#221B17] leading-relaxed">
              <p>
                <CitationText text={entry.shortIntro} sources={entry.sources} />
              </p>

              {entry.originAndHistory && (
                <p>
                  <strong className="text-[#2F2016] dark:text-[#F4ECDD]">Nguồn gốc: </strong>
                  <CitationText text={entry.originAndHistory} sources={entry.sources} />
                </p>
              )}

              {entry.motifVsProductNote && (
                <p className="p-2 rounded-lg bg-[#EFE6D5]/75 dark:bg-[#1B1512] border border-[#D9CCB6]/70 dark:border-[#3B2F27] text-[11px]">
                  <strong className="text-[#9E2A2B] dark:text-[#E5736D]">Lưu ý tách bạch: </strong>
                  <CitationText text={entry.motifVsProductNote} sources={entry.sources} />
                </p>
              )}

              {entry.sources.length > 0 && (
                <div className="pt-2 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27]/70 text-[11px] space-y-1">
                  <strong className="text-[#2F2016] dark:text-[#F4ECDD] block">
                    Nguồn tham khảo trực tiếp:
                  </strong>
                  <ul className="space-y-1">
                    {entry.sources.map((src, idx) => (
                      <li key={src.id + '-' + idx} className="flex items-start gap-1.5">
                        <span className="font-bold text-[#9E2A2B] dark:text-[#E5736D] shrink-0">
                          [{idx + 1}]
                        </span>
                        <span className="min-w-0">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#9E2A2B] dark:text-[#E5736D] hover:underline inline-flex items-baseline gap-1"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0 translate-y-0.5" />
                          </a>
                          <span className="text-[#7A6352] dark:text-[#A5937F]">
                            {' '}
                            — {src.authorOrOrg}
                            {src.year ? ` (${src.year})` : ''}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 2: Identifying features */}
        <div className="rounded-xl border border-[#D9CCB6] dark:border-[#3B2F27] overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('features')}
            className="w-full p-2.5 flex items-center justify-between text-left bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#E7DAC2] dark:hover:bg-[#2A221C] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#3D5A39] dark:text-[#9BC494]">
              <Sparkles className="w-4 h-4" />
              <span>Đặc điểm nhận diện & hoàn cảnh</span>
            </div>
            {activeSection === 'features' ? (
              <ChevronUp className="w-4 h-4 text-[#7A6352]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7A6352]" />
            )}
          </button>

          {activeSection === 'features' && (
            <div className="p-3 text-xs bg-[#FAF5EA] dark:bg-[#221B17] leading-relaxed space-y-2 text-[#4D392B] dark:text-[#D8C9B4]">
              <ul className="space-y-1">
                {entry.identifyingFeatures.map((el, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#3D5A39] dark:text-[#9BC494] font-bold">—</span>
                    <span>
                      <CitationText text={el} sources={entry.sources} />
                    </span>
                  </li>
                ))}
              </ul>
              {entry.usageContext.contemporary && (
                <p className="pt-1.5 border-t border-[#D9CCB6]/60 dark:border-[#3B2F27]/70 text-[11px] text-[#594233] dark:text-[#C9B9A4]">
                  <strong>Hoàn cảnh sử dụng: </strong>
                  <CitationText text={entry.usageContext.contemporary} sources={entry.sources} />
                </p>
              )}
            </div>
          )}
        </div>

        {/* Section 3: Styling Suggestions */}
        <div className="rounded-xl border border-[#D9CCB6] dark:border-[#3B2F27] overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection('styling')}
            className="w-full p-2.5 flex items-center justify-between text-left bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#E7DAC2] dark:hover:bg-[#2A221C] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#8C651D] dark:text-[#D8A94E]">
              <Lightbulb className="w-4 h-4" />
              <span>Gợi ý phối đồ hài hòa</span>
            </div>
            {activeSection === 'styling' ? (
              <ChevronUp className="w-4 h-4 text-[#7A6352]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7A6352]" />
            )}
          </button>

          {activeSection === 'styling' && (
            <div className="p-3 text-xs bg-[#FAF5EA] dark:bg-[#221B17] leading-relaxed">
              <ul className="space-y-1.5 text-[#4D392B] dark:text-[#D8C9B4]">
                {entry.stylingSuggestions.map((tip, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#B5852B] font-bold">•</span>
                    <span>
                      <CitationText text={tip} sources={entry.sources} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
