/**
 * HeritageQuiz Component - Tab "Quiz Cổ Phục" (TradAI Stylist)
 * 3 Chặng × 3 Bài = 9 bài học ngắn theo nhịp Duolingo, đồng bộ nền giấy ngà & đỏ son:
 *  - Chặng 1: Nhận diện áo (nhìn hình, nghe chọn hình, ghép cặp chạm, nói theo)
 *  - Chặng 2: Nhìn kỹ chi tiết (phóng cận cảnh, chạm vị trí cổ/vạt/tay/khuy/túi, so sánh & nói theo)
 *  - Chặng 3: Phối đồ theo dịp (tình huống văn hóa, phụ kiện & mũ nón, ứng xử & sắc màu)
 *
 * Reuses existing localStorage progress (`tradai_heritage_quiz_progress_v1`),
 * displays "Đúng X/Y" on completed cards, highlights "Bài tiếp theo",
 * shows immediate "Chi tiết cần nhớ" feedback, and provides "Ôn câu sai" + "Sang bài tiếp theo".
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  GraduationCap,
  Lightbulb,
  Mic,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  getNextLessonAfter,
  getNextRecommendedLesson,
  getStageForLesson,
  HERITAGE_QUIZ_LESSONS,
  HERITAGE_QUIZ_STAGES,
  isGradedQuestion,
  loadQuizProgress,
  QuizLesson,
  QuizLessonId,
  QuizProgressMap,
  QuizQuestion,
  resolveQuestionSources,
  saveQuizProgress,
} from '../../data/heritageQuizData';
import { useCatalogStore } from '../../store/useCatalogStore';
import { stopVietnameseSpeech } from '../../utils/quizAudio';
import { ListenRepeatPanel } from './ListenRepeatPanel';
import { LocateDetailPanel } from './LocateDetailPanel';
import { MatchPairsPanel } from './MatchPairsPanel';
import { QuizVisualStage } from './QuizVisualStage';

type SessionMode = 'full' | 'review';

interface ActiveSession {
  lessonId: QuizLessonId;
  mode: SessionMode;
  questions: QuizQuestion[];
  currentIndex: number;
  selectedChoiceId: string | null;
  isChecked: boolean;
  /** Map of graded questionId -> whether the user answered correctly in this session */
  answers: Record<string, boolean>;
  /** Map of self-check practice turnId -> completed */
  practiceCompleted: Record<string, boolean>;
  finished: boolean;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'];

