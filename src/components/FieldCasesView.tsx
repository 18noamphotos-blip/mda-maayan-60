import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Siren,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { FieldCase, GlossaryTerm } from '../types/study';
import { RichMedicalText } from './RichMedicalText';

interface FieldCasesViewProps {
  topicTitle: string;
  cases: FieldCase[];
  accentColor: string;
  glossary: GlossaryTerm[];
  onSwitchToSummary: () => void;
  onOpenLegal?: () => void;
}

type CaseStep = 1 | 2;

export function FieldCasesView({
  topicTitle,
  cases,
  accentColor,
  glossary,
  onSwitchToSummary,
  onOpenLegal,
}: FieldCasesViewProps) {
  const [caseIdx, setCaseIdx] = useState(0);
  const [step, setStep] = useState<CaseStep>(1);
  const [suspectChoice, setSuspectChoice] = useState<number | null>(null);
  const [actionChoice, setActionChoice] = useState<number | null>(null);
  const [showClues, setShowClues] = useState(false);
  const [correctSteps, setCorrectSteps] = useState(0);
  const [finished, setFinished] = useState(false);

  if (cases.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
          <Siren className="h-7 w-7" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-lg font-black text-slate-900">קריאות 101 לנושא זה יתווספו בקרוב</h3>
        <p className="mt-1.5 text-sm text-slate-600">
          בינתיים אפשר לחזור לסיכום, לכרטיסיות או לבוחן המלא בנושא {topicTitle}.
        </p>
        <button
          type="button"
          onClick={onSwitchToSummary}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-slate-800"
        >
          חזרה לסיכום הנושא
        </button>
      </div>
    );
  }

  const totalSteps = cases.length * 2;
  const currentCase = cases[caseIdx];

  const handleRestart = () => {
    setCaseIdx(0);
    setStep(1);
    setSuspectChoice(null);
    setActionChoice(null);
    setShowClues(false);
    setCorrectSteps(0);
    setFinished(false);
  };

  const handlePickSuspect = (idx: number) => {
    if (suspectChoice !== null) return;
    setSuspectChoice(idx);
    if (idx === currentCase.suspectCorrectIndex) {
      setCorrectSteps((c) => c + 1);
    }
  };

  const handlePickAction = (idx: number) => {
    if (actionChoice !== null) return;
    setActionChoice(idx);
    if (idx === currentCase.actionCorrectIndex) {
      setCorrectSteps((c) => c + 1);
    }
  };

  const handleNextCase = () => {
    if (caseIdx + 1 >= cases.length) {
      setFinished(true);
      return;
    }
    setCaseIdx((i) => i + 1);
    setStep(1);
    setSuspectChoice(null);
    setActionChoice(null);
    setShowClues(false);
  };

  if (finished) {
    const pct = Math.round((correctSteps / Math.max(1, totalSteps)) * 100);
    const praise =
      pct >= 90
        ? 'אלופה אמיתית! מוכנה למשמרת באמבולנס 🚑'
        : pct >= 65
          ? 'עבודה מעולה בשטח! עוד סיבוב קצר ואת על 100% 💪'
          : 'כל הכבוד על התרגול! חזרה קצרה על הסיכום בגובה העיניים תסגור פינה 🌟';

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9"
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-md"
          style={{ backgroundColor: accentColor }}
        >
          <Siren className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-black text-slate-900">סיימת משמרת 101!</h2>
        <p className="mt-2 text-sm font-medium text-slate-600">{praise}</p>

        <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <div className="text-3xl font-black tabular-nums text-slate-900">
              {correctSteps}/{totalSteps}
            </div>
            <div className="text-xs font-bold text-slate-500">החלטות נכונות</div>
          </div>
          <div className="h-10 w-px bg-slate-200" />
          <div>
            <div className="text-3xl font-black tabular-nums text-red-700">{pct}%</div>
            <div className="text-xs font-bold text-slate-500">דיוק במשמרת</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#DC1F26] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-95"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            משמרת חדשה (תרגול חוזר)
          </button>
          <button
            type="button"
            onClick={onSwitchToSummary}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-extrabold text-slate-800 transition hover:bg-slate-200 active:scale-95"
          >
            חזרה לסיכום הנושא
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Progress bar across cases */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-red-700">
            <Siren className="h-3.5 w-3.5" aria-hidden="true" />
            מקרה {caseIdx + 1} מתוך {cases.length}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
            שלב {step} מתוך 2
          </span>
        </div>
        <div className="text-xs font-bold tabular-nums text-slate-500">
          ציון מצטבר: {correctSteps}/{totalSteps}
        </div>
      </div>

      {/* Dispatch Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentCase.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          className="overflow-clip rounded-3xl border border-slate-200/90 bg-white shadow-sm"
        >
          {/* Dark MDA Dispatch Header */}
          <div className="bg-gradient-to-l from-[#991117] via-[#b9171d] to-slate-900 p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold backdrop-blur-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                מוקד 101 • קריאת אמת
              </div>
              <span className="text-xs font-semibold text-white/85">
                מקרה {caseIdx + 1}/{cases.length}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-black tracking-tight sm:text-2xl">
              {currentCase.title}
            </h2>
            <p className="mt-2.5 rounded-2xl bg-black/20 p-4 text-sm leading-relaxed text-white/95 ring-1 ring-white/15 sm:text-[15px]">
              <RichMedicalText text={currentCase.dispatchCall} glossary={glossary} />
            </p>

            {/* Optional Clues Toggle */}
            {currentCase.clues && currentCase.clues.length > 0 && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowClues((s) => !s)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-200 transition hover:bg-white/25"
                >
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  {showClues ? 'הסתרת רמזים מהשטח' : 'רמז מהשטח 💡'}
                </button>
                <AnimatePresence>
                  {showClues && (
                    <motion.ul
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2.5 space-y-1.5 overflow-hidden rounded-2xl bg-white/10 p-3.5 text-xs leading-relaxed text-amber-100"
                    >
                      {currentCase.clues.map((clue, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                          <span>{clue}</span>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Interactive 2-Step Body */}
          <div className="p-5 sm:p-6">
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold text-slate-700">
                    שלב 1 מתוך 2 — למה חושדים?
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    {currentCase.suspectQuestion}
                  </h3>

                  <div className="space-y-2.5">
                    {currentCase.suspectOptions.map((opt, idx) => {
                      const answered = suspectChoice !== null;
                      const isPicked = suspectChoice === idx;
                      const isCorrect = idx === currentCase.suspectCorrectIndex;

                      let btnStyle =
                        'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100/80';
                      if (answered) {
                        if (isCorrect) {
                          btnStyle = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-bold';
                        } else if (isPicked && !isCorrect) {
                          btnStyle = 'border-red-400 bg-red-50 text-red-950';
                        } else {
                          btnStyle = 'border-slate-200 bg-slate-50/40 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => handlePickSuspect(idx)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right text-sm transition ${btnStyle} ${
                            answered ? 'cursor-default' : 'active:scale-[0.99]'
                          }`}
                        >
                          <span className="leading-snug">{opt}</span>
                          {answered && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                          )}
                          {answered && isPicked && !isCorrect && (
                            <XCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {suspectChoice !== null && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-2xl border p-4 ${
                        suspectChoice === currentCase.suspectCorrectIndex
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                          : 'border-amber-200 bg-amber-50/80 text-amber-950'
                      }`}
                    >
                      <div className="text-sm font-black">
                        {suspectChoice === currentCase.suspectCorrectIndex
                          ? 'זיהוי מדויק! ✓'
                          : 'כמעט — הנה החשד הנכון:'}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed">
                        <RichMedicalText
                          text={currentCase.suspectExplanation}
                          glossary={glossary}
                        />
                      </p>

                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-95"
                      >
                        המשך לשלב 2: מה הטיפול בשטח?
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700">
                    שלב 2 מתוך 2 — מה הטיפול הנכון במד&quot;א?
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    {currentCase.actionQuestion}
                  </h3>

                  <div className="space-y-2.5">
                    {currentCase.actionOptions.map((opt, idx) => {
                      const answered = actionChoice !== null;
                      const isPicked = actionChoice === idx;
                      const isCorrect = idx === currentCase.actionCorrectIndex;

                      let btnStyle =
                        'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100/80';
                      if (answered) {
                        if (isCorrect) {
                          btnStyle = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-bold';
                        } else if (isPicked && !isCorrect) {
                          btnStyle = 'border-red-400 bg-red-50 text-red-950';
                        } else {
                          btnStyle = 'border-slate-200 bg-slate-50/40 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => handlePickAction(idx)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right text-sm transition ${btnStyle} ${
                            answered ? 'cursor-default' : 'active:scale-[0.99]'
                          }`}
                        >
                          <span className="leading-snug">{opt}</span>
                          {answered && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                          )}
                          {answered && isPicked && !isCorrect && (
                            <XCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {actionChoice !== null && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      <div
                        className={`rounded-2xl border p-4 ${
                          actionChoice === currentCase.actionCorrectIndex
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                            : 'border-amber-200 bg-amber-50/80 text-amber-950'
                        }`}
                      >
                        <div className="text-sm font-black">
                          {actionChoice === currentCase.actionCorrectIndex
                            ? 'טיפול מצוין לפי הפרוטוקול! ✓'
                            : 'שימי לב לפרוטוקול הנכון:'}
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed">
                          <RichMedicalText
                            text={currentCase.actionExplanation}
                            glossary={glossary}
                          />
                        </p>
                      </div>

                      {/* Unified #1 + #3 Simple Takeaway Callout */}
                      <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/75 p-4 text-indigo-950">
                        <div className="flex items-center gap-2 text-xs font-black text-indigo-800 sm:text-sm">
                          <Lightbulb className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                          בגובה העיניים — מה לזכור מהמקרה הזה 💡
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed">
                          {currentCase.simpleTakeaway}
                        </p>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleNextCase}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#DC1F26] px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-95"
                        >
                          {caseIdx + 1 >= cases.length ? 'סיכום משמרת 101' : 'לקריאה הבאה 🚑'}
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Subtle Unofficial Simulation Disclaimer */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-center text-xs text-slate-600">
        <span>
          סימולציית תרגול פרטית ולא רשמית — אינה ייעוץ רפואי. בחירום חייגו{' '}
          <strong className="text-red-700">101</strong>.
        </span>
        {onOpenLegal && (
          <button
            type="button"
            onClick={onOpenLegal}
            className="cursor-pointer font-extrabold text-red-700 underline underline-offset-4 hover:text-red-800"
          >
            תנאי שימוש
          </button>
        )}
      </div>
    </div>
  );
}
