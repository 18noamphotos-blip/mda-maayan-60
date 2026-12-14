import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronLeft,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
  Zap,
} from 'lucide-react';
import type { QuizQuestion } from '../types/study';

interface QuizEngineProps {
  topicId: string;
  questions: QuizQuestion[];
  wrongQuestionIds: string[];
  onAnswer: (questionId: string, isCorrect: boolean) => void;
  onComplete: (topicId: string, score: number, total: number) => void;
  accentColor?: string;
  autoStartMode?: 'bite' | 'full' | 'mistakes';
}

type BiteMode = 'select' | 'active' | 'summary';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuizEngine({
  topicId,
  questions,
  wrongQuestionIds,
  onAnswer,
  onComplete,
  accentColor = '#DC1F26',
  autoStartMode,
}: QuizEngineProps) {
  const wrongInTopic = useMemo(
    () => questions.filter((q) => wrongQuestionIds.includes(q.id)),
    [questions, wrongQuestionIds],
  );

  const buildDeck = (mode: 'bite' | 'full' | 'mistakes'): QuizQuestion[] => {
    if (mode === 'mistakes' && wrongInTopic.length > 0) {
      return shuffleArray(wrongInTopic);
    }
    if (mode === 'bite') {
      // Prioritize mistakes first, then fill to 5
      const rest = shuffleArray(questions.filter((q) => !wrongQuestionIds.includes(q.id)));
      return [...shuffleArray(wrongInTopic), ...rest].slice(0, Math.min(5, questions.length));
    }
    return shuffleArray(questions);
  };

  const [phase, setPhase] = useState<BiteMode>(autoStartMode ? 'active' : 'select');
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(() =>
    autoStartMode ? buildDeck(autoStartMode) : [],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [sessionWrong, setSessionWrong] = useState<QuizQuestion[]>([]);

  const startQuiz = (mode: 'bite' | 'full' | 'mistakes') => {
    const deck = buildDeck(mode);
    setActiveQuestions(deck);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setSessionWrong([]);
    setPhase('active');
  };

  const currentQuestion = activeQuestions[currentIndex];

  const handleSelectOption = (optionIdx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    onAnswer(currentQuestion.id, isCorrect);
    if (isCorrect) {
      setScore((s) => s + 1);
    } else {
      setSessionWrong((prev) => [...prev, currentQuestion]);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= activeQuestions.length) {
      onComplete(topicId, score, activeQuestions.length);
      setPhase('summary');
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  if (phase === 'select') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
          <h3 className="text-xl font-extrabold text-slate-900">בחרי מנת בוחן</h3>
          <p className="mt-1 text-sm text-slate-600">
            בוחנים קצרים וממוקדים עם הסבר מיידי אחרי כל שאלה — בדיוק ברמת בחינות קורס 60.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {/* Bite 5 */}
            <button
              type="button"
              onClick={() => startQuiz('bite')}
              className="group flex flex-col justify-between rounded-2xl border-2 border-red-100 bg-gradient-to-br from-red-50/70 to-white p-5 text-right transition hover:border-[#DC1F26] hover:shadow-md active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DC1F26] text-white shadow-sm">
                  <Zap className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#DC1F26] ring-1 ring-red-100">
                  מומלץ • 2 דק׳
                </span>
              </div>
              <div className="mt-4">
                <div className="text-base font-extrabold text-slate-900">מנת בזק (5 שאלות)</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  תרגול קצר ומהיר שמתמקד קודם בשאלות שעוד לא שולטת בהן.
                </p>
              </div>
            </button>

            {/* Full Topic */}
            <button
              type="button"
              onClick={() => startQuiz('full')}
              className="group flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-5 text-right transition hover:border-slate-400 hover:shadow-md active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Target className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                  {questions.length} שאלות
                </span>
              </div>
              <div className="mt-4">
                <div className="text-base font-extrabold text-slate-900">בוחן נושא מלא</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  מעבר על כל שאלות הנושא בסדר אקראי להכנה מושלמת למבחן.
                </p>
              </div>
            </button>
          </div>

          {wrongInTopic.length > 0 && (
            <button
              type="button"
              onClick={() => startQuiz('mistakes')}
              className="mt-3 flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5 text-right transition hover:bg-amber-100/70 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <div>
                  <div className="text-sm font-extrabold text-amber-950">
                    חזרה על טעויות ({wrongInTopic.length} שאלות)
                  </div>
                  <div className="text-xs text-amber-800">
                    שאלות שטעית בהן קודם — בואי נהפוך אותן לירוקות!
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-5 w-5 text-amber-700" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const pct = Math.round((score / Math.max(1, activeQuestions.length)) * 100);
    const isGreat = pct >= 80;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9"
      >
        <div
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${
            isGreat ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
          }`}
        >
          {isGreat ? <Award className="h-10 w-10" /> : <Sparkles className="h-10 w-10" />}
        </div>
        <div className="mt-4 text-4xl font-black tabular-nums text-slate-900">{pct}%</div>
        <h3 className="mt-1 text-xl font-extrabold text-slate-900">
          {pct === 100
            ? 'מושלם מעיין! 100% מד"א 60 🏆'
            : isGreat
              ? 'אלופה! שליטה מעולה בחומר 🎉'
              : 'יופי של תרגול — עוד חזרה קטנה ואת על זה 💪'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">
          ענית נכון על <strong className="text-slate-900">{score}</strong> מתוך{' '}
          <strong className="text-slate-900">{activeQuestions.length}</strong> שאלות.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {sessionWrong.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveQuestions(shuffleArray(sessionWrong));
                setCurrentIndex(0);
                setSelectedOption(null);
                setScore(0);
                setSessionWrong([]);
                setPhase('active');
              }}
              className="rounded-xl bg-[#DC1F26] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#b9171d] active:scale-95"
            >
              תרגלי מיד את {sessionWrong.length} הטעויות
            </button>
          )}
          <button
            type="button"
            onClick={() => startQuiz('bite')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            עוד מנת בזק (5)
          </button>
          <button
            type="button"
            onClick={() => setPhase('select')}
            className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            חזרה לבחירת מנה
          </button>
        </div>
      </motion.div>
    );
  }

  if (!currentQuestion) return null;

  const isAnswered = selectedOption !== null;
  const isCorrectAnswer = selectedOption === currentQuestion.correctIndex;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>
            שאלה <span className="tabular-nums text-slate-900">{currentIndex + 1}</span> מתוך{' '}
            <span className="tabular-nums">{activeQuestions.length}</span>
          </span>
          <span className="flex items-center gap-2">
            {currentQuestion.difficulty === 'exam' && (
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-[#DC1F26]">
                שאלת מבחן מד"א
              </span>
            )}
            <span className="tabular-nums text-emerald-600">נכון: {score}</span>
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: accentColor }}
            animate={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.2 }}
          className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-7"
        >
          <h3 className="text-lg font-extrabold leading-relaxed text-slate-900 sm:text-xl">
            {currentQuestion.question}
          </h3>

          <div className="mt-5 space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;

              let styleClass =
                'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';
              if (isAnswered) {
                if (isCorrect) {
                  styleClass =
                    'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-200';
                } else if (isSelected && !isCorrect) {
                  styleClass = 'border-red-400 bg-red-50/90 text-red-950';
                } else {
                  styleClass = 'border-slate-100 bg-slate-50/50 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-right text-sm font-semibold transition sm:text-[15px] ${styleClass} ${
                    !isAnswered ? 'active:scale-[0.99]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        isAnswered && isCorrect
                          ? 'bg-emerald-600 text-white'
                          : isAnswered && isSelected
                            ? 'bg-red-500 text-white'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {['א', 'ב', 'ג', 'ד'][idx] ?? idx + 1}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </div>
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Reveal */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div
                  className={`mt-5 rounded-2xl border p-4 ${
                    isCorrectAnswer
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-amber-200 bg-amber-50/80 text-amber-950'
                  }`}
                >
                  <div className="text-xs font-extrabold uppercase tracking-wide">
                    {isCorrectAnswer ? 'מדויק! ✓' : 'כמעט — שימי לב להסבר:'}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed">{currentQuestion.explanation}</p>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC1F26] px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-95"
                  >
                    {currentIndex + 1 >= activeQuestions.length ? 'לצפייה בתוצאה' : 'לשאלה הבאה'}
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
