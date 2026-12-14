import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Download, RefreshCw, Trash2, X } from 'lucide-react';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
  exportCode: () => string;
  importCode: (code: string) => { ok: boolean; error?: string };
  onReset: () => void;
}

export function SyncModal({
  open,
  onClose,
  exportCode,
  importCode,
  onReset,
}: SyncModalProps) {
  const [copied, setCopied] = useState(false);
  const [pasteValue, setPasteValue] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const code = open ? exportCode() : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setStatusMsg({ type: 'err', text: 'לא הצלחתי להעתיק אוטומטית — סמני והעתיקי את הקוד.' });
    }
  };

  const handleImport = () => {
    const res = importCode(pasteValue);
    if (res.ok) {
      setStatusMsg({ type: 'ok', text: 'ההתקדמות סונכרנה בהצלחה!' });
      setPasteValue('');
    } else {
      setStatusMsg({ type: 'err', text: res.error ?? 'שגיאה בייבוא הקוד.' });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-[#DC1F26]">
                  <RefreshCw className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    העברת התקדמות בין מכשירים
                  </h2>
                  <p className="text-xs text-slate-500">
                    בלי סיסמאות — העתיקי קוד קצר מהטלפון לאייפד או למחשב
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Export */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-800">1. קוד הגיבוי של המכשיר הזה</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#DC1F26] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#b9171d] active:scale-95"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'הועתק!' : 'העתיקי קוד'}
                  </button>
                </div>
                <textarea
                  readOnly
                  value={code}
                  rows={2}
                  dir="ltr"
                  className="mt-2.5 w-full resize-none rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-xs text-slate-600 focus:outline-none"
                />
              </div>

              {/* Import */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <span className="text-sm font-bold text-slate-800">
                  2. הדבקת קוד ממכשיר אחר (מיזוג התקדמות)
                </span>
                <textarea
                  value={pasteValue}
                  onChange={(e) => setPasteValue(e.target.value)}
                  placeholder="הדביקי כאן קוד שמתחיל ב-MDA60-..."
                  rows={2}
                  dir="ltr"
                  className="mt-2.5 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-700 focus:border-[#DC1F26] focus:bg-white focus:outline-none"
                />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!pasteValue.trim()}
                    onClick={handleImport}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    טעני התקדמות
                  </button>
                  {statusMsg && (
                    <span
                      className={`text-xs font-semibold ${
                        statusMsg.type === 'ok' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {statusMsg.text}
                    </span>
                  )}
                </div>
              </div>

              {/* Reset */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    איפוס התקדמות במכשיר זה
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-red-600">בטוחה שתרצי לאפס?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onReset();
                        setConfirmReset(false);
                        setStatusMsg({ type: 'ok', text: 'ההתקדמות אופסה.' });
                      }}
                      className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                    >
                      כן, לאפס
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-600"
                    >
                      ביטול
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  סגור
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
