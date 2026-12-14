import { BookOpen, CloudUpload, Flame, Home, Layers, RefreshCw, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { MdaStarLogo } from './TopicIcon';

export type NavTab = 'home' | 'topics' | 'quick-bite' | 'glossary';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  streakDays: number;
  lastUpdated: string;
  onOpenSync: () => void;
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
  onOpenSync,
  onOpenMaterials,
}: NavbarProps) {
  return (
    <>
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-3 text-right transition-transform active:scale-95"
          >
            <MdaStarLogo className="h-10 w-10 shrink-0 drop-shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  מד"א קורס 60
                </span>
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-[#DC1F26] ring-1 ring-red-100">
                  מעיין
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                כיתת היפוקסמיה • עודכן {formatHebrewDate(lastUpdated)}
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
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              title="ימי למידה ברצף"
              className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200/70"
            >
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span className="tabular-nums">{streakDays}</span>
            </div>
            <button
              type="button"
              onClick={onOpenMaterials}
              className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-extrabold text-[#DC1F26] ring-1 ring-red-200/70 transition hover:bg-[#DC1F26] hover:text-white active:scale-95"
              title="העלאת קובץ חדש או סנכרון מ-Google Drive"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">הוספת חומר</span>
            </button>
            <button
              type="button"
              onClick={onOpenSync}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-95"
              title="העברת התקדמות בין מחשב, אייפד וטלפון"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">סנכרון מכשירים</span>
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
                className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors ${
                  isActive ? 'text-[#DC1F26]' : 'text-slate-500'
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
