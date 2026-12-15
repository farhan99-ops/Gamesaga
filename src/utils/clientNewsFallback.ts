import type {
  NewsArticle,
  NewsCategory,
  NewsFeedPayload,
  OutletStatus,
  TrendingTopic,
} from '../types/news';

interface ClientFeedSource {
  id: string;
  name: string;
  region: string;
  homepage: string;
  url: string;
  defaultCategory?: NewsCategory;
}

const CLIENT_FEED_SOURCES: ClientFeedSource[] = [
  {
    id: 'eurogamer',
    name: 'Eurogamer',
    region: 'UK',
    homepage: 'https://www.eurogamer.net',
    url: 'https://www.eurogamer.net/feed',
  },
  {
    id: 'pcgamer',
    name: 'PC Gamer',
    region: 'US / UK',
    homepage: 'https://www.pcgamer.com',
    url: 'https://www.pcgamer.com/rss/',
    defaultCategory: 'PC',
  },
  {
    id: 'vgc',
    name: 'VGC',
    region: 'UK',
    homepage: 'https://www.videogameschronicle.com',
    url: 'https://www.videogameschronicle.com/feed/',
    defaultCategory: 'Industry',
  },
  {
    id: 'ign',
    name: 'IGN',
    region: 'US',
    homepage: 'https://www.ign.com',
    url: 'https://feeds.feedburner.com/ign/games-all',
  },
  {
    id: 'gamespot',
    name: 'GameSpot',
    region: 'US',
    homepage: 'https://www.gamespot.com',
    url: 'https://www.gamespot.com/feeds/news/',
  },
  {
    id: 'polygon',
    name: 'Polygon',
    region: 'US',
    homepage: 'https://www.polygon.com',
    url: 'https://www.polygon.com/rss/index.xml',
  },
  {
    id: 'rps',
    name: 'Rock Paper Shotgun',
    region: 'UK',
    homepage: 'https://www.rockpapershotgun.com',
    url: 'https://www.rockpapershotgun.com/feed',
    defaultCategory: 'PC',
  },
  {
    id: 'nintendolife',
    name: 'Nintendo Life',
    region: 'UK',
    homepage: 'https://www.nintendolife.com',
    url: 'https://www.nintendolife.com/feeds/latest',
    defaultCategory: 'Nintendo',
  },
  {
    id: 'pushsquare',
    name: 'Push Square',
    region: 'UK',
    homepage: 'https://www.pushsquare.com',
    url: 'https://www.pushsquare.com/feeds/latest',
    defaultCategory: 'PlayStation',
  },
  {
    id: 'purexbox',
    name: 'Pure Xbox',
    region: 'UK',
    homepage: 'https://www.purexbox.com',
    url: 'https://www.purexbox.com/feeds/latest',
    defaultCategory: 'Xbox',
  },
  {
    id: 'kotaku',
    name: 'Kotaku',
    region: 'US',
    homepage: 'https://kotaku.com',
    url: 'https://kotaku.com/rss',
  },
];

interface Rss2JsonItem {
  title?: string;
  pubDate?: string;
  link?: string;
  guid?: string;
  author?: string;
  thumbnail?: string;
  description?: string;
  content?: string;
  categories?: string[];
  enclosure?: { link?: string; type?: string };
}

interface Rss2JsonResponse {
  status?: string;
  items?: Rss2JsonItem[];
}

function htmlToPlainText(html: string): string {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function extractParagraphsFromHtml(html: string, fallbackText: string): string[] {
  const paragraphs: string[] = [];
  if (html) {
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nodes = doc.body.querySelectorAll('p');
      for (const node of nodes) {
        const clean = (node.textContent || '').replace(/\s+/g, ' ').trim();
        if (
          clean.length > 35 &&
          !/^read more\b/i.test(clean) &&
          !/^continue reading\b/i.test(clean)
        ) {
          paragraphs.push(clean);
        }
        if (paragraphs.length >= 6) break;
      }
    } catch {
      // fallback below
    }
  }

  if (paragraphs.length === 0 && fallbackText) {
    paragraphs.push(fallbackText);
  }
  return paragraphs;
}