export const HeritageQuiz: React.FC = () => {
  const allItems = useCatalogStore((s) => s.allItems);
  const [progress, setProgress] = useState<QuizProgressMap>(() => loadQuizProgress());
  const [session, setSession] = useState<ActiveSession | null>(null);

  // Sync if localStorage is updated externally & cancel speech on unmount
  useEffect(() => {
    setProgress(loadQuizProgress());
    return () => {
      stopVietnameseSpeech();
    };
  }, []);

  const completedLessonCount = useMemo(
    () => HERITAGE_QUIZ_LESSONS.filter((lesson) => progress[lesson.id]?.completed).length,
    [progress]
  );

  const nextRecommendedLesson = useMemo(
    () => getNextRecommendedLesson(progress),
    [progress]
  );

  const nextRecommendedStage = useMemo(
    () => getStageForLesson(nextRecommendedLesson),
    [nextRecommendedLesson]
  );

  const activeLesson: QuizLesson | null = useMemo(() => {
    if (!session) return null;
    return HERITAGE_QUIZ_LESSONS.find((l) => l.id === session.lessonId) || null;
  }, [session]);

  const activeStage = useMemo(
    () => (activeLesson ? getStageForLesson(activeLesson) : undefined),
    [activeLesson]
  );

  const exitSession = () => {
    stopVietnameseSpeech();
    setSession(null);
  };

  const startLesson = (lesson: QuizLesson) => {
    stopVietnameseSpeech();
    setSession({
      lessonId: lesson.id,
      mode: 'full',
      questions: lesson.questions,
      currentIndex: 0,
      selectedChoiceId: null,
      isChecked: false,
      answers: {},
      practiceCompleted: {},
      finished: false,
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const startReviewWrong = (lesson: QuizLesson, wrongIds: string[]) => {
    const missedQuestions = lesson.questions.filter(
      (q) => isGradedQuestion(q) && wrongIds.includes(q.id)
    );
    if (missedQuestions.length === 0) return;

    stopVietnameseSpeech();
    setSession({
      lessonId: lesson.id,
      mode: 'review',
      questions: missedQuestions,
      currentIndex: 0,
      selectedChoiceId: null,
      isChecked: false,
      answers: {},
      practiceCompleted: {},
      finished: false,
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectChoice = (choiceId: string) => {
    if (!session || session.isChecked || session.finished) return;
    setSession({ ...session, selectedChoiceId: choiceId });
  };

  const handleCheckAnswer = () => {
    if (!session || !session.selectedChoiceId || session.isChecked) return;
    const currentQuestion = session.questions[session.currentIndex];
    if (!currentQuestion) return;

    const isCorrect = session.selectedChoiceId === currentQuestion.correctChoiceId;
    setSession({
      ...session,
      isChecked: true,
      answers: {
        ...session.answers,
        [currentQuestion.id]: isCorrect,
      },
    });
  };

  /** Direct result submission for interactive multi-item turns (e.g. match_pairs) */
  const handleDirectResult = (isCorrect: boolean) => {
    if (!session || session.isChecked) return;
    const currentQuestion = session.questions[session.currentIndex];
    if (!currentQuestion) return;

    setSession({
      ...session,
      isChecked: true,
      answers: {
        ...session.answers,
        [currentQuestion.id]: isCorrect,
      },
    });
  };

  const persistCompletedSession = (completedSession: ActiveSession) => {
    const lesson = HERITAGE_QUIZ_LESSONS.find((l) => l.id === completedSession.lessonId);
    if (!lesson) return;

    const existing = progress[lesson.id];
    const nowIso = new Date().toISOString();
    const gradedLessonQuestions = lesson.questions.filter(isGradedQuestion);

    if (completedSession.mode === 'full') {
      const correctCount = gradedLessonQuestions.filter(
        (q) => completedSession.answers[q.id] === true
      ).length;
      const wrongIds = gradedLessonQuestions
        .filter((q) => completedSession.answers[q.id] !== true)
        .map((q) => q.id);

      const nextProgress: QuizProgressMap = {
        ...progress,
        [lesson.id]: {
          completed: true,
          lastScore: correctCount,
          bestScore: Math.max(existing?.bestScore ?? 0, correctCount),
          totalQuestions: gradedLessonQuestions.length,
          wrongQuestionIds: wrongIds,
          reviewedAllMistakes: wrongIds.length === 0,
          updatedAt: nowIso,
        },
      };
      setProgress(nextProgress);
      saveQuizProgress(nextProgress);
    } else {
      // Review session: remove newly mastered questions from remaining wrongQuestionIds
      const stillWrongIds = completedSession.questions
        .filter((q) => isGradedQuestion(q) && completedSession.answers[q.id] !== true)
        .map((q) => q.id);

      const previousWrong = existing?.wrongQuestionIds || [];
      const reviewedSet = new Set(completedSession.questions.map((q) => q.id));
      const remainingUnreviewed = previousWrong.filter((id) => !reviewedSet.has(id));
      const nextWrongIds = [...remainingUnreviewed, ...stillWrongIds];

      const nextProgress: QuizProgressMap = {
        ...progress,
        [lesson.id]: {
          completed: existing?.completed ?? true,
          lastScore: existing?.lastScore ?? gradedLessonQuestions.length - nextWrongIds.length,
          bestScore: Math.max(
            existing?.bestScore ?? 0,
            gradedLessonQuestions.length - nextWrongIds.length
          ),
          totalQuestions: gradedLessonQuestions.length,
          wrongQuestionIds: nextWrongIds,
          reviewedAllMistakes: nextWrongIds.length === 0,
          updatedAt: nowIso,
        },
      };
      setProgress(nextProgress);
      saveQuizProgress(nextProgress);
    }
  };

  const handleContinue = () => {
    if (!session || !session.isChecked) return;
    stopVietnameseSpeech();

    const isLastQuestion = session.currentIndex >= session.questions.length - 1;
    if (isLastQuestion) {
      const finishedSession: ActiveSession = {
        ...session,
        finished: true,
      };
      persistCompletedSession(finishedSession);
      setSession(finishedSession);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setSession({
      ...session,
      currentIndex: session.currentIndex + 1,
      selectedChoiceId: null,
      isChecked: false,
    });
  };

  const handleCompletePractice = () => {
    if (!session || session.finished) return;
    const currentQuestion = session.questions[session.currentIndex];
    if (!currentQuestion) return;

    stopVietnameseSpeech();
    const updatedPractice = {
      ...session.practiceCompleted,
      [currentQuestion.id]: true,
    };

    const isLastQuestion = session.currentIndex >= session.questions.length - 1;
    if (isLastQuestion) {
      const finishedSession: ActiveSession = {
        ...session,
        practiceCompleted: updatedPractice,
        finished: true,
      };
      persistCompletedSession(finishedSession);
      setSession(finishedSession);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setSession({
      ...session,
      practiceCompleted: updatedPractice,
      currentIndex: session.currentIndex + 1,
      selectedChoiceId: null,
      isChecked: false,
    });
  };

  // ===========================================================================
  // VIEW 1: 3-STAGE × 3-LESSON HUB (9 LESSONS + "BÀI TIẾP THEO" SPOTLIGHT)
  // ===========================================================================
  if (!session || !activeLesson) {
    const nextRecord = progress[nextRecommendedLesson.id];
    const nextHasMistakesOnly =
      Boolean(nextRecord?.completed) && (nextRecord?.wrongQuestionIds?.length ?? 0) > 0;
    const nextGradedCount = nextRecommendedLesson.questions.filter(isGradedQuestion).length;
    const nextPracticeCount = nextRecommendedLesson.questions.length - nextGradedCount;

    return (
      <section
        aria-label="Quiz Cổ Phục"
        className="w-full max-w-6xl mx-auto flex flex-col gap-6 pb-20 lg:pb-8 min-w-0"
      >
        {/* Editorial Header + Overall 9-Lesson Progress */}
        <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-xs">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#7A6352] dark:text-[#B9A791]">
              Lộ trình Việt phục · {HERITAGE_QUIZ_STAGES.length} chặng · {HERITAGE_QUIZ_LESSONS.length} bài học
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#2F2016] dark:text-[#F4ECDD] text-balance">
              Quiz Cổ Phục
            </h1>
            <p className="text-sm text-[#594233] dark:text-[#D8C9B4] leading-relaxed">
              Học nhanh từng lượt: nhận diện dáng áo, chạm tìm chi tiết cổ vạt tay khuy và chọn cách phối hợp dịp lễ.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#D9CCB6]/70 dark:border-[#3B2F27]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2F2016] dark:text-[#F4ECDD] tabular-nums">
              <GraduationCap className="w-4 h-4 text-[#9E2A2B] dark:text-[#E5736D]" />
              <span>
                Đã hoàn thành {completedLessonCount}/{HERITAGE_QUIZ_LESSONS.length} bài
              </span>
            </div>
            {/* 9-Segment Progress Meter */}
            <div className="flex items-center gap-1 w-48" aria-hidden="true">
              {HERITAGE_QUIZ_LESSONS.map((lesson) => {
                const isDone = Boolean(progress[lesson.id]?.completed);
                const isNext = lesson.id === nextRecommendedLesson.id && !isDone;
                return (
                  <span
                    key={lesson.id}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      isDone
                        ? 'bg-[#2E6F40] dark:bg-[#52A368]'
                        : isNext
                        ? 'bg-[#9E2A2B] dark:bg-[#D44D46]'
                        : 'bg-[#E2D6BF] dark:bg-[#352A23]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* "Bài tiếp theo" Spotlight Banner */}
        <div
          data-testid="next-lesson-spotlight"
          data-next-lesson-id={nextRecommendedLesson.id}
          className="bg-[#FBF3E8] dark:bg-[#281E1A] rounded-2xl border-2 border-[#9E2A2B]/65 dark:border-[#D44D46]/70 p-4 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center"
        >
          <div className="md:col-span-4 lg:col-span-3">
            <QuizVisualStage
              visual={nextRecommendedLesson.previewVisual}
              compact={true}
              className="h-36 sm:h-40"
            />
          </div>

          <div className="md:col-span-8 lg:col-span-9 flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1 font-extrabold text-[#9E2A2B] dark:text-[#E5736D]">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Bài tiếp theo</span>
              </span>
              <span className="text-[#C5B293] dark:text-[#56463B]">·</span>
              <span className="font-semibold text-[#594233] dark:text-[#D8C9B4]">
                {nextRecommendedStage
                  ? `Chặng ${nextRecommendedStage.stageNumber}: ${nextRecommendedStage.title}`
                  : ''}{' '}
                — {nextRecommendedLesson.orderLabel}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug">
                {nextRecommendedLesson.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#594233] dark:text-[#D8C9B4] leading-relaxed max-w-2xl">
                {nextRecommendedLesson.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs font-medium text-[#7A6352] dark:text-[#B9A791] tabular-nums">
                {nextRecommendedLesson.questions.length}{' '}
                {nextRecommendedLesson.unitLabel || 'câu'}
                {nextPracticeCount > 0 ? ` (${nextGradedCount} tính điểm · ${nextPracticeCount} nói theo)` : ''} ·{' '}
                {nextRecommendedLesson.formatHint}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  data-testid="btn-start-next-spotlight"
                  onClick={() =>
                    nextHasMistakesOnly && nextRecord
                      ? startReviewWrong(nextRecommendedLesson, nextRecord.wrongQuestionIds)
                      : startLesson(nextRecommendedLesson)
                  }
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.99] cursor-pointer"
                >
                  <span>
                    {nextHasMistakesOnly
                      ? `Ôn câu sai · ${nextRecommendedLesson.orderLabel}`
                      : completedLessonCount === 0
                      ? 'Bắt đầu ngay'
                      : 'Học bài tiếp theo'}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Stages × 3 Lessons */}
        <div className="flex flex-col gap-7">
          {HERITAGE_QUIZ_STAGES.map((stage) => {
            const stageLessons = HERITAGE_QUIZ_LESSONS.filter((l) => l.stageId === stage.id);
            const stageCompletedCount = stageLessons.filter((l) => progress[l.id]?.completed).length;

            return (
              <section
                key={stage.id}
                data-stage-id={stage.id}
                aria-label={`Chặng ${stage.stageNumber}: ${stage.title}`}
                className="flex flex-col gap-3.5"
              >
                {/* Stage Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#D9CCB6] dark:border-[#3B2F27]">
                  <div className="space-y-0.5">
                    <p className="text-xs font-extrabold text-[#9E2A2B] dark:text-[#E5736D] tracking-wide">
                      CHẶNG {stage.stageNumber}
                    </p>
                    <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD]">
                      {stage.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#594233] dark:text-[#D8C9B4]">
                      {stage.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold text-[#594233] dark:text-[#D8C9B4] tabular-nums">
                      Hoàn thành {stageCompletedCount}/{stageLessons.length} bài
                    </span>
                    <div className="flex items-center gap-1 w-16" aria-hidden="true">
                      {stageLessons.map((l) => (
                        <span
                          key={l.id}
                          className={`h-1.5 flex-1 rounded-full ${
                            progress[l.id]?.completed
                              ? 'bg-[#2E6F40] dark:bg-[#52A368]'
                              : l.id === nextRecommendedLesson.id
                              ? 'bg-[#9E2A2B] dark:bg-[#D44D46]'
                              : 'bg-[#E2D6BF] dark:bg-[#352A23]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3 Lesson Cards per Stage */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {stageLessons.map((lesson) => {
                    const record = progress[lesson.id];
                    const isCompleted = Boolean(record?.completed);
                    const isNextRecommended = lesson.id === nextRecommendedLesson.id;
                    const remainingWrongCount = record?.wrongQuestionIds?.length ?? 0;
                    const unitLabel = lesson.unitLabel || 'câu';

                    return (
                      <article
                        key={lesson.id}
                        data-lesson-id={lesson.id}
                        data-next-lesson={isNextRecommended ? 'true' : undefined}
                        className={`bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border transition-all duration-150 flex flex-col justify-between p-4 shadow-xs ${
                          isNextRecommended && !isCompleted
                            ? 'border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B]/35 dark:ring-[#D44D46]/45'
                            : isCompleted
                            ? 'border-[#2E6F40]/45 dark:border-[#52A368]/45'
                            : 'border-[#D9CCB6] dark:border-[#3B2F27] hover:border-[#9E2A2B]/60 dark:hover:border-[#D44D46]/60'
                        }`}
                      >
                        <div className="flex flex-col gap-3.5">
                          {/* Garment Preview Frame */}
                          <QuizVisualStage
                            visual={lesson.previewVisual}
                            compact={true}
                            className="h-36 sm:h-40"
                          />

                          {/* Quiet Editorial Metadata */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#7A6352] dark:text-[#B9A791] tabular-nums">
                                {lesson.orderLabel}
                              </span>

                              {isCompleted && record ? (
                                <span
                                  data-testid={`lesson-completed-${lesson.id}`}
                                  className="inline-flex items-center gap-1 font-bold text-[#2E6F40] dark:text-[#78C28C] tabular-nums"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Đúng {record.lastScore}/{record.totalQuestions}
                                  </span>
                                </span>
                              ) : isNextRecommended ? (
                                <span
                                  data-testid="card-next-badge"
                                  className="font-extrabold text-[#9E2A2B] dark:text-[#E5736D]"
                                >
                                  Bài tiếp theo
                                </span>
                              ) : null}
                            </div>

                            <h3 className="font-editorial text-lg font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug">
                              {lesson.title}
                            </h3>

                            <p className="text-xs text-[#594233] dark:text-[#D8C9B4] leading-relaxed">
                              {lesson.subtitle}
                            </p>

                            <p
                              data-testid={`lesson-meta-${lesson.id}`}
                              className="text-[11px] font-semibold text-[#7A6352] dark:text-[#B9A791] pt-0.5 tabular-nums"
                            >
                              {lesson.questions.length} {unitLabel} · {lesson.formatHint}
                            </p>
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="mt-4 pt-3.5 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => startLesson(lesson)}
                            className={`w-full min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
                              isNextRecommended && !isCompleted
                                ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs'
                                : isCompleted
                                ? 'bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#E5D8C0] dark:hover:bg-[#2A221C] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27]'
                                : 'bg-[#9E2A2B]/90 dark:bg-[#D44D46]/90 hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA]'
                            }`}
                          >
                            <span>
                              {isCompleted
                                ? 'Làm lại bài'
                                : isNextRecommended
                                ? 'Học bài tiếp theo'
                                : 'Bắt đầu'}
                            </span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>

                          {isCompleted && remainingWrongCount > 0 && record && (
                            <button
                              type="button"
                              onClick={() => startReviewWrong(lesson, record.wrongQuestionIds)}
                              className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FBF0EE] dark:bg-[#311B19] hover:bg-[#F5E0DC] dark:hover:bg-[#3D2220] text-[#9E2A2B] dark:text-[#E5736D] border border-[#9E2A2B]/30 dark:border-[#D44D46]/40 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                              <span>Ôn câu sai ({remainingWrongCount})</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    );
  }

  // ===========================================================================
  // VIEW 2: END-OF-LESSON SUMMARY ("ÔN CÂU SAI" + "SANG BÀI TIẾP THEO")
  // ===========================================================================
  if (session.finished) {
    const gradedInSession = session.questions.filter(isGradedQuestion);
    const practiceInSession = session.questions.filter((q) => !isGradedQuestion(q));
    const totalGradedInSession = gradedInSession.length;
    const correctInSession = gradedInSession.filter(
      (q) => session.answers[q.id] === true
    ).length;
    const wrongQuestionsInSession = gradedInSession.filter(
      (q) => session.answers[q.id] !== true
    );
    const wrongIdsInSession = wrongQuestionsInSession.map((q) => q.id);
    const nextLesson = getNextLessonAfter(activeLesson.id);

    const headlineMessage =
      session.mode === 'review'
        ? wrongIdsInSession.length === 0
          ? 'Đã ôn xong toàn bộ câu sai!'
          : 'Còn vài câu cần nhớ thêm'
        : correctInSession === totalGradedInSession
        ? 'Xuất sắc! Bạn rất am hiểu cổ phục Việt'
        : correctInSession >= Math.ceil(totalGradedInSession * 0.6)
        ? 'Hoàn thành bài học!'
        : 'Khởi đầu tốt — thử ôn lại các câu sai nhé';

    const stripColsClass =
      session.questions.length === 6
        ? 'grid-cols-3 sm:grid-cols-6'
        : session.questions.length === 4
        ? 'grid-cols-4'
        : session.questions.length === 3
        ? 'grid-cols-3 max-w-sm mx-auto'
        : session.questions.length === 2
        ? 'grid-cols-2 max-w-xs mx-auto'
        : session.questions.length === 1
        ? 'grid-cols-1 max-w-[140px] mx-auto'
        : 'grid-cols-5';

    return (
      <section
        aria-label="Kết quả bài học"
        className="w-full max-w-2xl mx-auto pb-24 lg:pb-8 min-w-0"
      >
        <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-6 sm:p-8 shadow-xs flex flex-col items-center text-center gap-5">
          {/* Score Display */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#7A6352] dark:text-[#B9A791]">
              {activeStage ? `Chặng ${activeStage.stageNumber} · ` : ''}
              {activeLesson.orderLabel} · {activeLesson.title}
              {session.mode === 'review' ? ' · Ôn câu sai' : ''}
            </p>

            <div
              data-testid="quiz-summary-score"
              className="font-editorial text-4xl sm:text-5xl font-extrabold text-[#9E2A2B] dark:text-[#E5736D] tabular-nums leading-none py-1"
            >
              Đúng {correctInSession}/{totalGradedInSession}
            </div>

            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] text-balance">
              {headlineMessage}
            </h2>

            {practiceInSession.length > 0 && (
              <p className="text-xs text-[#594233] dark:text-[#D8C9B4]">
                Điểm tính từ {totalGradedInSession} lượt có đáp án · {practiceInSession.length} lượt nói theo đã tính vào tiến độ hoàn thành.
              </p>
            )}

            <p className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[#2E6F40] dark:text-[#78C28C]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Tiến độ đã được lưu vào trình duyệt.</span>
            </p>
          </div>

          {/* Turn-by-turn Result Strip */}
          <div className="w-full max-w-md pt-2">
            <div className={`grid gap-2 ${stripColsClass}`}>
              {session.questions.map((q, idx) => {
                if (!isGradedQuestion(q)) {
                  return (
                    <div
                      key={q.id}
                      aria-label={`Lượt ${idx + 1}: Đã luyện nói theo`}
                      className="rounded-xl py-2.5 px-2 border flex flex-col items-center justify-center gap-1 bg-[#F3EAD7] dark:bg-[#2A221C] border-[#C89B42]/50 dark:border-[#D8A94E]/45 text-[#7A5416] dark:text-[#E4C27A]"
                    >
                      <Mic className="w-4 h-4" />
                      <span className="text-[11px] font-bold tabular-nums">Nói {idx + 1}</span>
                    </div>
                  );
                }

                const ok = session.answers[q.id] === true;
                return (
                  <div
                    key={q.id}
                    aria-label={`Lượt ${idx + 1}: ${ok ? 'Đúng' : 'Sai'}`}
                    className={`rounded-xl py-2.5 px-2 border flex flex-col items-center justify-center gap-1 ${
                      ok
                        ? 'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40]/40 dark:border-[#52A368]/45 text-[#2E6F40] dark:text-[#78C28C]'
                        : 'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B]/40 dark:border-[#D44D46]/45 text-[#9E2A2B] dark:text-[#E5736D]'
                    }`}
                  >
                    {ok ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span className="text-[11px] font-bold tabular-nums">Lượt {idx + 1}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="w-full max-w-md flex flex-col gap-2.5 pt-3 border-t border-[#D9CCB6]/80 dark:border-[#3B2F27]">
            {wrongIdsInSession.length > 0 && (
              <button
                type="button"
                data-testid="btn-review-wrong"
                onClick={() => startReviewWrong(activeLesson, wrongIdsInSession)}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.99] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Ôn câu sai ({wrongIdsInSession.length})</span>
              </button>
            )}

            {nextLesson && (
              <button
                type="button"
                data-testid="btn-next-lesson"
                onClick={() => startLesson(nextLesson)}
                className={`w-full min-h-[48px] px-5 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer ${
                  wrongIdsInSession.length === 0
                    ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs'
                    : 'bg-[#FBF0EE] dark:bg-[#311B19] hover:bg-[#F5E0DC] dark:hover:bg-[#3D2220] text-[#9E2A2B] dark:text-[#E5736D] border border-[#9E2A2B]/35 dark:border-[#D44D46]/45'
                }`}
              >
                <span>
                  Sang bài tiếp theo · {nextLesson.orderLabel}: {nextLesson.title}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => startLesson(activeLesson)}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#EFE6D5] dark:bg-[#1B1512] hover:bg-[#E5D8C0] dark:hover:bg-[#2A221C] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27] font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Làm lại bài</span>
              </button>

              <button
                type="button"
                onClick={exitSession}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  !nextLesson && wrongIdsInSession.length === 0
                    ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs'
                    : 'bg-[#FAF5EA] dark:bg-[#221B17] hover:bg-[#EFE6D5] dark:hover:bg-[#2A221C] text-[#2F2016] dark:text-[#F4ECDD] border border-[#D9CCB6] dark:border-[#3B2F27]'
                }`}
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Danh sách bài học</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ===========================================================================
  // VIEW 3: SINGLE-TURN PLAYER (ONE INTERACTION PER SCREEN + PROGRESS BAR)
  // ===========================================================================
  const currentQuestion = session.questions[session.currentIndex];
  const totalQuestions = session.questions.length;
  const isLastQuestion = session.currentIndex >= totalQuestions - 1;
  const isCurrentCorrect =
    session.isChecked && session.selectedChoiceId === currentQuestion.correctChoiceId;
  const questionSources = resolveQuestionSources(currentQuestion, allItems);
  const progressUnit = activeLesson.unitLabel === 'lượt' ? 'Lượt' : 'Câu';
  const isListenRepeatTurn =
    currentQuestion.kind === 'listen_choose_garment' ||
    currentQuestion.kind === 'listen_and_repeat';
  const isMatchPairsTurn = currentQuestion.kind === 'match_pairs';
  const isLocateDetailTurn = currentQuestion.kind === 'locate_detail';

  return (
    <section
      aria-label={`${activeLesson.title} - ${progressUnit} ${session.currentIndex + 1} trên ${totalQuestions}`}
      className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-5 pb-24 lg:pb-6 min-w-0"
    >
      {/* Top Lesson Progress Bar */}
      <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-4 shadow-xs">
        <button
          type="button"
          onClick={exitSession}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-[#594233] dark:text-[#D8C9B4] hover:text-[#2F2016] dark:hover:text-[#F4ECDD] hover:bg-[#EFE6D5] dark:hover:bg-[#1B1512] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Thoát</span>
        </button>

        {/* Segmented Step Bar */}
        <div className="flex-1 flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#594233] dark:text-[#D8C9B4] truncate">
              {session.mode === 'review'
                ? `Ôn câu sai · ${activeLesson.orderLabel}: ${activeLesson.title}`
                : `${activeStage ? `Chặng ${activeStage.stageNumber} · ` : ''}${activeLesson.orderLabel}: ${activeLesson.title}`}
            </span>
            <span
              data-testid="quiz-progress-label"
              className="font-bold text-[#9E2A2B] dark:text-[#E5736D] whitespace-nowrap shrink-0 tabular-nums"
            >
              {progressUnit} {session.currentIndex + 1}/{totalQuestions}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5"
            role="progressbar"
            aria-valuenow={session.currentIndex + (session.isChecked ? 1 : 0)}
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
          >
            {session.questions.map((q, idx) => {
              const answeredResult = session.answers[q.id];
              const practiceDone = session.practiceCompleted[q.id];
              const isCurrent = idx === session.currentIndex;
              let barColor = 'bg-[#E2D6BF] dark:bg-[#352A23]';
              if (answeredResult === true || practiceDone) {
                barColor = 'bg-[#2E6F40] dark:bg-[#52A368]';
              } else if (answeredResult === false) {
                barColor = 'bg-[#9E2A2B] dark:bg-[#D44D46]';
              } else if (isCurrent) {
                barColor = 'bg-[#C89B42] dark:bg-[#D8A94E]';
              }

              return (
                <span
                  key={q.id}
                  className={`h-2 flex-1 rounded-full transition-colors duration-200 ${barColor}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Single-Turn Workspace */}
      {isListenRepeatTurn ? (
        <ListenRepeatPanel
          question={currentQuestion}
          selectedChoiceId={session.selectedChoiceId}
          isChecked={session.isChecked}
          isLastQuestion={isLastQuestion}
          onSelectChoice={handleSelectChoice}
          onCheckAnswer={handleCheckAnswer}
          onContinue={handleContinue}
          onCompletePractice={handleCompletePractice}
        />
      ) : isMatchPairsTurn ? (
        <MatchPairsPanel
          question={currentQuestion}
          isChecked={session.isChecked}
          isLastQuestion={isLastQuestion}
          onSubmitResult={handleDirectResult}
          onContinue={handleContinue}
        />
      ) : isLocateDetailTurn ? (
        <LocateDetailPanel
          question={currentQuestion}
          selectedHotspotId={session.selectedChoiceId}
          isChecked={session.isChecked}
          isLastQuestion={isLastQuestion}
          onSelectHotspot={handleSelectChoice}
          onCheckAnswer={handleCheckAnswer}
          onContinue={handleContinue}
        />
      ) : (
        <div className="bg-[#FAF5EA] dark:bg-[#221B17] rounded-2xl border border-[#D9CCB6] dark:border-[#3B2F27] p-4 sm:p-6 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
          {/* Left / Top Zone: Authentic Catalog Garment Visual */}
          <div className="lg:col-span-5 flex flex-col">
            <QuizVisualStage visual={currentQuestion.visual} />
          </div>

          {/* Right / Bottom Zone: Prompt, 3-4 Choices, Immediate Feedback & Action */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5 min-w-0">
            <div className="space-y-4">
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#2F2016] dark:text-[#F4ECDD] leading-snug text-balance">
                {currentQuestion.prompt}
              </h2>

              {/* 3-4 Tactile Answer Options (mobile >= 52px tap height) */}
              <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Các lựa chọn trả lời">
                {currentQuestion.choices.map((choice, idx) => {
                  const isSelected = session.selectedChoiceId === choice.id;
                  const isCorrectOption = choice.id === currentQuestion.correctChoiceId;
                  const showAsCorrect = session.isChecked && isCorrectOption;
                  const showAsWrongSelected = session.isChecked && isSelected && !isCorrectOption;

                  let containerClasses =
                    'bg-[#FAF5EA] dark:bg-[#1B1512] border-[#D9CCB6] dark:border-[#3B2F27] text-[#2F2016] dark:text-[#F4ECDD] hover:border-[#9E2A2B] dark:hover:border-[#D44D46] hover:bg-[#F5ECD9] dark:hover:bg-[#261E19]';
                  let letterClasses =
                    'bg-[#EFE6D5] dark:bg-[#2A221C] text-[#594233] dark:text-[#D8C9B4] border-[#D9CCB6] dark:border-[#3B2F27]';

                  if (!session.isChecked && isSelected) {
                    containerClasses =
                      'bg-[#FBF0EE] dark:bg-[#311B19] border-[#9E2A2B] dark:border-[#D44D46] ring-1 ring-[#9E2A2B] dark:ring-[#D44D46] text-[#2F2016] dark:text-[#FAF5EA]';
                    letterClasses =
                      'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
                  } else if (showAsCorrect) {
                    containerClasses =
                      'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40] dark:border-[#52A368] ring-1 ring-[#2E6F40] dark:ring-[#52A368] text-[#1D4B2B] dark:text-[#DCF2E1]';
                    letterClasses =
                      'bg-[#2E6F40] dark:bg-[#52A368] text-white border-[#2E6F40] dark:border-[#52A368]';
                  } else if (showAsWrongSelected) {
                    containerClasses =
                      'bg-[#FDECEC] dark:bg-[#311818] border-[#9E2A2B] dark:border-[#D44D46] text-[#7D1E1F] dark:text-[#F8D0CE]';
                    letterClasses =
                      'bg-[#9E2A2B] dark:bg-[#D44D46] text-[#FAF5EA] border-[#9E2A2B] dark:border-[#D44D46]';
                  } else if (session.isChecked) {
                    containerClasses =
                      'bg-[#FAF5EA]/60 dark:bg-[#1B1512]/50 border-[#D9CCB6]/70 dark:border-[#3B2F27]/70 text-[#7A6352] dark:text-[#8E7D6A] opacity-65';
                  }

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={session.isChecked}
                      data-choice-id={choice.id}
                      data-correct={showAsCorrect ? 'true' : undefined}
                      onClick={() => handleSelectChoice(choice.id)}
                      className={`w-full min-h-[54px] px-3.5 py-3 sm:px-4 sm:py-3.5 rounded-xl border text-left transition-all duration-150 flex items-center gap-3 ${
                        session.isChecked ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                      } ${containerClasses}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${letterClasses}`}
                      >
                        {showAsCorrect ? (
                          <Check className="w-4 h-4 stroke-[2.75]" />
                        ) : showAsWrongSelected ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          CHOICE_LETTERS[idx] || idx + 1
                        )}
                      </span>

                      <span className="flex-1 text-sm font-semibold leading-snug">
                        {choice.label}
                      </span>

                      {showAsCorrect && (
                        <span className="text-[11px] font-bold text-[#2E6F40] dark:text-[#78C28C] whitespace-nowrap shrink-0">
                          Đáp án đúng
                        </span>
                      )}

                      {showAsWrongSelected && (
                        <span className="text-[11px] font-bold text-[#9E2A2B] dark:text-[#E5736D] whitespace-nowrap shrink-0">
                          Bạn chọn
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Immediate Feedback Panel (Shown right after clicking "Kiểm tra") */}
            {session.isChecked && (
              <div
                role="status"
                aria-live="polite"
                data-testid="quiz-feedback-panel"
                className={`rounded-xl border p-4 space-y-2.5 transition-opacity duration-150 ${
                  isCurrentCorrect
                    ? 'bg-[#EAF4EC] dark:bg-[#192B1E] border-[#2E6F40]/45 dark:border-[#52A368]/50 text-[#1D4B2B] dark:text-[#DCF2E1]'
                    : 'bg-[#FDECEC] dark:bg-[#2F1818] border-[#9E2A2B]/45 dark:border-[#D44D46]/50 text-[#7D1E1F] dark:text-[#F8D0CE]'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {isCurrentCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6F40] dark:text-[#78C28C]" />
                      <span>Chính xác!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 shrink-0 text-[#9E2A2B] dark:text-[#E5736D]" />
                      <span>Chưa đúng</span>
                    </>
                  )}
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[#2F2016] dark:text-[#F4ECDD]">
                  {currentQuestion.explanation}
                </p>

                {currentQuestion.keyTakeaway && (
                  <div
                    data-testid="quiz-key-takeaway"
                    className="rounded-lg bg-[#FAF5EA]/85 dark:bg-[#1B1512]/70 border border-[#D9CCB6] dark:border-[#3B2F27] px-3 py-2 flex items-start gap-2 text-xs text-[#2F2016] dark:text-[#F4ECDD]"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9E2A2B] dark:text-[#E5736D]" />
                    <span>
                      <strong className="font-bold text-[#9E2A2B] dark:text-[#E5736D]">
                        Chi tiết cần nhớ:
                      </strong>{' '}
                      {currentQuestion.keyTakeaway}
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

            {/* Action Footer: "Kiểm tra" -> "Tiếp tục" */}
            <div className="pt-2 border-t border-[#D9CCB6]/70 dark:border-[#3B2F27] flex items-center justify-end">
              {!session.isChecked ? (
                <button
                  type="button"
                  disabled={!session.selectedChoiceId}
                  onClick={handleCheckAnswer}
                  className={`w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                    session.selectedChoiceId
                      ? 'bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] shadow-xs active:scale-[0.99] cursor-pointer'
                      : 'bg-[#E5DAC6] dark:bg-[#2A221C] text-[#8F7B68] dark:text-[#726356] cursor-not-allowed'
                  }`}
                >
                  <span>Kiểm tra</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleContinue}
                  className="w-full sm:w-auto sm:min-w-[180px] min-h-[48px] px-6 py-3 rounded-xl bg-[#9E2A2B] dark:bg-[#D44D46] hover:bg-[#822122] dark:hover:bg-[#C0413B] text-[#FAF5EA] font-bold text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{isLastQuestion ? 'Xem kết quả' : 'Tiếp tục'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
