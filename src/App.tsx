import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar, type NavTab } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { TopicDetailView, type TopicSubTab } from './components/TopicDetailView';
import { GlossaryView } from './components/GlossaryView';
import { QuickBiteView } from './components/QuickBiteView';
import { SyncModal } from './components/SyncModal';
import { MaterialsModal } from './components/MaterialsModal';
import { useStudyData } from './hooks/useStudyData';
import { useStudyProgress } from './hooks/useStudyProgress';

export default function App() {
  const { data } = useStudyData();
  const {
    progress,
    setCardRating,
    recordQuizAnswer,
    completeQuizSession,
    toggleTopicSummaryDone,
    exportSyncCode,
    importSyncCode,
    resetProgress,
  } = useStudyProgress();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [topicSubTab, setTopicSubTab] = useState<TopicSubTab>('quick');
  const [syncOpen, setSyncOpen] = useState(false);
  const [materialsOpen, setMaterialsOpen] = useState(false);

  const selectedTopic = selectedTopicId
    ? data.topics.find((t) => t.id === selectedTopicId) ?? null
    : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, selectedTopicId]);

  const handleSelectTab = (tab: NavTab) => {
    setSelectedTopicId(null);
    setActiveTab(tab);
  };

  const handleOpenTopic = (topicId: string, subTab: TopicSubTab = 'quick') => {
    setTopicSubTab(subTab);
    setSelectedTopicId(topicId);
    setActiveTab('topics');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-10">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        streakDays={progress.streakDays}
        lastUpdated={data.lastUpdated}
        onOpenSync={() => setSyncOpen(true)}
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
                initialSubTab={topicSubTab}
                cardStatus={progress.cardStatus}
                wrongQuestionIds={progress.wrongQuestionIds}
                isSummaryDone={progress.completedTopicSummaries.includes(selectedTopic.id)}
                onBack={() => setSelectedTopicId(null)}
                onRateCard={setCardRating}
                onQuizAnswer={recordQuizAnswer}
                onQuizComplete={completeQuizSession}
                onToggleSummaryDone={toggleTopicSummaryDone}
              />
            </motion.div>
          ) : activeTab === 'home' ? (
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
              />
            </motion.div>
          ) : activeTab === 'topics' ? (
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
              />
            </motion.div>
          ) : activeTab === 'quick-bite' ? (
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

      <footer className="mx-auto mt-8 hidden max-w-6xl border-t border-slate-200/70 px-6 py-5 text-center text-xs text-slate-400 md:block">
        נבנה באהבה עבור מעיין • {data.courseName} ({data.className}) • מתעדכן אוטומטית מ-Google Drive ע"י Gemini
      </footer>

      <SyncModal
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        exportCode={exportSyncCode}
        importCode={importSyncCode}
        onReset={resetProgress}
      />
      <MaterialsModal
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
      />
    </div>
  );
}