function inferClientCategories(
  source: ClientFeedSource,
  title: string,
  summary: string,
  tags: string[]
): NewsCategory[] {
  const cats = new Set<NewsCategory>();
  if (source.defaultCategory) cats.add(source.defaultCategory);

  const haystack = `${title} ${summary} ${tags.join(' ')}`.toLowerCase();
  if (/\b(pc|steam|valve|steam deck|epic games|windows|linux)\b/.test(haystack)) cats.add('PC');
  if (/\b(playstation|ps5|ps4|psvr|sony|dualsense)\b/.test(haystack)) cats.add('PlayStation');
  if (/\b(xbox|game pass|microsoft|series x|series s)\b/.test(haystack)) cats.add('Xbox');
  if (/\b(nintendo|switch|switch 2|mario|zelda|pokemon|pokémon|metroid)\b/.test(haystack)) cats.add('Nintendo');
  if (/\b(gpu|rtx|nvidia|amd|radeon|cpu|ssd|monitor|oled|hardware|dlss|handheld|controller)\b/.test(haystack)) cats.add('Hardware');
  if (/\b(review|impressions|hands-on|verdict|feature|interview|opinion)\b/.test(haystack)) cats.add('Reviews');
  if (/\b(layoff|acquisition|studio|publisher|revenue|earnings|sales|delay|delayed)\b/.test(haystack)) cats.add('Industry');

  if (cats.size === 0) cats.add('Industry');
  return Array.from(cats);
}

function extractClientTopics(articles: NewsArticle[]): TrendingTopic[] {
  const knownPhrases = [
    'Switch 2', 'GTA 6', 'Grand Theft Auto', 'Elden Ring', 'PS5', 'Xbox',
    'Steam Deck', 'Nintendo', 'Steam', 'Valve', 'Sony', 'Microsoft', 'Capcom',
    'Square Enix', 'Ubisoft', 'Bethesda', 'Witcher', 'Fallout', 'Halo', 'Zelda',
    'Mario', 'Pokémon', 'Final Fantasy', 'Monster Hunter', 'Fortnite', 'Minecraft',
    'Call of Duty', 'NVIDIA', 'AMD', 'Game Pass', 'Hollow Knight', 'Resident Evil',
  ];

  const counts = new Map<string, number>();
  for (const article of articles.slice(0, 80)) {
    const seen = new Set<string>();
    for (const phrase of knownPhrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(article.title)) {
        seen.add(phrase);
      }
    }
    for (const topic of seen) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([label, count]) => ({ label, count }));
}

function hashId(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function extractClientImage(item: Rss2JsonItem): string | null {
  const candidates = [item.thumbnail, item.enclosure?.link];
  for (const url of candidates) {
    if (url && /^https?:\/\//i.test(url) && !url.includes('1x1')) {
      return url;
    }
  }
  const html = item.content || item.description || '';
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && /^https?:\/\//i.test(match[1]) && !match[1].includes('1x1')) {
    return match[1];
  }
  return null;
}

