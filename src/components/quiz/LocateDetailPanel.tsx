/**
 * LocateDetailPanel Component - Lượt "Tìm vị trí cổ, vạt, tay, khuy, túi trên hình áo"
 * Renders an authentic catalog garment illustration with numbered interactive hotspot pins
 * placed at exact calibrated coordinates and synchronized position buttons for effortless
 * desktop and 390px mobile interaction.
 * Audio playback is omitted for Chặng 2 · Bài 5 (`locate_details`) and preserved for other lessons.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Crosshair,
  Info,
  Lightbulb,
  Volume1,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  QuizLocateHotspot,
  QuizQuestion,
  resolveQuestionSources,
} from '../../data/heritageQuizData';
import { useCatalogStore } from '../../store/useCatalogStore';
import {
  hasVietnameseSpeechVoice,
  speakVietnameseText,
  stopVietnameseSpeech,
  subscribeSpeechVoices,
} from '../../utils/quizAudio';
import { getQuizLocateHotspotCoords } from '../../data/quizVisualConfig';
import { getStudioItemThumb } from '../../data/studioLayerRegistry';
import { QuizGarmentSpecimen } from './QuizGarmentSpecimen';

interface LocateDetailPanelProps {
  question: QuizQuestion;
  selectedHotspotId: string | null;
  isChecked: boolean;
  isLastQuestion: boolean;
  onSelectHotspot: (hotspotId: string) => void;
  onCheckAnswer: () => void;
  onContinue: () => void;
}

interface LocateDetailAudioBarProps {
  questionId: string;
  phraseToSpeak: string;
  termLabel: string;
}

/**
 * Audio sample bar & voice availability checker used exclusively on non-Bài-5
 * `locate_detail` turns (e.g., Bài 6). Never mounted during Chặng 2 · Bài 5.
 */
