import { useEffect } from 'react';
import type { NewsArticle, NewsCategory, NewsFeedPayload } from '../types/news';
import { FALLBACK_IMAGES } from '../utils/time';

interface SeoHeadProps {
  feed: NewsFeedPayload | null;
  selectedCategory: NewsCategory;
  activeArticle: NewsArticle | null;
  searchQuery: string;
}

const DEFAULT_TITLE = 'GameSaga – Real-Time Gaming News & Live Wire';
const DEFAULT_DESCRIPTION =
  'Track breaking gaming news, PC and console updates, reviews, and live industry dispatches in real time across 11 top outlets on GameSaga.';

function upsertMeta(selector: string, attrName: 'name' | 'property', attrVal: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  feed,
  selectedCategory,
  activeArticle,
  searchQuery,
}: SeoHeadProps) {
  useEffect(() => {
    try {
      const origin = window.location.origin;
      const baseCanonical = `${origin}${window.location.pathname}`;
      const params = new URLSearchParams();
      if (selectedCategory !== 'All') params.set('category', selectedCategory);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const canonicalUrl = params.toString() ? `${baseCanonical}?${params.toString()}` : baseCanonical;

      let title = DEFAULT_TITLE;
      let description = DEFAULT_DESCRIPTION;

      if (activeArticle) {
        title = `${activeArticle.title.slice(0, 48)} | GameSaga`;
        description = activeArticle.summary.slice(0, 158);
      } else if (selectedCategory !== 'All') {
        title = `${selectedCategory} Gaming News – Live Wire | GameSaga`;
        description = `Latest real-time ${selectedCategory} gaming news, updates, and features curated across 11 top gaming desks on GameSaga.`;
      } else if (searchQuery.trim()) {
        title = `${searchQuery.trim()} News – Live Search | GameSaga`;
      }

      document.title = title;

      upsertLink('canonical', canonicalUrl);
      upsertMeta('meta[name="description"]', 'name', 'description', description);
      upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
      upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
      upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
      upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
      upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

      const absoluteFallbackImage = new URL(FALLBACK_IMAGES.console, window.location.href).href;
      const socialImage = activeArticle?.imageUrl || absoluteFallbackImage;
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', socialImage);
      upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', socialImage);

      // Dynamic JSON-LD structured data for live ItemList or active NewsArticle
      const scriptId = 'gamesaga-dynamic-jsonld';
      let jsonLdScript = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!jsonLdScript) {
        jsonLdScript = document.createElement('script');
        jsonLdScript.id = scriptId;
        jsonLdScript.type = 'application/ld+json';
        document.head.appendChild(jsonLdScript);
      }

      if (activeArticle) {
        jsonLdScript.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: activeArticle.title,
          description: activeArticle.summary,
          datePublished: activeArticle.publishedAt,
          author: {
            '@type': 'Person',
            name: activeArticle.author,
          },
          publisher: {
            '@type': 'Organization',
            name: activeArticle.outletName,
          },
          mainEntityOfPage: activeArticle.link,
          image: socialImage,
        });
      } else if (feed && feed.articles.length > 0) {
        jsonLdScript.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'GameSaga Live Gaming News Wire',
          numberOfItems: Math.min(10, feed.articles.length),
          itemListElement: feed.articles.slice(0, 10).map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: item.link,
            name: item.title,
          })),
        });
      }
    } catch {
      // Ignore metadata errors in restricted browser contexts
    }
  }, [feed, selectedCategory, activeArticle, searchQuery]);

  return null;
}
