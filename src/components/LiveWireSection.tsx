import { Bookmark, ArrowUpRight, X } from 'lucide-react';
import type {
  NewsArticle,
  NewsCategory,
  OutletStatus,
  TrendingTopic,
} from '../types/news';
import { formatRelativeTime, formatWireClock } from '../utils/time';
import { ArticleImage } from './ArticleImage';

const CATEGORIES: Array<{ id: NewsCategory; label: string }> = [
  { id: 'All', label: 'All Coverage' },
  { id: 'PC', label: 'PC' },
  { id: 'PlayStation', label: 'PlayStation' },
  { id: 'Xbox', label: 'Xbox' },
  { id: 'Nintendo', label: 'Nintendo' },
  { id: 'Hardware', label: 'Hardware' },
  { id: 'Industry', label: 'Industry' },
  { id: 'Reviews', label: 'Reviews' },
];

interface LiveWireSectionProps {
  articles: NewsArticle[];
  outlets: OutletStatus[];
  trendingTopics: TrendingTopic[];
  savedArticles: NewsArticle[];
  savedIds: Set<string>;
  nowMs: number;
  selectedCategory: NewsCategory;
  onSelectCategory: (cat: NewsCategory) => void;
  selectedOutletId: string | null;
  onSelectOutletId: (id: string | null) => void;
  selectedTopic: string | null;
  onSelectTopic: (topic: string | null) => void;
  searchQuery: string;
  onClearAllFilters: () => void;
  visibleCount: number;
  onShowMore: () => void;
  onSelectArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
}

