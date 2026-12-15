import { useEffect, useState } from 'react';
import { X, Bookmark, ArrowUpRight, Share2, Check } from 'lucide-react';
import type { NewsArticle } from '../types/news';
import { formatFullPublishedDate } from '../utils/time';
import { ArticleImage } from './ArticleImage';

interface ArticleReaderDrawerProps {
  article: NewsArticle | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (article: NewsArticle) => void;
}

export function ArticleReaderDrawer({
  article,
  isSaved,
  onClose,
  onToggleSave,
}: ArticleReaderDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!article) return;
    setCopied(false);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(article.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-headline"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 dark:bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl h-full overflow-y-auto bg-[#FBF9F5] dark:bg-[#161513] text-[#1C1917] dark:text-[#F4F1EA] border-l border-[#E5DFD5] dark:border-[#2A2825] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Reader Bar */}
        <div className="sticky top-0 z-10 bg-[#FBF9F5]/95 dark:bg-[#161513]/95 backdrop-blur-sm border-b border-[#E5DFD5] dark:border-[#2A2825] px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-[#57534E] dark:text-[#A8A29E] truncate">
            <span className="font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
              {article.outletName}
            </span>
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            <span>{article.categories.join(' / ')}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(article)}
              aria-label={isSaved ? 'Remove from saved' : 'Save dispatch'}
              aria-pressed={isSaved}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#9A3412] bg-[#9A3412]/10 text-[#9A3412] dark:border-[#EA580C] dark:bg-[#EA580C]/15 dark:text-[#FB923C]'
                  : 'border-[#E5DFD5] dark:border-[#2E2C28] text-[#44403C] dark:text-[#D6D3CD] hover:border-[#C7BEB0]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5DFD5] dark:border-[#2E2C28] text-[#44403C] dark:text-[#D6D3CD] hover:border-[#C7BEB0] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="p-1.5 rounded-md text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F4F1EA] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Article Body */}
        <article className="px-6 sm:px-10 py-8 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E] mb-4">
            <span>By {article.author}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt} className="font-mono-tabular">
              {formatFullPublishedDate(article.publishedAt)}
            </time>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{article.readMinutes} min read</span>
          </div>

          <h1
            id="reader-headline"
            className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight text-[#1C1917] dark:text-[#F4F1EA] [text-wrap:balance] mb-6"
          >
            {article.title}
          </h1>

          <figure className="mb-8">
            <div className="aspect-[16/9] overflow-hidden rounded-lg bg-[#EBE6DF] dark:bg-[#1E1D1B]">
              <ArticleImage
                src={article.imageUrl}
                alt={article.title}
                categories={article.categories}
                outletId={article.outletId}
                outletName={article.outletName}
                eager
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-xs font-editorial italic text-[#78716C] dark:text-[#A8A29E]">
              Fig. — Visual dispatch courtesy of {article.outletName}
            </figcaption>
          </figure>

          <div className="space-y-5 text-base leading-[1.78] text-[#292524] dark:text-[#E7E5E4]">
            {article.paragraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={idx === 0 ? 'editorial-dropcap' : ''}
              >
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-[#E5DFD5] dark:border-[#2A2825] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
              Syndicated live via {article.outletName} ({article.outletRegion} Desk)
            </p>
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#9A3412] hover:bg-[#7C2D12] dark:bg-[#EA580C] dark:hover:bg-[#C2410C] text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read Full Article at {article.outletName}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
