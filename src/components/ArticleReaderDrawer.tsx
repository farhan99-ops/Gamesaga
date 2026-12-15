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
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl h-full overflow-y-auto bg-[#0D1C36] text-white border-l border-[#1D345C] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Reader Bar */}
        <div className="sticky top-0 z-10 bg-[#0D1C36]/95 backdrop-blur-sm border-b border-[#1D345C] px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-[#CBD5E1] truncate">
            <span className="font-semibold text-white">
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
                  ? 'border-[#60A5FA] bg-[#2563EB]/25 text-[#93C5FD]'
                  : 'border-[#274373] text-[#E2E8F0] hover:border-[#60A5FA] hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#274373] text-[#E2E8F0] hover:border-[#60A5FA] hover:text-white transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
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
              className="p-1.5 rounded-md text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Article Body */}
        <article className="px-6 sm:px-10 py-8 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] mb-4">
            <span>By {article.author}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt} className="font-mono-tabular">
              {formatFullPublishedDate(article.publishedAt)}
            </time>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{article.readMinutes} min read</span>
          </div>

          <h2
            id="reader-headline"
            className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight text-white [text-wrap:balance] mb-6"
          >
            {article.title}
          </h2>

          <figure className="mb-8">
            <div className="aspect-[16/9] overflow-hidden rounded-lg bg-[#132647]">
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
            <figcaption className="mt-2.5 text-xs font-editorial italic text-[#94A3B8]">
              Fig. — Visual dispatch courtesy of {article.outletName}
            </figcaption>
          </figure>

          <div className="space-y-5 text-base leading-[1.78] text-white/95">
            {article.paragraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className={idx === 0 ? 'editorial-dropcap' : ''}
              >
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-[#1D345C] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-[#94A3B8]">
              Syndicated live via {article.outletName} ({article.outletRegion} Desk)
            </p>
            <a
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md transition-colors whitespace-nowrap shrink-0"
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
