import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import Parser from 'rss-parser';
import { createServer as createViteServer } from 'vite';
import type {
  NewsArticle,
  NewsCategory,
  NewsFeedPayload,
  OutletStatus,
  StreamUpdateEvent,
  TrendingTopic,
} from './src/types/news.ts';

interface FeedSource {
  id: string;
  name: string;
  region: string;
  homepage: string;
  url: string;
  defaultCategory?: NewsCategory;
}

const FEED_SOURCES: FeedSource[] = [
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

const SYNC_INTERVAL_MS = 60_000;
const MANUAL_COOLDOWN_MS = 8_000;
const FETCH_TIMEOUT_MS = 7_500;

interface CustomRssItem {
  title?: string;
  link?: string;
  guid?: string;
  pubDate?: string;
  isoDate?: string;
  creator?: string;
  author?: string;
  content?: string;
  contentSnippet?: string;
  summary?: string;
  categories?: Array<string | { _: string; $?: Record<string, string> }>;
  enclosure?: { url?: string; type?: string };
  'dc:creator'?: string;
  'content:encoded'?: string;
  'media:content'?:
    | { $?: { url?: string; medium?: string } }
    | Array<{ $?: { url?: string; medium?: string } }>;
  'media:thumbnail'?:
    | { $?: { url?: string } }
    | Array<{ $?: { url?: string } }>;
}

const parser = new Parser<Record<string, unknown>, CustomRssItem>({
  timeout: FETCH_TIMEOUT_MS,
  headers: {
    'User-Agent': 'GameSagaNewsroom/1.0 (+https://gamesaga.news)',
    Accept: 'application/rss+xml, application/xml, application/atom+xml, text/xml;q=0.9',
  },
  customFields: {
    item: [
      ['media:content', 'media:content'],
      ['media:thumbnail', 'media:thumbnail'],
      ['content:encoded', 'content:encoded'],
      ['dc:creator', 'dc:creator'],
    ],
  },
});

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&rsquo;': '\u2019',
  '&lsquo;': '\u2018',
  '&rdquo;': '\u201D',
  '&ldquo;': '\u201C',
  '&mdash;': '\u2014',
  '&ndash;': '\u2013',
  '&hellip;': '\u2026',
};

function decodeEntities(input: string): string {
  return input
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp|rsquo|lsquo|rdquo|ldquo|mdash|ndash|hellip);/g, (m) => ENTITY_MAP[m] ?? m)
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number.parseInt(code, 10);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const n = Number.parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

function stripHtml(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function extractParagraphs(rawHtml: string, fallbackSummary: string): string[] {
  const paragraphs: string[] = [];
  const pMatches = rawHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi);
  for (const match of pMatches) {
    const clean = stripHtml(match[1]);
    if (
      clean.length > 35 &&
      !/^read more\b/i.test(clean) &&
      !/^continue reading\b/i.test(clean) &&
      !/^subscribe\b/i.test(clean)
    ) {
      paragraphs.push(clean);
    }
    if (paragraphs.length >= 6) break;
  }

  if (paragraphs.length === 0) {
    const clean = stripHtml(rawHtml || fallbackSummary);
    if (clean) {
      // Split long summary into 2 readable paragraphs if long enough
      if (clean.length > 260) {
        const midpoint = clean.indexOf('. ', Math.floor(clean.length / 2));
        if (midpoint > 80) {
          paragraphs.push(clean.slice(0, midpoint + 1).trim());
          paragraphs.push(clean.slice(midpoint + 2).trim());
        } else {
          paragraphs.push(clean);
        }
      } else {
        paragraphs.push(clean);
      }
    }
  }

  return paragraphs.filter(Boolean);
}

function isValidHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const lower = url.toLowerCase();
    // Skip tiny tracking pixels or spacer gifs
    if (lower.includes('1x1') || lower.includes('pixel') || lower.endsWith('.svg')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function extractImageUrl(item: CustomRssItem): string | null {
  // 1. media:content
  const mediaContent = item['media:content'];
  if (Array.isArray(mediaContent)) {
    for (const entry of mediaContent) {
      const candidate = entry?.$?.url;
      if (isValidHttpUrl(candidate)) return candidate;
    }
  } else if (mediaContent && typeof mediaContent === 'object') {
    const candidate = mediaContent.$?.url;
    if (isValidHttpUrl(candidate)) return candidate;
  }

  // 2. media:thumbnail
  const mediaThumb = item['media:thumbnail'];
  if (Array.isArray(mediaThumb)) {
    for (const entry of mediaThumb) {
      const candidate = entry?.$?.url;
      if (isValidHttpUrl(candidate)) return candidate;
    }
  } else if (mediaThumb && typeof mediaThumb === 'object') {
    const candidate = mediaThumb.$?.url;
    if (isValidHttpUrl(candidate)) return candidate;
  }

  // 3. enclosure
  if (item.enclosure?.url && isValidHttpUrl(item.enclosure.url)) {
    const type = item.enclosure.type ?? '';
    if (!type || type.startsWith('image/')) {
      return item.enclosure.url;
    }
  }

  // 4. First <img> tag in content:encoded or content
  const html = item['content:encoded'] || item.content || item.summary || '';
  const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && isValidHttpUrl(imgMatch[1])) {
    return decodeEntities(imgMatch[1]);
  }

  return null;
}

