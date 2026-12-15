import { Search, X, Sun, Moon } from 'lucide-react';
import { formatEditionDate, formatSyncClock } from '../utils/time';

interface UtilityBarProps {
  streamConnected: boolean;
  lastUpdatedAt: string;
  secondsToNextSync: number;
  totalCount: number;
  onlineOutletsCount: number;
  totalOutletsCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function UtilityBar({
  streamConnected,
  lastUpdatedAt,
  secondsToNextSync,
  totalCount,
  onlineOutletsCount,
  totalOutletsCount,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
}: UtilityBarProps) {
  return (
    <section
      aria-label="Edition status and search controls"
      className="border-b border-[#E5DFD5] dark:border-[#2A2825] bg-[#FBF9F5] dark:bg-[#161513]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Real Edition Metadata & Genuine SSE Connection Telemetry */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <span className="font-medium text-[#1C1917] dark:text-[#F4F1EA]">
            {formatEditionDate()}
          </span>
          <span aria-hidden="true" className="text-[#D6CEBE] dark:text-[#44403C]">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                streamConnected
                  ? 'bg-emerald-600 dark:bg-emerald-400'
                  : 'bg-amber-600 dark:bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span>{streamConnected ? 'Live stream connected' : 'Reconnecting stream'}</span>
          </span>
          <span aria-hidden="true" className="text-[#D6CEBE] dark:text-[#44403C]">
            ·
          </span>
          <span className="font-mono-tabular">
            Updated {formatSyncClock(lastUpdatedAt)}
          </span>
          <span aria-hidden="true" className="text-[#D6CEBE] dark:text-[#44403C]">
            ·
          </span>
          <span className="font-mono-tabular">
            Next sync {secondsToNextSync}s
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#D6CEBE] dark:text-[#44403C]">
            ·
          </span>
          <span className="hidden sm:inline font-mono-tabular">
            {totalCount} dispatches across {onlineOutletsCount}/{totalOutletsCount} desks
          </span>
        </div>

        {/* Right: Search + Theme Switch */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#78716C] dark:text-[#A8A29E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search games, studios, tags..."
              aria-label="Search gaming dispatches"
              className="w-full pl-8 pr-8 py-1.5 text-xs bg-white dark:bg-[#1E1D1B] text-[#1C1917] dark:text-[#F4F1EA] placeholder:text-[#78716C] dark:placeholder:text-[#78716C] border border-[#E5DFD5] dark:border-[#2E2C28] rounded-md focus:outline-none focus:border-[#9A3412] dark:focus:border-[#EA580C] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark pressroom theme' : 'Switch to light paper theme'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#1E1D1B] text-[#44403C] dark:text-[#D6D3CD] border border-[#E5DFD5] dark:border-[#2E2C28] hover:border-[#C7BEB0] dark:hover:border-[#44403C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412] dark:focus-visible:ring-[#EA580C]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Pressroom</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Paper</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
