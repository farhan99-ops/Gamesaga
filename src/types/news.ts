export type NewsCategory =
  | 'All'
  | 'PC'
  | 'PlayStation'
  | 'Xbox'
  | 'Nintendo'
  | 'Hardware'
  | 'Industry'
  | 'Reviews';

export interface NewsArticle {
  id: string;
  title: string;
  link: string;
  outletId: string;
  outletName: string;
  outletRegion: string;
  author: string;
  publishedAt: string;
  publishedTimestamp: number;
  summary: string;
  paragraphs: string[];
  imageUrl: string | null;
  categories: NewsCategory[];
  readMinutes: number;
}

export interface OutletStatus {
  id: string;
  name: string;
  region: string;
  homepage: string;
  articleCount: number;
  status: 'online' | 'degraded';
  lastFetchedAt: string | null;
}

export interface TrendingTopic {
  label: string;
  count: number;
}

export interface NewsFeedPayload {
  articles: NewsArticle[];
  outlets: OutletStatus[];
  trendingTopics: TrendingTopic[];
  lastUpdatedAt: string;
  nextSyncAt: string;
  syncDurationMs: number;
}

export interface StreamUpdateEvent {
  type: 'connected' | 'news_update' | 'heartbeat';
  lastUpdatedAt: string;
  nextSyncAt: string;
  newCount?: number;
  totalCount?: number;
  payload?: NewsFeedPayload;
}
