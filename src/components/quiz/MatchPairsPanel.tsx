/**
 * MatchPairsPanel Component - Lượt "Ghép cặp tên với ảnh bằng cách chạm"
 * Renders a two-column tap-to-match exercise in TradAI Stylist's ivory-paper & vermilion style:
 *  - Left column: Vietnamese garment names
 *  - Right column: Authentic catalog garment illustrations (OutfitRenderer / GarmentSVG)
 *  - Tap either side first -> tap opposite side to link with a shared heritage pair marker (1, 2, 3)
 *  - Tap any linked tile before checking to unlink & re-match
 *  - Click "Kiểm tra" -> immediate right/wrong feedback, true labels revealed, "Chi tiết cần nhớ" + sources
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Lightbulb,
  Link2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  QuizMatchPair,
  QuizQuestion,
  resolveQuestionSources,
} from '../../data/heritageQuizData';
import { useCatalogStore } from '../../store/useCatalogStore';
import { QuizGarmentSpecimen } from './QuizGarmentSpecimen';

interface MatchPairsPanelProps {
  question: QuizQuestion;
  isChecked: boolean;
  isLastQuestion: boolean;
  onSubmitResult: (isCorrect: boolean) => void;
  onContinue: () => void;
}

const PAIR_SLOT_STYLES = [
  {
    badge: 'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]',
    card: 'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46]',
  },
  {
    badge: 'bg-[#9B6B16] dark:bg-[#D8A94E] text-[#FAF5EA] dark:text-[#1B1512] border-[#9B6B16] dark:border-[#D8A94E]',
    card: 'bg-[#FAF3E3] dark:bg-[#2C2418] border-[#C89B42] dark:border-[#D8A94E]',
  },
  {
    badge: 'bg-[#2B4C7E] dark:bg-[#6F9AD1] text-[#FAF5EA] dark:text-[#111824] border-[#2B4C7E] dark:border-[#6F9AD1]',
    card: 'bg-[#EDF2F8] dark:bg-[#192330] border-[#3A5E94] dark:border-[#6F9AD1]',
  },
];

export const MatchPairsPanel: React.FC<MatchPairsPanelProps> = ({
  question,
  isChecked,
  isLastQuestion,
  onSubmitResult,
  onContinue,
}) => {
  const allItems = useCatalogStore((s) => s.allItems);

  const pairs = useMemo<QuizMatchPair[]>(() => question.matchPairs || [], [question.matchPairs]);

  // Deterministic shuffled right-hand illustration column
  const visualColumnPairs = useMemo<QuizMatchPair[]>(() => {
    if (!question.shuffledVisualOrder || question.shuffledVisualOrder.length === 0) {
      return pairs;
    }
    const byId = new Map(pairs.map((p) => [p.id, p]));
    const ordered = question.shuffledVisualOrder
      .map((id) => byId.get(id))
      .filter((item): item is QuizMatchPair => Boolean(item));
    // Append any missing pair defensively
    pairs.forEach((p) => {
      if (!ordered.some((o) => o.id === p.id)) ordered.push(p);
    });
    return ordered;
  }, [pairs, question.shuffledVisualOrder]);

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  /** Maps left pair ID -> chosen right visual pair ID */
  const [pairMap, setPairMap] = useState<Record<string, string>>({});

  // Reset local pair state cleanly whenever question changes
  useEffect(() => {
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setPairMap({});
  }, [question.id]);

  // Stable slot numbers (1..N) based on left-column order of linked pairs
  const leftSlotIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    let slot = 0;
    pairs.forEach((p) => {
      if (pairMap[p.id]) {
        map[p.id] = slot;
        slot += 1;
      }
    });
    return map;
  }, [pairs, pairMap]);

  const findLeftForRight = (rightId: string): string | undefined =>
    Object.keys(pairMap).find((leftId) => pairMap[leftId] === rightId);

  const handleTapLeft = (leftId: string) => {
    if (isChecked) return;

    // If already paired, tapping unpairs it so learner can revise quickly
    if (pairMap[leftId]) {
      const next = { ...pairMap };
      delete next[leftId];
      setPairMap(next);
      setSelectedLeftId(null);
      return;
    }

    // If a right image is already waiting, connect them
    if (selectedRightId) {
      const next = { ...pairMap };
      const existingLeft = findLeftForRight(selectedRightId);
      if (existingLeft) delete next[existingLeft];
      next[leftId] = selectedRightId;
      setPairMap(next);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      return;
    }

    setSelectedLeftId((prev) => (prev === leftId ? null : leftId));
  };

  const handleTapRight = (rightId: string) => {
    if (isChecked) return;

    const existingLeft = findLeftForRight(rightId);
    if (existingLeft) {
      const next = { ...pairMap };
      delete next[existingLeft];
      setPairMap(next);
      setSelectedRightId(null);
      return;
    }

    if (selectedLeftId) {
      const next = { ...pairMap };
      next[selectedLeftId] = rightId;
      setPairMap(next);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      return;
    }

    setSelectedRightId((prev) => (prev === rightId ? null : rightId));
  };

  const handleResetPairs = () => {
    if (isChecked) return;
    setPairMap({});
    setSelectedLeftId(null);
    setSelectedRightId(null);
  };

  const pairedCount = Object.keys(pairMap).length;
  const allPaired = pairs.length > 0 && pairedCount === pairs.length;
  const allCorrect = useMemo(
    () => allPaired && pairs.every((p) => pairMap[p.id] === p.id),
    [allPaired, pairs, pairMap]
  );

  const handleCheck = () => {
    if (!allPaired || isChecked) return;
    onSubmitResult(allCorrect);
  };

  const questionSources = resolveQuestionSources(question, allItems);

  return (
    <div
      data-testid="match-pairs-panel"
      className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 sm:p-6 shadow-xs flex flex-col gap-5"
    >
      {/* Header & Compact Instruction */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D]">
            Ghép cặp tên với hình áo
          </p>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug text-balance">
            {question.prompt}
          </h2>
          <p className="text-xs text-[#594233] dark:text-[#D8C9B4]">
            Chạm một tên áo bên trái rồi chạm hình tương ứng bên phải. Chạm lại thẻ đã nối để đổi cặp.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-bold text-[#7A6352] dark:text-[#B9A791] tabular-nums">
            Đã nối {pairedCount}/{pairs.length}
          </span>
          {!isChecked && pairedCount > 0 && (
            <button
              type="button"
              onClick={handleResetPairs}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Gỡ nối</span>
            </button>
          )}
        </div>
      </div>

      {/* Two-Column Tap-to-Match Board */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 items-stretch">
        {/* Column 1: Names */}
        <div className="flex flex-col gap-2.5 sm:gap-3" role="group" aria-label="Cột tên cổ phục">
          <p className="text-[11px] font-bold text-[#7A6352] dark:text-[#B9A791] px-1">
            1. Tên mẫu áo
          </p>
          {pairs.map((pair) => {
            const linkedRightId = pairMap[pair.id];
            const isLinked = Boolean(linkedRightId);
            const isActiveSelection = !isChecked && selectedLeftId === pair.id;
            const slotIdx = leftSlotIndexMap[pair.id];
            const slotStyle =
              slotIdx !== undefined
                ? PAIR_SLOT_STYLES[slotIdx % PAIR_SLOT_STYLES.length]
                : null;
            const isPairCorrect = isChecked && linkedRightId === pair.id;
            const isPairWrong = isChecked && linkedRightId !== pair.id;

            let tileClasses =
              'bg-[#FCF8EE] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] dark:hover:border-[#D44D46]';
            let badgeClasses =
              'bg-[#EFE6D5] dark:bg-[#2A221C] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27]';

            if (isPairCorrect) {
              tileClasses =
                'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40] dark:border-[#52A368] text-[#1D4B2B] dark:text-[#DCF2E1]';
              badgeClasses =
                'bg-[#2E6F40] dark:bg-[#52A368] text-white border-[#2E6F40] dark:border-[#52A368]';
            } else if (isPairWrong) {
              tileClasses =
                'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B] dark:border-[#D44D46] text-[#7D1E1F] dark:text-[#F8D0CE]';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (isActiveSelection) {
              tileClasses =
                'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] ring-2 ring-[#9E2A2B]/35 dark:ring-[#D44D46]/45 text-[#2F2016] dark:text-[#FAF5EA]';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (isLinked && slotStyle) {
              tileClasses = `${slotStyle.card} text-[#2F2016] dark:text-[#F4ECDD]`;
              badgeClasses = slotStyle.badge;
            }

            return (
              <button
                key={pair.id}
                type="button"
                disabled={isChecked}
                data-match-left={pair.id}
                aria-pressed={isActiveSelection || isLinked}
                onClick={() => handleTapLeft(pair.id)}
                className={`flex-1 min-h-[116px] sm:min-h-[144px] rounded-xl border p-3 sm:p-4 text-left flex flex-col justify-between gap-2 transition-all duration-150 ${
                  isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                } ${tileClasses}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`w-6 h-6 rounded-md border text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${badgeClasses}`}
                  >
                    {isPairCorrect ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    ) : isPairWrong ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : isLinked && slotIdx !== undefined ? (
                      slotIdx + 1
                    ) : (
                      <Link2 className="w-3 h-3" />
                    )}
                  </span>

                  {isActiveSelection && (
                    <span className="text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                      Chọn hình →
                    </span>
                  )}
                  {!isChecked && isLinked && slotIdx !== undefined && (
                    <span className="text-[10px] font-semibold text-[#594233] dark:text-[#D8C9B4]">
                      Cặp {slotIdx + 1}
                    </span>
                  )}
                  {isPairCorrect && (
                    <span className="text-[10px] font-bold text-[#2E6F40] dark:text-[#78C28C]">
                      Đúng
                    </span>
                  )}
                  {isPairWrong && (
                    <span className="text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                      Lệch cặp
                    </span>
                  )}
                </div>

                <span className="font-editorial text-sm sm:text-lg font-bold leading-snug">
                  {pair.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Column 2: Garment Illustrations */}
        <div className="flex flex-col gap-2.5 sm:gap-3" role="group" aria-label="Cột hình minh họa cổ phục">
          <p className="text-[11px] font-bold text-[#7A6352] dark:text-[#B9A791] px-1">
            2. Hình minh họa
          </p>
          {visualColumnPairs.map((pair, idx) => {
            const linkedLeftId = findLeftForRight(pair.id);
            const isLinked = Boolean(linkedLeftId);
            const isActiveSelection = !isChecked && selectedRightId === pair.id;
            const slotIdx = linkedLeftId ? leftSlotIndexMap[linkedLeftId] : undefined;
            const slotStyle =
              slotIdx !== undefined
                ? PAIR_SLOT_STYLES[slotIdx % PAIR_SLOT_STYLES.length]
                : null;
            const isPairCorrect = isChecked && linkedLeftId === pair.id;
            const isPairWrong = isChecked && linkedLeftId !== pair.id;

            let tileClasses =
              'bg-[#FCF8EE] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B] dark:hover:border-[#D44D46]';
            let badgeClasses =
              'bg-[#EFE6D5] dark:bg-[#2A221C] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27]';

            if (isPairCorrect) {
              tileClasses =
                'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40] dark:border-[#52A368]';
              badgeClasses =
                'bg-[#2E6F40] dark:bg-[#52A368] text-white border-[#2E6F40] dark:border-[#52A368]';
            } else if (isPairWrong) {
              tileClasses =
                'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B] dark:border-[#D44D46]';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (isActiveSelection) {
              tileClasses =
                'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] ring-2 ring-[#9E2A2B]/35 dark:ring-[#D44D46]/45';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (isLinked && slotStyle) {
              tileClasses = slotStyle.card;
              badgeClasses = slotStyle.badge;
            }

            return (
              <button
                key={pair.id}
                type="button"
                disabled={isChecked}
                data-match-right={pair.id}
                aria-label={isChecked ? pair.label : `Hình cổ phục ${idx + 1}`}
                aria-pressed={isActiveSelection || isLinked}
                onClick={() => handleTapRight(pair.id)}
                className={`flex-1 min-h-[116px] sm:min-h-[144px] rounded-xl border p-2 sm:p-2.5 flex flex-col items-center justify-between gap-1.5 transition-all duration-150 ${
                  isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                } ${tileClasses}`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`w-6 h-6 rounded-md border text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${badgeClasses}`}
                  >
                    {isPairCorrect ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    ) : isPairWrong ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : isLinked && slotIdx !== undefined ? (
                      slotIdx + 1
                    ) : (
                      String.fromCharCode(65 + idx)
                    )}
                  </span>

                  {isActiveSelection && (
                    <span className="text-[10px] font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                      ← Chọn tên
                    </span>
                  )}
                  {isChecked && (
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold truncate ${
                        isPairCorrect
                          ? 'text-[#1D4B2B] dark:text-[#DCF2E1]'
                          : 'text-[#7D1E1F] dark:text-[#F8D0CE]'
                      }`}
                    >
                      {pair.label}
                    </span>
                  )}
                </div>

                {/* Garment Specimen (Studio PNG) */}
                <div className="w-full h-24 sm:h-28 rounded-lg bg-[#F3EAD7] dark:bg-[#17120F] paper-grain border border-[#E5DAC6] dark:border-[#2E241E] p-1 flex items-center justify-center">
                  <QuizGarmentSpecimen
                    garmentId={pair.visual.garmentId}
                    alt={isChecked ? pair.label : `Hình cổ phục ${idx + 1}`}
                    className="w-full h-full max-h-24"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Immediate Feedback Panel */}
      {isChecked && (
        <div
          role="status"
          aria-live="polite"
          data-testid="quiz-feedback-panel"
          className={`rounded-xl border p-4 space-y-2.5 ${
            allCorrect
              ? 'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40]/45 dark:border-[#52A368]/50 text-[#1D4B2B] dark:text-[#DCF2E1]'
              : 'bg-[#FDECEC] dark:bg-[#2F1818] border-[#9E2A2B]/45 dark:border-[#D44D46]/50 text-[#7D1E1F] dark:text-[#F8D0CE]'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {allCorrect ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6F40] dark:text-[#78C28C]" />
                <span>Chính xác! Bạn đã ghép đúng cả {pairs.length} mẫu cổ phục.</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>Chưa đúng hoàn toàn — xem tên thật của từng mẫu ở cột hình nhé.</span>
              </>
            )}
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[#2F2016] dark:text-[#F4ECDD]">
            {question.explanation}
          </p>

          {question.keyTakeaway && (
            <div
              data-testid="quiz-key-takeaway"
              className="rounded-lg bg-[#FAF5EA]/85 dark:bg-[#1B1512]/70 border border-[#D9CCB6] dark:border-[#3B2F27] px-3 py-2 flex items-start gap-2 text-xs text-[#2F2016] dark:text-[#F4ECDD]"
            >
              <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
              <span>
                <strong className="font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                  Chi tiết cần nhớ:
                </strong>{' '}
                {question.keyTakeaway}
              </span>
            </div>
          )}

          {questionSources.length > 0 && (
            <div className="pt-1.5 border-t border-black/10 dark:border-white/10 flex items-start gap-1.5 text-[11px] text-[#594233] dark:text-[#D8C9B4]">
              <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#7A6352] dark:text-[#B9A791]" />
              <span>
                <strong className="font-semibold text-[#2F2016] dark:text-[#F4ECDD]">
                  Nguồn tham khảo:
                </strong>{' '}
                {questionSources
                  .map((s) => (s.author ? `${s.title} (${s.author})` : s.title))
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      <div className="pt-2 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-end">
        {!isChecked ? (
          <button
            type="button"
            disabled={!allPaired}
            onClick={handleCheck}
            className={`w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              allPaired
                ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs active:scale-[0.99] cursor-pointer'
                : 'bg-[#E5DAC6] dark:bg-[#2A221C] text-[#8F7B68] dark:text-[#726356] cursor-not-allowed'
            }`}
          >
            <span>Kiểm tra</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onContinue}
            className="w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
          >
            <span>{isLastQuestion ? 'Xem kết quả' : 'Tiếp tục'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};
