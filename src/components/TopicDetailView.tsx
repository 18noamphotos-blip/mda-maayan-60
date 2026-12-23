import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  Siren,
  Sparkles,
  Target,
  X,
  ZoomIn,
} from 'lucide-react';
import type { CardStatus, GlossaryTerm, StudyTopic } from '../types/study';
import { TopicIcon } from './TopicIcon';
import { FlashcardsDeck } from './FlashcardsDeck';
import { QuizEngine } from './QuizEngine';
import { FieldCasesView } from './FieldCasesView';
import { RichMedicalText } from './RichMedicalText';

export type TopicSubTab = 'quick' | 'full' | 'flashcards' | 'quiz' | 'cases';

const SIMPLE_MODE_STORAGE_KEY = 'mda_maayan_simple_mode_v1';

interface TopicDetailViewProps {
  topic: StudyTopic;
  glossary: GlossaryTerm[];
  activeSubTab: TopicSubTab;
  onSubTabChange: (tab: TopicSubTab) => void;
  cardStatus: Record<string, CardStatus>;
  wrongQuestionIds: string[];
  isSummaryDone: boolean;
  onBack: () => void;
  onRateCard: (cardId: string, status: CardStatus) => void;
  onQuizAnswer: (questionId: string, isCorrect: boolean) => void;
  onQuizComplete: (topicId: string, score: number, total: number) => void;
  onToggleSummaryDone: (topicId: string) => void;
  onOpenLegal: () => void;
}

const SUB_TABS: { id: TopicSubTab; label: string; icon: typeof Sparkles }[] = [
  { id: 'quick', label: 'תקציר מהיר', icon: Sparkles },
  { id: 'full', label: 'סיכום מלא', icon: FileText },
  { id: 'flashcards', label: 'כרטיסיות', icon: Layers },
  { id: 'quiz', label: 'בוחן במנות', icon: Target },
  { id: 'cases', label: 'קריאה ל-101', icon: Siren },
];