export function LiveWireSection({
  articles,
  outlets,
  trendingTopics,
  savedArticles,
  savedIds,
  nowMs,
  selectedCategory,
  onSelectCategory,
  selectedOutletId,
  onSelectOutletId,
  selectedTopic,
  onSelectTopic,
  searchQuery,
  onClearAllFilters,
  visibleCount,
  onShowMore,
  onSelectArticle,
  onToggleSave,
}: LiveWireSectionProps) {
  const activeOutletName = selectedOutletId
    ? outlets.find((o) => o.id === selectedOutletId)?.name ?? selectedOutletId
    : null;

  const hasActiveFilter =
    selectedCategory !== 'All' ||
    selectedOutletId !== null ||
    selectedTopic !== null ||
    searchQuery.trim().length > 0;

  const visibleArticles = articles.slice(0, visibleCount);
  const remainingCount = Math.max(0, articles.length - visibleArticles.length);

  return (
    <section
      id="live-wire"
      aria-label="Live chronological gaming wire and newsroom sidebar"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#1D345C]">
        <nav
          aria-label="Filter dispatches by platform or desk"
          className="flex items-center gap-1 p-1 bg-[#0D1C36] rounded-lg overflow-x-auto border border-[#1D345C]"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const href = cat.id === 'All' ? './' : `./?category=${encodeURIComponent(cat.id)}`;
            return (
              <a
                key={cat.id}
                href={href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectCategory(cat.id);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-[#132647]'
                }`}
              >
                {cat.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 text-xs text-[#CBD5E1] shrink-0">
          <span className="font-mono-tabular">
            {articles.length} {articles.length === 1 ? 'dispatch' : 'dispatches'}
          </span>
          {hasActiveFilter && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onClearAllFilters}
                className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset filters</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active Context Filter Readout (Unboxed text) */}
      {(activeOutletName || selectedTopic || searchQuery.trim()) && (
        <div className="py-3 border-b border-[#172B4D] flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
          <span>Filtering wire by:</span>
          {activeOutletName && (
            <button
              type="button"
              onClick={() => onSelectOutletId(null)}
              className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#60A5FA] cursor-pointer"
            >
              <span>Outlet: {activeOutletName}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {selectedTopic && (
            <button
              type="button"
              onClick={() => onSelectTopic(null)}
              className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#60A5FA] cursor-pointer"
            >
              <span>Topic: {selectedTopic}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {searchQuery.trim() && (
            <span className="font-semibold text-white">
              Query: &ldquo;{searchQuery.trim()}&rdquo;
            </span>
          )}
        </div>
      )}

      {/* Asymmetric 70% / 30% Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8">
        {/* Main Column: Chronological Live Wire */}
        <div className="lg:col-span-8">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-editorial text-2xl font-semibold text-white">
              Chronological Wire
            </h2>
            <span className="text-xs text-[#94A3B8]">
              Sorted newest first
            </span>
          </div>

          {visibleArticles.length === 0 ? (
            <div className="py-16 text-center border border-[#1D345C] rounded-lg bg-[#0D1C36] px-6">
              <p className="font-editorial text-xl font-medium text-white mb-2">
                No dispatches match these filters
              </p>
              <p className="text-sm text-[#CBD5E1] mb-6 max-w-md mx-auto">
                Try clearing your search terms or switching back to all gaming coverage to view the live feed.
              </p>
              <button
                type="button"
                onClick={onClearAllFilters}
                className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md cursor-pointer"
              >
                Show All Coverage
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#1D345C] border-t border-b border-[#1D345C]">
              {visibleArticles.map((article) => {
                const isSaved = savedIds.has(article.id);
                const categoryLabel = article.categories[0] ?? 'News';
                return (
                  <article
                    key={article.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6 group"
                  >
                    {/* Timestamp Column */}
                    <div className="sm:w-20 shrink-0 flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5 pt-0.5">
                      <time
                        dateTime={article.publishedAt}
                        className="font-mono-tabular text-xs font-medium text-white"
                      >
                        {formatWireClock(article.publishedTimestamp)}
                      </time>
                      <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
                        {formatRelativeTime(article.publishedTimestamp, nowMs)}
                      </span>
                    </div>

                    {/* Content Column */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] mb-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectOutletId(
                              selectedOutletId === article.outletId ? null : article.outletId
                            )
                          }
                          className="font-semibold text-white hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {article.outletName}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span>{categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{article.readMinutes} min read</span>
                      </div>

                      <h3 className="font-editorial text-lg font-semibold leading-snug text-white [text-wrap:balance] mb-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="text-left hover:text-[#60A5FA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="text-sm text-[#CBD5E1] line-clamp-2 mb-3">
                        {article.summary}
                      </p>

                      <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(article)}
                          className="font-medium text-white hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          Read summary
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(article)}
                          aria-pressed={isSaved}
                          className={`inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer ${
                            isSaved ? 'text-[#60A5FA] font-medium' : ''
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                        <a
                          href={article.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-white transition-colors"
                        >
                          <span>Source</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Optional Compact Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onSelectArticle(article)}
                      aria-label={`Read ${article.title}`}
                      className="hidden sm:block w-28 aspect-[4/3] shrink-0 overflow-hidden rounded bg-[#0D1C36] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                    >
                      <ArticleImage
                        src={article.imageUrl}
                        alt={article.title}
                        categories={article.categories}
                        outletId={article.outletId}
                        outletName={article.outletName}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {remainingCount > 0 && (
            <div className="pt-6 flex justify-center">
              <button
                type="button"
                onClick={onShowMore}
                className="px-6 py-2.5 text-xs font-semibold border border-[#274373] bg-[#0D1C36] text-white hover:border-[#60A5FA] rounded-md transition-colors cursor-pointer"
              >
                Load More Dispatches ({remainingCount} remaining)
              </button>
            </div>
          )}
        </div>

        {/* Margin Rail (30%) */}
        <aside className="lg:col-span-4 space-y-10">
          {/* Trending Topics */}
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b border-[#1D345C] mb-4">
              <h2 className="font-editorial text-lg font-semibold text-white">
                Trending in Games
              </h2>
              <span className="text-[11px] text-[#94A3B8]">
                Live mentions
              </span>
            </div>

            {trendingTopics.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                Scanning current dispatches for recurring subjects.
              </p>
            ) : (
              <ul className="divide-y divide-[#172B4D]">
                {trendingTopics.map((topic, index) => {
                  const active = selectedTopic === topic.label;
                  const href = active ? './' : `./?q=${encodeURIComponent(topic.label)}`;
                  return (
                    <li key={topic.label}>
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectTopic(active ? null : topic.label);
                        }}
                        className={`w-full py-2.5 flex items-center justify-between text-left text-sm transition-colors cursor-pointer ${
                          active
                            ? 'text-[#60A5FA] font-semibold'
                            : 'text-[#E2E8F0] hover:text-white'
                        }`}
                      >
                        <span className="flex items-baseline gap-3 min-w-0">
                          <span className="font-mono-tabular text-xs text-[#94A3B8] w-5 shrink-0">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate">{topic.label}</span>
                        </span>
                        <span className="font-mono-tabular text-xs text-[#94A3B8] shrink-0">
                          {topic.count} stories
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Active Desks / Outlets */}
          <div id="outlets-rail">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#1D345C] mb-4">
              <h2 className="font-editorial text-lg font-semibold text-white">
                Reporting Desks
              </h2>
              <span className="text-[11px] text-[#94A3B8]">
                Click to filter
              </span>
            </div>

            <ul className="divide-y divide-[#172B4D]">
              {outlets.map((outlet) => {
                const active = selectedOutletId === outlet.id;
                const href = active ? './' : `./?outlet=${encodeURIComponent(outlet.id)}`;
                return (
                  <li key={outlet.id}>
                    <a
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectOutletId(active ? null : outlet.id);
                      }}
                      className={`w-full py-2.5 flex items-center justify-between text-left text-sm transition-colors cursor-pointer ${
                        active
                          ? 'text-[#60A5FA] font-semibold'
                          : 'text-[#E2E8F0] hover:text-white'
                      }`}
                    >
                      <span className="flex items-baseline gap-2 min-w-0">
                        <span className="truncate">{outlet.name}</span>
                        <span className="text-[11px] text-[#94A3B8] shrink-0">
                          {outlet.region}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-xs text-[#94A3B8] shrink-0">
                        {outlet.status === 'online' ? `${outlet.articleCount}` : 'Offline'}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Saved Reading List */}
          <div id="saved-rail">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#1D345C] mb-4">
              <h2 className="font-editorial text-lg font-semibold text-white">
                Saved Reading List
              </h2>
              <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
                {savedArticles.length} saved
              </span>
            </div>

            {savedArticles.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                Bookmark any dispatch in the wire to keep it on your desk for later reading.
              </p>
            ) : (
              <ul className="divide-y divide-[#172B4D]">
                {savedArticles.map((saved) => (
                  <li key={saved.id} className="py-3 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(saved)}
                      className="text-left group cursor-pointer flex-1 min-w-0"
                    >
                      <p className="text-xs text-[#94A3B8] mb-1">
                        {saved.outletName}
                      </p>
                      <p className="font-editorial text-sm font-medium text-white group-hover:text-[#60A5FA] transition-colors line-clamp-2">
                        {saved.title}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(saved)}
                      aria-label={`Remove ${saved.title} from saved list`}
                      className="p-1 text-[#94A3B8] hover:text-white shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
