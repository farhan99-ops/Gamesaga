import { Search, X } from 'lucide-react';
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
}: UtilityBarProps) {
  return (
    <section
      aria-label="Edition status and search controls"
      className="border-b border-[#1D345C] bg-[#0D1C36]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Real Edition Metadata & Genuine SSE Connection Telemetry */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CBD5E1]">
          <span className="font-medium text-white">
            {formatEditionDate()}
          </span>
          <span aria-hidden="true" className="text-[#334E7D]">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block w-1.5 h-1.5 rounded-full ${
                streamConnected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span>{streamConnected ? 'Live stream connected' : 'Reconnecting stream'}</span>
          </span>
          <span aria-hidden="true" className="text-[#334E7D]">
            ·
          </span>
          <span className="font-mono-tabular">
            Updated {formatSyncClock(lastUpdatedAt)}
          </span>
          <span aria-hidden="true" className="text-[#334E7D]">
            ·
          </span>
          <span className="font-mono-tabular">
            Next sync {secondsToNextSync}s
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#334E7D]">
            ·
          </span>
          <span className="hidden sm:inline font-mono-tabular">
            {totalCount} dispatches across {onlineOutletsCount}/{totalOutletsCount} desks
          </span>
        </div>

        {/* Right: Search Input */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search games, studios, tags..."
              aria-label="Search gaming dispatches"
              className="w-full pl-8 pr-8 py-1.5 text-xs bg-[#132647] text-white placeholder:text-[#94A3B8] border border-[#274373] rounded-md focus:outline-none focus:border-[#60A5FA] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
