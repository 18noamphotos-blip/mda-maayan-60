import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  CloudUpload,
  FileUp,
  FolderSync,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';

interface MaterialsModalProps {
  open: boolean;
  onClose: () => void;
}

const BRIDGE_URL_STORAGE_KEY = 'mda_maayan_bridge_url_v1';
const GITHUB_RUNS_API =
  'https://api.github.com/repos/18noamphotos-blip/mda-maayan-60/actions/runs?per_page=1';
const MAX_FILE_BYTES = 14 * 1024 * 1024; // 14 MB safe limit for Apps Script + GitHub API

type ModalTab = 'upload' | 'link' | 'drive';
type SyncStage = 'idle' | 'sending' | 'processing' | 'done' | 'error';

function detectGoogleLinkLabel(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url) return null;
  if (/drive\.google\.com\/drive(?:\/u\/\d+)?\/folders\/[a-zA-Z0-9_-]{10,}/.test(url)) {
    return 'זוהתה תיקיית Google Drive ✓';
  }
  if (/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]{10,}/.test(url)) {
    return 'זוהה מסמך Google Docs ✓';
  }
  if (/docs\.google\.com\/presentation\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]{10,}/.test(url)) {
    return 'זוהתה מצגת Google Slides ✓';
  }
  if (/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]{10,}/.test(url)) {
    return 'זוהה גיליון Google Sheets ✓';
  }
  if (
    /drive\.google\.com\/file\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]{10,}/.test(url) ||
    /(?:docs|drive)\.google\.com\/[^\s]*[?&]id=[a-zA-Z0-9_-]{10,}/.test(url)
  ) {
    return 'זוהה קובץ Google Drive ✓';
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ מהמכשיר.'));
    reader.readAsDataURL(file);
  });
}