const LocateDetailAudioBar: React.FC<LocateDetailAudioBarProps> = ({
  questionId,
  phraseToSpeak,
  termLabel,
}) => {
  const [hasViVoice, setHasViVoice] = useState<boolean>(() => hasVietnameseSpeechVoice());
  const [speechUnavailable, setSpeechUnavailable] = useState<boolean>(false);
  const [speakingMode, setSpeakingMode] = useState<'normal' | 'slow' | null>(null);

  useEffect(() => {
    const syncVoices = () => {
      const available = hasVietnameseSpeechVoice();
      setHasViVoice(available);
      if (available) setSpeechUnavailable(false);
    };
    syncVoices();
    return subscribeSpeechVoices(syncVoices);
  }, []);

  useEffect(() => {
    setSpeechUnavailable(false);
    setSpeakingMode(null);
    return () => {
      stopVietnameseSpeech();
    };
  }, [questionId]);

  const handlePlaySample = (slow: boolean) => {
    if (!phraseToSpeak) return;
    const result = speakVietnameseText(phraseToSpeak, {
      slow,
      onStart: () => setSpeakingMode(slow ? 'slow' : 'normal'),
      onEnd: () => setSpeakingMode(null),
      onUnavailable: () => {
        setSpeakingMode(null);
        setSpeechUnavailable(true);
      },
    });
    if (!result.hasVietnameseVoice) {
      setHasViVoice(false);
      setSpeechUnavailable(true);
    }
  };

  const showVoiceFallback = Boolean(phraseToSpeak) && (!hasViVoice || speechUnavailable);

  return (
    <div className="rounded-xl bg-[#F3EAD7] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] p-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handlePlaySample(false)}
          data-testid="btn-play-sample"
          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all cursor-pointer ${
            speakingMode === 'normal'
              ? 'bg-[#822122] dark:bg-[#C0413B] text-[#FAF5EA] ring-2 ring-[#9E2A2B]/35'
              : 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA]'
          }`}
        >
          <Volume2 className="w-4 h-4 shrink-0" />
          <span>{speakingMode === 'normal' ? 'Đang phát...' : 'Nghe tên chi tiết'}</span>
        </button>

        <button
          type="button"
          onClick={() => handlePlaySample(true)}
          data-testid="btn-play-slow"
          className={`min-h-[40px] px-3 py-1.5 rounded-xl font-semibold text-xs border flex items-center gap-1.5 transition-colors cursor-pointer ${
            speakingMode === 'slow'
              ? 'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D]'
              : 'bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B]/60'
          }`}
        >
          <Volume1 className="w-3.5 h-3.5 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
          <span>{speakingMode === 'slow' ? 'Đang đọc chậm...' : 'Nghe chậm'}</span>
        </button>

        {termLabel && (
          <span className="text-xs font-bold text-[#2F2016] dark:text-[#F4ECDD] px-1">
            “{termLabel}”
          </span>
        )}
      </div>

      {showVoiceFallback && (
        <div className="flex items-start gap-2 text-[11px] text-[#594233] dark:text-[#D8C9B4]">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
          <span>
            Trình duyệt chưa có giọng tiếng Việt (vi-VN) — hãy đọc tên chi tiết{' '}
            <strong className="text-[#2F2016] dark:text-[#F4ECDD]">“{termLabel}”</strong>{' '}
            và chạm đúng số trên hình áo.
          </span>
        </div>
      )}
    </div>
  );
};

function parseViewBox(viewBox: string): [number, number, number, number] {
  const parts = viewBox
    .trim()
    .split(/\s+/)
    .map((n) => Number(n));
  if (parts.length === 4 && parts.every((n) => Number.isFinite(n) && !Number.isNaN(n))) {
    return [parts[0], parts[1], parts[2], parts[3]];
  }
  return [120, 140, 160, 360];
}

export const LocateDetailPanel: React.FC<LocateDetailPanelProps> = ({
  question,
  selectedHotspotId,
  isChecked,
  isLastQuestion,
  onSelectHotspot,
  onCheckAnswer,
  onContinue,
}) => {
  const allItems = useCatalogStore((s) => s.allItems);
  const garments = useCatalogStore((s) => s.garments);

  const hotspots = useMemo<QuizLocateHotspot[]>(
    () => question.locateHotspots || [],
    [question.locateHotspots]
  );

  const viewBoxStr = question.locateViewBox || '120 140 160 360';
  const [vbX, vbY, vbW, vbH] = useMemo(() => parseViewBox(viewBoxStr), [viewBoxStr]);

  const resolvedGarment = useMemo(
    () => garments.find((g) => g.id === question.visual.garmentId),
    [garments, question.visual.garmentId]
  );

  const specimenGender = resolvedGarment?.gender === 'nam' ? 'nam' : 'nu';
  const pngEntry = useMemo(
    () => getStudioItemThumb(question.visual.garmentId, specimenGender),
    [question.visual.garmentId, specimenGender]
  );

  const isLesson5LocateDetails = question.lessonId === 'locate_details';
  const phraseToSpeak = isLesson5LocateDetails
    ? ''
    : question.audioPhrase || question.displayTerm || '';
  const showAudioControls = !isLesson5LocateDetails && Boolean(phraseToSpeak);
  const termLabel = question.displayTerm || question.audioPhrase || '';
  const questionSources = resolveQuestionSources(question, allItems);
  const isCurrentCorrect = isChecked && selectedHotspotId === question.correctChoiceId;

  const handleContinueClick = () => {
    if (showAudioControls) {
      stopVietnameseSpeech();
    }
    onContinue();
  };

  return (
    <div
      data-testid="locate-detail-panel"
      className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 sm:p-6 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch"
    >
      {/* Left / Top Zone: Interactive Garment Stage with Exact Coordinate Hotspot Pins */}
      <div className="lg:col-span-5 flex flex-col">
        <div className="relative w-full h-[310px] sm:h-[360px] lg:h-full lg:min-h-[380px] rounded-2xl bg-[#F3EAD7] dark:bg-[#1B1512] paper-grain border border-[#D9CCB6] dark:border-[#3B2F27] p-3.5 sm:p-4 flex flex-col items-center justify-center select-none overflow-hidden">
          {/* Parchment corner marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t border-l border-[#C5B293] dark:border-[#4A3B31]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t border-r border-[#C5B293] dark:border-[#4A3B31]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b border-l border-[#C5B293] dark:border-[#4A3B31]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b border-r border-[#C5B293] dark:border-[#4A3B31]"
          />

          {/* Exact aspect-ratio stage matching native PNG ratio so pin % aligns dead-center on garment details */}
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <div
              className="relative h-full max-h-[285px] sm:max-h-[315px] max-w-full"
              style={{
                aspectRatio: pngEntry
                  ? `${pngEntry.naturalWidth} / ${pngEntry.naturalHeight}`
                  : `${vbW} / ${vbH}`,
              }}
            >
              <QuizGarmentSpecimen
                garmentId={question.visual.garmentId}
                gender={specimenGender}
                fillExactBox={true}
                alt={`Sơ đồ tìm chi tiết ${termLabel}`}
              />

              {/* Clickable Numbered Hotspot Pins */}
              {hotspots.map((spot, idx) => {
                const pngCoord = getQuizLocateHotspotCoords(question.id, spot.id);
                const leftPct = pngCoord
                  ? pngCoord.xPct
                  : Math.min(94, Math.max(6, ((spot.x - vbX) / vbW) * 100));
                const topPct = pngCoord
                  ? pngCoord.yPct
                  : Math.min(94, Math.max(6, ((spot.y - vbY) / vbH) * 100));
                const isSelected = selectedHotspotId === spot.id;
                const isCorrectSpot = spot.id === question.correctChoiceId;
                const showAsCorrect = isChecked && isCorrectSpot;
                const showAsWrong = isChecked && isSelected && !isCorrectSpot;

                let pinClasses =
                  'bg-[#FAF5EA] dark:bg-[#221B17] text-[#2F2016] dark:text-[#F4ECDD] border-2 border-[#9E2A2B] dark:border-[#E5736D] hover:scale-110 shadow-md';

                if (!isChecked && isSelected) {
                  pinClasses =
                    'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-2 border-[#FAF5EA] ring-4 ring-[#9E2A2B]/35 dark:ring-[#D44D46]/45 scale-110 shadow-md';
                } else if (showAsCorrect) {
                  pinClasses =
                    'bg-[#2E6F40] dark:bg-[#52A368] text-white border-2 border-[#FAF5EA] ring-4 ring-[#2E6F40]/35 scale-110 shadow-md';
                } else if (showAsWrong) {
                  pinClasses =
                    'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-2 border-[#FAF5EA] shadow-md';
                } else if (isChecked) {
                  pinClasses =
                    'bg-[#FAF5EA]/75 dark:bg-[#221B17]/75 text-[#7A6352] dark:text-[#8E7D6A] border border-[#C5B293] dark:border-[#4A3B31] opacity-65';
                }

                return (
                  <button
                    key={spot.id}
                    type="button"
                    disabled={isChecked}
                    data-hotspot-pin={spot.id}
                    aria-label={isChecked ? `Vị trí ${idx + 1}: ${spot.label}` : `Vị trí ${idx + 1}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectHotspot(spot.id)}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full font-extrabold text-xs sm:text-sm flex items-center justify-center transition-all duration-150 tabular-nums ${
                      isChecked ? 'cursor-default' : 'cursor-pointer'
                    } ${pinClasses}`}
                  >
                    {showAsCorrect ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : showAsWrong ? (
                      <XCircle className="w-4 h-4" />
                    ) : (
                      idx + 1
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#7A6352] dark:text-[#B9A791]">
            <Crosshair className="w-3.5 h-3.5 text-[#9E2A2B] dark:text-[#E5736D] shrink-0" />
            <span>Chạm trực tiếp số trên áo hoặc chọn nút bên cạnh</span>
          </div>
        </div>
      </div>

      {/* Right / Bottom Zone: Prompt + Synchronized Position Choices */}
      <div
        className={`lg:col-span-7 flex flex-col min-w-0 ${
          showAudioControls ? 'justify-between gap-5' : 'justify-center gap-5 sm:gap-6'
        }`}
      >
        <div className={showAudioControls ? 'space-y-4' : 'space-y-5'}>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D]">
              Tìm vị trí chi tiết trên áo
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug text-balance">
              {question.prompt}
            </h2>
          </div>

          {/* Audio Sample Bar (mounted only for non-Bài-5 locate_detail turns) */}
          {showAudioControls && (
            <LocateDetailAudioBar
              questionId={question.id}
              phraseToSpeak={phraseToSpeak}
              termLabel={termLabel}
            />
          )}

          {/* Synchronized Touch-Friendly Position Buttons (Reveal real names after check) */}
          <div
            className={`grid grid-cols-2 ${showAudioControls ? 'gap-2.5' : 'gap-3'}`}
            role="radiogroup"
            aria-label="Chọn vị trí đánh dấu trên áo"
          >
            {hotspots.map((spot, idx) => {
              const isSelected = selectedHotspotId === spot.id;
              const isCorrectSpot = spot.id === question.correctChoiceId;
              const showAsCorrect = isChecked && isCorrectSpot;
              const showAsWrong = isChecked && isSelected && !isCorrectSpot;

              let btnClasses =
                'bg-[#FAF5EA] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] dark:hover:border-[#D44D46]';
              let numClasses =
                'bg-[#EFE6D5] dark:bg-[#2A221C] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27]';

              if (!isChecked && isSelected) {
                btnClasses =
                  'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46]';
                numClasses =
                  'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
              } else if (showAsCorrect) {
                btnClasses =
                  'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40] dark:border-[#52A368] ring-1 ring-[#2E6F40] dark:ring-[#52A368] text-[#1D4B2B] dark:text-[#DCF2E1]';
                numClasses =
                  'bg-[#2E6F40] dark:bg-[#52A368] text-white border-[#2E6F40] dark:border-[#52A368]';
              } else if (showAsWrong) {
                btnClasses =
                  'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B] dark:border-[#D44D46] text-[#7D1E1F] dark:text-[#F8D0CE]';
                numClasses =
                  'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
              } else if (isChecked) {
                btnClasses =
                  'bg-[#FAF5EA]/65 dark:bg-[#1B1512]/55 border-[#D9CCB6]/70 dark:border-[#3B2F27]/70 text-[#7A6352] dark:text-[#8E7D6A] opacity-75';
              }

              return (
                <button
                  key={spot.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isChecked}
                  data-choice-id={spot.id}
                  data-correct={showAsCorrect ? 'true' : undefined}
                  onClick={() => onSelectHotspot(spot.id)}
                  className={`${
                    showAudioControls ? 'min-h-[52px] px-3 py-2.5' : 'min-h-[56px] px-3.5 py-3'
                  } rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                    isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                  } ${btnClasses}`}
                >
                  <span
                    className={`w-7 h-7 rounded-full border text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${numClasses}`}
                  >
                    {showAsCorrect ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : showAsWrong ? (
                      <XCircle className="w-4 h-4" />
                    ) : (
                      idx + 1
                    )}
                  </span>

                  <span className="text-xs sm:text-sm font-semibold leading-snug">
                    {isChecked ? spot.label : `Vị trí ${idx + 1}`}
                  </span>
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
              isCurrentCorrect
                ? 'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40]/45 dark:border-[#52A368]/50 text-[#1D4B2B] dark:text-[#DCF2E1]'
                : 'bg-[#FDECEC] dark:bg-[#2F1818] border-[#9E2A2B]/45 dark:border-[#D44D46]/50 text-[#7D1E1F] dark:text-[#F8D0CE]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6F40] dark:text-[#78C28C]" />
                  <span>Chính xác! Bạn đã chỉ đúng vị trí {termLabel}.</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                  <span>Chưa đúng — vị trí đúng đã được đánh dấu màu xanh trên áo.</span>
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
        <div
          className={`${
            showAudioControls ? 'pt-2' : 'pt-4'
          } border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-end`}
        >
          {!isChecked ? (
            <button
              type="button"
              disabled={!selectedHotspotId}
              onClick={onCheckAnswer}
              className={`w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                selectedHotspotId
                  ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs active:scale-[0.99] cursor-pointer'
                  : 'bg-[#E5DAC6] dark:bg-[#2A221C] text-[#8F7B68] dark:text-[#726356] cursor-not-allowed'
              }`}
            >
              <span>Kiểm tra</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleContinueClick}
              className="w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{isLastQuestion ? 'Xem kết quả' : 'Tiếp tục'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
