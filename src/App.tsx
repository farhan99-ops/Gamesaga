import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, ArrowUp } from 'lucide-react';
import type {
  NewsArticle,
  NewsCategory,
  NewsFeedPayload,
  StreamUpdateEvent,
} from './types/news';
import { Header } from './components/Header';
import { UtilityBar } from './components/UtilityBar';
import { FrontPageHero } from './components/FrontPageHero';
import { LiveWireSection } from './components/LiveWireSection';
import { ArticleReaderDrawer } from './components/ArticleReaderDrawer';
import { SeoHead } from './components/SeoHead';
import { fetchClientSideNews } from './utils/clientNewsFallback';

const VALID_CATEGORIES = new Set<NewsCategory>([
  'All',
  'PC',
  'PlayStation',
  'Xbox',
  'Nintendo',
  'Hardware',
  'Industry',
  'Reviews',
]);

function loadInitialCategory(): NewsCategory {
  try {
    const param = new URLSearchParams(window.location.search).get('category');
    if (param && VALID_CATEGORIES.has(param as NewsCategory)) {
      return param as NewsCategory;
    }
  } catch {
    // ignore
  }
  return 'All';
}

function loadInitialSearch(): string {
  try {
    return new URLSearchParams(window.location.search).get('q') ?? '';
  } catch {
    return '';
  }
}

function loadInitialOutlet(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('outlet');
  } catch {
    return null;
  }
}

const SAVED_STORAGE_KEY = 'framepress_saved_articles_v1';

