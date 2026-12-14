import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import type { CardStatus, Flashcard } from '../types/study';

interface FlashcardsDeckProps {
  cards: Flashcard[];
  cardStatus: Record<string, CardStatus>;
  onRate: (cardId: string, status: CardStatus) => void;
  accentColor?: string;
}

type FilterMode = 'all' | 'review' | 'known';

export function FlashcardsDeck({
  cards,
  cardStatus,
  onRate,
  accentColor = '#DC1F26',
}: FlashcardsDeckProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [orderSeed, setOrderSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);

  const filteredCards = useMemo(() => {
    const base = cards.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'known') return cardStatus[c.id] === 'known';
      return cardStatus[c.id] !== 'known';
    });
    if (orderSeed === 0) return base;
    const copy = [...base];
    let s = orderSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [cards, filter, cardStatus, orderSeed]);

  const safeIndex = Math.min(index, Math.max(0, filteredCards.length - 1));
  const current = filteredCards[safeIndex];

  const knownCount = useMemo(
    () => cards.filter((c) => cardStatus[c.id] === 'known').length,
    [cards, cardStatus],
  );
  const reviewCount = cards.length - knownCount;

  const goNext = useCallback(() => {
    setFlipped(false);
    if (safeIndex + 1 >= filteredCards.length) {
      setSessionDone(true);
    } else {
      setIndex(safeIndex + 1);
    }
  }, [safeIndex, filteredCards.length]);

  const goPrev = useCallback(() => {
    setFlipped(false);
    setSessionDone(false);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const handleRate = useCallback(
    (status: CardStatus) => {
      if (!current) return;
      onRate(current.id, status);
      goNext();
    },
    [current, onRate, goNext],
  );

  // Keyboard shortcuts for desktop/iPad keyboard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (sessionDone || !current) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        goNext();
      } else if (e.key === 'ArrowRight') {
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sessionDone, current, goNext, goPrev]);

  const resetDeck = (nextFilter?: FilterMode) => {
    if (nextFilter) setFilter(nextFilter);
    setIndex(0);
    setFlipped(false);
    setSessionDone(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Top Filter & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100 p-1">
          {[
            { id: 'all' as FilterMode, label: `הכל (${cards.length})` },
            { id: 'review' as FilterMode, label: `לחיזוק (${reviewCount})` },
            { id: 'known' as FilterMode, label: `שולטת ✓ (${knownCount})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => resetDeck(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                filter === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setOrderSeed((s) => s + 7919);
            setIndex(0);
            setFlipped(false);
            setSessionDone(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
        >
          <Shuffle className="h-3.5 w-3.5" />
          ערבוב
        </button>
      </div>

      {/* Empty Filter State */}
      {filteredCards.length === 0 ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-10 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-emerald-600" />
          <h3 className="mt-3 text-lg font-extrabold text-emerald-950">
            אין כרטיסיות בקטגוריה הזו!
          </h3>
          <p className="mt-1 text-sm text-emerald-800">
            {filter === 'review'
              ? 'אלופה! סימנת שאת שולטת בכל הכרטיסיות בנושא הזה 🎉'
              : 'עדיין לא סומנו כרטיסיות כשולטת — בואי נתרגל כמה!'}
          </p>
          <button
            type="button"
            onClick={() => resetDeck('all')}
            className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            הציגי את כל הכרטיסיות
          </button>
        </div>
      ) : sessionDone ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h3 className="mt-4 text-xl font-extrabold text-slate-900">
            כל הכבוד מעיין! סיימת את הסבב 🎉
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            שולטת כרגע ב-<span className="font-extrabold text-emerald-600">{knownCount}</span> מתוך{' '}
            <span className="font-bold">{cards.length}</span> כרטיסיות בנושא זה.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {reviewCount > 0 && (
              <button
                type="button"
                onClick={() => resetDeck('review')}
                className="rounded-xl bg-[#DC1F26] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-95"
              >
                חזרי רק על {reviewCount} לחיזוק
              </button>
            )}
            <button
              type="button"
              onClick={() => resetDeck('all')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
              תרגלי הכל מחדש
            </button>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>
                כרטיסייה <strong className="tabular-nums text-slate-900">{safeIndex + 1}</strong> מתוך{' '}
                <strong className="tabular-nums">{filteredCards.length}</strong>
              </span>
              <span className="hidden sm:inline">טיפ: לחצי רווח להיפוך הכרטיסייה</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200/80">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: accentColor }}
                initial={false}
                animate={{ width: `${((safeIndex + 1) / filteredCards.length) * 100}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              />
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-1200">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.22 }}
                onClick={() => setFlipped((f) => !f)}
                className="relative min-h-[290px] cursor-pointer select-none sm:min-h-[320px]"
              >
                <motion.div
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                  className="preserve-3d relative h-full min-h-[290px] w-full sm:min-h-[320px]"
                >
                  {/* FRONT */}
                  <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-md sm:p-8">
                    <div className="flex items-center justify-between">
                      <span
                        className="rounded-full px-3 py-1 text-xs font-bold"
                        style={{
                          backgroundColor: `${accentColor}15`,
                          color: accentColor,
                        }}
                      >
                        {current.tag ?? 'שאלה'}
                      </span>
                      {cardStatus[current.id] === 'known' && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          שולטת ✓
                        </span>
                      )}
                    </div>

                    <div className="my-auto py-4 text-center">
                      <p className="text-xl font-extrabold leading-relaxed text-slate-900 sm:text-2xl">
                        {current.front}
                      </p>
                    </div>

                    <div className="text-center text-xs font-semibold text-slate-400">
                      הקישי להפיכת הכרטיסייה ולצפייה בתשובה
                    </div>
                  </div>

                  {/* BACK */}
                  <div
                    className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border-2 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg sm:p-8"
                    style={{ borderColor: accentColor }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
                        תשובה מד"א 60
                      </span>
                      <span className="text-xs text-slate-300">{current.tag ?? ''}</span>
                    </div>

                    <div className="my-auto py-4 text-center">
                      <p className="whitespace-pre-line text-lg font-semibold leading-relaxed text-white sm:text-xl">
                        {current.back}
                      </p>
                    </div>

                    <div className="text-center text-xs font-medium text-slate-300">
                      סמני למטה אם את כבר שולטת או שצריך לחזור שוב
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleRate('review')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-3.5 text-sm font-extrabold text-amber-800 transition hover:bg-amber-100 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              לחזור שוב
            </button>
            <button
              type="button"
              onClick={() => handleRate('known')}
              className="flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-100 active:scale-95"
            >
              <CheckCircle2 className="h-4 w-4" />
              יודעת מצוין!
            </button>
          </div>

          {/* Prev / Next arrows */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={goPrev}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
              הקודמת
            </button>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              דלגי לבאה
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
