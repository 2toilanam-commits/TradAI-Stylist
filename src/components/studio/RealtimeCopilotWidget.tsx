/**
 * RealtimeCopilotWidget Component - Trợ Lý Stylist Phản Hồi Thời Gian Thực
 * Powered by shared deterministic stylingRuleEngine + post-validated Gemini evaluation
 * (never burns API calls or inflates scores on incomplete outfits).
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Plus,
  RefreshCw,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  computeInstantHeuristic,
  evaluateOutfitRealtime,
} from '../../services/geminiService';
import { useCatalogStore } from '../../store/useCatalogStore';
import { useOutfitStore } from '../../store/useOutfitStore';
import { CopilotFeedback, SuggestedAddition } from '../../types';

export { computeInstantHeuristic };

interface RealtimeCopilotWidgetProps {
  className?: string;
}

const feedbackCache = new Map<string, CopilotFeedback>();

const OUTFIT_MODE_LABELS: Record<NonNullable<CopilotFeedback['outfitMode']>, string> = {
  empty: 'Chưa phối đồ',
  incomplete: 'Chưa hoàn thiện',
  traditional: 'Thuần truyền thống',
  remix: 'Giao thoa Remix',
  modern: 'Đương đại',
};

export const RealtimeCopilotWidget: React.FC<RealtimeCopilotWidgetProps> = ({
  className = '',
}) => {
  const { currentOutfit, setGarment, setBottom, setFootwear } = useOutfitStore();
  const { allItems, culturalRules } = useCatalogStore();

  const outfitFingerprint = useMemo(() => {
    const accIds = (currentOutfit.accessories || []).map((a) => a.id).sort().join(',');
    return `${currentOutfit.gender || 'nu'}|${currentOutfit.garment?.id || ''}|${currentOutfit.colorHex || ''}|${currentOutfit.bottom?.id || ''}|${currentOutfit.footwear?.id || ''}|${currentOutfit.headwear?.id || ''}|${accIds}|${currentOutfit.occasion}|${currentOutfit.style}|${currentOutfit.isIntentionalRemix ? '1' : '0'}|${allItems.length}|${culturalRules.length}`;
  }, [currentOutfit, allItems.length, culturalRules.length]);

  const [feedback, setFeedback] = useState<CopilotFeedback>(() => {
    return feedbackCache.get(outfitFingerprint) || computeInstantHeuristic(currentOutfit);
  });
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [showFact, setShowFact] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const instant = computeInstantHeuristic(currentOutfit);

    // Deterministic gate: never call Gemini API or reuse stale AI praise when outfit is incomplete
    if (!instant.isComplete) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setFeedback(instant);
      setIsEvaluating(false);
      return;
    }

    const cached = feedbackCache.get(outfitFingerprint);
    if (cached && cached.isComplete) {
      setFeedback(cached);
      setIsEvaluating(false);
      return;
    }

    setFeedback(instant);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setIsEvaluating(true);

    timerRef.current = setTimeout(async () => {
      try {
        const result = await evaluateOutfitRealtime(
          currentOutfit,
          currentOutfit.occasion === 'le_chua'
            ? 'Đi lễ đền chùa đầu năm'
            : currentOutfit.occasion === 'chup_anh_tet'
            ? 'Chụp ảnh dạo phố Tết'
            : currentOutfit.occasion === 'gap_ban_be'
            ? 'Gặp gỡ bạn bè'
            : 'Du xuân cùng bạn bè'
        );

        if (result && result.stylistComment) {
          feedbackCache.set(outfitFingerprint, result);
          setFeedback(result);
        }
      } catch (err) {
        console.warn('Realtime copilot evaluation fallback:', err);
      } finally {
        setIsEvaluating(false);
      }
    }, 350);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [outfitFingerprint, currentOutfit]);

  const handleEquipAddition = (addition: SuggestedAddition) => {
    const found = allItems.find((it) => it.id === addition.itemId);
    if (!found) return;
    if (addition.slot === 'garment') setGarment(found);
    else if (addition.slot === 'bottom') setBottom(found);
    else if (addition.slot === 'footwear') setFootwear(found);
  };

  const isComplete = feedback.isComplete !== false;
  const score = Math.min(100, Math.max(0, Math.round(feedback.matchScore)));
  const circleRadius = 24;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let scoreColorHex = '#4F6D4A';
  let scoreTextClass = 'text-[#4F6D4A] dark:text-[#9BC494]';

  if (!isComplete || score < 60) {
    scoreColorHex = '#9E2A2B';
    scoreTextClass = 'text-[#9E2A2B] dark:text-[#E5736D]';
  } else if (score < 80) {
    scoreColorHex = '#B5852B';
    scoreTextClass = 'text-[#8C651D] dark:text-[#D8A94E]';
  }

  const modeLabel = feedback.outfitMode ? OUTFIT_MODE_LABELS[feedback.outfitMode] : undefined;

  return (
    <div
      className={`relative rounded-2xl bg-[#FAF5EA] dark:bg-[#221B17] border border-[#D9CCB6] dark:border-[#3B2F27] p-4 text-[#2F2016] dark:text-[#F4ECDD] shadow-xs transition-colors ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#9E2A2B] dark:bg-[#D44D46] flex items-center justify-center text-[#FAF5EA]">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E2A2B] dark:text-[#E5736D] block leading-none">
              TRỢ LÝ STYLIST
            </span>
            <span className="text-[11px] font-semibold text-[#594233] dark:text-[#D8C9B4] block mt-0.5">
              Đánh giá hoàn thiện, phom dáng & văn hóa
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[10px] text-[#7A6352] dark:text-[#A5937F]">
          {!isComplete ? (
            <span className="inline-flex items-center gap-1 font-bold text-[#9E2A2B] dark:text-[#E5736D]">
              <AlertTriangle className="w-3 h-3" />
              <span>Chưa hoàn thiện</span>
            </span>
          ) : isEvaluating ? (
            <span className="inline-flex items-center gap-1 text-[#8C651D] dark:text-[#D8A94E]">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Đang đánh giá...</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#4F6D4A] dark:text-[#9BC494]">
              <CheckCircle2 className="w-3 h-3" />
              <span>Hoàn chỉnh</span>
            </span>
          )}
        </div>
      </div>

      {/* Incomplete Outfit Warning & Quick-Add Suggestions */}
      {!isComplete && (
        <div className="mb-3 rounded-xl bg-[#FBF2DC] dark:bg-[#2B2216] border border-[#C89B42]/55 dark:border-[#B5852B]/45 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback.completenessStatus || 'Bản phối chưa hoàn thiện'}</span>
          </div>

          {feedback.missingParts && feedback.missingParts.length > 0 && (
            <p className="text-[11px] text-[#594233] dark:text-[#D8C9B4] mt-1 leading-relaxed">
              Còn thiếu: <strong className="text-[#2F2016] dark:text-[#F4ECDD]">{feedback.missingParts.join(', ')}</strong>. Phụ kiện là tùy chọn.
            </p>
          )}

          {feedback.suggestedAdditions && feedback.suggestedAdditions.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[#C89B42]/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C651D] dark:text-[#D8A94E] block mb-1.5">
                Bổ sung nhanh để hoàn chỉnh bản phối:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {feedback.suggestedAdditions.map((add) => (
                  <button
                    key={`${add.slot}_${add.itemId}`}
                    type="button"
                    onClick={() => handleEquipAddition(add)}
                    title={add.reason}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FAF5EA] dark:bg-[#1B1512] text-[#2F2016] dark:text-[#F4ECDD] border border-[#C89B42]/50 hover:border-[#9E2A2B] hover:text-[#9E2A2B] dark:hover:text-[#E5736D] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#9E2A2B] dark:text-[#E5736D]" />
                    <span>{add.itemName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-start gap-3.5">
        <div className="relative shrink-0 flex flex-col items-center justify-center">
          <div className="relative w-16 h-16 rounded-full flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 60 60">
              <circle
                cx="30"
                cy="30"
                r={circleRadius}
                fill="none"
                stroke="rgba(122, 99, 82, 0.2)"
                strokeWidth="4"
              />
              <circle
                cx="30"
                cy="30"
                r={circleRadius}
                fill="none"
                stroke={scoreColorHex}
                strokeWidth="4.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-300 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-base font-black tracking-tight leading-none ${scoreTextClass}`}>
                {score}
              </span>
              <span className="text-[9px] font-bold text-[#7A6352] dark:text-[#A5937F] uppercase mt-0.5">
                /100
              </span>
            </div>
          </div>
          <span className="text-[9px] font-bold uppercase tracking-wider text-[#7A6352] dark:text-[#A5937F] mt-1">
            {isComplete ? 'Tổng điểm' : 'Tạm tính'}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="p-3 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
            <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                <Sparkles className="w-3 h-3" />
                <span>Nhận xét Stylist</span>
              </div>
              {modeLabel && (
                <span className="text-[10px] font-semibold text-[#7A6352] dark:text-[#A5937F]">
                  {modeLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-[#2F2016] dark:text-[#F4ECDD] leading-relaxed">
              {feedback.stylistComment}
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible 6-Dimension Breakdown & Actionable Feedback */}
      {feedback.dimensions && feedback.dimensions.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-[#D9CCB6] dark:border-[#3B2F27]">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            className="w-full flex items-center justify-between text-left text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
          >
            <span>Chi tiết đánh giá 6 tiêu chí & gợi ý cải thiện</span>
            <span className="inline-flex items-center gap-1 text-[10px] text-[#7A6352] dark:text-[#A5937F] font-normal">
              <span>{showDetails ? 'Thu gọn' : 'Mở rộng'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  showDetails ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {showDetails && (
            <div className="mt-2.5 space-y-2.5 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {feedback.dimensions.map((dim) => {
                  const barColor =
                    dim.status === 'good'
                      ? 'bg-[#4F6D4A]'
                      : dim.status === 'fair'
                      ? 'bg-[#B5852B]'
                      : 'bg-[#9E2A2B]';
                  return (
                    <div
                      key={dim.key}
                      className="p-2 rounded-lg bg-[#EFE6D5]/80 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                        <span className="text-[#2F2016] dark:text-[#F4ECDD]">{dim.label}</span>
                        <span className="text-[#594233] dark:text-[#D8C9B4]">{dim.score}/100</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#D9CCB6]/70 dark:bg-[#3B2F27] overflow-hidden mb-1">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${Math.min(100, Math.max(0, dim.score))}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-[#594233] dark:text-[#D8C9B4] leading-snug">
                        {dim.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              {feedback.strengths && feedback.strengths.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#EFE6D5]/70 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#4F6D4A] dark:text-[#9BC494] block mb-1">
                    Điểm mạnh
                  </span>
                  <ul className="space-y-1 text-[11px] text-[#2F2016] dark:text-[#F4ECDD] list-disc pl-4">
                    {feedback.strengths.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.limitations && feedback.limitations.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#FBF2DC]/80 dark:bg-[#2B2216] border border-[#C89B42]/45">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9E2A2B] dark:text-[#E5736D] block mb-1">
                    Hạn chế cần lưu ý
                  </span>
                  <ul className="space-y-1 text-[11px] text-[#2F2016] dark:text-[#F4ECDD] list-disc pl-4">
                    {feedback.limitations.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.suggestions && feedback.suggestions.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#EFE6D5]/70 dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C651D] dark:text-[#D8A94E] block mb-1">
                    Gợi ý cải thiện cụ thể
                  </span>
                  <ul className="space-y-1 text-[11px] text-[#594233] dark:text-[#D8C9B4] list-disc pl-4">
                    {feedback.suggestions.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {(feedback.culturalPerspective || feedback.contemporaryPerspective) && (
                <div className="grid grid-cols-1 gap-1.5 text-[11px] text-[#594233] dark:text-[#D8C9B4] pt-1">
                  {feedback.culturalPerspective && (
                    <p>
                      <strong className="text-[#2F2016] dark:text-[#F4ECDD]">Góc nhìn văn hóa: </strong>
                      {feedback.culturalPerspective}
                    </p>
                  )}
                  {feedback.contemporaryPerspective && (
                    <p>
                      <strong className="text-[#2F2016] dark:text-[#F4ECDD]">Tính ứng dụng đương đại: </strong>
                      {feedback.contemporaryPerspective}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {feedback.culturalFact && (
        <div className="mt-2.5 pt-2.5 border-t border-[#D9CCB6] dark:border-[#3B2F27]">
          <button
            type="button"
            onClick={() => setShowFact(!showFact)}
            className="w-full flex items-center justify-between text-left text-[11px] font-bold text-[#4F6D4A] dark:text-[#9BC494] hover:underline cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Ghi chú di sản về món đồ</span>
            </span>
            <span className="text-[10px] text-[#7A6352] dark:text-[#A5937F] font-normal">
              {showFact ? 'Thu gọn' : 'Xem thêm'}
            </span>
          </button>

          {showFact && (
            <p className="mt-1.5 text-[11px] text-[#594233] dark:text-[#D8C9B4] leading-relaxed bg-[#EFE6D5] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] rounded-xl p-2.5 animate-in fade-in duration-150">
              {feedback.culturalFact}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
