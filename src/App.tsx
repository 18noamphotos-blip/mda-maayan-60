import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar, type NavTab } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { TopicDetailView, type TopicSubTab } from './components/TopicDetailView';
import { GlossaryView } from './components/GlossaryView';
import { QuickBiteView } from './components/QuickBiteView';
import { MaterialsModal } from './components/MaterialsModal';
import { LegalModal } from './components/LegalModal';
import { useStudyData } from './hooks/useStudyData';
import { useStudyProgress } from './hooks/useStudyProgress';

interface RouteState {
  tab: NavTab;
  topicId: string | null;
  subTab: TopicSubTab;
}

const VALID_SUBTABS = new Set<TopicSubTab>(['quick', 'full', 'flashcards', 'quiz', 'cases']);

function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { tab: 'home', topicId: null, subTab: 'quick' };

  const parts = cleaned.split('/').map((p) => decodeURIComponent(p));
  if (parts[0] === 'topics') return { tab: 'topics', topicId: null, subTab: 'quick' };
  if (parts[0] === 'quick-bite') return { tab: 'quick-bite', topicId: null, subTab: 'quick' };
  if (parts[0] === 'glossary') return { tab: 'glossary', topicId: null, subTab: 'quick' };
  if (parts[0] === 'topic' && parts[1]) {
    const sub = VALID_SUBTABS.has(parts[2] as TopicSubTab)
      ? (parts[2] as TopicSubTab)
      : 'quick';
    return { tab: 'topics', topicId: parts[1], subTab: sub };
  }
  return { tab: 'home', topicId: null, subTab: 'quick' };
}

function buildHashRoute(state: RouteState): string {
  if (state.topicId) {
    return `#/topic/${encodeURIComponent(state.topicId)}/${state.subTab}`;
  }
  if (state.tab === 'home') return '#/';
  return `#/${state.tab}`;
}

export default function App() {
  const { data } = useStudyData();
  const {
    progress,
    setCardRating,
    recordQuizAnswer,
    completeQuizSession,
    toggleTopicSummaryDone,
  } = useStudyProgress();

  const [route, setRoute] = useState<RouteState>(() => parseHashRoute(window.location.hash));
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(() =>
    window.location.hash.replace(/^#\/?/, '').trim() === 'legal',
  );

  // Sync with browser / iOS swipe Back & Forward buttons
  useEffect(() => {
    const onHashChange = () => {
      const cleaned = window.location.hash.replace(/^#\/?/, '').trim();
      if (cleaned === 'legal') {
        setLegalOpen(true);
        return;
      }
      setLegalOpen(false);
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleOpenLegal = () => {
    setLegalOpen(true);
    if (window.location.hash !== '#/legal') {
      window.history.pushState(null, '', '#/legal');
    }
  };

  const handleCloseLegal = () => {
    setLegalOpen(false);
    if (window.location.hash === '#/legal') {
      window.history.replaceState(null, '', buildHashRoute(route));
    }
  };

  const navigate = useCallback((next: RouteState) => {
    const nextHash = buildHashRoute(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(next);
    }
  }, []);

  const selectedTopic = route.topicId
    ? data.topics.find((t) => t.id === route.topicId) ?? null
    : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [route.tab, route.topicId]);

  const handleSelectTab = (tab: NavTab) => {
    navigate({ tab, topicId: null, subTab: 'quick' });
  };

  const handleOpenTopic = (topicId: string, subTab: TopicSubTab = 'quick') => {
    navigate({ tab: 'topics', topicId, subTab });
  };

  const handleSubTabChange = (subTab: TopicSubTab) => {
    if (!route.topicId) return;
    navigate({ tab: 'topics', topicId: route.topicId, subTab });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-10">
      <Navbar
        activeTab={route.tab}
        onSelectTab={handleSelectTab}
        streakDays={progress.streakDays}
        lastUpdated={data.lastUpdated}
        onOpenMaterials={() => setMaterialsOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <AnimatePresence mode="wait">
          {selectedTopic ? (
            <motion.div
              key={`topic-${selectedTopic.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
            >
              <TopicDetailView
                topic={selectedTopic}
                glossary={data.glossary}
                activeSubTab={route.subTab}
                onSubTabChange={handleSubTabChange}
                cardStatus={progress.cardStatus}
                wrongQuestionIds={progress.wrongQuestionIds}
                isSummaryDone={progress.completedTopicSummaries.includes(selectedTopic.id)}
                onBack={() => navigate({ tab: 'topics', topicId: null, subTab: 'quick' })}
                onRateCard={setCardRating}
                onQuizAnswer={recordQuizAnswer}
                onQuizComplete={completeQuizSession}
                onToggleSummaryDone={toggleTopicSummaryDone}
                onOpenLegal={handleOpenLegal}
              />
            </motion.div>
          ) : route.tab === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <HomeView
                data={data}
                progress={progress}
                onOpenTopic={handleOpenTopic}
                onStartQuickBite={() => handleSelectTab('quick-bite')}
                onOpenGlossary={() => handleSelectTab('glossary')}
                onOpenLegal={handleOpenLegal}
              />
            </motion.div>
          ) : route.tab === 'topics' ? (
            <motion.div
              key="topics"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <HomeView
                data={data}
                progress={progress}
                showOnlyTopics
                onOpenTopic={handleOpenTopic}
                onStartQuickBite={() => handleSelectTab('quick-bite')}
                onOpenGlossary={() => handleSelectTab('glossary')}
                onOpenLegal={handleOpenLegal}
              />
            </motion.div>
          ) : route.tab === 'quick-bite' ? (
            <motion.div
              key="quick-bite"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <QuickBiteView
                data={data}
                cardStatus={progress.cardStatus}
                wrongQuestionIds={progress.wrongQuestionIds}
                onRateCard={setCardRating}
                onQuizAnswer={recordQuizAnswer}
                onQuizComplete={completeQuizSession}
              />
            </motion.div>
          ) : (
            <motion.div
              key="glossary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <GlossaryView terms={data.glossary} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mx-auto mt-8 block max-w-6xl border-t border-slate-200/80 px-4 py-5 text-center text-xs font-medium text-slate-600 sm:px-6">
        <p>
          אתר לימוד פרטי ולא רשמי עבור {data.studentName} • לתרגול בלבד, אינו ייעוץ רפואי • בחירום חייגו{' '}
          <strong className="text-red-700">101</strong>
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>
            {data.courseName} ({data.className})
          </span>
          <span aria-hidden="true">•</span>
          <button
            type="button"
            onClick={handleOpenLegal}
            className="min-h-[36px] cursor-pointer rounded-lg px-2 py-1 font-extrabold text-red-700 underline underline-offset-4 transition hover:bg-red-50 hover:text-red-800"
          >
            תנאי שימוש והבהרה משפטית
          </button>
        </div>
      </footer>

      <MaterialsModal
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
      />

      <LegalModal open={legalOpen} onClose={handleCloseLegal} />
    </div>
  );
}
