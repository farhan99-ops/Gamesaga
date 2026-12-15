import { Bookmark, ArrowUpRight } from 'lucide-react';
import type { NewsArticle } from '../types/news';
import { formatRelativeTime } from '../utils/time';
import { ArticleImage } from './ArticleImage';

interface FrontPageHeroProps {
  leadArticle: NewsArticle;
  secondaryArticles: NewsArticle[];
  nowMs: number;
  savedIds: Set<string>;
  onSelectArticle: (article: NewsArticle) => void;
  onToggleSave: (article: NewsArticle) => void;
}

export function FrontPageHero({
  leadArticle,
  secondaryArticles,
  nowMs,
  savedIds,
  onSelectArticle,
  onToggleSave,
}: FrontPageHeroProps) {
  const leadSaved = savedIds.has(leadArticle.id);
  const leadPrimaryCategory = leadArticle.categories[0] ?? 'Industry';

  return (
    <section
      id="top-stories"
      aria-label="Front page dispatches"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 border-b border-[#1D345C]"
    >
      {/* Tier 1: Lead Dispatch */}
      <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-[#1D345C]">
        <div className="lg:col-span-7">
          <button
            type="button"
            onClick={() => onSelectArticle(leadArticle)}
            className="block w-full h-full overflow-hidden rounded-lg bg-[#0D1C36] aspect-[16/10] lg:aspect-auto lg:min-h-[380px] text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            <ArticleImage
              src={leadArticle.imageUrl}
              alt={leadArticle.title}
              categories={leadArticle.categories}
              outletId={leadArticle.outletId}
              outletName={leadArticle.outletName}
              eager
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
          </button>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between py-1">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] mb-3">
              <span className="font-semibold text-[#60A5FA]">
                Lead Dispatch
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-white">
                {leadArticle.outletName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{leadPrimaryCategory}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {formatRelativeTime(leadArticle.publishedTimestamp, nowMs)}
              </span>
            </div>

            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[2.5rem] font-semibold leading-[1.12] tracking-tight text-white [text-wrap:balance] mb-4">
              <button
                type="button"
                onClick={() => onSelectArticle(leadArticle)}
                className="text-left hover:text-[#60A5FA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {leadArticle.title}
              </button>
            </h2>

            <p className="text-[15px] sm:text-base leading-relaxed text-[#E2E8F0] max-w-prose mb-6">
              {leadArticle.summary}
            </p>
          </div>

          <div className="pt-4 border-t border-[#1D345C] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#CBD5E1] flex items-center gap-2">
              <span className="truncate max-w-[180px]">By {leadArticle.author}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{leadArticle.readMinutes} min read</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectArticle(leadArticle)}
                className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Read Dispatch
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(leadArticle)}
                aria-label={leadSaved ? 'Remove from saved reading list' : 'Save dispatch for later'}
                aria-pressed={leadSaved}
                className={`p-2 rounded-md border transition-colors cursor-pointer ${
                  leadSaved
                    ? 'border-[#60A5FA] bg-[#2563EB]/20 text-[#93C5FD]'
                    : 'border-[#274373] text-[#CBD5E1] hover:text-white hover:border-[#3B82F6]'
                }`}
              >
                <Bookmark className="w-4 h-4" fill={leadSaved ? 'currentColor' : 'none'} />
              </button>
              <a
                href={leadArticle.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open original article at ${leadArticle.outletName}`}
                className="p-2 rounded-md border border-[#274373] text-[#CBD5E1] hover:text-white hover:border-[#3B82F6] transition-colors"
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </article>

      {/* Tier 2: Secondary Features (3-Column Broadsheet Strip) */}
      {secondaryArticles.length > 0 && (
        <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          {secondaryArticles.map((article, idx) => {
            const isSaved = savedIds.has(article.id);
            const categoryLabel = article.categories[0] ?? 'News';
            return (
              <article
                key={article.id}
                className={`flex flex-col justify-between ${
                  idx > 0 ? 'md:border-l md:border-[#1D345C] md:pl-8' : ''
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="block w-full aspect-[4/3] overflow-hidden rounded-md bg-[#0D1C36] mb-4 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
                  >
                    <ArticleImage
                      src={article.imageUrl}
                      alt={article.title}
                      categories={article.categories}
                      outletId={article.outletId}
                      outletName={article.outletName}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                    />
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] mb-2">
                    <span className="font-medium text-white">
                      {article.outletName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {formatRelativeTime(article.publishedTimestamp, nowMs)}
                    </span>
                  </div>

                  <h3 className="font-editorial text-xl font-semibold leading-snug text-white [text-wrap:balance] mb-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(article)}
                      className="text-left hover:text-[#60A5FA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                    >
                      {article.title}
                    </button>
                  </h3>

                  <p className="text-sm leading-relaxed text-[#CBD5E1] line-clamp-2 mb-4">
                    {article.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-3 border-t border-[#172B4D]">
                  <span className="truncate max-w-[160px]">{article.author}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleSave(article)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save dispatch'}
                      aria-pressed={isSaved}
                      className={`hover:text-white transition-colors cursor-pointer ${
                        isSaved ? 'text-[#60A5FA]' : ''
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open original on ${article.outletName}`}
                      className="hover:text-white transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
