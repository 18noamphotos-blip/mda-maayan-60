import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, X } from 'lucide-react';
import type { GlossaryTerm } from '../types/study';

interface RichMedicalTextProps {
  text: string;
  glossary: GlossaryTerm[];
  className?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const HEBREW_PREFIXES = new Set(['ב', 'ה', 'ו', 'כ', 'ל', 'מ', 'ש']);
const WORD_CHAR_RE = /[A-Za-z0-9\u0590-\u05FF]/;

function isValidBoundaryBefore(text: string, idx: number): { ok: boolean; prefixLen: number } {
  if (idx === 0) return { ok: true, prefixLen: 0 };
  const prev = text[idx - 1];
  if (!WORD_CHAR_RE.test(prev)) return { ok: true, prefixLen: 0 };

  // Allow a single Hebrew prefix letter (ב, ה, ו, כ, ל, מ, ש) attached to a word boundary
  if (HEBREW_PREFIXES.has(prev)) {
    const beforePrefix = idx - 2 >= 0 ? text[idx - 2] : '';
    if (!beforePrefix || !WORD_CHAR_RE.test(beforePrefix)) {
      return { ok: true, prefixLen: 1 };
    }
  }
  return { ok: false, prefixLen: 0 };
}

function isValidBoundaryAfter(text: string, endIdx: number): boolean {
  if (endIdx >= text.length) return true;
  const next = text[endIdx];
  return !WORD_CHAR_RE.test(next);
}

interface TextSegment {
  kind: 'text' | 'term';
  value: string;
  termObj?: GlossaryTerm;
}

export function RichMedicalText({ text, glossary, className }: RichMedicalTextProps) {
  const [activeTerm, setActiveTerm] = useState<GlossaryTerm | null>(null);

  const { lookupMap, combinedRegex } = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    const validTerms: string[] = [];

    for (const entry of glossary) {
      const clean = entry.term.trim();
      if (clean.length < 3) continue;
      if (!map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), entry);
        validTerms.push(clean);
      }
    }

    // Sort descending by length so multi-word terms match before shorter substrings
    validTerms.sort((a, b) => b.length - a.length);

    if (validTerms.length === 0) {
      return { lookupMap: map, combinedRegex: null as RegExp | null };
    }

    const pattern = validTerms.map(escapeRegExp).join('|');
    return {
      lookupMap: map,
      combinedRegex: new RegExp(`(${pattern})`, 'gi'),
    };
  }, [glossary]);

  const segments = useMemo<TextSegment[]>(() => {
    if (!text || !combinedRegex) return [{ kind: 'text', value: text }];

    const result: TextSegment[] = [];
    const matchedIds = new Set<string>();
    const MAX_MATCHES = 8;
    let lastIndex = 0;

    combinedRegex.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = combinedRegex.exec(text)) !== null) {
      if (matchedIds.size >= MAX_MATCHES) break;

      const matchedText = match[0];
      const start = match.index;
      const end = start + matchedText.length;

      const before = isValidBoundaryBefore(text, start);
      const afterOk = isValidBoundaryAfter(text, end);

      if (!before.ok || !afterOk) {
        continue;
      }

      const termObj = lookupMap.get(matchedText.toLowerCase());
      if (!termObj || matchedIds.has(termObj.id)) {
        continue;
      }

      if (start > lastIndex) {
        result.push({ kind: 'text', value: text.slice(lastIndex, start) });
      }
      result.push({ kind: 'term', value: matchedText, termObj });
      matchedIds.add(termObj.id);
      lastIndex = end;
    }

    if (lastIndex < text.length) {
      result.push({ kind: 'text', value: text.slice(lastIndex) });
    }

    return result.length > 0 ? result : [{ kind: 'text', value: text }];
  }, [text, combinedRegex, lookupMap]);

  useEffect(() => {
    if (!activeTerm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveTerm(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTerm]);

  return (
    <>
      <span className={className}>
        {segments.map((seg, idx) =>
          seg.kind === 'term' && seg.termObj ? (
            <button
              key={`${seg.termObj.id}-${idx}`}
              type="button"
              onClick={() => setActiveTerm(seg.termObj!)}
              title={`פירוש: ${seg.termObj.term}`}
              className="inline cursor-pointer rounded px-0.5 font-semibold text-inherit underline decoration-dotted decoration-red-400/80 underline-offset-4 transition hover:bg-red-50/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              {seg.value}
            </button>
          ) : (
            <span key={idx}>{seg.value}</span>
          ),
        )}
      </span>

      <AnimatePresence>
        {activeTerm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveTerm(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="glossary-popover-title"
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 text-right shadow-2xl"
              dir="rtl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        id="glossary-popover-title"
                        className="text-base font-black text-slate-900"
                      >
                        {activeTerm.term}
                      </h3>
                      {activeTerm.english && (
                        <span
                          dir="ltr"
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600"
                        >
                          {activeTerm.english}
                        </span>
                      )}
                    </div>
                    <span className="mt-1 inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                      {activeTerm.category}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="סגירת הסבר מונח"
                  onClick={() => setActiveTerm(null)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                {activeTerm.definition}
              </p>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTerm(null)}
                  className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800 active:scale-95"
                >
                  הבנתי 👍
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