function loadSavedArticles(): NewsArticle[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [feed, setFeed] = useState<NewsFeedPayload | null>(null);
  const [pendingFeed, setPendingFeed] = useState<{
    payload: NewsFeedPayload;
    newCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [staticMode, setStaticMode] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [savedArticles, setSavedArticles] = useState<NewsArticle[]>(loadSavedArticles);

  const [selectedCategory, setSelectedCategory] = useState<NewsCategory>(loadInitialCategory);
  const [selectedOutletId, setSelectedOutletId] = useState<string | null>(loadInitialOutlet);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(loadInitialSearch);
  const [visibleCount, setVisibleCount] = useState(25);
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);

  // Sync URL query params for shareable, crawlable category, outlet & search views
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (selectedCategory !== 'All') {
        params.set('category', selectedCategory);
      } else {
        params.delete('category');
      }
      if (selectedOutletId) {
        params.set('outlet', selectedOutletId);
      } else {
        params.delete('outlet');
      }
      if (searchQuery.trim()) {
        params.set('q', searchQuery.trim());
      } else {
        params.delete('q');
      }
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore history errors
    }
  }, [selectedCategory, selectedOutletId, searchQuery]);

  // Persist saved articles
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedArticles));
    } catch {
      // ignore
    }
  }, [savedArticles]);

  // 1-second clock tick for accurate relative timestamps & next sync countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Initial fetch (uses Express backend when available; falls back to live browser RSS on GitHub Pages)
  const fetchInitialNews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('./api/news');
      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data: NewsFeedPayload = await response.json();
        setStaticMode(false);
        setFeed(data);
        return;
      }
      throw new Error('No dynamic backend detected');
    } catch {
      // Static host (e.g. GitHub Pages) fallback: aggregate live gaming RSS feeds directly in browser
      try {
        const clientData = await fetchClientSideNews();
        setStaticMode(true);
        setStreamConnected(true);
        setFeed(clientData);
      } catch (clientErr) {
        setError(
          clientErr instanceof Error
            ? clientErr.message
            : 'Unable to load the live gaming wire right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialNews();
  }, [fetchInitialNews]);

  // Real-time Server-Sent Events subscription (backend mode) or 60s browser live sync (GitHub Pages static mode)
  useEffect(() => {
    if (loading) return;
    if (staticMode) {
      const interval = setInterval(async () => {
        try {
          const updated = await fetchClientSideNews();
          setStreamConnected(true);
          setFeed((prev) => {
            if (!prev) return updated;
            const prevIds = new Set(prev.articles.map((a) => a.id));
            const newCount = updated.articles.filter((a) => !prevIds.has(a.id)).length;
            if (window.scrollY >= 140 && newCount > 0) {
              setPendingFeed({ payload: updated, newCount });
              return prev;
            }
            return updated;
          });
        } catch {
          setStreamConnected(false);
        }
      }, 60_000);
      return () => clearInterval(interval);
    }

    const source = new EventSource('./api/stream');

    const handleConnected = () => {
      setStreamConnected(true);
    };

    const handleNewsUpdate = (event: MessageEvent) => {
      setStreamConnected(true);
      try {
        const parsed: StreamUpdateEvent = JSON.parse(event.data);
        if (!parsed.payload) return;

        if (window.scrollY < 140) {
          setFeed(parsed.payload);
          setPendingFeed(null);
        } else if ((parsed.newCount ?? 0) > 0) {
          setPendingFeed({
            payload: parsed.payload,
            newCount: parsed.newCount ?? 1,
          });
        } else {
          setFeed((prev) =>
            prev
              ? {
                  ...prev,
                  lastUpdatedAt: parsed.lastUpdatedAt,
                  nextSyncAt: parsed.nextSyncAt,
                }
              : parsed.payload ?? null
          );
        }
      } catch {
        // ignore malformed event frames
      }
    };

    const handleHeartbeat = (event: MessageEvent) => {
      setStreamConnected(true);
      try {
        const parsed: StreamUpdateEvent = JSON.parse(event.data);
        setFeed((prev) =>
          prev
            ? {
                ...prev,
                lastUpdatedAt: parsed.lastUpdatedAt,
                nextSyncAt: parsed.nextSyncAt,
              }
            : prev
        );
      } catch {
        // ignore
      }
    };

    source.addEventListener('connected', handleConnected);
    source.addEventListener('news_update', handleNewsUpdate);
    source.addEventListener('heartbeat', handleHeartbeat);
    source.onerror = () => {
      setStreamConnected(false);
    };

    return () => {
      source.close();
    };
  }, [loading, staticMode]);

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      if (staticMode) {
        const data = await fetchClientSideNews();
        setStreamConnected(true);
        setFeed(data);
        setPendingFeed(null);
      } else {
        const response = await fetch('./api/news/refresh', { method: 'POST' });
        const contentType = response.headers.get('content-type') || '';
        if (response.ok && contentType.includes('application/json')) {
          const data: NewsFeedPayload = await response.json();
          setFeed(data);
          setPendingFeed(null);
        }
      }
    } catch {
      // leave existing feed intact if refresh request hiccups
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleApplyPending = () => {
    if (!pendingFeed) return;
    setFeed(pendingFeed.payload);
    setPendingFeed(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleSave = (article: NewsArticle) => {
    setSavedArticles((prev) => {
      const exists = prev.some((item) => item.id === article.id);
      if (exists) {
        return prev.filter((item) => item.id !== article.id);
      }
      return [article, ...prev];
    });
  };

  const handleClearAllFilters = () => {
    setSelectedCategory('All');
    setSelectedOutletId(null);
    setSelectedTopic(null);
    setSearchQuery('');
    setVisibleCount(25);
  };

  const savedIds = useMemo(
    () => new Set(savedArticles.map((item) => item.id)),
    [savedArticles]
  );

  const { leadArticle, secondaryArticles, heroIds } = useMemo(() => {
    const all = feed?.articles ?? [];
    if (all.length === 0) {
      return {
        leadArticle: null,
        secondaryArticles: [] as NewsArticle[],
        heroIds: new Set<string>(),
      };
    }

    const lead = all.find((a) => Boolean(a.imageUrl)) ?? all[0];
    const usedOutlets = new Set<string>([lead.outletId]);
    const secondary: NewsArticle[] = [];

    for (const item of all) {
      if (item.id === lead.id) continue;
      if (!usedOutlets.has(item.outletId) && item.imageUrl) {
        secondary.push(item);
        usedOutlets.add(item.outletId);
      }
      if (secondary.length === 3) break;
    }

    if (secondary.length < 3) {
      for (const item of all) {
        if (item.id === lead.id || secondary.some((s) => s.id === item.id)) continue;
        secondary.push(item);
        if (secondary.length === 3) break;
      }
    }

    const ids = new Set<string>([lead.id, ...secondary.map((s) => s.id)]);
    return { leadArticle: lead, secondaryArticles: secondary, heroIds: ids };
  }, [feed]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedOutletId !== null ||
    selectedTopic !== null ||
    searchQuery.trim().length > 0;

  const filteredWireArticles = useMemo(() => {
    const all = feed?.articles ?? [];
    const query = searchQuery.trim().toLowerCase();

    return all.filter((article) => {
      if (!hasActiveFilters && heroIds.has(article.id)) {
        return false;
      }

      if (selectedCategory !== 'All' && !article.categories.includes(selectedCategory)) {
        return false;
      }

      if (selectedOutletId && article.outletId !== selectedOutletId) {
        return false;
      }

      if (selectedTopic) {
        const topicLower = selectedTopic.toLowerCase();
        const matchesTopic =
          article.title.toLowerCase().includes(topicLower) ||
          article.summary.toLowerCase().includes(topicLower);
        if (!matchesTopic) return false;
      }

      if (query) {
        const haystack = `${article.title} ${article.summary} ${article.outletName} ${article.author} ${article.categories.join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [
    feed,
    hasActiveFilters,
    heroIds,
    selectedCategory,
    selectedOutletId,
    selectedTopic,
    searchQuery,
  ]);

  const secondsToNextSync = useMemo(() => {
    if (!feed?.nextSyncAt) return 60;
    const diff = Math.ceil((new Date(feed.nextSyncAt).getTime() - nowMs) / 1000);
    return Math.max(0, Math.min(60, diff));
  }, [feed?.nextSyncAt, nowMs]);

  const onlineOutletsCount = useMemo(
    () => (feed?.outlets ?? []).filter((o) => o.status === 'online').length,
    [feed?.outlets]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#071326] text-white">
      <SeoHead
        feed={feed}
        selectedCategory={selectedCategory}
        activeArticle={activeArticle}
        searchQuery={searchQuery}
      />
      <Header
        isRefreshing={isRefreshing}
        onRefresh={handleManualRefresh}
        onNavigateSection={handleNavigateSection}
      />

      <UtilityBar
        streamConnected={streamConnected}
        lastUpdatedAt={feed?.lastUpdatedAt ?? new Date().toISOString()}
        secondsToNextSync={secondsToNextSync}
        totalCount={feed?.articles.length ?? 0}
        onlineOutletsCount={onlineOutletsCount}
        totalOutletsCount={feed?.outlets.length ?? 11}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setVisibleCount(25);
        }}
      />

      {/* Live SSE Update Notification Banner */}
      {pendingFeed && (
        <div className="sticky top-16 z-20 bg-[#2563EB] text-white border-b border-white/15">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4 text-xs">
            <span className="font-medium">
              {pendingFeed.newCount}{' '}
              {pendingFeed.newCount === 1 ? 'new dispatch' : 'new dispatches'} received from the live wire
            </span>
            <button
              type="button"
              onClick={handleApplyPending}
              className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2 hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Load latest stories</span>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* Semantic Page Masthead (single H1 matching page title & core topic) */}
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-5 border-b border-[#1D345C] flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {selectedCategory !== 'All'
                ? `${selectedCategory} Gaming News & Live Wire`
                : 'Real-Time Gaming News & Live Wire'}
            </h1>
            <p className="mt-1.5 text-sm text-[#CBD5E1] max-w-2xl">
              Breaking dispatches, hardware coverage, and reviews aggregated live across 11 independent gaming publications.
            </p>
          </div>
          <nav aria-label="Quick desk jumps" className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#CBD5E1]">
            <a
              href="./?category=PC"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('PC');
                setVisibleCount(25);
              }}
              className="hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              PC News
            </a>
            <a
              href="./?category=PlayStation"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('PlayStation');
                setVisibleCount(25);
              }}
              className="hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              PlayStation
            </a>
            <a
              href="./?category=Xbox"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('Xbox');
                setVisibleCount(25);
              }}
              className="hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              Xbox
            </a>
            <a
              href="./?category=Nintendo"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('Nintendo');
                setVisibleCount(25);
              }}
              className="hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              Nintendo
            </a>
            <a
              href="./?category=Hardware"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('Hardware');
                setVisibleCount(25);
              }}
              className="hover:text-[#60A5FA] transition-colors whitespace-nowrap"
            >
              Hardware
            </a>
          </nav>
        </section>

        {loading && !feed ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-[#1D345C]">
              <div className="lg:col-span-7 aspect-[16/10] bg-[#0D1C36] rounded-lg animate-pulse" />
              <div className="lg:col-span-5 space-y-4 py-2">
                <div className="h-3 w-40 bg-[#0D1C36] rounded animate-pulse" />
                <div className="h-10 w-full bg-[#0D1C36] rounded animate-pulse" />
                <div className="h-10 w-4/5 bg-[#0D1C36] rounded animate-pulse" />
                <div className="h-24 w-full bg-[#0D1C36] rounded animate-pulse" />
              </div>
            </div>
            <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
              {[0, 1, 2].map((n) => (
                <div key={n} className="space-y-3">
                  <div className="aspect-[4/3] bg-[#0D1C36] rounded-md animate-pulse" />
                  <div className="h-3 w-32 bg-[#0D1C36] rounded animate-pulse" />
                  <div className="h-6 w-full bg-[#0D1C36] rounded animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        ) : error && !feed ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center">
            <h2 className="font-editorial text-2xl font-semibold text-white mb-3">
              Unable to reach the live wire
            </h2>
            <p className="text-sm text-[#CBD5E1] mb-6">{error}</p>
            <button
              type="button"
              onClick={fetchInitialNews}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-md cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : (
          <>
            {leadArticle && !hasActiveFilters && (
              <FrontPageHero
                leadArticle={leadArticle}
                secondaryArticles={secondaryArticles}
                nowMs={nowMs}
                savedIds={savedIds}
                onSelectArticle={setActiveArticle}
                onToggleSave={handleToggleSave}
              />
            )}

            <LiveWireSection
              articles={filteredWireArticles}
              outlets={feed?.outlets ?? []}
              trendingTopics={feed?.trendingTopics ?? []}
              savedArticles={savedArticles}
              savedIds={savedIds}
              nowMs={nowMs}
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setVisibleCount(25);
              }}
              selectedOutletId={selectedOutletId}
              onSelectOutletId={(id) => {
                setSelectedOutletId(id);
                setVisibleCount(25);
              }}
              selectedTopic={selectedTopic}
              onSelectTopic={(topic) => {
                setSelectedTopic(topic);
                setVisibleCount(25);
              }}
              searchQuery={searchQuery}
              onClearAllFilters={handleClearAllFilters}
              visibleCount={visibleCount}
              onShowMore={() => setVisibleCount((prev) => prev + 25)}
              onSelectArticle={setActiveArticle}
              onToggleSave={handleToggleSave}
            />
          </>
        )}
      </main>

      <footer className="border-t border-[#1D345C] bg-[#0D1C36]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#94A3B8]">
          <div>
            <span className="font-editorial font-semibold text-sm text-white">
              GameSaga
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>Real-time gaming news broadsheet aggregating 11 independent editorial desks.</span>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <a
              href="#top-stories"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('top-stories');
              }}
              className="hover:text-white transition-colors"
            >
              Top Stories
            </a>
            <a
              href="#live-wire"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('live-wire');
              }}
              className="hover:text-white transition-colors"
            >
              Live Wire
            </a>
            <a
              href="#outlets-rail"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('outlets-rail');
              }}
              className="hover:text-white transition-colors"
            >
              Outlets
            </a>
            <a
              href="./?category=Reviews"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('Reviews');
                handleNavigateSection('live-wire');
              }}
              className="hover:text-white transition-colors"
            >
              Reviews
            </a>
            <a
              href="./?category=Industry"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategory('Industry');
                handleNavigateSection('live-wire');
              }}
              className="hover:text-white transition-colors"
            >
              Industry
            </a>
            {!staticMode && (
              <>
                <a
                  href="./feed.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  RSS Feed
                </a>
                <a
                  href="./sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Sitemap
                </a>
              </>
            )}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateSection('top');
              }}
              className="hover:text-white transition-colors"
            >
              Back to top
            </a>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Sync wire
            </button>
          </nav>
        </div>
      </footer>

      <ArticleReaderDrawer
        article={activeArticle}
        isSaved={activeArticle ? savedIds.has(activeArticle.id) : false}
        onClose={() => setActiveArticle(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
