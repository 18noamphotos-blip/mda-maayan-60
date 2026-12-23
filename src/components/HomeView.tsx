import { motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Layers,
  Siren,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type { StudyDatabase, StudyProgress } from '../types/study';
import type { TopicSubTab } from './TopicDetailView';
import { EcgPulseLine, TopicIcon } from './TopicIcon';

interface HomeViewProps {
  data: StudyDatabase;
  progress: StudyProgress;
  showOnlyTopics?: boolean;
  onOpenTopic: (topicId: string, subTab?: TopicSubTab) => void;
  onStartQuickBite: () => void;
  onOpenGlossary: () => void;
  onOpenLegal: () => void;
}

export function HomeView({
  data,
  progress,
  showOnlyTopics = false,
  onOpenTopic,
  onStartQuickBite,
  onOpenGlossary,
  onOpenLegal,
}: HomeViewProps) {
  const totalCards = data.topics.reduce((acc, t) => acc + t.flashcards.length, 0);
  const totalQuestions = data.topics.reduce((acc, t) => acc + t.quiz.length, 0);
  const knownCards = Object.values(progress.cardStatus).filter((s) => s === 'known').length;
  const correctQuestions = progress.correctQuestionIds.length;
  const overallPct = Math.round(
    ((knownCards + correctQuestions) / Math.max(1, totalCards + totalQuestions)) * 100,
  );

  return (
    <div className="space-y-7 pb-10">
      {/* Hero Banner (shown on Home tab) */}
      {!showOnlyTopics && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-clip rounded-[2rem] bg-gradient-to-l from-[#DC1F26] via-[#C81920] to-[#991117] p-6 text-white shadow-lg sm:p-8"
        >
          <div className="pointer-events-none absolute inset-x-0 bottom-0 opacity-30">
            <EcgPulseLine className="h-14 w-full" />
          </div>

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                {data.className} • {data.sourceFilesCount} קבצי קורס מעודכנים
              </div>
              <h1 className="mt-3.5 text-3xl font-black tracking-tight sm:text-4xl">
                היי {data.studentName} 👋 מוכנה ל-5 דקות מד"א?
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/95 sm:text-base">
                כל המצגות, סיכומי השיעורים, המושגים והדגשים למבחן המעשי — מחולקים למנות קטנות שאפשר לתרגל מהטלפון, מהאייפד או מהמחשב.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onStartQuickBite}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-red-700 shadow-md transition hover:bg-red-50 active:scale-95"
                >
                  <Zap className="h-4 w-4 fill-red-700" aria-hidden="true" />
                  התחילי מנת בזק (3 דק׳)
                </button>
                <button
                  type="button"
                  onClick={onOpenGlossary}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white/18 px-5 py-3 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/25 active:scale-95"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  מילון המושגים ({data.glossary.length})
                </button>
              </div>
            </div>

            {/* Mastery Stats Card */}
            <div className="flex w-full items-center justify-center gap-5 rounded-3xl bg-black/15 p-4 backdrop-blur-md ring-1 ring-white/25 sm:w-auto sm:justify-start lg:self-center">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r="33"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="7"
                    fill="none"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="33"
                    stroke="#FFFFFF"
                    strokeWidth="7"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 33}
                    initial={{ strokeDashoffset: 2 * Math.PI * 33 }}
                    animate={{
                      strokeDashoffset: 2 * Math.PI * 33 * (1 - overallPct / 100),
                    }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                  />
                </svg>
                <span className="absolute text-lg font-black tabular-nums text-white">{overallPct}%</span>
              </div>

              <div className="space-y-1.5 text-xs text-white">
                <div className="font-extrabold">שליטה בקורס 60</div>
                <div className="text-white/95">
                  כרטיסיות: <strong className="tabular-nums text-white">{knownCards}/{totalCards}</strong>
                </div>
                <div className="text-white/95">
                  שאלות בוחן: <strong className="tabular-nums text-white">{correctQuestions}/{totalQuestions}</strong>
                </div>
                <div className="text-white/95">
                  מנות שסיימת: <strong className="tabular-nums text-white">{progress.totalSessionsCompleted}</strong>
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Mistakes Alert Banner if any */}
      {!showOnlyTopics && progress.wrongQuestionIds.length > 0 && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={onStartQuickBite}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5 text-right transition hover:bg-amber-100/70"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="text-sm font-extrabold text-amber-950">
                יש לך {progress.wrongQuestionIds.length} שאלות לחיזוק מהתרגולים הקודמים
              </div>
              <div className="text-xs text-amber-800">
                מנת הבזק תשלב אותן אוטומטית כדי שתשלטי בהן במבחן!
              </div>
            </div>
          </div>
          <ChevronLeft className="h-5 w-5 shrink-0 text-amber-700" />
        </motion.button>
      )}

      {/* Topics Section */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
              {showOnlyTopics ? 'כל נושאי קורס 60' : 'נושאי הקורס'}
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              בכל נושא מחכים לך תקציר, סיכום בגובה העיניים, כרטיסיות 3D, בוחן וקריאות 101
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
            {data.topics.length} נושאים
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.topics.map((topic, idx) => {
            const topicKnown = topic.flashcards.filter(
              (c) => progress.cardStatus[c.id] === 'known',
            ).length;
            const topicCorrect = topic.quiz.filter((q) =>
              progress.correctQuestionIds.includes(q.id),
            ).length;
            const topicPct = Math.round(
              ((topicKnown + topicCorrect) /
                Math.max(1, topic.flashcards.length + topic.quiz.length)) *
                100,
            );
            const summaryDone = progress.completedTopicSummaries.includes(topic.id);

            return (
              <motion.div
                key={topic.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.28 }}
                whileHover={{ y: -3 }}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-xs transition-transform group-hover:scale-105"
                      style={{ backgroundColor: topic.accentColor }}
                    >
                      <TopicIcon name={topic.icon} className="h-6 w-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {summaryDone && (
                        <span
                          title="סיימת לקרוא את הסיכום"
                          className="rounded-full bg-emerald-50 p-1 text-emerald-600"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-slate-700">
                        {topicPct}%
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTopic(topic.id, 'quick')}
                    className="mt-4 block w-full text-right"
                  >
                    <h3 className="text-base font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-red-700 sm:text-lg">
                      {topic.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {topic.subtitle}
                    </p>
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {/* Mastery bar */}
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${topicPct}%`,
                        backgroundColor: topic.accentColor,
                      }}
                    />
                  </div>

                  {/* Quick Jump Actions */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.id, 'quick')}
                        className="min-h-[44px] rounded-xl bg-slate-100/80 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200/80 active:scale-95"
                      >
                        תקציר
                      </button>
                      <button
                        type="button"
                        aria-label={`כרטיסיות (${topic.flashcards.length})`}
                        onClick={() => onOpenTopic(topic.id, 'flashcards')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-slate-100/80 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-200/80 active:scale-95"
                      >
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{topic.flashcards.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.id, 'quiz')}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-red-50 py-2 text-xs font-extrabold text-red-700 transition hover:bg-red-100 active:scale-95"
                      >
                        <Target className="h-3.5 w-3.5" aria-hidden="true" />
                        בוחן
                      </button>
                    </div>
                    {(topic.cases?.length ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenTopic(topic.id, 'cases')}
                        className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3 py-1.5 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100/70 active:scale-[0.99]"
                      >
                        <Siren className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                        <span>{topic.cases!.length} קריאות 101</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Subtle Unofficial Study Disclaimer */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-center text-xs text-slate-600">
        <span>
          אתר לימוד פרטי ולא רשמי — לתרגול בלבד, אינו ייעוץ רפואי. בחירום חייגו{' '}
          <strong className="text-red-700">101</strong>.
        </span>
        <button
          type="button"
          onClick={onOpenLegal}
          className="cursor-pointer font-extrabold text-red-700 underline underline-offset-4 hover:text-red-800"
        >
          תנאי שימוש
        </button>
      </div>
    </div>
  );
}
