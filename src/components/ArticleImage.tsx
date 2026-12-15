import { useState, useEffect } from 'react';
import { Newspaper } from 'lucide-react';
import type { NewsCategory } from '../types/news';
import { getEditorialFallbackImage } from '../utils/time';

interface ArticleImageProps {
  src: string | null;
  alt: string;
  categories: NewsCategory[];
  outletId: string;
  outletName: string;
  className?: string;
  eager?: boolean;
}

export function ArticleImage({
  src,
  alt,
  categories,
  outletId,
  outletName,
  className = '',
  eager = false,
}: ArticleImageProps) {
  const fallbackSrc = getEditorialFallbackImage(categories, outletId);
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallbackSrc);
  const [failedHard, setFailedHard] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setFailedHard(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setFailedHard(true);
    }
  };

  if (failedHard) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBE6DF] dark:bg-[#23211E] text-[#78716C] dark:text-[#A8A29E] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Newspaper className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide">{outletName}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding={eager ? 'sync' : 'async'}
      onError={handleError}
      className={className}
    />
  );
}
