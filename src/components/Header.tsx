import { RefreshCw } from 'lucide-react';

interface HeaderProps {
  isRefreshing: boolean;
  onRefresh: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Header({ isRefreshing, onRefresh, onNavigateSection }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#071326]/95 backdrop-blur-sm border-b border-[#1D345C]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('top');
          }}
          className="font-editorial text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded-sm"
        >
          GameSaga
        </a>

        {/* Zone 2: 4–5 clean single-line text navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#CBD5E1]"
        >
          <a
            href="#top-stories"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('top-stories');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Top Stories
          </a>
          <a
            href="#live-wire"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('live-wire');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Live Wire
          </a>
          <a
            href="#outlets-rail"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('outlets-rail');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Outlets
          </a>
          <a
            href="#saved-rail"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('saved-rail');
            }}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Saved
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#071326] focus-visible:ring-[#60A5FA]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing' : 'Refresh Wire'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
