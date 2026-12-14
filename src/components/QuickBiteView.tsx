import { useMemo, useState } from 'react';
import { Sparkles, Layers, Target, Zap } from 'lucide-react';
import type { CardStatus, StudyDatabase } from '../types/study';
import { FlashcardsDeck } from './FlashcardsDeck';
import { QuizEngine } from './QuizEngine';

interface QuickBiteViewProps {
  data: StudyDatabase;
  cardStatus: Record<string, CardStatus>;
  wrongQuestionIds: string[];
  onRateCard: (cardId: string, status: CardStatus) => void;
  onQuizAnswer: (questionId: string, isCorrect: boolean) => void;
  onQuizComplete: (topicId: string, score: number, total: number) => void;
}

export function QuickBiteView({
  data,
  cardStatus,
  wrongQuestionIds,
  onRateCard,
  onQuizAnswer,
  onQuizComplete,
}: QuickBiteViewProps) {
  const [mode, setMode] = useState<'quiz' | 'cards'>('quiz');

  const allQuestions = useMemo(
    () => data.topics.flatMap((t) => t.quiz),
    [data.topics],
  );

  // Pick up to 10 cards prioritizing cards not yet known
  const biteCards = useMemo(() => {
    const all = data.topics.flatMap((t) => t.flashcards);
    const needReview = all.filter((c) => cardStatus[c.id] !== 'known');
    const pool = needReview.length >= 8 ? needReview : all;
    return pool.slice(0, 10);
  }, [data.topics, cardStatus]);

  return (
    <div className="space-y-6 pb-10">
      <div className="relative overflow-clip rounded-3xl bg-gradient-to-l from-[#DC1F26] to-[#B9171D] p-6 text-white shadow-md sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold backdrop-blur-xs">
              <Zap className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              מנת למידה מהירה • 3 דקות
            </span>
            <h1 className="mt-3 text-2xl font-black sm:text-3xl">תרגול בזק מכל הנושאים</h1>
            <p className="mt-1 max-w-xl text-sm text-white/95">
              אין זמן לשבת שעה? בואי נעשה מנת בזק חכמה שמתמקדת קודם בשאלות ובכרטיסיות שעדיין צריך לחזק!
            </p>
          </div>

          <div className="flex rounded-2xl bg-white/15 p-1 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                mode === 'quiz' ? 'bg-white text-red-700 shadow-sm' : 'text-white/95 hover:text-white'
              }`}
            >
              <Target className="h-4 w-4" />
              בוחן בזק (5 שאלות)
            </button>
            <button
              type="button"
              onClick={() => setMode('cards')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                mode === 'cards' ? 'bg-white text-red-700 shadow-sm' : 'text-white/95 hover:text-white'
              }`}
            >
              <Layers className="h-4 w-4" />
              כרטיסיות בזק (10)
            </button>
          </div>
        </div>
      </div>

      {mode === 'quiz' ? (
        <QuizEngine
          key="quick-bite-quiz"
          topicId="mixed-quick-bite"
          questions={allQuestions}
          wrongQuestionIds={wrongQuestionIds}
          onAnswer={onQuizAnswer}
          onComplete={onQuizComplete}
          autoStartMode="bite"
        />
      ) : (
        <div className="space-y-3">
          <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800">
            <Sparkles className="h-4 w-4 text-amber-600" />
            נבחרו עבורך 10 כרטיסיות עדיפות מכלל הקורס
          </div>
          <FlashcardsDeck
            cards={biteCards}
            cardStatus={cardStatus}
            onRate={onRateCard}
          />
        </div>
      )}
    </div>
  );
}
