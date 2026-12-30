/**
 * ListenRepeatPanel Component - Lượt "Nghe rồi chọn áo" & "Nghe rồi nói theo"
 * Supports Bài 04 ("Nghe và nói theo") inside Quiz Cổ Phục:
 *  - listen_choose_garment: Plays Vietnamese garment name (vi-VN speechSynthesis),
 *    shows 3 catalog garment illustrations, grades choice with explanation + sources.
 *  - listen_and_repeat: Displays garment illustration & Vietnamese name (e.g. "Áo ngũ thân"),
 *    provides "Nghe mẫu", "Nghe chậm", and browser-local "Thu âm" -> "Nghe lại giọng mình"
 *    -> "Đã nói theo". Requests mic permission ONLY on "Thu âm" click and stops all mic tracks
 *    immediately on stop, question change, or unmount. Falls back cleanly when vi-VN voice or
 *    microphone is unavailable/denied.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Info,
  Lightbulb,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume1,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  QuizQuestion,
  resolveQuestionSources,
} from '../../data/heritageQuizData';
import { useCatalogStore } from '../../store/useCatalogStore';
import {
  getSupportedRecordingMimeType,
  hasVietnameseSpeechVoice,
  speakVietnameseText,
  stopMediaStream,
  stopVietnameseSpeech,
  subscribeSpeechVoices,
} from '../../utils/quizAudio';
import { QuizGarmentSpecimen } from './QuizGarmentSpecimen';
import { QuizVisualStage } from './QuizVisualStage';

const CHOICE_LETTERS = ['A', 'B', 'C'];
const MAX_RECORDING_SECONDS = 15;

interface ListenRepeatPanelProps {
  question: QuizQuestion;
  selectedChoiceId: string | null;
  isChecked: boolean;
  isLastQuestion: boolean;
  onSelectChoice: (choiceId: string) => void;
  onCheckAnswer: () => void;
  onContinue: () => void;
  onCompletePractice: () => void;
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ListenRepeatPanel: React.FC<ListenRepeatPanelProps> = ({
  question,
  selectedChoiceId,
  isChecked,
  isLastQuestion,
  onSelectChoice,
  onCheckAnswer,
  onContinue,
  onCompletePractice,
}) => {
  const allItems = useCatalogStore((s) => s.allItems);

  // Speech synthesis & MP3 sample audio state
  const [hasViVoice, setHasViVoice] = useState<boolean>(() => hasVietnameseSpeechVoice());
  const [speechUnavailable, setSpeechUnavailable] = useState<boolean>(false);
  const [speakingMode, setSpeakingMode] = useState<'normal' | 'slow' | null>(null);
  const [mp3Error, setMp3Error] = useState<string | null>(null);

  // Browser-local microphone & playback state (listen_and_repeat turns only)
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedDuration, setRecordedDuration] = useState<number>(0);
  const [isPlayingBack, setIsPlayingBack] = useState<boolean>(false);
  const [micFallbackMessage, setMicFallbackMessage] = useState<string | null>(null);

  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const recordingStartMsRef = useRef<number>(0);
  const discardOnStopRef = useRef<boolean>(false);
  const recordedUrlRef = useRef<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const usesMp3Audio = Boolean(question.audioSrc);
  const phraseToSpeak = question.audioPhrase || question.displayTerm || '';
  const termLabel = question.displayTerm || question.audioPhrase || '';
  const questionSources = resolveQuestionSources(question, allItems);

  // Subscribe to async browser voice loading
  useEffect(() => {
    const syncVoices = () => {
      const available = hasVietnameseSpeechVoice();
      setHasViVoice(available);
      if (available) {
        setSpeechUnavailable(false);
      }
    };
    syncVoices();
    return subscribeSpeechVoices(syncVoices);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const revokePlaybackUrl = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (recordedUrlRef.current) {
      URL.revokeObjectURL(recordedUrlRef.current);
      recordedUrlRef.current = null;
    }
    setRecordedUrl(null);
    setRecordedDuration(0);
    setIsPlayingBack(false);
  }, []);

  const stopSampleMp3 = useCallback(() => {
    const audio = sampleAudioRef.current;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
  }, []);

  /**
   * Immediately release mic tracks, stop recorder, MP3 sample & speech.
   * When `discard` is true, drops any in-flight recording cleanly (e.g. on exit or step change).
   */
  const stopAudioAndMic = useCallback(
    (discard: boolean) => {
      stopVietnameseSpeech();
      stopSampleMp3();
      setSpeakingMode(null);
      clearTimer();

      if (discard) {
        discardOnStopRef.current = true;
      }

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore recorder stop errors if already inactive
        }
      }

      if (discard) {
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];
        setIsRecording(false);
        setRecordingSeconds(0);
        revokePlaybackUrl();
      }
    },
    [clearTimer, revokePlaybackUrl, stopSampleMp3]
  );

  // Clean up speech, MP3, mic, and recorded blob whenever question changes or component unmounts
  useEffect(() => {
    setSpeechUnavailable(false);
    setMp3Error(null);
    setMicFallbackMessage(null);
    setRecordingSeconds(0);
    setIsRecording(false);
    return () => {
      stopAudioAndMic(true);
    };
  }, [question.id, stopAudioAndMic]);

  const handlePlaySample = (slow: boolean) => {
    // Pause self-playback if active
    if (audioElRef.current && !audioElRef.current.paused) {
      audioElRef.current.pause();
      setIsPlayingBack(false);
    }

    if (question.audioSrc) {
      stopVietnameseSpeech();
      setMp3Error(null);
      const audio = sampleAudioRef.current;
      if (!audio) return;

      try {
        audio.pause();
        audio.currentTime = 0;
        audio.playbackRate = slow ? 0.8 : 1.0;
        setSpeakingMode(slow ? 'slow' : 'normal');
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setSpeakingMode(null);
            setMp3Error(
              `Không phát được tệp âm thanh (${question.audioSrc}). Hãy thử bấm lại nút Nghe mẫu.`
            );
          });
        }
      } catch {
        setSpeakingMode(null);
        setMp3Error(`Không phát được tệp âm thanh (${question.audioSrc}).`);
      }
      return;
    }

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

  const handleStopRecording = useCallback(() => {
    clearTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        setIsRecording(false);
      }
    } else {
      stopMediaStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
      setIsRecording(false);
    }
  }, [clearTimer]);

  const handleStartRecording = async () => {
    stopVietnameseSpeech();
    setSpeakingMode(null);
    setMicFallbackMessage(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMicFallbackMessage(
        `Trình duyệt không hỗ trợ thu âm micro. Hãy nhìn tên “${termLabel}”, đọc thành tiếng rồi bấm “Đã nói theo” để tiếp tục.`
      );
      return;
    }

    // Revoke any previous take before starting a new recording
    revokePlaybackUrl();
    discardOnStopRef.current = false;
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = getSupportedRecordingMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recordingStartMsRef.current = Date.now();

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearTimer();
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);

        if (discardOnStopRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const elapsedSec = Math.max(
          1,
          Math.round((Date.now() - recordingStartMsRef.current) / 1000)
        );
        const blobType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: blobType });
        audioChunksRef.current = [];

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          recordedUrlRef.current = url;
          setRecordedUrl(url);
          setRecordedDuration(elapsedSec);
        }
      };

      recorder.onerror = () => {
        clearTimer();
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);
        setMicFallbackMessage(
          `Không thể ghi âm trên thiết bị lúc này. Bạn vẫn có thể đọc to “${termLabel}” rồi bấm “Đã nói theo”.`
        );
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - recordingStartMsRef.current) / 1000);
        setRecordingSeconds(secs);
        if (secs >= MAX_RECORDING_SECONDS) {
          handleStopRecording();
        }
      }, 250);
    } catch (err: any) {
      stopMediaStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
      setIsRecording(false);

      const errorName = err?.name || '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setMicFallbackMessage(
          `Quyền micro đang bị từ chối. Không sao cả — hãy đọc thành tiếng “${termLabel}” rồi bấm “Đã nói theo” để tiếp tục.`
        );
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setMicFallbackMessage(
          `Không tìm thấy micro trên thiết bị. Hãy đọc thành tiếng “${termLabel}” rồi bấm “Đã nói theo” để tiếp tục.`
        );
      } else {
        setMicFallbackMessage(
          `Chưa thể bật micro lúc này. Hãy nhìn tên “${termLabel}”, đọc thành tiếng rồi bấm “Đã nói theo” để tiếp tục.`
        );
      }
    }
  };

  const handleTogglePlayback = async () => {
    const audioEl = audioElRef.current;
    if (!audioEl || !recordedUrl) return;

    stopVietnameseSpeech();
    setSpeakingMode(null);

    if (isPlayingBack) {
      audioEl.pause();
      setIsPlayingBack(false);
      return;
    }

    try {
      audioEl.currentTime = 0;
      await audioEl.play();
      setIsPlayingBack(true);
    } catch {
      setIsPlayingBack(false);
    }
  };

  const handleConfirmSpoken = () => {
    stopAudioAndMic(true);
    onCompletePractice();
  };

  const handleContinueListenChoice = () => {
    stopAudioAndMic(true);
    onContinue();
  };

  const showVoiceFallbackBanner = !usesMp3Audio && (!hasViVoice || speechUnavailable);

  // ===========================================================================
  // MODE A: NGHE RỒI CHỌN ÁO (MP3 GỢI Ý HOẶC TTS)
  // ===========================================================================
  if (question.kind === 'listen_choose_garment') {
    const isCurrentCorrect = isChecked && selectedChoiceId === question.correctChoiceId;

    return (
      <div
        data-testid="listen-choose-panel"
        className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 sm:p-6 shadow-xs flex flex-col gap-5"
      >
        {question.audioSrc && (
          <audio
            ref={sampleAudioRef}
            key={question.audioSrc}
            src={question.audioSrc}
            preload="auto"
            data-testid="quiz-sample-audio"
            onEnded={() => setSpeakingMode(null)}
            onPause={() => {
              if (sampleAudioRef.current?.ended) {
                setSpeakingMode(null);
              }
            }}
            onError={() => {
              setSpeakingMode(null);
              setMp3Error(
                `Không tải được tệp âm thanh gợi ý (${question.audioSrc}).`
              );
            }}
            className="hidden"
          />
        )}

        {/* Top Audio Prompt Strip */}
        <div className="flex flex-col gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D]">
              Nghe rồi chọn áo
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug text-balance">
              {question.prompt}
            </h2>
          </div>

          <div className="rounded-xl bg-[#F3EAD7] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handlePlaySample(false)}
                data-testid="btn-play-sample"
                className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                  speakingMode === 'normal'
                    ? 'bg-[#822122] dark:bg-[#C0413B] text-[#FAF5EA] ring-2 ring-[#9E2A2B]/35'
                    : 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs'
                }`}
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>{speakingMode === 'normal' ? 'Đang phát...' : 'Nghe mẫu'}</span>
              </button>

              <button
                type="button"
                onClick={() => handlePlaySample(true)}
                data-testid="btn-play-slow"
                className={`min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  speakingMode === 'slow'
                    ? 'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D]'
                    : 'bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B]/60'
                }`}
              >
                <Volume1 className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>
                  {speakingMode === 'slow'
                    ? 'Đang phát 0,8×...'
                    : usesMp3Audio
                    ? 'Nghe chậm (0,8×)'
                    : 'Nghe chậm'}
                </span>
              </button>
            </div>

            {mp3Error && (
              <div
                role="alert"
                data-testid="audio-error-banner"
                className="flex items-start gap-2 rounded-lg bg-[#FBF0EE] dark:bg-[#311B19] border border-[#9E2A2B]/35 dark:border-[#D44D46]/45 px-3 py-2 text-xs text-[#7D1E1F] dark:text-[#F8D0CE]"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>{mp3Error}</span>
              </div>
            )}

            {showVoiceFallbackBanner && (
              <div
                role="status"
                data-testid="voice-fallback-banner"
                className="flex items-start gap-2 rounded-lg bg-[#FAF5EA] dark:bg-[#221B17] border border-[#D9CCB6] dark:border-[#3B2F27] px-3 py-2 text-xs text-[#594233] dark:text-[#D8C9B4]"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>
                  Trình duyệt chưa có giọng tiếng Việt (vi-VN). Đọc tên mẫu áo rồi chọn hình tương ứng:{' '}
                  <strong className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                    {termLabel}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 3 Visual Garment Choices */}
        <div
          className="grid grid-cols-3 gap-2.5 sm:gap-4"
          role="radiogroup"
          aria-label="Chọn hình mẫu cổ phục đúng"
        >
          {question.choices.map((choice, idx) => {
            const isSelected = selectedChoiceId === choice.id;
            const isCorrectOption = choice.id === question.correctChoiceId;
            const showAsCorrect = isChecked && isCorrectOption;
            const showAsWrongSelected = isChecked && isSelected && !isCorrectOption;

            let cardClasses =
              'bg-[#FCF8EE] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B] dark:hover:border-[#D44D46]';
            let badgeClasses =
              'bg-[#EFE6D5] dark:bg-[#2A221C] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27]';

            if (!isChecked && isSelected) {
              cardClasses =
                'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46]';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (showAsCorrect) {
              cardClasses =
                'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40] dark:border-[#52A368] ring-1 ring-[#2E6F40] dark:ring-[#52A368]';
              badgeClasses =
                'bg-[#2E6F40] dark:bg-[#52A368] text-white border-[#2E6F40] dark:border-[#52A368]';
            } else if (showAsWrongSelected) {
              cardClasses =
                'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B] dark:border-[#D44D46]';
              badgeClasses =
                'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
            } else if (isChecked) {
              cardClasses =
                'bg-[#FAF5EA]/60 dark:bg-[#1B1512]/50 border-[#D9CCB6]/70 dark:border-[#3B2F27]/70 opacity-65';
            }

            return (
              <button
                key={choice.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={isChecked ? choice.label : `Lựa chọn ${CHOICE_LETTERS[idx]}`}
                disabled={isChecked}
                data-choice-id={choice.id}
                data-correct={showAsCorrect ? 'true' : undefined}
                onClick={() => onSelectChoice(choice.id)}
                className={`relative rounded-xl border p-2 sm:p-3 flex flex-col items-center gap-2 transition-all duration-150 ${
                  isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
                } ${cardClasses}`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`w-6 h-6 rounded-md border text-[11px] font-extrabold flex items-center justify-center shrink-0 ${badgeClasses}`}
                  >
                    {showAsCorrect ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    ) : showAsWrongSelected ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      CHOICE_LETTERS[idx]
                    )}
                  </span>

                  {showAsCorrect && (
                    <span className="text-[10px] font-bold text-[#2E6F40] dark:text-[#78C28C] truncate">
                      Đúng
                    </span>
                  )}
                </div>

                {/* Garment Specimen Illustration (Studio PNG) */}
                <div className="w-full h-32 sm:h-44 rounded-lg bg-[#F3EAD7] dark:bg-[#17120F] paper-grain border border-[#E5DAC6] dark:border-[#2E241E] p-1.5 sm:p-2 flex items-center justify-center">
                  {choice.visual ? (
                    <QuizGarmentSpecimen
                      garmentId={choice.visual.garmentId}
                      alt={isChecked ? choice.label : `Mẫu cổ phục ${CHOICE_LETTERS[idx]}`}
                      className="w-full h-full max-h-36"
                    />
                  ) : null}
                </div>

                {/* Reveal garment name after checking */}
                <div className="w-full text-center min-h-[2rem] flex items-center justify-center">
                  {isChecked ? (
                    <span
                      className={`text-[11px] sm:text-xs font-bold leading-snug line-clamp-2 ${
                        showAsCorrect
                          ? 'text-[#1D4B2B] dark:text-[#DCF2E1]'
                          : showAsWrongSelected
                          ? 'text-[#7D1E1F] dark:text-[#F8D0CE]'
                          : 'text-[#594233] dark:text-[#D8C9B4]'
                      }`}
                    >
                      {choice.label}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#7A6352] dark:text-[#B9A791]">
                      Mẫu {CHOICE_LETTERS[idx]}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback Panel */}
        {isChecked && (
          <div
            role="status"
            aria-live="polite"
            data-testid="quiz-feedback-panel"
            className={`rounded-xl border p-4 space-y-2 ${
              isCurrentCorrect
                ? 'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40]/45 dark:border-[#52A368]/50 text-[#1D4B2B] dark:text-[#DCF2E1]'
                : 'bg-[#FDECEC] dark:bg-[#2F1818] border-[#9E2A2B]/45 dark:border-[#D44D46]/50 text-[#7D1E1F] dark:text-[#F8D0CE]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6F40] dark:text-[#78C28C]" />
                  <span>Chính xác! Đó là {termLabel}.</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                  <span>Chưa đúng — đáp án là {termLabel}.</span>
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

        {/* Footer Action */}
        <div className="pt-2 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-end">
          {!isChecked ? (
            <button
              type="button"
              disabled={!selectedChoiceId}
              onClick={onCheckAnswer}
              className={`w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                selectedChoiceId
                  ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs active:scale-[0.99] cursor-pointer'
                  : 'bg-[#E5DAC6] dark:bg-[#2A221C] text-[#8F7B68] dark:text-[#726356] cursor-not-allowed'
              }`}
            >
              <span>Kiểm tra</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleContinueListenChoice}
              className="w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{isLastQuestion ? 'Xem kết quả' : 'Tiếp tục'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MODE B: NGHE RỒI NÓI THEO (2 LƯỢT TỰ ĐỐI CHIẾU)
  // ===========================================================================
  return (
    <div
      data-testid="listen-repeat-panel"
      className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 sm:p-6 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch"
    >
      {/* Left / Top: Catalog Garment Visual */}
      <div className="lg:col-span-5 flex flex-col">
        <QuizVisualStage visual={question.visual} />
      </div>

      {/* Right / Bottom: Term Display + Listen/Slow/Record/Playback + Confirm */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-5 min-w-0">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D]">
              Nghe rồi nói theo · Tự đối chiếu
            </p>
            <h2
              data-testid="speak-target-term"
              className="font-editorial text-3xl sm:text-4xl font-extrabold text-[#2F2016] dark:text-[#F4ECDD] leading-tight"
            >
              {termLabel}
            </h2>
            {question.speakingHint && (
              <p className="text-xs sm:text-sm text-[#594233] dark:text-[#D8C9B4] leading-relaxed">
                {question.speakingHint}
              </p>
            )}
          </div>

          {/* Controls: Nghe mẫu, Nghe chậm, Thu âm / Dừng thu */}
          <div className="rounded-xl bg-[#F3EAD7] dark:bg-[#1B1512] border border-[#D9CCB6] dark:border-[#3B2F27] p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handlePlaySample(false)}
                disabled={isRecording}
                data-testid="btn-play-sample"
                className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm border flex items-center gap-2 transition-colors ${
                  isRecording
                    ? 'opacity-50 cursor-not-allowed bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#7A6352]'
                    : speakingMode === 'normal'
                    ? 'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D] cursor-pointer'
                    : 'bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] cursor-pointer'
                }`}
              >
                <Volume2 className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>{speakingMode === 'normal' ? 'Đang phát...' : 'Nghe mẫu'}</span>
              </button>

              <button
                type="button"
                onClick={() => handlePlaySample(true)}
                disabled={isRecording}
                data-testid="btn-play-slow"
                className={`min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm border flex items-center gap-1.5 transition-colors ${
                  isRecording
                    ? 'opacity-50 cursor-not-allowed bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#7A6352]'
                    : speakingMode === 'slow'
                    ? 'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] text-[#9E2A2B] dark:text-[#E5736D] cursor-pointer'
                    : 'bg-[#FAF5EA] dark:bg-[#221B17] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] cursor-pointer'
                }`}
              >
                <Volume1 className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>{speakingMode === 'slow' ? 'Đang đọc chậm...' : 'Nghe chậm'}</span>
              </button>

              {!isRecording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  data-testid="btn-record-voice"
                  className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                    recordedUrl
                      ? 'bg-[#FAF5EA] dark:bg-[#221B17] border border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B]'
                      : 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs'
                  }`}
                >
                  {recordedUrl ? (
                    <>
                      <RotateCcw className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                      <span>Thu lại</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 shrink-0" />
                      <span>Thu âm</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  data-testid="btn-stop-record"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2F2016] dark:bg-[#F4ECDD] text-[#FAF5EA] dark:text-[#2F2016] font-bold text-sm flex items-center gap-2 shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current shrink-0 text-[#E5736D] dark:text-[#9E2A2B]" />
                  <span>Dừng thu · {formatDuration(recordingSeconds)}</span>
                </button>
              )}
            </div>

            {/* Live Recording Status */}
            {isRecording && (
              <div
                role="status"
                aria-live="polite"
                data-testid="recording-active-indicator"
                className="flex items-center gap-2 text-xs font-semibold text-[#9E2A2B] dark:text-[#E5736D]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#9E2A2B] dark:bg-[#E5736D] animate-pulse shrink-0" />
                <span>Đang thu âm trong trình duyệt — hãy đọc rõ “{termLabel}”, xong bấm Dừng thu.</span>
              </div>
            )}

            {/* Recorded Self-Playback Bar */}
            {recordedUrl && !isRecording && (
              <div
                data-testid="recording-playback-box"
                className="rounded-xl bg-[#FAF5EA] dark:bg-[#221B17] border border-[#2E6F40]/45 dark:border-[#52A368]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <audio
                  ref={audioElRef}
                  src={recordedUrl}
                  onEnded={() => setIsPlayingBack(false)}
                  onPause={() => setIsPlayingBack(false)}
                  className="hidden"
                />

                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={handleTogglePlayback}
                    data-testid="btn-playback-voice"
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#2E6F40] dark:bg-[#52A368] hover:brightness-110 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {isPlayingBack ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        <span>Nghe lại giọng mình</span>
                      </>
                    )}
                  </button>

                  <span className="text-xs font-medium text-[#594233] dark:text-[#D8C9B4] tabular-nums">
                    Bản thu {formatDuration(recordedDuration)}
                  </span>
                </div>
              </div>
            )}

            {/* Graceful Fallbacks (Missing vi-VN Voice or Denied/Unavailable Mic) */}
            {showVoiceFallbackBanner && (
              <div
                role="status"
                data-testid="voice-fallback-banner"
                className="flex items-start gap-2 rounded-lg bg-[#FAF5EA] dark:bg-[#221B17] border border-[#D9CCB6] dark:border-[#3B2F27] px-3 py-2 text-xs text-[#594233] dark:text-[#D8C9B4]"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>
                  Trình duyệt chưa có giọng tiếng Việt (vi-VN). Hãy nhìn tên{' '}
                  <strong className="font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                    “{termLabel}”
                  </strong>{' '}
                  và tự đọc thành tiếng rồi bấm <strong>Đã nói theo</strong>.
                </span>
              </div>
            )}

            {micFallbackMessage && (
              <div
                role="status"
                data-testid="mic-fallback-banner"
                className="flex items-start gap-2 rounded-lg bg-[#FBF0EE] dark:bg-[#311B19] border border-[#9E2A2B]/35 dark:border-[#D44D46]/45 px-3 py-2 text-xs text-[#7D1E1F] dark:text-[#F8D0CE]"
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                <span>{micFallbackMessage}</span>
              </div>
            )}
          </div>

          <p className="text-xs text-[#7A6352] dark:text-[#B9A791] leading-relaxed">
            Lượt này dùng để tự đối chiếu phát âm — điểm bài chỉ tính trên các câu có đáp án. Bản thu chỉ lưu tạm trong trình duyệt và sẽ xóa khi chuyển lượt.
          </p>
        </div>

        {/* Footer Action: Always lets learner continue via "Đã nói theo" */}
        <div className="pt-2 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-end">
          <button
            type="button"
            disabled={isRecording}
            onClick={handleConfirmSpoken}
            data-testid="btn-confirm-spoken"
            className={`w-full sm:w-auto sm:min-w-[190px] min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              isRecording
                ? 'bg-[#E5DAC6] dark:bg-[#2A221C] text-[#8F7B68] dark:text-[#726356] cursor-not-allowed'
                : 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs active:scale-[0.99] cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{isLastQuestion ? 'Đã nói theo · Xem kết quả' : 'Đã nói theo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