function inferCategories(
  source: FeedSource,
  title: string,
  summary: string,
  rawCategories: Array<string | { _: string }> | undefined
): NewsCategory[] {
  const cats = new Set<NewsCategory>();
  if (source.defaultCategory) {
    cats.add(source.defaultCategory);
  }

  const tagStrings = (rawCategories ?? [])
    .map((c) => (typeof c === 'string' ? c : c?._ ?? ''))
    .join(' ');
  const haystack = `${title} ${summary} ${tagStrings}`.toLowerCase();

  if (/\b(pc|steam|valve|steam deck|epic games|windows|linux)\b/.test(haystack)) {
    cats.add('PC');
  }
  if (/\b(playstation|ps5|ps4|psvr|sony|dualsense|playstation plus)\b/.test(haystack)) {
    cats.add('PlayStation');
  }
  if (/\b(xbox|game pass|microsoft|series x|series s|phil spencer)\b/.test(haystack)) {
    cats.add('Xbox');
  }
  if (/\b(nintendo|switch|switch 2|mario|zelda|pokemon|pokémon|metroid|kirby)\b/.test(haystack)) {
    cats.add('Nintendo');
  }
  if (/\b(gpu|rtx|nvidia|amd|radeon|ryzen|intel|cpu|ssd|monitor|oled|hardware|frame rate|dlss|fsr|handheld|controller|keyboard|mouse)\b/.test(haystack)) {
    cats.add('Hardware');
  }
  if (/\b(review|impressions|hands-on|verdict|scored|feature|interview|opinion|essay)\b/.test(haystack)) {
    cats.add('Reviews');
  }
  if (/\b(layoff|layoffs|acquisition|acquire|studio|publisher|revenue|earnings|sales|union|lawsuit|ftc|ceo|delay|delayed|canceled|cancelled|investment)\b/.test(haystack)) {
    cats.add('Industry');
  }

  if (cats.size === 0) {
    cats.add('Industry');
  }

  return Array.from(cats);
}

const TOPIC_STOPWORDS = new Set([
  'The', 'This', 'That', 'With', 'From', 'Into', 'About', 'After', 'Before',
  'Your', 'You', 'More', 'New', 'First', 'Best', 'Here', 'Why', 'How', 'What',
  'When', 'Where', 'Who', 'Will', 'Says', 'Report', 'Reveals', 'Shows', 'Gets',
  'Make', 'Makes', 'Just', 'Back', 'Next', 'Out', 'Now', 'Year', 'Years', 'Game',
  'Games', 'Gaming', 'Video', 'Update', 'Patch', 'Release', 'Date', 'Trailer',
  'Review', 'News', 'Guide', 'One', 'Two', 'Three', 'All', 'Over', 'Still',
  'Could', 'Would', 'Should', 'Being', 'Than', 'Only', 'Even', 'Most', 'Some',
  'Like', 'Need', 'Want', 'Know', 'Look', 'Take', 'Good', 'Great', 'Free',
  'Play', 'Playing', 'Players', 'Player', 'World', 'Live', 'Today', 'Week',
  'Month', 'Coming', 'Finally', 'Official', 'Confirmed', 'Watch', 'Check',
  'Feature', 'Interview', 'Opinion', 'Deal', 'Deals', 'Save', 'Price',
  'December', 'January', 'February', 'November', 'Monday', 'Tuesday',
  'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Daily', 'Edition',
  'Its', 'Their', 'Have', 'Has', 'Are', 'Was', 'Were', 'Can', 'May', 'Not',
  'Don', 'Doesn', 'Won', 'Didn', 'Isn', 'Aren', 'Haven', 'Had', 'But', 'And',
  'For', 'Our', 'His', 'Her', 'They', 'Them', 'She', 'Him', 'We', 'Let',
]);

