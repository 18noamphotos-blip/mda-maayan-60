import { useCallback, useEffect, useState } from 'react';
import type { CardStatus, StudyProgress } from '../types/study';

const STORAGE_KEY = 'mda_maayan_60_progress_v1';

const DEFAULT_PROGRESS: StudyProgress = {
  cardStatus: {},
  wrongQuestionIds: [],
  correctQuestionIds: [],
  completedTopicSummaries: [],
  streakDays: 0,
  lastActiveDate: null,
  totalSessionsCompleted: 0,
  quizHistory: [],
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00`);
  const b = new Date(`${dateB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function touchStreak(prev: StudyProgress): StudyProgress {
  const today = getTodayIso();
  if (prev.lastActiveDate === today) {
    return prev;
  }
  if (!prev.lastActiveDate) {
    return { ...prev, streakDays: 1, lastActiveDate: today };
  }
  const diff = daysBetween(prev.lastActiveDate, today);
  if (diff === 1) {
    return { ...prev, streakDays: prev.streakDays + 1, lastActiveDate: today };
  }
  return { ...prev, streakDays: 1, lastActiveDate: today };
}

function loadProgress(): StudyProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StudyProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      cardStatus: parsed.cardStatus ?? {},
      wrongQuestionIds: Array.isArray(parsed.wrongQuestionIds) ? parsed.wrongQuestionIds : [],
      correctQuestionIds: Array.isArray(parsed.correctQuestionIds) ? parsed.correctQuestionIds : [],
      completedTopicSummaries: Array.isArray(parsed.completedTopicSummaries)
        ? parsed.completedTopicSummaries
        : [],
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useStudyProgress() {
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [progress]);

  const setCardRating = useCallback((cardId: string, status: CardStatus) => {
    setProgress((prev) => {
      const next = touchStreak(prev);
      return {
        ...next,
        cardStatus: {
          ...next.cardStatus,
          [cardId]: status,
        },
      };
    });
  }, []);

  const recordQuizAnswer = useCallback((questionId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      const next = touchStreak(prev);
      const wrongSet = new Set(next.wrongQuestionIds);
      const correctSet = new Set(next.correctQuestionIds);

      if (isCorrect) {
        wrongSet.delete(questionId);
        correctSet.add(questionId);
      } else {
        wrongSet.add(questionId);
      }

      return {
        ...next,
        wrongQuestionIds: Array.from(wrongSet),
        correctQuestionIds: Array.from(correctSet),
      };
    });
  }, []);

  const completeQuizSession = useCallback((topicId: string, score: number, total: number) => {
    setProgress((prev) => {
      const next = touchStreak(prev);
      const entry = {
        date: new Date().toISOString(),
        topicId,
        score,
        total,
      };
      return {
        ...next,
        totalSessionsCompleted: next.totalSessionsCompleted + 1,
        quizHistory: [entry, ...next.quizHistory].slice(0, 30),
      };
    });
  }, []);

  const toggleTopicSummaryDone = useCallback((topicId: string) => {
    setProgress((prev) => {
      const next = touchStreak(prev);
      const set = new Set(next.completedTopicSummaries);
      if (set.has(topicId)) set.delete(topicId);
      else set.add(topicId);
      return {
        ...next,
        completedTopicSummaries: Array.from(set),
      };
    });
  }, []);

  const exportSyncCode = useCallback((): string => {
    const compact = {
      v: 1,
      c: progress.cardStatus,
      w: progress.wrongQuestionIds,
      ok: progress.correctQuestionIds,
      s: progress.completedTopicSummaries,
      st: progress.streakDays,
      d: progress.lastActiveDate,
      n: progress.totalSessionsCompleted,
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return 'MDA60-' + btoa(binary);
  }, [progress]);

  const importSyncCode = useCallback((code: string): { ok: boolean; error?: string } => {
    try {
      const trimmed = code.trim();
      const rawB64 = trimmed.startsWith('MDA60-') ? trimmed.slice(6) : trimmed;
      const binary = atob(rawB64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json) as {
        v?: number;
        c?: Record<string, CardStatus>;
        w?: string[];
        ok?: string[];
        s?: string[];
        st?: number;
        d?: string | null;
        n?: number;
      };
      if (parsed.v !== 1) {
        return { ok: false, error: 'הקוד לא תקין או מגרסה לא מוכרת.' };
      }
      setProgress((prev) => ({
        ...prev,
        cardStatus: { ...prev.cardStatus, ...(parsed.c ?? {}) },
        wrongQuestionIds: Array.from(new Set([...(parsed.w ?? [])])),
        correctQuestionIds: Array.from(
          new Set([...prev.correctQuestionIds, ...(parsed.ok ?? [])]),
        ),
        completedTopicSummaries: Array.from(
          new Set([...prev.completedTopicSummaries, ...(parsed.s ?? [])]),
        ),
        streakDays: Math.max(prev.streakDays, parsed.st ?? 0),
        lastActiveDate: parsed.d ?? prev.lastActiveDate,
        totalSessionsCompleted: Math.max(prev.totalSessionsCompleted, parsed.n ?? 0),
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'לא הצלחתי לקרוא את קוד הסנכרון. ודאי שהועתק במלואו.' };
    }
  }, []);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  return {
    progress,
    setCardRating,
    recordQuizAnswer,
    completeQuizSession,
    toggleTopicSummaryDone,
    exportSyncCode,
    importSyncCode,
    resetProgress,
  };
}
