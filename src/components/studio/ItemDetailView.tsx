/**
 * ItemDetailView Component - Hồ Sơ Chi Tiết Trang Phục & Cẩm Nang Văn Hóa
 *
 * 100% static verified handbook data (ZERO runtime Gemini API or search calls).
 * Renders museum/editorial typography in TradAI Stylist's warm ivory & ink-brown palette,
 * adapting visible sections strictly to the item's classification:
 *   - traditional | modernized | heritage_inspired | modern
 * Includes clickable inline [1], [2] citations that jump to verified institutional references.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  CLASSIFICATION_META,
  getHandbookEntry,
  VERIFICATION_STATUS_META,
} from '../../shared/culturalHandbookData';
import { useOutfitStore } from '../../store/useOutfitStore';
import { FashionItem, VerifiedSourceType } from '../../types';
import { OutfitRenderer } from '../avatar/OutfitRenderer';
import { CitationText } from '../cultural/CitationText';

const isSafeHttpUrl = (url?: string): boolean =>
  Boolean(url && /^https?:\/\//i.test(url.trim()));

const CATEGORY_LABELS: Record<string, string> = {
  garment: 'Trang phục chính',
  bottom: 'Quần / Váy',
  footwear: 'Giày / Guốc',
  headwear: 'Khăn / Nón',
  accessory: 'Phụ kiện',
};

const SOURCE_TYPE_LABELS: Record<VerifiedSourceType, string> = {
  museum: 'Bảo tàng',
  government: 'Cổng Thông tin Nhà nước',
  unesco: 'UNESCO',
  press_official: 'Báo chí Văn hóa chính thống',
  academic: 'Tư liệu Nghiên cứu',
};

interface ItemDetailViewProps {
  item: FashionItem;
  isEquipped?: boolean;
  onToggleEquip?: (item: FashionItem) => void;
  onOpenFullHandbook?: (item: FashionItem) => void;
  compact?: boolean;
  defaultExpandAll?: boolean;
}

type SectionKey =
  | 'history'
  | 'value'
  | 'features'
  | 'motifs'
  | 'usage'
  | 'styling'
  | 'didYouKnow'
  | 'scholarly';

export const ItemDetailView: React.FC<ItemDetailViewProps> = ({
  item,
  isEquipped,
  onToggleEquip,
  onOpenFullHandbook,
  compact = false,
  defaultExpandAll = false,
}) => {
  const mannequinGender = useOutfitStore((s) => s.mannequinGender);
  const entry = useMemo(() => getHandbookEntry(item), [item]);

  const getInitialExpanded = (
    expandAll: boolean,
    isPartial: boolean
  ): Record<SectionKey, boolean> => ({
    history: expandAll || !compact,
    value: expandAll || !compact,
    features: true,
    motifs: expandAll,
    usage: true,
    styling: expandAll || !compact,
    didYouKnow: expandAll,
    scholarly: expandAll || isPartial,
  });

  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>(() =>
    getInitialExpanded(defaultExpandAll, entry?.verificationStatus === 'partial_sources')
  );
  const [highlightedSourceNum, setHighlightedSourceNum] = useState<number | null>(null);
  const sourceItemRefs = useRef<Record<number, HTMLLIElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setExpanded(
      getInitialExpanded(defaultExpandAll, entry?.verificationStatus === 'partial_sources')
    );
    setHighlightedSourceNum(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, defaultExpandAll, compact, entry?.verificationStatus]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const allExpanded = useMemo(() => {
    if (!entry) return false;
    const keys: SectionKey[] = ['features', 'usage', 'styling'];
    if (entry.originAndHistory) keys.push('history');
    if (entry.culturalSignificance) keys.push('value');
    if (entry.motifsAndSymbols) keys.push('motifs');
    if (entry.didYouKnow) keys.push('didYouKnow');
    if (entry.scholarlyNotes) keys.push('scholarly');
    return keys.every((k) => expanded[k]);
  }, [entry, expanded]);

  if (!entry) {
    return (
      <div className="p-4 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] text-xs text-[#594233] dark:text-[#D8C9B4]">
        <h4 className="font-editorial text-base font-bold text-[#2F2016] dark:text-[#F4ECDD] mb-1">
          {item.name}
        </h4>
        <p>{item.description}</p>
      </div>
    );
  }

  const classificationMeta = CLASSIFICATION_META[entry.classification];
  const verificationMeta = VERIFICATION_STATUS_META[entry.verificationStatus];
  const isHeritageCategory = entry.classification !== 'modern';
  const displayGender =
    item.gender === 'nam' ? 'nam' : item.gender === 'nu' ? 'nu' : mannequinGender;
  const genderLabel =
    item.gender === 'nam' ? 'Nam' : item.gender === 'nu' ? 'Nữ' : 'Unisex';

  const toggleSection = (key: SectionKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleAll = () => {
    const nextVal = !allExpanded;
    setExpanded({
      history: nextVal,
      value: nextVal,
      features: nextVal,
      motifs: nextVal,
      usage: nextVal,
      styling: nextVal,
      didYouKnow: nextVal,
      scholarly: nextVal,
    });
  };

  const handleJumpToSource = (sourceNumber: number) => {
    setHighlightedSourceNum(sourceNumber);
    const el = sourceItemRefs.current[sourceNumber];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedSourceNum(null);
    }, 2400);
  };

  const renderSection = (
    key: SectionKey,
    numberLabel: string,
    title: string,
    children: React.ReactNode
  ) => {
    const isOpen = expanded[key];
    return (
      <section className="border-t border-[#D9CCB6]/85 dark:border-[#3B2F27] pt-3">
        <button
          type="button"
          onClick={() => toggleSection(key)}
          aria-expanded={isOpen}
          className="w-full flex items-center justify-between gap-2 text-left py-0.5 group cursor-pointer"
        >
          <span className="flex items-baseline gap-2 min-w-0">
            <span className="text-[10px] font-bold tracking-widest text-[#9E2A2B] dark:text-[#E5736D] shrink-0">
              {numberLabel}
            </span>
            <h5 className="font-editorial text-sm font-bold text-[#2F2016] dark:text-[#F4ECDD] group-hover:text-[#9E2A2B] dark:group-hover:text-[#E5736D] transition-colors">
              {title}
            </h5>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#7A6352] dark:text-[#A5937F] shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isOpen && (
          <div className="mt-2.5 text-xs sm:text-[13px] text-[#3F2E22] dark:text-[#DDD0BE] leading-relaxed">
            {children}
          </div>
        )}
      </section>
    );
  };

  let sectionIndex = 1;
  const nextSectionNum = () => String(sectionIndex++).padStart(2, '0');
  const numOrigin = entry.originAndHistory ? nextSectionNum() : '';
  const numValue = entry.culturalSignificance ? nextSectionNum() : '';
  const numFeatures = nextSectionNum();
  const numMotifs = entry.motifsAndSymbols ? nextSectionNum() : '';
  const numUsage = nextSectionNum();
  const numStyling = nextSectionNum();
  const numDidYouKnow = entry.didYouKnow ? nextSectionNum() : '';
  const numScholarly = entry.scholarlyNotes ? nextSectionNum() : '';

  return (
    <article
      aria-label={`Hồ sơ văn hóa ${item.name}`}
      className="flex flex-col gap-4 w-full min-w-0 text-[#2F2016] dark:text-[#F4ECDD]"
    >
      {/* Archival Plate + Editorial Header */}
      <div className={`flex ${compact ? 'flex-col' : 'flex-col sm:flex-row'} gap-4 items-stretch`}>
        <div
          className={`${
            compact
              ? 'aspect-[3/4] max-h-56 w-full'
              : 'w-full sm:w-44 aspect-[3/4] max-h-60 shrink-0'
          } rounded-xl overflow-hidden bg-[#F2E9D6] dark:bg-[#1B1512] paper-grain border border-[#D9CCB6] dark:border-[#3B2F27] flex items-center justify-center p-2.5`}
        >
          <OutfitRenderer
            item={item}
            mode="item"
            gender={displayGender}
            preferStudioCharacterAsset={true}
            className="w-full h-full"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            {/* Zero-pill typographic metadata strip separated by middots */}
            <p className="text-[11px] font-semibold tracking-wide text-[#7A6352] dark:text-[#B5A38F] leading-snug">
              <span className="uppercase tracking-wider font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                {classificationMeta.label}
              </span>
              <span className="mx-1.5 opacity-60">·</span>
              <span>{CATEGORY_LABELS[item.category] || item.category}</span>
              <span className="mx-1.5 opacity-60">·</span>
              <span>{genderLabel}</span>
            </p>

            <h4 className="font-editorial text-lg sm:text-xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug">
              {item.name}
            </h4>

            {/* Section 1: Short Intro (always visible) */}
            <p className="text-xs sm:text-[13px] text-[#3F2E22] dark:text-[#DDD0BE] leading-relaxed">
              <CitationText
                text={entry.shortIntro}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>

            {item.material && (
              <p className="text-[11px] text-[#6E5847] dark:text-[#B5A38F] pt-0.5">
                <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                  Chất liệu minh họa:
                </span>{' '}
                {item.material}
              </p>
            )}
          </div>

          {/* Honest Verification Scope Line (never displays fake expert approval badge) */}
          <div className="pt-2 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-[#6E5847] dark:text-[#B5A38F] flex items-center gap-1.5 min-w-0">
              <Info className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D] shrink-0" />
              <span className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                {verificationMeta.label}
              </span>
              {entry.sources.length > 0 && (
                <span className="text-[#7A6352] dark:text-[#A5937F]">
                  · {entry.sources.length} nguồn trực tiếp
                </span>
              )}
            </span>

            <button
              type="button"
              onClick={handleToggleAll}
              className="text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer shrink-0"
            >
              {allExpanded ? 'Thu gọn mục' : 'Mở rộng tất cả'}
            </button>
          </div>
        </div>
      </div>

      {/* Action Buttons Row */}
      {(onToggleEquip || onOpenFullHandbook) && (
        <div className="flex flex-wrap items-center gap-2">
          {onToggleEquip && (
            <button
              type="button"
              onClick={() => onToggleEquip(item)}
              className={`min-h-[40px] py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                isEquipped
                  ? 'bg-[#9E2A2B]/10 dark:bg-[#D44D46]/15 text-[#9E2A2B] dark:text-[#E5736D] border-[#9E2A2B]/40 dark:border-[#D44D46]/40'
                  : 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-transparent hover:brightness-110'
              }`}
            >
              {isEquipped ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Đang mặc trên mẫu</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Thử món này</span>
                </>
              )}
            </button>
          )}

          {onOpenFullHandbook && (
            <button
              type="button"
              onClick={() => onOpenFullHandbook(item)}
              className="min-h-[40px] py-2 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#EFE6D5] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D]" />
              <span>Mở Cẩm nang 48 món</span>
            </button>
          )}
        </div>
      )}

      {/* Classification-specific transparent callouts */}
      {entry.verificationNote && (
        <div className="pl-3.5 pr-3 py-2.5 border-l-2 border-[#9E2A2B] dark:border-[#E5736D] bg-[#EFE6D5]/70 dark:bg-[#1B1512]/80 rounded-r-lg text-[11px] sm:text-xs text-[#4D392B] dark:text-[#D5C7B5] leading-relaxed">
          <span className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
            Phạm vi tư liệu:{' '}
          </span>
          <CitationText
            text={entry.verificationNote}
            sources={entry.sources}
            onJumpToSource={handleJumpToSource}
          />
        </div>
      )}

      {/* Heritage-inspired: explicit separation between motif history vs modern garment */}
      {entry.classification === 'heritage_inspired' && entry.motifVsProductNote && (
        <div className="p-3 rounded-xl bg-[#F5ECD9] dark:bg-[#1E1713] border border-[#D9CCB6] dark:border-[#3B2F27] text-xs text-[#3F2E22] dark:text-[#DDD0BE] leading-relaxed">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D] block mb-1">
            Tách bạch nguồn gốc họa tiết & trang phục hiện đại
          </span>
          <CitationText
            text={entry.motifVsProductNote}
            sources={entry.sources}
            onJumpToSource={handleJumpToSource}
          />
        </div>
      )}

      {/* Modernized: clean 2-column comparison of inherited vs modern changes */}
      {entry.classification === 'modernized' &&
        (entry.inheritedElements?.length || entry.modernElements?.length) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {entry.inheritedElements && entry.inheritedElements.length > 0 && (
              <div className="p-3 rounded-xl bg-[#EFE6D5]/75 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#3D5A39] dark:text-[#9BC494] block mb-1.5">
                  Yếu tố truyền thống kế thừa
                </span>
                <ul className="space-y-1.5 text-xs text-[#3F2E22] dark:text-[#DDD0BE]">
                  {entry.inheritedElements.map((el, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-[#3D5A39] dark:text-[#9BC494] font-bold shrink-0">•</span>
                      <span>
                        <CitationText
                          text={el}
                          sources={entry.sources}
                          onJumpToSource={handleJumpToSource}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {entry.modernElements && entry.modernElements.length > 0 && (
              <div className="p-3 rounded-xl bg-[#EFE6D5]/75 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D] block mb-1.5">
                  Yếu tố cách tân hiện đại
                </span>
                <ul className="space-y-1.5 text-xs text-[#3F2E22] dark:text-[#DDD0BE]">
                  {entry.modernElements.map((el, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-[#9E2A2B] dark:text-[#E5736D] font-bold shrink-0">•</span>
                      <span>
                        <CitationText
                          text={el}
                          sources={entry.sources}
                          onJumpToSource={handleJumpToSource}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

      {/* Structured Archival Sections */}
      <div className="flex flex-col gap-3">
        {entry.originAndHistory &&
          renderSection(
            'history',
            numOrigin,
            entry.classification === 'heritage_inspired'
              ? 'Nguồn gốc họa tiết & bối cảnh thiết kế'
              : 'Nguồn gốc & bối cảnh lịch sử',
            <p>
              <CitationText
                text={entry.originAndHistory}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>
          )}

        {entry.culturalSignificance &&
          renderSection(
            'value',
            numValue,
            'Ý nghĩa & giá trị văn hóa',
            <p>
              <CitationText
                text={entry.culturalSignificance}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>
          )}

        {renderSection(
          'features',
          numFeatures,
          isHeritageCategory ? 'Đặc điểm nhận diện' : 'Đặc điểm thiết kế & công năng',
          <ul className="space-y-1.5">
            {entry.identifyingFeatures.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#9E2A2B] dark:text-[#E5736D] font-bold shrink-0">—</span>
                <span>
                  <CitationText
                    text={feat}
                    sources={entry.sources}
                    onJumpToSource={handleJumpToSource}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}

        {entry.motifsAndSymbols &&
          renderSection(
            'motifs',
            numMotifs,
            'Họa tiết & biểu tượng',
            <p>
              <CitationText
                text={entry.motifsAndSymbols}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>
          )}

        {renderSection(
          'usage',
          numUsage,
          'Hoàn cảnh sử dụng',
          <div className="space-y-2">
            {entry.usageContext.traditional && (
              <p>
                <span className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                  Trong lịch sử:{' '}
                </span>
                <CitationText
                  text={entry.usageContext.traditional}
                  sources={entry.sources}
                  onJumpToSource={handleJumpToSource}
                />
              </p>
            )}
            <p>
              <span className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                {entry.usageContext.traditional ? 'Đời sống đương đại: ' : 'Ứng dụng thực tế: '}
              </span>
              <CitationText
                text={entry.usageContext.contemporary}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>
          </div>
        )}

        {renderSection(
          'styling',
          numStyling,
          isHeritageCategory ? 'Gợi ý phối đồ' : 'Gợi ý phối cùng Việt phục & phong cách đương đại',
          <ul className="space-y-1.5">
            {entry.stylingSuggestions.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#B5852B] dark:text-[#D8A94E] font-bold shrink-0">•</span>
                <span>
                  <CitationText
                    text={tip}
                    sources={entry.sources}
                    onJumpToSource={handleJumpToSource}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}

        {entry.didYouKnow &&
          renderSection(
            'didYouKnow',
            numDidYouKnow,
            'Có thể bạn chưa biết',
            <div className="p-3 rounded-xl bg-[#F5ECD9]/90 dark:bg-[#1E1713] border border-[#D9CCB6] dark:border-[#3B2F27] flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#B5852B] dark:text-[#D8A94E] shrink-0 mt-0.5" />
              <p>
                <CitationText
                  text={entry.didYouKnow}
                  sources={entry.sources}
                  onJumpToSource={handleJumpToSource}
                />
              </p>
            </div>
          )}

        {entry.scholarlyNotes &&
          renderSection(
            'scholarly',
            numScholarly,
            'Ghi chú học thuật & thảo luận tư liệu',
            <p className="text-[#594233] dark:text-[#C9B9A4] italic">
              <CitationText
                text={entry.scholarlyNotes}
                sources={entry.sources}
                onJumpToSource={handleJumpToSource}
              />
            </p>
          )}
      </div>

      {/* Section 9: Verified References & Fact-Checking */}
      <section
        aria-label="Nguồn tham khảo và kiểm chứng"
        className="border-t-2 border-[#D9CCB6] dark:border-[#3B2F27] pt-3.5 mt-1 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h5 className="text-[11px] font-extrabold uppercase tracking-widest text-[#2F2016] dark:text-[#F4ECDD]">
            Nguồn tham khảo và kiểm chứng
          </h5>
          <span className="text-[10px] font-semibold text-[#7A6352] dark:text-[#A5937F]">
            {entry.sources.length > 0
              ? `${entry.sources.length} tài liệu truy xuất trực tiếp`
              : 'Hạng mục thiết kế hiện đại'}
          </span>
        </div>

        {entry.sources.length > 0 ? (
          <ol className="space-y-2 text-[11px] sm:text-xs">
            {entry.sources.map((src, idx) => {
              const num = idx + 1;
              const isHighlighted = highlightedSourceNum === num;
              return (
                <li
                  key={src.id + '-' + idx}
                  ref={(el) => {
                    sourceItemRefs.current[num] = el;
                  }}
                  className={`p-2.5 rounded-lg border transition-colors ${
                    isHighlighted
                      ? 'bg-[#9E2A2B]/12 dark:bg-[#D44D46]/20 border-[#9E2A2B] dark:border-[#E5736D]'
                      : 'bg-[#EFE6D5]/60 dark:bg-[#1B1512]/70 border-[#D9CCB6]/80 dark:border-[#3B2F27]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-[#9E2A2B] dark:text-[#E5736D] shrink-0">
                      [{num}]
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {isSafeHttpUrl(src.url) ? (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-[#2F2016] dark:text-[#F4ECDD] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] hover:underline inline-flex items-baseline gap-1 break-words"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 inline-block translate-y-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                        </a>
                      ) : (
                        <span className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                          {src.title}
                        </span>
                      )}

                      <p className="text-[11px] text-[#6E5847] dark:text-[#B5A38F]">
                        <span>{src.authorOrOrg}</span>
                        {src.year && (
                          <>
                            <span className="mx-1.5 opacity-60">·</span>
                            <span>{src.year}</span>
                          </>
                        )}
                        <span className="mx-1.5 opacity-60">·</span>
                        <span>{SOURCE_TYPE_LABELS[src.sourceType] || src.sourceType}</span>
                      </p>

                      {src.note && (
                        <p className="text-[11px] text-[#7A6352] dark:text-[#A5937F] leading-snug">
                          {src.note}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-[11px] sm:text-xs text-[#6E5847] dark:text-[#B5A38F] leading-relaxed bg-[#EFE6D5]/55 dark:bg-[#1B1512]/65 p-3 rounded-lg border border-[#D9CCB6]/70 dark:border-[#3B2F27]">
            Đây là trang phục hoặc phụ kiện hiện đại trong tủ đồ phối giao thoa. Ứng dụng không gán
            nguồn gốc truyền thống hay biểu tượng cổ truyền cho sản phẩm này; nội dung tập trung vào
            đặc điểm thiết kế, công năng và cách phối hài hòa cùng Việt phục.
          </p>
        )}
      </section>
    </article>
  );
};
