import { Car, MapPin, User } from 'lucide-react';
import { AppViewMode } from '../types/ride';

interface HeaderProps {
  viewMode: AppViewMode;
  onChangeViewMode: (mode: AppViewMode) => void;
  pendingOrdersCount: number;
}

export function Header({
  viewMode,
  onChangeViewMode,
  pendingOrdersCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
      {/* Brand Zone */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-sm">
          <Car className="w-5 h-5" />
        </div>
        <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          مشواري
        </span>
      </div>

      {/* Interactive View Switcher: Passenger vs Driver */}
      <div
        role="tablist"
        aria-label="تبديل الواجهة"
        className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'passenger'}
          onClick={() => onChangeViewMode('passenger')}
          className={`flex items-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            viewMode === 'passenger'
              ? 'bg-white text-teal-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-4 h-4 shrink-0" />
          <span>واجهة الراكب</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'driver'}
          onClick={() => onChangeViewMode('driver')}
          className={`flex items-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
            viewMode === 'driver'
              ? 'bg-white text-teal-800 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Car className="w-4 h-4 shrink-0" />
          <span>واجهة السائق</span>
          {pendingOrdersCount > 0 && (
            <span className="tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-teal-700 text-white leading-none">
              {pendingOrdersCount}
            </span>
          )}
        </button>
      </div>

      {/* City Anchor (Desktop) */}
      <div className="hidden md:flex items-center gap-1.5 text-sm font-medium text-slate-600 whitespace-nowrap shrink-0">
        <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
        <span>اللاذقية · سوريا</span>
      </div>
    </header>
  );
}