export function TopicDetailView({
  topic,
  glossary,
  activeSubTab,
  onSubTabChange,
  cardStatus,
  wrongQuestionIds,
  isSummaryDone,
  onBack,
  onRateCard,
  onQuizAnswer,
  onQuizComplete,
  onToggleSummaryDone,
  onOpenLegal,
}: TopicDetailViewProps) {
  const subTab = activeSubTab;
  const setSubTab = onSubTabChange;
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption: string } | null>(null);
  const [simpleMode, setSimpleMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIMPLE_MODE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleSetSimpleMode = (next: boolean) => {
    setSimpleMode(next);
    try {
      localStorage.setItem(SIMPLE_MODE_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!zoomedImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomedImage]);

  const knownCards = topic.flashcards.filter((c) => cardStatus[c.id] === 'known').length;

  return (
    <div className="space-y-6 pb-10">
      {/* Topic Hero Header */}
      <div
        className="relative overflow-clip rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-7"
        style={{
          backgroundImage: `radial-gradient(circle at 0% 0%, ${topic.accentColor}16 0%, transparent 45%)`,
        }}
      >

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200 active:scale-95"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            חזרה לכל הנושאים
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
              <Clock className="h-3.5 w-3.5" />
              כ-{topic.estimatedMinutes} דק׳
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
              {knownCards}/{topic.flashcards.length} כרטיסיות
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
            style={{ backgroundColor: topic.accentColor }}
          >
            <TopicIcon name={topic.icon} className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {topic.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{topic.subtitle}</p>
          </div>
        </div>

        {/* 5 Segmented Sub-tabs */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100/90 p-1.5 sm:grid-cols-5">
          {SUB_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            const isFifth = idx === SUB_TABS.length - 1;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold transition sm:text-[13px] ${
                  isFifth ? 'col-span-2 sm:col-span-1' : ''
                } ${active ? 'text-white' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {active && (
                  <motion.span
                    layoutId="topic-subtab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl shadow-sm"
                    style={{ backgroundColor: topic.accentColor }}
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Language Mode Toggle for Quick & Full summary tabs */}
        {(subTab === 'quick' || subTab === 'full') && (
          <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-3.5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1 sm:inline-flex">
              <button
                type="button"
                onClick={() => handleSetSimpleMode(false)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                  !simpleMode
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                שפת מבחן (מד&quot;א)
              </button>
              <button
                type="button"
                onClick={() => handleSetSimpleMode(true)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                  simpleMode
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-indigo-700'
                }`}
              >
                בגובה העיניים 💡
              </button>
            </div>
            <p className="text-[11px] font-medium leading-snug text-slate-600 sm:text-xs">
              {simpleMode
                ? 'מצב בגובה העיניים פעיל — בכל פרק מופיע הסבר פשוט ודימוי לזכירה. אפשר גם ללחוץ על כל מונח עם קו מקווקו לפירוש מיידי.'
                : 'לחיצה על כל מונח עם קו מקווקו תפתח פירוש מיידי מהמילון בלי לצאת מהסיכום.'}
            </p>
          </div>
        )}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={subTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
        >
          {/* 1. QUICK SUMMARY (CHEAT SHEET) */}
          {subTab === 'quick' && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-extrabold text-red-700">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  תקציר 60 שניות לפני מבחן
                </span>
                <p className="mt-3 text-base font-medium leading-relaxed text-slate-700">
                  <RichMedicalText text={topic.quickSummary.intro} glossary={glossary} />
                </p>

                {/* Key Numbers Grid */}
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {topic.quickSummary.keyNumbers.map((item, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-4 ${
                        item.emphasis
                          ? 'border-red-100 bg-red-50/40'
                          : 'border-slate-200/80 bg-slate-50/60'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-500">{item.label}</div>
                      <div className="mt-1 text-sm font-extrabold leading-snug text-slate-900">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mnemonics */}
              {topic.quickSummary.mnemonics && topic.quickSummary.mnemonics.length > 0 && (
                <div className="rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50/70 to-white p-6">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-violet-900">
                    <Lightbulb className="h-5 w-5 text-violet-600" />
                    ראשי תיבות וטריקים לזכירה מהירה
                  </div>
                  <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                    {topic.quickSummary.mnemonics.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-violet-100 bg-white p-4 shadow-2xs"
                      >
                        <div className="text-sm font-black text-violet-700">{m.code}</div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{m.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Must Remember Checklist */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h2 className="text-base font-extrabold text-slate-900">
                  נקודות ברזל שחייבים לזכור למבחן
                </h2>
                <ul className="mt-4 space-y-3">
                  {topic.quickSummary.mustRemember.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0"
                        style={{ color: topic.accentColor }}
                      />
                      <RichMedicalText text={point} glossary={glossary} />
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setSubTab('flashcards')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-95"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    לתרגול כרטיסיות ({topic.flashcards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('quiz')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#DC1F26] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-95"
                  >
                    <Target className="h-4 w-4" aria-hidden="true" />
                    לבוחן בזק (5 שאלות)
                  </button>
                  {(topic.cases?.length ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => setSubTab('cases')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-extrabold text-red-700 transition hover:bg-red-100 active:scale-95"
                    >
                      <Siren className="h-4 w-4" aria-hidden="true" />
                      לקריאות 101 ({topic.cases!.length} מקרים)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. FULL SUMMARY */}
          {subTab === 'full' && (
            <div className="space-y-5">
              {topic.fullSummary.map((section) => (
                <article
                  key={section.id}
                  className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-7"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {section.heading}
                    </h2>
                    {section.badge && (
                      <span
                        className="rounded-full px-3 py-1 text-xs font-extrabold"
                        style={{
                          backgroundColor: `${topic.accentColor}15`,
                          color: topic.accentColor,
                        }}
                      >
                        {section.badge}
                      </span>
                    )}
                  </div>

                  {section.body && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                      <RichMedicalText text={section.body} glossary={glossary} />
                    </p>
                  )}

                  <AnimatePresence initial={false}>
                    {simpleMode && section.simpleExplain && (
                      <motion.div
                        key={`simple-${section.id}`}
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginTop: 14 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/75 p-4 text-indigo-950">
                          <div className="flex items-center gap-2 text-xs font-black text-indigo-800 sm:text-sm">
                            <Lightbulb className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                            בגובה העיניים — איך לזכור את זה
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed">{section.simpleExplain}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {section.image && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setZoomedImage(section.image!)}
                        className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-right"
                      >
                        <img
                          src={section.image.src}
                          alt={section.image.caption}
                          loading="lazy"
                          decoding="async"
                          className="mx-auto max-h-96 max-w-full sm:max-w-[864px] object-contain transition duration-300 group-hover:scale-[1.01]"
                        />
                        <div className="flex items-center justify-between border-t border-slate-200/80 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-700">
                          <span>{section.image.caption}</span>
                          <span className="inline-flex shrink-0 items-center gap-1 text-red-700">
                            <ZoomIn className="h-4 w-4" aria-hidden="true" />
                            הגדלה
                          </span>
                        </div>
                      </button>
                    </div>
                  )}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {section.bullets.map((b, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 sm:text-[15px]"
                        >
                          <span
                            className="mt-2 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: topic.accentColor }}
                          />
                          <RichMedicalText text={b} glossary={glossary} />
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.table && (
                    <div className="mt-5">
                      <div className="mb-1.5 text-center text-xs font-semibold text-slate-500 sm:hidden">
                        ← גלילה הצידה לטבלה המלאה →
                      </div>
                      <div className="overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full min-w-[520px] border-collapse text-right text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-slate-900 text-white">
                              {section.table.headers.map((h, i) => (
                                <th key={i} className="px-4 py-3 font-bold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 bg-white">
                            {section.table.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={rIdx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-4 py-3 leading-relaxed ${
                                      cIdx === 0
                                        ? 'font-extrabold text-slate-900'
                                        : 'text-slate-700'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {section.highlight && (
                    <div
                      className={`mt-5 rounded-2xl border p-4 ${
                        section.highlight.type === 'warning'
                          ? 'border-red-200 bg-red-50/70 text-red-950'
                          : section.highlight.type === 'exam'
                            ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                            : 'border-sky-200 bg-sky-50/70 text-sky-950'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-extrabold">
                        {section.highlight.type === 'warning' ? (
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                        ) : section.highlight.type === 'exam' ? (
                          <GraduationCap className="h-4 w-4 text-amber-700" />
                        ) : (
                          <Lightbulb className="h-4 w-4 text-sky-600" />
                        )}
                        {section.highlight.title}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed">{section.highlight.text}</p>
                    </div>
                  )}
                </article>
              ))}

              {/* Sources & Mark Done Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">
                  <span className="font-bold text-slate-700">מקורות החומר: </span>
                  {topic.sources.join(' • ')}
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSummaryDone(topic.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition active:scale-95 ${
                    isSummaryDone
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <BookOpenCheck className="h-4 w-4" />
                  {isSummaryDone ? 'סומן כנקרא ✓' : 'סמני שסיימת לקרוא'}
                </button>
              </div>
            </div>
          )}

          {/* 3. FLASHCARDS */}
          {subTab === 'flashcards' && (
            <FlashcardsDeck
              cards={topic.flashcards}
              cardStatus={cardStatus}
              onRate={onRateCard}
              accentColor={topic.accentColor}
            />
          )}

          {/* 4. BITE-SIZED QUIZ */}
          {subTab === 'quiz' && (
            <QuizEngine
              topicId={topic.id}
              questions={topic.quiz}
              wrongQuestionIds={wrongQuestionIds}
              onAnswer={onQuizAnswer}
              onComplete={onQuizComplete}
              accentColor={topic.accentColor}
            />
          )}

          {/* 5. 101 FIELD CASES SIMULATOR */}
          {subTab === 'cases' && (
            <FieldCasesView
              topicTitle={topic.title}
              cases={topic.cases ?? []}
              accentColor={topic.accentColor}
              glossary={glossary}
              onSwitchToSummary={() => setSubTab('full')}
              onOpenLegal={onOpenLegal}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Lightbox Image Modal */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={zoomedImage.caption}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92vh] max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <button
                type="button"
                aria-label="סגירת תמונה"
                onClick={() => setZoomedImage(null)}
                className="absolute left-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/85 text-white hover:bg-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <img
                src={zoomedImage.src}
                alt={zoomedImage.caption}
                className="max-h-[82vh] w-full object-contain bg-slate-100"
              />
              <div className="p-3.5 text-center text-sm font-bold text-slate-700">
                {zoomedImage.caption}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
