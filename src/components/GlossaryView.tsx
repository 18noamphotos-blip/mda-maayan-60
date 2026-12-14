import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Eye, EyeOff, Search } from 'lucide-react';
import type { GlossaryTerm } from '../types/study';

interface GlossaryViewProps {
  terms: GlossaryTerm[];
}

export function GlossaryView({ terms }: GlossaryViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('הכל');
  const [quizMode, setQuizMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    terms.forEach((t) => set.add(t.category));
    return ['הכל', ...Array.from(set)];
  }, [terms]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms.filter((t) => {
      if (selectedCategory !== 'הכל' && t.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        (t.english && t.english.toLowerCase().includes(q))
      );
    });
  }, [terms, query, selectedCategory]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5 pb-10">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC1F26]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900">מילון מושגים — קורס 60</h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                כל המושגים מהקובץ המתעדכן של כיתת היפוקסמיה ומהמצגות ({terms.length} מושגים)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setQuizMode((m) => !m);
              setRevealedIds({});
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
              quizMode
                ? 'bg-[#DC1F26] text-white shadow-sm'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {quizMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {quizMode ? 'מצב שינון פעיל (הקישי לחשיפה)' : 'מצב שינון (הסתר הגדרות)'}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mt-5">
          <Search
            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="חיפוש מושג במילון"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חפשי מושג בעברית או באנגלית (למשל: היפוקסמיה, קרוטיד, אגרגציה...)"
            className="min-h-[44px] w-full rounded-2xl border border-slate-300 bg-slate-50/70 py-3 pl-4 pr-11 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:border-[#DC1F26] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Terms Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          לא נמצאו מושגים התואמים לחיפוש "{query}".
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const hidden = quizMode && !revealedIds[item.id];
            return (
              <motion.div
                key={item.id}
                layout
                onClick={() => quizMode && toggleReveal(item.id)}
                className={`flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition ${
                  quizMode ? 'cursor-pointer hover:border-[#DC1F26]/50' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{item.term}</h3>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {item.category}
                    </span>
                  </div>
                  {item.english && (
                    <div dir="ltr" className="mt-0.5 text-right text-xs font-semibold text-slate-600">
                      {item.english}
                    </div>
                  )}
                </div>

                <div className="mt-3">
                  {hidden ? (
                    <div className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-xs font-bold text-slate-500">
                      הקישי כדי לחשוף את ההגדרה
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-700">{item.definition}</p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