export function MaterialsModal({ open, onClose }: MaterialsModalProps) {
  const envBridgeUrl = (import.meta.env.VITE_SYNC_BRIDGE_URL as string | undefined)?.trim() || '';
  const [customBridgeUrl, setCustomBridgeUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(BRIDGE_URL_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const activeBridgeUrl = envBridgeUrl || customBridgeUrl.trim();

  const [tab, setTab] = useState<ModalTab>('upload');
  const [pin, setPin] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [driveLink, setDriveLink] = useState('');
  const [stage, setStage] = useState<SyncStage>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [uploadedNames, setUploadedNames] = useState<string[]>([]);
  const [liveStatusDetail, setLiveStatusDetail] = useState('');

  const detectedLinkLabel = detectGoogleLinkLabel(driveLink);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const previousRunIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, []);

  // Accessibility: Escape to close + focus dialog & trap Tab
  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
  }, [open, onClose]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const fetchLatestRunId = async (): Promise<number | null> => {
    try {
      const res = await fetch(GITHUB_RUNS_API, { cache: 'no-cache' });
      if (!res.ok) return null;
      const json = (await res.json()) as { workflow_runs?: { id: number }[] };
      return json.workflow_runs?.[0]?.id ?? null;
    } catch {
      return null;
    }
  };

  const startPollingGitHub = () => {
    stopPolling();
    let ticks = 0;
    setLiveStatusDetail('ממתין ל-GitHub Actions להתחיל עיבוד ב-Gemini...');

    pollTimerRef.current = window.setInterval(async () => {
      ticks++;
      if (ticks > 75) {
        stopPolling();
        setStage('done');
        setLiveStatusDetail('העיבוד עשוי להסתיים ממש עכשיו — לחצי לרענון האתר.');
        return;
      }

      try {
        const res = await fetch(GITHUB_RUNS_API, { cache: 'no-cache' });
        if (!res.ok) return;
        const json = (await res.json()) as {
          workflow_runs?: { id: number; status: string; conclusion: string | null }[];
        };
        const latest = json.workflow_runs?.[0];
        if (!latest) return;

        // Wait until a newer run appears (or after 3 ticks track the latest)
        if (previousRunIdRef.current && latest.id === previousRunIdRef.current && ticks < 6) {
          return;
        }

        if (latest.status === 'queued') {
          setLiveStatusDetail('בתור לעיבוד — Gemini מתכונן לקרוא את החומר...');
        } else if (latest.status === 'in_progress') {
          setLiveStatusDetail('Gemini מקטלג, יוצר סיכום, כרטיסיות ובוחן ומעלה את האתר...');
        } else if (latest.status === 'completed') {
          stopPolling();
          if (latest.conclusion === 'success') {
            setStage('done');
            setLiveStatusDetail('האתר עודכן בהצלחה עם החומר החדש! 🎉');
          } else {
            setStage('error');
            setStatusMessage('הקובץ נשלח, אך תהליך הבנייה ב-GitHub נתקל בשגיאה. בדקו בלשונית Actions.');
          }
        }
      } catch {
        // Ignore transient network errors during polling
      }
    }, 4000);
  };

  const saveCustomUrl = (val: string) => {
    setCustomBridgeUrl(val);
    try {
      localStorage.setItem(BRIDGE_URL_STORAGE_KEY, val.trim());
    } catch {
      // ignore
    }
  };

  const handleSubmit = async () => {
    if (!activeBridgeUrl) {
      setStage('error');
      setStatusMessage('חסרה כתובת גשר ה-Google Apps Script.');
      return;
    }
    if (pin.trim().length < 4) {
      setStage('error');
      setStatusMessage('אנא הזיני קוד גישה (4 ספרות).');
      return;
    }
    if (tab === 'upload' && !selectedFile) {
      setStage('error');
      setStatusMessage('בחרי קובץ (PDF, Word, תמונה או טקסט) להעלאה.');
      return;
    }
    if (tab === 'upload' && selectedFile && selectedFile.size > MAX_FILE_BYTES) {
      setStage('error');
      setStatusMessage('הקובץ גדול מ-14MB. מומלץ להעלות קבצים כבדים ישירות לתיקיית Google Drive.');
      return;
    }
    if (tab === 'link' && !detectedLinkLabel) {
      setStage('error');
      setStatusMessage('הדביקי קישור תקין של Google Drive / Google Docs / Google Slides.');
      return;
    }

    setStage('sending');
    setStatusMessage(
      tab === 'upload'
        ? 'מעלה את הקובץ ל-Drive ולמנוע ה-Gemini...'
        : tab === 'link'
          ? 'שואב את הסיכום מקישור ה-Google Drive...'
          : 'סורק את תיקיית Google Drive...',
    );
    setUploadedNames([]);

    previousRunIdRef.current = await fetchLatestRunId();

    try {
      let payload: Record<string, string>;
      if (tab === 'upload' && selectedFile) {
        const base64Data = await fileToBase64(selectedFile);
        payload = {
          pin: pin.trim(),
          action: 'upload',
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/octet-stream',
          base64Data,
        };
      } else if (tab === 'link') {
        payload = {
          pin: pin.trim(),
          action: 'import_link',
          url: driveLink.trim(),
        };
      } else {
        payload = {
          pin: pin.trim(),
          action: 'sync_drive',
        };
      }

      // Use text/plain to avoid CORS preflight with Google Apps Script Web App
      const resp = await fetch(activeBridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      const data = (await resp.json()) as {
        ok: boolean;
        triggered?: boolean;
        uploaded?: string[];
        message?: string;
        error?: string;
      };

      if (!data.ok) {
        setStage('error');
        setStatusMessage(data.error || 'הפעולה נכשלה. בדקי את קוד הגישה ונסו שוב.');
        return;
      }

      setUploadedNames(data.uploaded ?? []);
      setStatusMessage(data.message || 'בוצע בהצלחה!');
      setSelectedFile(null);
      setDriveLink('');

      if (data.triggered) {
        setStage('processing');
        startPollingGitHub();
      } else {
        setStage('done');
        setLiveStatusDetail(data.message || 'הכל כבר מעודכן!');
      }
    } catch {
      setStage('error');
      setStatusMessage('לא הצלחתי להתחבר לגשר ה-Google Apps Script. ודאו שכתובת ה-Web App הוגדרה נכון.');
    }
  };

  const resetState = () => {
    stopPolling();
    setStage('idle');
    setStatusMessage('');
    setLiveStatusDetail('');
    setUploadedNames([]);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="materials-modal-title"
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 focus:outline-none"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                  <CloudUpload className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="materials-modal-title" className="text-lg font-extrabold text-slate-900">
                    הוספת חומר חדש ועדכון האתר
                  </h2>
                  <p className="text-xs text-slate-600">
                    מעלה ל-Drive ומקטלג אוטומטית עם Gemini לנושאים, כרטיסיות ובוחנים
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="סגירה"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Setup bridge URL if not baked into build env */}
            {!envBridgeUrl && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                <label className="block text-xs font-extrabold text-amber-900">
                  כתובת הגשר (Google Apps Script Web App URL) — הגדרה חד-פעמית:
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={customBridgeUrl}
                  onChange={(e) => saveCustomUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="mt-1.5 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 font-mono text-xs text-slate-700 focus:border-[#DC1F26] focus:outline-none"
                />
              </div>
            )}

            {/* Mode Switcher */}
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('upload');
                  if (stage === 'error') resetState();
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-extrabold transition sm:text-xs ${
                  tab === 'upload'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileUp className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                העלאת קובץ
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('link');
                  if (stage === 'error') resetState();
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-extrabold transition sm:text-xs ${
                  tab === 'link'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Link2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                קישור Drive
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('drive');
                  if (stage === 'error') resetState();
                }}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-extrabold transition sm:text-xs ${
                  tab === 'drive'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FolderSync className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                סנכרון תיקייה
              </button>
            </div>

            {/* Active Processing / Done View */}
            {stage === 'processing' || stage === 'done' ? (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-center">
                {stage === 'processing' ? (
                  <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#DC1F26]" />
                ) : (
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                )}
                <h3 className="mt-3 text-base font-extrabold text-slate-900">{statusMessage}</h3>
                {uploadedNames.length > 0 && (
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    קבצים: {uploadedNames.join(', ')}
                  </p>
                )}
                <p className="mt-2 text-xs font-semibold text-slate-600">{liveStatusDetail}</p>

                <div className="mt-5 flex justify-center gap-2.5">
                  {stage === 'done' && (
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC1F26] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#b9171d] active:scale-95"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      רענני את האתר עכשיו
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetState}
                    className="rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-300"
                  >
                    העלאה נוספת
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {tab === 'upload' ? (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md,image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        setSelectedFile(f);
                        if (stage === 'error') setStage('idle');
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition hover:border-[#DC1F26] hover:bg-red-50/30"
                    >
                      <CloudUpload className="h-8 w-8 text-[#DC1F26]" />
                      {selectedFile ? (
                        <>
                          <span className="mt-2 text-sm font-extrabold text-slate-900">
                            {selectedFile.name}
                          </span>
                          <span className="mt-0.5 text-xs text-slate-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • הקישי להחלפת קובץ
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="mt-2 text-sm font-extrabold text-slate-800">
                            בחרי PDF, מסמך Word או צילום לוח מהטלפון
                          </span>
                          <span className="mt-0.5 text-xs text-slate-500">
                            יישמר אוטומטית בתיקיית "מד"א מעיין" ב-Drive ויעובד ע"י Gemini
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ) : tab === 'link' ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <label
                      htmlFor="materials-drive-link-input"
                      className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800"
                    >
                      <Link2 className="h-4 w-4 text-[#DC1F26]" aria-hidden="true" />
                      הדביקי קישור לסיכום מ-Google Drive / Docs / Slides
                    </label>
                    <input
                      id="materials-drive-link-input"
                      type="url"
                      dir="ltr"
                      value={driveLink}
                      onChange={(e) => {
                        setDriveLink(e.target.value);
                        if (stage === 'error') setStage('idle');
                      }}
                      placeholder="https://docs.google.com/document/d/... או drive.google.com/..."
                      className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#DC1F26] focus:outline-none"
                    />
                    {detectedLinkLabel ? (
                      <p className="mt-2 text-xs font-bold text-emerald-700">{detectedLinkLabel}</p>
                    ) : (
                      <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                        קיבלת בוואטסאפ לינק לסיכום ב-Google Docs, מצגת, PDF או תיקיית Drive? הדביקי כאן — המערכת תשמור עותק בתיקייה ותקטלג אותו אוטומטית.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
                    <div className="flex items-center gap-2 font-extrabold text-slate-900">
                      <Sparkles className="h-4 w-4 text-[#DC1F26]" />
                      סריקת תיקיית "מד"א מעיין" ב-Google Drive
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      העלית קבצים ישירות לתיקיית ה-Drive או שהמדריכה עדכנה את ה-Google Doc של המושגים?
                      הזיני קוד ולחצי סנכרון — המערכת תזהה רק קבצים חדשים ותקטלג אותם אוטומטית.
                    </p>
                  </div>
                )}

                {/* Server-validated PIN input */}
                <div>
                  <label
                    htmlFor="materials-pin-input"
                    className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700"
                  >
                    <Lock className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                    קוד גישה (מאומת בצד השרת)
                  </label>
                  <input
                    id="materials-pin-input"
                    type="password"
                    autoComplete="off"
                    maxLength={24}
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      if (stage === 'error') setStage('idle');
                    }}
                    placeholder="הזיני קוד גישה..."
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center text-base font-black tracking-[0.25em] text-slate-900 focus:border-[#DC1F26] focus:bg-white focus:outline-none"
                  />
                </div>

                {stage === 'error' && statusMessage && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                    {statusMessage}
                  </div>
                )}

                <button
                  type="button"
                  disabled={stage === 'sending'}
                  onClick={handleSubmit}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#DC1F26] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#b9171d] active:scale-[0.99] disabled:opacity-60"
                >
                  {stage === 'sending' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {statusMessage}
                    </>
                  ) : tab === 'upload' ? (
                    <>
                      <CloudUpload className="h-4 w-4" />
                      העלי ועדכני את האתר עכשיו
                    </>
                  ) : tab === 'link' ? (
                    <>
                      <Link2 className="h-4 w-4" />
                      ייבאי מהקישור ועדכני את האתר
                    </>
                  ) : (
                    <>
                      <FolderSync className="h-4 w-4" />
                      סנכרני מ-Google Drive עכשיו
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