function extractTrendingTopics(articles: NewsArticle[]): TrendingTopic[] {
  const counts = new Map<string, number>();

  // Known gaming entities to catch cleanly regardless of position
  const knownPhrases = [
    'Switch 2', 'GTA 6', 'Grand Theft Auto', 'Elden Ring', 'PlayStation 5',
    'PS5', 'Xbox', 'Steam Deck', 'Nintendo', 'Steam', 'Valve', 'Sony',
    'Microsoft', 'Capcom', 'Square Enix', 'Ubisoft', 'Bethesda', 'Blizzard',
    'FromSoftware', 'CD Projekt', 'Cyberpunk', 'Witcher', 'Fallout', 'Halo',
    'Zelda', 'Mario', 'Pokémon', 'Pokemon', 'Final Fantasy', 'Monster Hunter',
    'Fortnite', 'Minecraft', 'Call of Duty', 'Roblox', 'Valorant', 'League of Legends',
    'NVIDIA', 'AMD', 'Intel', 'Epic Games', 'Game Pass', 'PlayStation Plus',
    'Hollow Knight', 'Silksong', 'Resident Evil', 'Silent Hill', 'Death Stranding',
    'Doom', 'Borderlands', 'Civilization', 'Path of Exile', 'Marvel Rivals',
    'Baldur', 'Astro Bot', 'Metroid', 'Indiana Jones', 'Starfield', 'Diablo',
  ];

  const recentSlice = articles.slice(0, 80);

  for (const article of recentSlice) {
    const matchedThisArticle = new Set<string>();
    const title = article.title;

    for (const phrase of knownPhrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(title)) {
        const normalized = phrase === 'Pokemon' ? 'Pokémon' : phrase === 'PlayStation 5' ? 'PS5' : phrase;
        matchedThisArticle.add(normalized);
      }
    }

    // Also extract capitalized tokens (not at index 0 unless length > 4)
    const words = title.replace(/['’]s\b/g, '').split(/[^A-Za-z0-9+]+/);
    words.forEach((word, idx) => {
      if (idx === 0) return;
      if (word.length < 4 || word.length > 18) return;
      if (!/^[A-Z][A-Za-z0-9+]*$/.test(word)) return;
      if (TOPIC_STOPWORDS.has(word)) return;
      if (!matchedThisArticle.has(word)) {
        matchedThisArticle.add(word);
      }
    });

    for (const topic of matchedThisArticle) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([label, count]) => ({ label, count }));
}

let cachedPayload: NewsFeedPayload = {
  articles: [],
  outlets: FEED_SOURCES.map((s) => ({
    id: s.id,
    name: s.name,
    region: s.region,
    homepage: s.homepage,
    articleCount: 0,
    status: 'online',
    lastFetchedAt: null,
  })),
  trendingTopics: [],
  lastUpdatedAt: new Date().toISOString(),
  nextSyncAt: new Date(Date.now() + SYNC_INTERVAL_MS).toISOString(),
  syncDurationMs: 0,
};

let lastManualSyncTimestamp = 0;
let isSyncing = false;
const sseClients = new Set<express.Response>();

function broadcastSse(event: StreamUpdateEvent): void {
  const serialized = `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(serialized);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function fetchSingleFeed(source: FeedSource): Promise<{
  source: FeedSource;
  articles: NewsArticle[];
  ok: boolean;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const response = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'GameSagaNewsroom/1.0 (+https://gamesaga.news)',
        Accept: 'application/rss+xml, application/xml, application/atom+xml, text/xml;q=0.9',
      },
    });
    clearTimeout(timer);

    if (!response.ok) {
      return { source, articles: [], ok: false };
    }

    const xml = await response.text();
    const feed = await parser.parseString(xml);
    const items = (feed.items ?? []).slice(0, 18);

    const articles: NewsArticle[] = [];
    for (const item of items) {
      const rawTitle = item.title?.trim();
      const link = item.link?.trim();
      if (!rawTitle || !link) continue;

      const title = decodeEntities(rawTitle);
      const rawHtml = item['content:encoded'] || item.content || item.summary || '';
      const rawSnippet = item.contentSnippet || stripHtml(rawHtml);
      const cleanSummary = decodeEntities(rawSnippet).replace(/\s+/g, ' ').trim();
      const summary =
        cleanSummary.length > 260
          ? `${cleanSummary.slice(0, 257).trimEnd()}...`
          : cleanSummary || `Read full dispatch from ${source.name}.`;

      const paragraphs = extractParagraphs(rawHtml, cleanSummary);
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(1, Math.min(8, Math.round(wordCount / 180) || 2));

      const dateStr = item.isoDate || item.pubDate;
      const parsedDate = dateStr ? new Date(dateStr) : new Date();
      const validTime = Number.isNaN(parsedDate.getTime()) ? Date.now() : parsedDate.getTime();
      // Clamp future-dated timestamps slightly to current server time
      const publishedTimestamp = Math.min(validTime, Date.now());

      const authorRaw = item['dc:creator'] || item.creator || item.author || source.name;
      const author = decodeEntities(String(authorRaw)).trim() || source.name;

      const id = crypto
        .createHash('sha1')
        .update(`${source.id}:${link}`)
        .digest('hex')
        .slice(0, 16);

      articles.push({
        id,
        title,
        link,
        outletId: source.id,
        outletName: source.name,
        outletRegion: source.region,
        author,
        publishedAt: new Date(publishedTimestamp).toISOString(),
        publishedTimestamp,
        summary,
        paragraphs: paragraphs.length > 0 ? paragraphs : [summary],
        imageUrl: extractImageUrl(item),
        categories: inferCategories(source, title, summary, item.categories),
        readMinutes,
      });
    }

    return { source, articles, ok: true };
  } catch {
    return { source, articles: [], ok: false };
  }
}

async function syncAllFeeds(reason: 'startup' | 'interval' | 'manual'): Promise<{
  payload: NewsFeedPayload;
  newCount: number;
}> {
  if (isSyncing) {
    return { payload: cachedPayload, newCount: 0 };
  }

  isSyncing = true;
  const startedAt = Date.now();

  try {
    const previousIds = new Set(cachedPayload.articles.map((a) => a.id));
    const results = await Promise.all(FEED_SOURCES.map((source) => fetchSingleFeed(source)));

    const nowIso = new Date().toISOString();
    const outletStatuses: OutletStatus[] = [];
    const combined: NewsArticle[] = [];
    const seenKeys = new Set<string>();

    for (const res of results) {
      outletStatuses.push({
        id: res.source.id,
        name: res.source.name,
        region: res.source.region,
        homepage: res.source.homepage,
        articleCount: res.articles.length,
        status: res.ok && res.articles.length > 0 ? 'online' : 'degraded',
        lastFetchedAt: res.ok ? nowIso : null,
      });

      for (const article of res.articles) {
        const dedupeKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 56);
        if (seenKeys.has(article.link) || seenKeys.has(dedupeKey)) continue;
        seenKeys.add(article.link);
        seenKeys.add(dedupeKey);
        combined.push(article);
      }
    }

    // Sort newest first
    combined.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);

    // Keep up to 150 most recent dispatches
    const articles = combined.slice(0, 150);
    const newCount =
      previousIds.size === 0
        ? articles.length
        : articles.filter((a) => !previousIds.has(a.id)).length;

    const nextSyncAt = new Date(Date.now() + SYNC_INTERVAL_MS).toISOString();
    const nextPayload: NewsFeedPayload = {
      articles,
      outlets: outletStatuses,
      trendingTopics: extractTrendingTopics(articles),
      lastUpdatedAt: nowIso,
      nextSyncAt,
      syncDurationMs: Date.now() - startedAt,
    };

    // Only overwrite cached articles if we actually fetched items (resilience against total offline hiccup)
    if (articles.length > 0 || cachedPayload.articles.length === 0) {
      cachedPayload = nextPayload;
    } else {
      cachedPayload = {
        ...cachedPayload,
        lastUpdatedAt: nowIso,
        nextSyncAt,
        syncDurationMs: Date.now() - startedAt,
      };
    }

    if (reason !== 'startup' && (newCount > 0 || reason === 'manual')) {
      broadcastSse({
        type: 'news_update',
        lastUpdatedAt: cachedPayload.lastUpdatedAt,
        nextSyncAt: cachedPayload.nextSyncAt,
        newCount,
        totalCount: cachedPayload.articles.length,
        payload: cachedPayload,
      });
    }

    return { payload: cachedPayload, newCount };
  } finally {
    isSyncing = false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Initial feed warm-up (await quickly or kick off immediately)
  await syncAllFeeds('startup');

  // Background real-time polling loop
  setInterval(() => {
    void syncAllFeeds('interval');
  }, SYNC_INTERVAL_MS);

  // Heartbeat for SSE clients
  setInterval(() => {
    if (sseClients.size > 0) {
      broadcastSse({
        type: 'heartbeat',
        lastUpdatedAt: cachedPayload.lastUpdatedAt,
        nextSyncAt: cachedPayload.nextSyncAt,
      });
    }
  }, 25_000);

  const escapeXml = (str: string): string =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const resolveBaseUrl = (req: express.Request): string => {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      return envUrl.replace(/\/+$/, '');
    }
    const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim() || req.protocol;
    const host = req.get('host') || `localhost:${port}`;
    return `${proto}://${host}`;
  };

  const sendCompressed = (
    req: express.Request,
    res: express.Response,
    contentType: string,
    body: string,
    cacheControl: string
  ): void => {
    const etag = `"${crypto.createHash('sha1').update(body).digest('hex').slice(0, 16)}"`;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('ETag', etag);
    res.setHeader('Vary', 'Accept-Encoding');

    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (acceptEncoding.includes('gzip') && body.length > 512) {
      zlib.gzip(Buffer.from(body, 'utf8'), (err, compressed) => {
        if (err) {
          res.send(body);
          return;
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.send(compressed);
      });
      return;
    }

    res.send(body);
  };

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const content = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    sendCompressed(req, res, 'text/plain; charset=utf-8', content, 'public, max-age=3600');
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const categories: NewsCategory[] = [
      'PC',
      'PlayStation',
      'Xbox',
      'Nintendo',
      'Hardware',
      'Industry',
      'Reviews',
    ];
    const lastMod = cachedPayload.lastUpdatedAt;

    const categoryUrls = categories
      .map(
        (cat) => `  <url>
    <loc>${escapeXml(`${baseUrl}/?category=${encodeURIComponent(cat)}`)}</loc>
    <lastmod>${escapeXml(lastMod)}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.8</priority>
  </url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeXml(`${baseUrl}/`)}</loc>
    <lastmod>${escapeXml(lastMod)}</lastmod>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
${categoryUrls}
</urlset>`;

    sendCompressed(req, res, 'application/xml; charset=utf-8', xml, 'public, max-age=300');
  });

  app.get('/feed.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const itemsXml = cachedPayload.articles
      .slice(0, 40)
      .map(
        (article) => `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(article.link)}</link>
      <guid isPermaLink="false">${escapeXml(article.id)}</guid>
      <pubDate>${new Date(article.publishedTimestamp).toUTCString()}</pubDate>
      <author>${escapeXml(article.author)} (${escapeXml(article.outletName)})</author>
      <category>${escapeXml(article.categories[0] ?? 'Gaming')}</category>
      <description>${escapeXml(article.summary)}</description>
    </item>`
      )
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>GameSaga — Real-Time Gaming News &amp; Live Wire</title>
    <link>${escapeXml(`${baseUrl}/`)}</link>
    <description>Real-time gaming news broadsheet aggregating live dispatches across 11 top gaming outlets.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(cachedPayload.lastUpdatedAt).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

    sendCompressed(
      req,
      res,
      'application/rss+xml; charset=utf-8',
      rssXml,
      'public, max-age=60, stale-while-revalidate=120'
    );
  });

  app.get('/api/news', (req, res) => {
    sendCompressed(
      req,
      res,
      'application/json; charset=utf-8',
      JSON.stringify(cachedPayload),
      'public, max-age=15, stale-while-revalidate=45'
    );
  });

  app.post('/api/news/refresh', async (_req, res) => {
    const now = Date.now();
    if (now - lastManualSyncTimestamp < MANUAL_COOLDOWN_MS) {
      res.json({
        ...cachedPayload,
        cooldownRemainingMs: MANUAL_COOLDOWN_MS - (now - lastManualSyncTimestamp),
      });
      return;
    }

    lastManualSyncTimestamp = now;
    const { payload, newCount } = await syncAllFeeds('manual');
    res.json({ ...payload, newCount });
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients.add(res);

    const welcome: StreamUpdateEvent = {
      type: 'connected',
      lastUpdatedAt: cachedPayload.lastUpdatedAt,
      nextSyncAt: cachedPayload.nextSyncAt,
      totalCount: cachedPayload.articles.length,
    };
    res.write(`event: connected\ndata: ${JSON.stringify(welcome)}\n\n`);

    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1y',
        immutable: true,
        index: false,
      })
    );
    app.get('*', (req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        const html = fs.readFileSync(indexHtml, 'utf8');
        sendCompressed(req, res, 'text/html; charset=utf-8', html, 'no-cache');
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`GameSaga server listening on http://localhost:${port}`);
  });
}

void startServer();