async function fetchSourceViaXmlProxy(source: ClientFeedSource): Promise<{
  source: ClientFeedSource;
  articles: NewsArticle[];
  ok: boolean;
}> {
  const endpoint = `https://api.allorigins.win/raw?url=${encodeURIComponent(source.url)}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { source, articles: [], ok: false };

    const xmlText = await res.text();
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const itemNodes = Array.from(doc.querySelectorAll('item, entry')).slice(0, 15);
    const articles: NewsArticle[] = [];

    for (const node of itemNodes) {
      const title = htmlToPlainText(node.querySelector('title')?.textContent || '');
      const linkNode = node.querySelector('link');
      const link = (linkNode?.getAttribute('href') || linkNode?.textContent || '').trim();
      if (!title || !link) continue;

      const rawHtml =
        node.querySelector('content\\:encoded, encoded, content, description, summary')?.textContent || '';
      const plain = htmlToPlainText(rawHtml);
      const summary =
        plain.length > 260
          ? `${plain.slice(0, 257).trimEnd()}...`
          : plain || `Read full dispatch from ${source.name}.`;
      const paragraphs = extractParagraphsFromHtml(rawHtml, summary);
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(1, Math.min(8, Math.round(wordCount / 180) || 2));

      const dateStr =
        node.querySelector('pubDate, published, updated')?.textContent || '';
      const parsed = dateStr ? Date.parse(dateStr) : Date.now();
      const publishedTimestamp = Math.min(Number.isNaN(parsed) ? Date.now() : parsed, Date.now());

      const mediaEl = node.querySelector('enclosure[url], media\\:content[url], media\\:thumbnail[url], content[url], thumbnail[url]');
      let imageUrl: string | null = mediaEl?.getAttribute('url') || null;
      if (!imageUrl) {
        const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (imgMatch && /^https?:\/\//i.test(imgMatch[1])) {
          imageUrl = imgMatch[1];
        }
      }

      articles.push({
        id: hashId(`${source.id}:${link}`),
        title,
        link,
        outletId: source.id,
        outletName: source.name,
        outletRegion: source.region,
        author: htmlToPlainText(node.querySelector('dc\\:creator, creator, author name, author')?.textContent || '') || source.name,
        publishedAt: new Date(publishedTimestamp).toISOString(),
        publishedTimestamp,
        summary,
        paragraphs: paragraphs.length > 0 ? paragraphs : [summary],
        imageUrl,
        categories: inferClientCategories(source, title, summary, []),
        readMinutes,
      });
    }

    return { source, articles, ok: articles.length > 0 };
  } catch {
    return { source, articles: [], ok: false };
  }
}

async function fetchSourceViaRss2Json(source: ClientFeedSource): Promise<{
  source: ClientFeedSource;
  articles: NewsArticle[];
  ok: boolean;
}> {
  const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return fetchSourceViaXmlProxy(source);
    const data: Rss2JsonResponse = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) {
      return fetchSourceViaXmlProxy(source);
    }

    const articles: NewsArticle[] = [];
    for (const item of data.items.slice(0, 15)) {
      const title = htmlToPlainText(item.title || '');
      const link = item.link?.trim();
      if (!title || !link) continue;

      const rawHtml = item.content || item.description || '';
      const plain = htmlToPlainText(rawHtml);
      const summary =
        plain.length > 260
          ? `${plain.slice(0, 257).trimEnd()}...`
          : plain || `Read full dispatch from ${source.name}.`;

      const paragraphs = extractParagraphsFromHtml(rawHtml, summary);
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(1, Math.min(8, Math.round(wordCount / 180) || 2));

      const parsedDate = item.pubDate ? new Date(`${item.pubDate.replace(' ', 'T')}Z`) : new Date();
      const validTime = Number.isNaN(parsedDate.getTime())
        ? Date.parse(item.pubDate || '') || Date.now()
        : parsedDate.getTime();
      const publishedTimestamp = Math.min(validTime, Date.now());

      articles.push({
        id: hashId(`${source.id}:${link}`),
        title,
        link,
        outletId: source.id,
        outletName: source.name,
        outletRegion: source.region,
        author: htmlToPlainText(item.author || '') || source.name,
        publishedAt: new Date(publishedTimestamp).toISOString(),
        publishedTimestamp,
        summary,
        paragraphs: paragraphs.length > 0 ? paragraphs : [summary],
        imageUrl: extractClientImage(item),
        categories: inferClientCategories(source, title, summary, item.categories || []),
        readMinutes,
      });
    }

    return articles.length > 0 ? { source, articles, ok: true } : fetchSourceViaXmlProxy(source);
  } catch {
    return fetchSourceViaXmlProxy(source);
  }
}

export async function fetchClientSideNews(): Promise<NewsFeedPayload> {
  const startedAt = Date.now();
  const results = await Promise.all(CLIENT_FEED_SOURCES.map(fetchSourceViaRss2Json));
  const nowIso = new Date().toISOString();

  const outlets: OutletStatus[] = [];
  const combined: NewsArticle[] = [];
  const seen = new Set<string>();

  for (const res of results) {
    outlets.push({
      id: res.source.id,
      name: res.source.name,
      region: res.source.region,
      homepage: res.source.homepage,
      articleCount: res.articles.length,
      status: res.ok ? 'online' : 'degraded',
      lastFetchedAt: res.ok ? nowIso : null,
    });

    for (const article of res.articles) {
      const dedupeKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 56);
      if (seen.has(article.link) || seen.has(dedupeKey)) continue;
      seen.add(article.link);
      seen.add(dedupeKey);
      combined.push(article);
    }
  }

  combined.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
  const articles = combined.slice(0, 150);

  if (articles.length === 0) {
    throw new Error('Unable to reach live gaming RSS feeds from browser.');
  }

  return {
    articles,
    outlets,
    trendingTopics: extractClientTopics(articles),
    lastUpdatedAt: nowIso,
    nextSyncAt: new Date(Date.now() + 60_000).toISOString(),
    syncDurationMs: Date.now() - startedAt,
  };
}
