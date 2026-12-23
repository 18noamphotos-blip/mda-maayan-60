import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  BookOpen,
  FileCheck2,
  Lock,
  Mail,
  Scale,
  ShieldAlert,
  X,
} from 'lucide-react';

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
}

export function LegalModal({ open, onClose }: LegalModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200 focus:outline-none"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/80 bg-slate-50/80 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                  <Scale className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="legal-modal-title" className="text-lg font-black text-slate-900">
                    תנאי שימוש והבהרה משפטית
                  </h2>
                  <p className="text-xs font-medium text-slate-600">
                    אתר לימוד פרטי ולא רשמי • לתרגול תיאורטי בלבד
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="סגירת תנאי שימוש"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="space-y-4 overflow-y-auto px-5 py-5 text-right text-sm leading-relaxed text-slate-700 sm:px-6">
              {/* 1 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <BookOpen className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  1. אתר לימוד פרטי ולא רשמי
                </h3>
                <p>
                  אתר זה (&quot;מרכז הלמידה של מעיין&quot;) הוא כלי עזר פרטי ואישי ללימוד ותרגול לקראת
                  קורס עזרה ראשונה. האתר אינו אתר רשמי של מגן דוד אדום בישראל (מד&quot;א), אינו מופעל על
                  ידו, אינו מאושר או ממומן על ידו, ואינו מייצג אותו בשום צורה. כל שם, מונח או סימן מסחר
                  המוזכרים באתר שייכים לבעליהם החוקיים.
                </p>
              </section>

              {/* 2 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <FileCheck2 className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  2. מקור התכנים וזכויות יוצרים
                </h3>
                <p>
                  התכנים באתר (תקצירים, כרטיסיות, בוחנים, מושגים ותרחישי תרגול) מבוססים על סיכומי
                  שיעור וחומרי לימוד שהועברו לתלמידה לצורך לימוד אישי, ועובדו מחדש באמצעות כלי עזר
                  ממוחשבים (AI) למטרות תרגול ושינון בלבד. מפעיל האתר אינו טוען לבעלות או לזכויות
                  יוצרים על חומרי המקור, וכל הזכויות בחומרי המקור שייכות לבעליהן החוקיים.
                </p>
              </section>

              {/* 3 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  3. שימוש אישי ולא מסחרי בלבד
                </h3>
                <p>
                  האתר פועל ללא מטרות רווח, ללא פרסומות וללא תמורה כספית, ומוגדר כלא מאונדקס במנועי
                  חיפוש (<code dir="ltr" className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">noindex</code>). השימוש באתר מיועד ללימוד אישי בלבד. אין להעתיק, להפיץ, לפרסם, למכור או לעשות כל שימוש מסחרי בתכני האתר ללא אישור מפורש מבעלי הזכויות.
                </p>
              </section>

              {/* 4 — Highlighted Medical Disclaimer */}
              <section className="rounded-2xl border border-red-200 bg-red-50/75 p-4 text-red-950">
                <h3 className="flex items-center gap-2 text-sm font-black text-red-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  4. הסתייגות רפואית והיעדר אחריות (חשוב)
                </h3>
                <p className="mt-1.5">
                  המידע באתר — לרבות פרוטוקולים, תרחישים, התייחסויות לתרופות, מינונים והנחיות עזרה
                  ראשונה — נועד <strong>ללימוד תיאורטי ולהכנה לבחינות בלבד</strong>. התוכן אינו מהווה
                  ייעוץ רפואי, הנחיה קלינית מחייבת או תחליף להכשרה מוסמכת ולפרוטוקולים הרשמיים
                  והעדכניים של מד&quot;א ומשרד הבריאות. במקרה חירום רפואי יש לפעול אך ורק לפי ההכשרה
                  הרשמית ולחייג מיד <strong>101</strong>.
                </p>
                <p className="mt-1.5">
                  מפעיל האתר לא יישא בכל אחריות, ישירה או עקיפה, לכל נזק גופני, רפואי, לימודי (לרבות
                  תוצאות בחינות) או אחר שייגרם עקב הסתמכות על המידע באתר.
                </p>
              </section>

              {/* 5 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <Bot className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  5. דיוק, עדכניות ושימוש בבינה מלאכותית
                </h3>
                <p>
                  חלק מהתכנים באתר מסוכמים ומעובדים באופן אוטומטי באמצעות מערכת בינה מלאכותית
                  (Gemini). ייתכנו טעויות, אי-דיוקים, השמטות או פערים מול הפרוטוקולים העדכניים ביותר.
                  התוכן מוצג כפי שהוא (&quot;AS IS&quot;), ובכל מקרה של סתירה — חומרי הקורס הרשמיים והנחיות
                  המדריכים הם הקובעים.
                </p>
              </section>

              {/* 6 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <Mail className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  6. הליך הודעה והסרה (Notice &amp; Takedown)
                </h3>
                <p>
                  אם הנך בעל זכויות יוצרים, מדריך או גורם מוסמך הסבור כי תוכן, קובץ, תמונה או אזכור
                  כלשהו באתר פוגע בזכויותיך או בפרטיותך — אנא פנו אל מפעיל האתר דרך עמוד הפרויקט
                  ב-GitHub (פתיחת פנייה / Issue) או בפנייה ישירה למפעיל האתר, והתוכן ייבדק ויוסר בהקדם
                  האפשרי.
                </p>
              </section>

              {/* 7 */}
              <section className="space-y-1.5">
                <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                  <Lock className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  7. פרטיות ומידע טכני
                </h3>
                <p>
                  האתר אינו אוסף מידע אישי מהמבקרים, אינו משתמש בעוגיות מעקב (Cookies) או בכלי
                  אנליטיקה. נתוני התקדמות הלמידה וההעדפות נשמרים מקומית בדפדפן המשתמש בלבד (
                  <code dir="ltr" className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">
                    localStorage
                  </code>
                  ). האתר טוען גופנים מ-Google Fonts ומבצע סנכרון חומרים מוגן בקוד גישה דרך שירותי
                  Google ו-GitHub.
                </p>
              </section>

              <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                נוסח זה הוא הבהרה מעשית המותאמת לאתר לימוד פרטי ואינו מהווה ייעוץ משפטי רשמי מעורך דין.
              </p>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 justify-end border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl bg-slate-900 px-6 py-2 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-95"
              >
                הבנתי, סגירה
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
