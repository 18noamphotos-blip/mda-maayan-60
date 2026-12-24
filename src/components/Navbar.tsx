import { BookOpen, CloudUpload, Flame, Home, Layers, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { StudyPulseLogo } from './TopicIcon';

export type NavTab = 'home' | 'topics' | 'quick-bite' | 'glossary';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  streakDays: number;
  lastUpdated: string;
  onOpenMaterials: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'בית', icon: Home },
  { id: 'topics', label: 'נושאים', icon: Layers },
  { id: 'quick-bite', label: 'מנת בזק', icon: Zap },
  { id: 'glossary', label: 'מילון', icon: BookOpen },
];

function formatHebrewDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
  } catch {
    return 'עודכן לאחרונה';
  }
}

export function Navbar({
  activeTab,
  onSelectTab,
  streakDays,
  lastUpdated,
  onOpenMaterials,
}: NavbarProps) {
  return (
    <>
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 select-none border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-right transition-transform active:scale-95 sm:flex-initial sm:gap-3"
          >
            <StudyPulseLogo className="h-9 w-9 shrink-0 drop-shadow-sm sm:h-10 sm:w-10" />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  קורס מד&quot;א
                  <span className="hidden sm:inline"> — אתר לימוד פרטי</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700 ring-1 ring-red-200/80 sm:text-xs">
                  מעיין
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-slate-600 sm:text-xs">
                <span className="sm:hidden">אתר לימוד פרטי</span>
                <span className="hidden sm:inline">עודכן {formatHebrewDate(lastUpdated)}</span>
              </p>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden items-center gap-1 rounded-full bg-slate-100/90 p-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#DC1F26] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Status Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              title="ימי למידה ברצף"
              aria-label={`ימי למידה ברצף: ${streakDays}`}
              className="flex min-h-[40px] items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80"
            >
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-600" aria-hidden="true" />
              <span className="tabular-nums">{streakDays}</span>
            </div>
            <button
              type="button"
              onClick={onOpenMaterials}
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-red-50 px-3 py-2 text-xs font-extrabold text-red-700 ring-1 ring-red-200/80 transition hover:bg-[#DC1F26] hover:text-white active:scale-95 sm:px-3.5"
              title="העלאת קובץ חדש או סנכרון מ-Google Drive"
            >
              <CloudUpload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>הוספת חומר</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & iPad-mini Floating Bottom Navigation */}
      <nav
        aria-label="ניווט ראשי"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-xs font-bold transition-colors ${
                  isActive ? 'text-red-700' : 'text-slate-600'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-x-2 inset-y-0.5 rounded-2xl bg-red-50"
                  />
                )}
                <Icon className="relative z-10 h-5 w-5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
