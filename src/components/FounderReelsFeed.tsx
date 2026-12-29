import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  Heart,
  Keyboard,
  Loader2,
  MessageSquare,
  NotebookPen,
  Pause,
  Play,
  Plus,
  Search,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ALL_VENTURES, type VentureIdea } from '../data/ventures';
import { FOUNDER_STORIES } from '../utils/founderStories';
import {
  COMMUNITY_CATEGORIES,
  buildLinkedInShareHref,
  buildXShareHref,
  validateCommunityPostInput,
  type CommunityCategory,
  type CommunityPost,
} from '../utils/community';
import {
  FOUNDER_FEED_TABS,
  FOUNDER_FEED_TOPICS,
  REEL_MEDIA_ASSETS,
  buildFounderFeedItems,
  buildReelShareText,
  buildReelSpeechText,
  exportReelNotesMarkdown,
  filterFounderFeedItems,
  getUpNextReels,
  searchFounderFeedItems,
  tagLabelToTopic,
  type FounderFeedTab,
  type FounderFeedTopic,
  type FounderReelItem,
  type LiveFeedNewsStory,
} from '../utils/founderFeed';
import { PostRepliesThread } from './PostRepliesThread';
import { ParticleField, useCelebration } from './ParticleField';

const SAVED_REELS_KEY = 'meridian_saved_reels_v1';
const LOCAL_LIKES_KEY = 'meridian_local_reel_likes_v1';
const REEL_NOTES_KEY = 'meridian_reel_notes_v1';
const REEL_AUTO_DURATION_MS = 12000;

function loadStringArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadNotesMap(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(REEL_NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

interface HeartBurst {
  id: string;
  x: number;
  y: number;
  key: number;
}

interface Props {
  initialTab?: FounderFeedTab;
  isAuthenticated: boolean;
  currentUserId?: string | null;
  userName: string;
  userHandle: string;
  communityPosts: CommunityPost[];
  likedPostIds: string[];
  onSignIn: () => Promise<void> | void;
  onCreatePost: (post: {
    category: CommunityCategory;
    title: string;
    body: string;
    trackCode?: string;
    linkUrl?: string;
  }) => Promise<void>;
  onToggleLikePost: (postId: string, currentlyLiked: boolean) => Promise<void>;
  onOpenVenture: (venture: VentureIdea) => void;
  onOpenArenaTab: (tab: 'auctions' | 'drops' | 'leaderboard' | 'community') => void;
}

export function FounderReelsFeed({
  initialTab = 'for-you',
  isAuthenticated,
  currentUserId,
  userName,
  userHandle,
  communityPosts,
  likedPostIds,
  onSignIn,
  onCreatePost,
  onToggleLikePost,
  onOpenVenture,
  onOpenArenaTab,
}: Props) {
  const [tab, setTab] = useState<FounderFeedTab>(initialTab);
  const [topic, setTopic] = useState<FounderFeedTopic>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsStories, setNewsStories] = useState<LiveFeedNewsStory[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);

  // TikTok-style player state
  const [autoPlay, setAutoPlay] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [heartBurst, setHeartBurst] = useState<HeartBurst | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const { burst } = useCelebration();
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : loadStringArray(SAVED_REELS_KEY)
  );
  const [localLikes, setLocalLikes] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : loadStringArray(LOCAL_LIKES_KEY)
  );
  const [notesById, setNotesById] = useState<Record<string, string>>(() =>
    typeof window === 'undefined' ? {} : loadNotesMap()
  );

  // Slide-over drawers & modals
  const [threadItem, setThreadItem] = useState<FounderReelItem | null>(null);
  const [noteItem, setNoteItem] = useState<FounderReelItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [shareItem, setShareItem] = useState<FounderReelItem | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  // Post composer state
  const [postCat, setPostCat] = useState<CommunityCategory>('launch');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postTrack, setPostTrack] = useState('');
  const [postLink, setPostLink] = useState('');
  const [composerBusy, setComposerBusy] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const burstTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const elapsedRef = useRef(0);

  const speechSupported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  // Sync tab when deep-linked from homepage preview cards
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Keep browser URL synced cleanly with current Pulse tab & topic
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'pulse');
      url.searchParams.set('tab', tab);
      if (topic !== 'all') url.searchParams.set('topic', topic);
      else url.searchParams.delete('topic');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore history restriction
    }
  }, [tab, topic]);

  // Focus search bar when toggled open
  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  // Fetch all 3 live official HN/YC endpoints in parallel
  useEffect(() => {
    let active = true;
    const loadNews = async () => {
      setNewsLoading(true);
      try {
        const [launchRes, ycRes, lessonsRes] = await Promise.all([
          fetch('/api/news/yc?topic=launches'),
          fetch('/api/news/yc?topic=yc'),
          fetch('/api/news/yc?topic=lessons'),
        ]);
        const launchData = launchRes.ok ? await launchRes.json() : { stories: [] };
        const ycData = ycRes.ok ? await ycRes.json() : { stories: [] };
        const lessonsData = lessonsRes.ok ? await lessonsRes.json() : { stories: [] };
        if (!active) return;

        const tagStories = (raw: unknown, sourceTopic: LiveFeedNewsStory['sourceTopic']) =>
          Array.isArray(raw)
            ? raw.map((s) => ({ ...(s as LiveFeedNewsStory), sourceTopic }))
            : [];

        const launches = tagStories(launchData.stories, 'launches');
        const yc = tagStories(ycData.stories, 'yc');
        const lessons = tagStories(lessonsData.stories, 'lessons');

        const interleaved: LiveFeedNewsStory[] = [];
        const maxLen = Math.max(launches.length, yc.length, lessons.length);
        const seen = new Set<string>();
        for (let i = 0; i < maxLen; i += 1) {
          for (const bucket of [launches, yc, lessons]) {
            const candidate = bucket[i];
            if (!candidate?.id || seen.has(candidate.id)) continue;
            seen.add(candidate.id);
            interleaved.push(candidate);
          }
        }
        setNewsStories(interleaved);
      } catch {
        if (active) setNewsStories([]);
      } finally {
        if (active) setNewsLoading(false);
      }
    };
    void loadNews();
    return () => {
      active = false;
    };
  }, []);

  const allItems = useMemo(
    () =>
      buildFounderFeedItems({
        communityPosts,
        ventures: ALL_VENTURES,
        stories: FOUNDER_STORIES,
        newsStories,
      }),
    [communityPosts, newsStories]
  );

  const items = useMemo(() => {
    const channelFiltered = filterFounderFeedItems(allItems, tab, savedIds, topic);
    return searchFounderFeedItems(channelFiltered, searchQuery);
  }, [allItems, tab, savedIds, topic, searchQuery]);

  const upNext = useMemo(() => getUpNextReels(items, activeIdx, 3), [items, activeIdx]);
  const noteCount = useMemo(
    () => Object.values(notesById).filter((v) => v.trim().length > 0).length,
    [notesById]
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel failures
      }
    }
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (burstTimeoutRef.current !== null) window.clearTimeout(burstTimeoutRef.current);
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    };
  }, [stopSpeech]);

  useEffect(() => {
    setActiveIdx(0);
    elapsedRef.current = 0;
    setProgress(0);
    stopSpeech();
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [tab, topic, searchQuery, stopSpeech]);

  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
    stopSpeech();
  }, [activeIdx, stopSpeech]);

  const scrollToIndex = useCallback(
    (nextIdx: number) => {
      const el = scrollerRef.current;
      if (!el || items.length === 0) return;
      const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
      const target = el.querySelector<HTMLElement>(`[data-reel-index="${clamped}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveIdx(clamped);
      }
    },
    [items.length]
  );

  const overlayOpen = Boolean(
    composerOpen || threadItem || shareItem || noteItem || shortcutsOpen
  );
  const canAdvance =
    autoPlay && !isHovered && !overlayOpen && !speakingId && !searchOpen && items.length > 1;

  useEffect(() => {
    if (!canAdvance) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const tickMs = 100;
    const timer = window.setInterval(() => {
      elapsedRef.current += tickMs;
      const pct = Math.min(100, (elapsedRef.current / REEL_AUTO_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsedRef.current >= REEL_AUTO_DURATION_MS) {
        elapsedRef.current = 0;
        setProgress(0);
        const nextIdx = activeIdx + 1 >= items.length ? 0 : activeIdx + 1;
        scrollToIndex(nextIdx);
      }
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [canAdvance, activeIdx, items.length, scrollToIndex]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || items.length === 0) return;
    const h = el.clientHeight || 1;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / h)));
    if (idx !== activeIdx) setActiveIdx(idx);
  };

  const toggleSave = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const adding = !prev.includes(id);
        const next = adding ? [...prev, id] : prev.filter((x) => x !== id);
        try {
          window.localStorage.setItem(SAVED_REELS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        flashToast(adding ? 'Saved to your swipe file' : 'Removed from saved');
        return next;
      });
    },
    [flashToast]
  );

  const handleLike = useCallback(
    async (item: FounderReelItem, forceLikeOnly = false) => {
      if (item.communityPost) {
        if (!isAuthenticated) {
          await onSignIn();
          return;
        }
        const liked = likedPostIds.includes(item.communityPost.id);
        if (forceLikeOnly && liked) return;
        await onToggleLikePost(item.communityPost.id, liked);
        flashToast(liked ? 'Like removed' : 'Liked live post');
        return;
      }
      setLocalLikes((prev) => {
        const already = prev.includes(item.id);
        if (forceLikeOnly && already) return prev;
        const next = already ? prev.filter((x) => x !== item.id) : [...prev, item.id];
        try {
          window.localStorage.setItem(LOCAL_LIKES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        if (!already) flashToast('Liked reel');
        return next;
      });
    },
    [flashToast, isAuthenticated, likedPostIds, onSignIn, onToggleLikePost]
  );

  const openNoteDrawer = useCallback(
    (item: FounderReelItem) => {
      setNoteDraft(notesById[item.id] ?? '');
      setNoteItem(item);
    },
    [notesById]
  );

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteItem) return;
    const trimmed = noteDraft.trim();
    setNotesById((prev) => {
      const next = { ...prev };
      if (trimmed) next[noteItem.id] = trimmed;
      else delete next[noteItem.id];
      try {
        window.localStorage.setItem(REEL_NOTES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    flashToast(trimmed ? 'Founder note saved locally' : 'Note cleared');
    setNoteItem(null);
  };

  const handleExportNotes = () => {
    const md = exportReelNotesMarkdown(allItems, notesById);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meridian-founder-pulse-notes.md';
    a.click();
    URL.revokeObjectURL(url);
    flashToast('Exported notes as Markdown');
  };

  // Keyboard shortcuts (ArrowDown/Up/J/K/Space/L/S/N/?/Slash/Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (noteItem) setNoteItem(null);
        else if (shareItem) setShareItem(null);
        else if (threadItem) setThreadItem(null);
        else if (composerOpen) setComposerOpen(false);
        else if (searchOpen) {
          setSearchOpen(false);
          setSearchQuery('');
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || overlayOpen) {
        return;
      }
      const activeItem = items[activeIdx];
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToIndex(activeIdx + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToIndex(activeIdx - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlay((prev) => !prev);
      } else if (e.key === '/' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key.toLowerCase() === 'l' && activeItem) {
        void handleLike(activeItem);
      } else if (e.key.toLowerCase() === 's' && activeItem) {
        toggleSave(activeItem.id);
      } else if (e.key.toLowerCase() === 'n' && activeItem) {
        e.preventDefault();
        openNoteDrawer(activeItem);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeIdx,
    composerOpen,
    handleLike,
    items,
    noteItem,
    openNoteDrawer,
    overlayOpen,
    scrollToIndex,
    searchOpen,
    shareItem,
    shortcutsOpen,
    threadItem,
    toggleSave,
  ]);

  const triggerHeartBurst = (item: FounderReelItem, clientX: number, clientY: number, rect: DOMRect) => {
    const x = Math.max(40, Math.min(rect.width - 40, clientX - rect.left));
    const y = Math.max(60, Math.min(rect.height - 60, clientY - rect.top));
    if (burstTimeoutRef.current !== null) window.clearTimeout(burstTimeoutRef.current);
    setHeartBurst({ id: item.id, x, y, key: Date.now() });
    burstTimeoutRef.current = window.setTimeout(() => setHeartBurst(null), 650);
    void handleLike(item, true);
  };

  const handleReelDoubleClick = (e: React.MouseEvent<HTMLElement>, item: FounderReelItem) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    triggerHeartBurst(item, e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
  };

  const handleReelTouchEnd = (e: React.TouchEvent<HTMLElement>, item: FounderReelItem) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const now = Date.now();
    if (lastTapRef.current.id === item.id && now - lastTapRef.current.time < 280) {
      lastTapRef.current = { id: '', time: 0 };
      triggerHeartBurst(item, touch.clientX, touch.clientY, e.currentTarget.getBoundingClientRect());
    } else {
      lastTapRef.current = { id: item.id, time: now };
    }
  };

  const handleToggleSpeech = (item: FounderReelItem) => {
    if (!speechSupported) return;
    if (speakingId === item.id) {
      stopSpeech();
      return;
    }
    stopSpeech();
    try {
      const utterance = new SpeechSynthesisUtterance(buildReelSpeechText(item));
      utterance.rate = 1.03;
      utterance.onend = () => setSpeakingId((cur) => (cur === item.id ? null : cur));
      utterance.onerror = () => setSpeakingId((cur) => (cur === item.id ? null : cur));
      setSpeakingId(item.id);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingId(null);
    }
  };

  const handleCopyShare = async (item: FounderReelItem) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `${buildReelShareText(item)} · ${origin}/?view=pulse&tab=${tab}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      flashToast('Copied link & summary');
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleOpenComposerWithSeed = (item?: FounderReelItem) => {
    setComposerError(null);
    if (item) {
      setPostCat('feedback');
      setPostTitle(`Take on: ${item.title}`.slice(0, 110));
      setPostBody(`Thinking through "${item.title}". Who else is building or validating around this right now? `);
      setPostTrack(item.trackNumber ? `#${String(item.trackNumber).padStart(2, '0')}` : '');
      setPostLink(item.externalUrl && item.externalUrl.startsWith('https://') ? item.externalUrl : '');
    }
    setComposerOpen(true);
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError(null);
    if (!isAuthenticated) {
      await onSignIn();
      return;
    }
    const validation = validateCommunityPostInput({
      category: postCat,
      title: postTitle,
      body: postBody,
      trackCode: postTrack || undefined,
      linkUrl: postLink || undefined,
    });
    if (!validation.ok) {
      setComposerError(validation.error ?? 'Please check your post fields.');
      return;
    }
    setComposerBusy(true);
    try {
      await onCreatePost({
        category: postCat,
        title: postTitle.trim(),
        body: postBody.trim(),
        trackCode: postTrack.trim() || undefined,
        linkUrl: postLink.trim() || undefined,
      });
      setPostTitle('');
      setPostBody('');
      setPostTrack('');
      setPostLink('');
      setComposerOpen(false);
      setTopic('all');
      setSearchQuery('');
      setTab('community');
      burst({ count: 24 });
      flashToast('Published live to Pulse & Community');
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setComposerBusy(false);
    }
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const activeTopicLabel =
    FOUNDER_FEED_TOPICS.find((t) => t.id === topic)?.label ?? 'All Topics';

  return (
    <div className="min-h-[calc(100dvh-6.85rem)] md:min-h-[calc(100vh-4rem)] bg-[#0A0C10] text-white relative overflow-hidden">
      {/* Dynamic full-bleed ambient photographic backdrop synced to active reel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-28 blur-2xl scale-105 transition-[background-image] duration-500"
        style={{
          backgroundImage: `url(${items[activeIdx]?.image ?? REEL_MEDIA_ASSETS.loft})`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#080A0F]/88 via-[#080A0F]/68 to-[#080A0F]/94" />
      <ParticleField variant="cosmic" isDark density={16} interactive={false} connectLines={false} className="absolute inset-0 w-full h-full opacity-55" />

      {/* Subtle accessible status toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-[#182421]/95 border border-white/20 text-xs font-medium text-white shadow-xl backdrop-blur-md"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative max-w-[1360px] mx-auto px-3 sm:px-6 pt-2.5 pb-2.5 sm:pt-4 sm:pb-5 flex flex-col gap-2 sm:gap-3.5 h-[calc(100dvh-6.85rem)] md:h-[calc(100vh-4rem)]">
        {/* Top Pulse Channel Filter, Search & Post Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3 shrink-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-white whitespace-nowrap font-display">
                Founder Pulse
              </h1>
              {topic !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTopic('all')}
                  className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-mono text-[#BBD7D0] whitespace-nowrap shrink-0 transition-colors"
                  aria-label={`Clear ${activeTopicLabel} filter`}
                >
                  {activeTopicLabel}
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 md:hidden shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Toggle feed search"
                className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors ${
                  searchOpen || searchQuery
                    ? 'border-[#24786A] bg-[#24786A]/20 text-[#BBD7D0]'
                    : 'border-white/20 bg-white/10 text-white/80'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleOpenComposerWithSeed()}
                className="h-8 px-3 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Post
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Founder Pulse feed filter"
            className="flex items-center gap-1 p-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FOUNDER_FEED_TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'bg-[#24786A] text-white font-semibold' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t.label}
                  {t.id === 'saved' && savedIds.length > 0 ? ` · ${savedIds.length}` : ''}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search reels"
              title="Search reels (/)"
              className={`h-9 w-9 rounded-lg border inline-flex items-center justify-center transition-colors ${
                searchOpen || searchQuery
                  ? 'border-[#24786A] bg-[#24786A]/20 text-[#BBD7D0]'
                  : 'border-white/20 bg-white/10 hover:bg-white/20 text-white/85'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="h-9 w-9 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white/80 inline-flex items-center justify-center transition-colors"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenComposerWithSeed()}
              className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Post Update
            </button>
          </div>
        </div>

        {/* Slide-down Live Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden shrink-0"
            >
              <div className="relative max-w-xl mx-auto">
                <Search className="w-3.5 h-3.5 text-white/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tracks, founders, robotics, AI, case studies, or live news…"
                  aria-label="Search Founder Pulse reels"
                  className="w-full h-9 pl-9 pr-9 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:border-[#24786A] focus:outline-none backdrop-blur-md"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Center Vertical Scroll Stage */}
        <div className="flex-1 min-h-0 flex items-center justify-center gap-5 relative">
          {/* Left Desktop Feed Channels, Hashtags & Stats Rail */}
          <aside className="hidden xl:flex flex-col justify-between w-[248px] h-full max-h-[700px] py-1.5 shrink-0 text-white/80">
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[#BBD7D0]">Live Founder Stream</div>
                <div className="text-sm font-semibold text-white">Scroll the future</div>
                <p className="text-xs text-white/60 leading-relaxed">
                  Zero memes or noise. Real Firestore founder updates, all {ALL_VENTURES.length} YC startup tracks, verified wins & failures, and live Hacker News launches.
                </p>
              </div>

              {/* Topic Hashtag Channels */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-white/50">Topics</div>
                <div className="flex flex-wrap gap-1.5">
                  {FOUNDER_FEED_TOPICS.map((t) => {
                    const active = topic === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTopic(t.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-[#172321] border-white font-semibold'
                            : 'bg-white/6 border-white/15 text-white/75 hover:bg-white/14 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10 text-xs">
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Startup tracks</span>
                  <span className="font-mono tabular-nums text-white">{ALL_VENTURES.length}</span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Live community posts</span>
                  <span className="font-mono tabular-nums text-white">{communityPosts.length}</span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Verified case studies</span>
                  <span className="font-mono tabular-nums text-white">{FOUNDER_STORIES.length}</span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Live YC / HN stories</span>
                  <span className="font-mono tabular-nums text-white">
                    {newsLoading ? '…' : newsStories.length}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Saved reels</span>
                  <span className="font-mono tabular-nums text-[#BBD7D0]">{savedIds.length}</span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-white/60">Personal notes</span>
                  <span className="font-mono tabular-nums text-white">{noteCount}</span>
                </div>
              </div>

              {noteCount > 0 && (
                <button
                  type="button"
                  onClick={handleExportNotes}
                  className="w-full h-9 rounded-lg border border-white/20 bg-white/8 hover:bg-white/16 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Notes (.md)
                </button>
              )}
            </div>

            <div className="space-y-2 text-[11px] text-white/55">
              <div>Keys: ↑ / ↓ · Space pause · / search · ? all</div>
              <div>Double-tap any reel to like it</div>
              <button
                type="button"
                onClick={() => onOpenArenaTab('community')}
                className="text-xs font-semibold text-[#BBD7D0] hover:text-white transition-colors pt-1"
              >
                Open full Community Hub →
              </button>
            </div>
          </aside>

          {/* Center Vertical Snap-Scroll Reel Viewport */}
          <div
            className="relative h-full max-h-[700px] w-full max-w-[440px] flex items-center justify-center"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {items.length === 0 ? (
              <div className="w-full h-full rounded-3xl border border-white/15 bg-white/6 backdrop-blur-xl flex flex-col items-center justify-center text-center p-8 gap-4">
                <div className="text-base font-semibold text-white">
                  {searchQuery.trim()
                    ? `No reels match "${searchQuery.trim()}"`
                    : tab === 'community'
                    ? 'No live community posts yet'
                    : tab === 'saved'
                    ? 'Your swipe file is empty'
                    : tab === 'news' && newsLoading
                    ? 'Loading live YC & Launch HN feed…'
                    : 'No reels match this filter'}
                </div>
                <p className="text-xs text-white/65 max-w-xs leading-relaxed">
                  {searchQuery.trim()
                    ? 'Try a broader keyword like AI, robotics, space, or Airbnb.'
                    : tab === 'community'
                    ? 'No seeded bots or fake posts. Sign in and publish the first founder win, launch update, or feedback request.'
                    : tab === 'saved'
                    ? 'Tap the Bookmark icon on any startup thesis, founder story, or launch post to save it here.'
                    : 'Reset your topic filter or switch back to For You to browse all live tracks.'}
                </p>
                {tab === 'community' && !searchQuery.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleOpenComposerWithSeed()}
                    className="h-10 px-5 rounded-xl bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Publish First Post
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setTopic('all');
                      setTab('for-you');
                    }}
                    className="h-10 px-5 rounded-xl bg-white text-[#172321] text-xs font-semibold"
                  >
                    Reset & Explore For You
                  </button>
                )}
              </div>
            ) : (
              <div
                ref={scrollerRef}
                onScroll={handleScroll}
                data-testid="founder-reels-scroller"
                className="w-full h-full overflow-y-scroll snap-y snap-mandatory rounded-3xl border border-white/15 bg-[#121620] shadow-[0_24px_70px_rgba(0,0,0,0.58)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {items.map((item, idx) => {
                  const isActive = idx === activeIdx;
                  const isLiked = item.communityPost
                    ? likedPostIds.includes(item.communityPost.id)
                    : localLikes.includes(item.id);
                  const isSaved = savedIds.includes(item.id);
                  const hasNote = Boolean(notesById[item.id]?.trim());
                  const isSpeaking = speakingId === item.id;
                  const likeCount = item.communityPost
                    ? item.communityPost.likesCount
                    : isLiked
                    ? 1
                    : 0;

                  return (
                    <article
                      key={item.id}
                      data-reel-index={idx}
                      onDoubleClick={(e) => handleReelDoubleClick(e, item)}
                      onTouchEnd={(e) => handleReelTouchEnd(e, item)}
                      className="relative w-full h-full snap-start shrink-0 overflow-hidden flex flex-col justify-between p-4 sm:p-6 select-none"
                    >
                      <img
                        src={item.image}
                        alt={item.imageAlt}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover ${
                          isActive
                            ? `reel-ken-burns ${!canAdvance ? 'reel-ken-burns-paused' : ''}`
                            : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/94 via-black/48 to-black/48" />

                      {/* Story-Style Auto-Advance Progress Bar */}
                      {items.length > 1 && (
                        <div className="absolute top-0 left-0 right-0 h-[3px] bg-white/18 z-20">
                          <div
                            className="h-full bg-[#24786A] transition-[width] duration-100 ease-linear"
                            style={{ width: isActive ? `${progress}%` : idx < activeIdx ? '100%' : '0%' }}
                          />
                        </div>
                      )}

                      {/* Double-Tap Heart Burst Animation */}
                      <AnimatePresence>
                        {heartBurst && heartBurst.id === item.id && (
                          <motion.div
                            key={heartBurst.key}
                            initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
                            animate={{ scale: 1.35, opacity: 1, rotate: 0 }}
                            exit={{ scale: 1.8, opacity: 0, y: -24 }}
                            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                            style={{ left: heartBurst.x, top: heartBurst.y }}
                          >
                            <Heart className="w-20 h-20 fill-[#24786A] text-[#24786A] drop-shadow-[0_8px_24px_rgba(36, 120, 106,0.65)]" />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Top Reel Header */}
                      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-mono pt-1">
                        <span className="text-[#BBD7D0] font-semibold tracking-wide truncate">
                          {item.kicker}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setAutoPlay((prev) => !prev)}
                              aria-label={autoPlay ? 'Pause auto-advance' : 'Resume auto-advance'}
                              className="w-6 h-6 rounded-full bg-black/45 hover:bg-black/70 border border-white/20 flex items-center justify-center text-white/90 transition-colors"
                            >
                              {autoPlay ? (
                                <Pause className="w-2.5 h-2.5" />
                              ) : (
                                <Play className="w-2.5 h-2.5 ml-0.5" />
                              )}
                            </button>
                          )}
                          <span className="text-white/75 tabular-nums">
                            {String(idx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                          </span>
                        </div>
                      </div>

                      {/* Bottom Content Overlay + Right Social Rail */}
                      <div className="relative z-10 flex items-end justify-between gap-3 mt-auto">
                        <div className="space-y-2.5 min-w-0 pr-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-white/85">
                            <span>{item.metaPrimary}</span>
                            <span aria-hidden="true" className="text-white/40">·</span>
                            <span className="truncate">{item.metaSecondary}</span>
                          </div>

                          <h2 className="text-lg sm:text-[22px] font-bold leading-tight text-white [text-wrap:balance]">
                            {item.title}
                          </h2>

                          <p className="text-xs sm:text-[13px] text-white/85 leading-relaxed line-clamp-4 sm:line-clamp-5">
                            {item.body}
                          </p>

                          {/* Inline Tappable Topic Hashtags */}
                          {item.tags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.tags.map((tag) => {
                                const mappedTopic = tagLabelToTopic(tag);
                                if (!mappedTopic) {
                                  return (
                                    <span key={tag} className="text-[11px] font-mono text-white/70">
                                      {tag}
                                    </span>
                                  );
                                }
                                const isActiveTopic = topic === mappedTopic;
                                return (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() =>
                                      setTopic((cur) => (cur === mappedTopic ? 'all' : mappedTopic))
                                    }
                                    className={`text-[11px] font-mono transition-colors ${
                                      isActiveTopic
                                        ? 'text-[#BBD7D0] underline underline-offset-2 font-semibold'
                                        : 'text-white/75 hover:text-[#BBD7D0]'
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center gap-2 text-xs pt-0.5">
                            <span className="font-semibold text-white truncate">
                              {item.authorName}
                            </span>
                            {item.authorHandle && (
                              <span className="text-white/60 font-mono text-[11px] truncate">
                                {item.authorHandle}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {item.venture && (
                              <button
                                type="button"
                                onClick={() => onOpenVenture(item.venture!)}
                                className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Open Dossier
                              </button>
                            )}
                            {item.trackNumber && !item.venture && (
                              <button
                                type="button"
                                onClick={() => onOpenArenaTab('auctions')}
                                className="h-9 px-3.5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                View in Arena
                              </button>
                            )}
                            {item.externalUrl && (
                              <a
                                href={item.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-3.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-sm text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                              >
                                Source
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {item.communityPost && (
                              <button
                                type="button"
                                onClick={() => setThreadItem(item)}
                                className="h-9 px-3.5 rounded-lg bg-white text-[#172321] hover:bg-white/90 text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Join Thread
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Right Vertical Social Action Rail (TikTok anatomy) */}
                        <div className="flex flex-col items-center gap-2 sm:gap-2.5 shrink-0 pb-0.5">
                          <button
                            type="button"
                            onClick={() => handleOpenComposerWithSeed(item)}
                            aria-label="Post a take about this reel"
                            className="relative mb-0.5"
                          >
                            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/18 backdrop-blur-md border-2 border-white/80 flex items-center justify-center text-xs font-bold text-white tracking-tight">
                              {item.authorInitials}
                            </span>
                            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#24786A] border border-[#0A0C10] flex items-center justify-center text-white">
                              <Plus className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleLike(item)}
                            aria-label={isLiked ? 'Unlike reel' : 'Like reel'}
                            className="flex flex-col items-center gap-0.5 text-white"
                          >
                            <span
                              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors ${
                                isLiked
                                  ? 'bg-[#24786A] border-[#24786A] text-white'
                                  : 'bg-black/45 border-white/20 hover:bg-black/65'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                            </span>
                            <span className="text-[11px] font-mono tabular-nums">
                              {likeCount > 0 ? likeCount : 'Like'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (item.communityPost) setThreadItem(item);
                              else handleOpenComposerWithSeed(item);
                            }}
                            aria-label={
                              item.communityPost
                                ? 'Open live discussion replies'
                                : 'Start a community thread about this reel'
                            }
                            className="flex flex-col items-center gap-0.5 text-white"
                          >
                            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 border border-white/20 hover:bg-black/65 backdrop-blur-md flex items-center justify-center transition-colors">
                              <MessageSquare className="w-4 h-4" />
                            </span>
                            <span className="text-[11px] font-mono">
                              {item.communityPost ? 'Reply' : 'Talk'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleSave(item.id)}
                            aria-label={isSaved ? 'Remove bookmark' : 'Save reel'}
                            className="flex flex-col items-center gap-0.5 text-white"
                          >
                            <span
                              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors ${
                                isSaved
                                  ? 'bg-white text-[#172321] border-white'
                                  : 'bg-black/45 border-white/20 hover:bg-black/65'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </span>
                            <span className="text-[11px] font-mono">
                              {isSaved ? 'Saved' : 'Save'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openNoteDrawer(item)}
                            aria-label={hasNote ? 'Edit personal note' : 'Add personal note'}
                            className="flex flex-col items-center gap-0.5 text-white"
                          >
                            <span
                              className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors ${
                                hasNote
                                  ? 'bg-[#EAF3F0] text-[#24786A] border-[#24786A]'
                                  : 'bg-black/45 border-white/20 hover:bg-black/65'
                              }`}
                            >
                              <NotebookPen className="w-4 h-4" />
                              {hasNote && (
                                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#24786A] border border-[#0A0C10]" />
                              )}
                            </span>
                            <span className="text-[11px] font-mono">
                              {hasNote ? 'Noted' : 'Note'}
                            </span>
                          </button>

                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => handleToggleSpeech(item)}
                              aria-label={isSpeaking ? 'Stop audio narration' : 'Listen to reel summary'}
                              className="flex flex-col items-center gap-0.5 text-white"
                            >
                              <span
                                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors ${
                                  isSpeaking
                                    ? 'bg-[#24786A] border-[#24786A] text-white'
                                    : 'bg-black/45 border-white/20 hover:bg-black/65'
                                }`}
                              >
                                {isSpeaking ? (
                                  <VolumeX className="w-4 h-4" />
                                ) : (
                                  <Volume2 className="w-4 h-4" />
                                )}
                              </span>
                              <span className="text-[11px] font-mono">
                                {isSpeaking ? 'Stop' : 'Listen'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setShareItem(item)}
                            aria-label="Share reel"
                            className="flex flex-col items-center gap-0.5 text-white"
                          >
                            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/45 border border-white/20 hover:bg-black/65 backdrop-blur-md flex items-center justify-center transition-colors">
                              <Share2 className="w-4 h-4" />
                            </span>
                            <span className="text-[11px] font-mono">Share</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Vertical Step Controls + Up Next Queue (Desktop) */}
          {items.length > 1 && (
            <div className="hidden md:flex items-center gap-4 shrink-0">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToIndex(activeIdx - 1)}
                  disabled={activeIdx <= 0}
                  aria-label="Previous reel"
                  className="w-10 h-10 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white flex items-center justify-center transition-colors backdrop-blur-md"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <div className="text-[11px] font-mono text-white/80 tabular-nums py-1">
                  {activeIdx + 1}/{items.length}
                </div>
                <button
                  type="button"
                  onClick={() => scrollToIndex(activeIdx + 1)}
                  disabled={activeIdx >= items.length - 1}
                  aria-label="Next reel"
                  className="w-10 h-10 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white flex items-center justify-center transition-colors backdrop-blur-md"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((prev) => !prev)}
                  aria-label={autoPlay ? 'Pause auto scroll' : 'Play auto scroll'}
                  title={autoPlay ? 'Pause auto-advance (Space)' : 'Resume auto-advance (Space)'}
                  className={`mt-2 w-10 h-10 rounded-full border flex items-center justify-center transition-colors backdrop-blur-md ${
                    autoPlay
                      ? 'border-[#24786A]/60 bg-[#24786A]/20 text-[#BBD7D0] hover:bg-[#24786A]/30'
                      : 'border-white/20 bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
              </div>

              {upNext.length > 0 && (
                <aside className="hidden xl:flex flex-col w-[224px] gap-2.5 pl-2">
                  <div className="text-[11px] font-mono text-white/75">Up Next</div>
                  {upNext.map(({ item: nextItem, index: nextIndex }) => (
                    <button
                      key={`${nextItem.id}-${nextIndex}`}
                      type="button"
                      onClick={() => scrollToIndex(nextIndex)}
                      className="group relative flex items-center gap-2.5 p-2 rounded-xl border border-white/12 bg-white/6 hover:bg-white/12 hover:border-white/25 text-left transition-colors backdrop-blur-md"
                    >
                      <img
                        src={nextItem.image}
                        alt={nextItem.imageAlt}
                        referrerPolicy="no-referrer"
                        className="w-12 h-16 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[11px] font-mono text-[#BBD7D0] truncate">
                          {nextItem.kicker}
                        </div>
                        <div className="text-xs font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#BBD7D0] transition-colors">
                          {nextItem.title}
                        </div>
                        <div className="text-[11px] font-mono text-white/75 truncate">
                          {nextItem.metaPrimary}
                        </div>
                      </div>
                    </button>
                  ))}
                </aside>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Personal Reel Notes Drawer */}
      <AnimatePresence>
        {noteItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
            onClick={() => setNoteItem(null)}
          >
            <motion.form
              role="dialog"
              aria-label="Personal founder note"
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 40, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveNote}
              className="w-full max-w-md h-full bg-white text-[#172321] border-l border-[#DCE2DC] p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#DCE2DC] pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#24786A]">Private Founder Note</div>
                  <h2 className="text-base font-semibold leading-snug mt-0.5 line-clamp-2">
                    {noteItem.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setNoteItem(null)}
                  aria-label="Close note drawer"
                  className="p-1.5 rounded-lg text-[#68736F] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#68736F] leading-relaxed">
                Stored privately in your browser for quick validation notes, buyer names, or experiment ideas tied to this reel.
              </p>
              <textarea
                rows={8}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Ex: Interview 5 buyers experiencing this bottleneck before Tuesday. Check pricing vs incumbents…"
                className="w-full flex-1 p-3 rounded-xl border border-[#C6CFC7] bg-white text-sm text-[#172321] focus:border-[#24786A] focus:outline-none resize-none"
              />
              <div className="flex items-center justify-between gap-2 pt-1">
                {noteCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleExportNotes}
                    className="h-10 px-3 rounded-lg border border-[#C6CFC7] text-xs font-medium text-[#364440] inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export All
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteItem(null)}
                    className="h-10 px-4 rounded-lg border border-[#C6CFC7] text-xs font-medium text-[#43504C]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {shortcutsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShortcutsOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-label="Keyboard shortcuts"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#DCE2DC] bg-white text-[#172321] p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#DCE2DC] pb-2.5">
                <h2 className="text-sm font-semibold">Founder Pulse Shortcuts</h2>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen(false)}
                  aria-label="Close shortcuts"
                  className="p-1 rounded-lg text-[#68736F] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="divide-y divide-[#EAECE5] text-xs">
                {[
                  ['↑ / ↓ or K / J', 'Previous / next reel'],
                  ['Space', 'Pause / resume auto-advance'],
                  ['L', 'Like active reel'],
                  ['S', 'Save to swipe file'],
                  ['N', 'Open private note drawer'],
                  ['/', 'Search across all reels'],
                  ['Esc', 'Close active drawer or search'],
                ].map(([keys, desc]) => (
                  <div key={keys} className="py-2 flex items-center justify-between gap-3">
                    <span className="text-[#43504C]">{desc}</span>
                    <kbd className="px-2 py-0.5 rounded bg-[#EAECE5] border border-[#DCE2DC] font-mono text-[11px] text-[#172321]">
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Firestore Thread Drawer */}
      <AnimatePresence>
        {threadItem?.communityPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
            onClick={() => setThreadItem(null)}
          >
            <motion.div
              role="dialog"
              aria-label="Founder thread replies"
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 40, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-white text-[#172321] border-l border-[#DCE2DC] p-5 flex flex-col gap-4 overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#DCE2DC] pb-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#24786A]">{threadItem.kicker}</div>
                  <h2 className="text-base font-semibold text-[#172321] leading-snug mt-0.5">
                    {threadItem.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setThreadItem(null)}
                  aria-label="Close replies drawer"
                  className="p-1.5 rounded-lg text-[#68736F] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#43504C] leading-relaxed">{threadItem.body}</p>
              <PostRepliesThread
                postId={threadItem.communityPost.id}
                isAuthenticated={isAuthenticated}
                currentUserId={currentUserId}
                authorName={userName}
                authorHandle={userHandle}
                onSignIn={onSignIn}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Sheet Modal */}
      <AnimatePresence>
        {shareItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShareItem(null)}
          >
            <motion.div
              role="dialog"
              aria-label="Share founder reel"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#DCE2DC] bg-white text-[#172321] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[#24786A]">Share to Community</div>
                  <h2 className="text-sm font-semibold mt-0.5 line-clamp-2">{shareItem.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShareItem(null)}
                  aria-label="Close share dialog"
                  className="p-1 rounded-lg text-[#68736F] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyShare(shareItem)}
                  className="h-10 rounded-lg bg-[#172321] hover:bg-[#233330] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  {copiedId === shareItem.id ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copiedId === shareItem.id ? 'Copied Link & Summary' : 'Copy Share Link'}
                </button>
                <a
                  href={buildXShareHref(
                    buildReelShareText(shareItem),
                    `${originUrl}/?view=pulse&tab=${tab}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-lg border border-[#C6CFC7] hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center justify-center gap-1.5"
                >
                  Post to X
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={buildLinkedInShareHref(`${originUrl}/?view=pulse&tab=${tab}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-lg border border-[#C6CFC7] hover:bg-[#EAECE5] text-xs font-semibold text-[#172321] inline-flex items-center justify-center gap-1.5"
                >
                  Share on LinkedIn
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Community Reel Composer Modal */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setComposerOpen(false)}
          >
            <motion.form
              role="dialog"
              aria-label="Publish founder update"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={(e) => void handlePublishPost(e)}
              className="w-full max-w-lg rounded-2xl border border-[#DCE2DC] bg-white text-[#172321] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[#24786A]">Publish to Pulse & Community</div>
                  <h2 className="text-lg font-semibold mt-0.5">Share a founder update or idea</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="Close post composer"
                  className="p-1.5 rounded-lg text-[#68736F] hover:bg-[#EAECE5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {COMMUNITY_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPostCat(c.id)}
                    className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                      postCat === c.id
                        ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321] font-semibold'
                        : 'border-[#DCE2DC] text-[#43504C] hover:text-[#172321]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <label className="block text-xs font-medium text-[#364440]">
                Headline
                <input
                  type="text"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  maxLength={120}
                  placeholder="Shipped our MVP and signed first 3 pilots"
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-[#C6CFC7] bg-white text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#364440]">
                Key lesson, ask, or milestone
                <textarea
                  rows={4}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  maxLength={1000}
                  placeholder="Share what worked, what broke, metrics, or what kind of feedback you want from founders."
                  className="mt-1 w-full p-3 rounded-lg border border-[#C6CFC7] bg-white text-sm text-[#172321] focus:border-[#24786A] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-[#364440]">
                  Track code (optional)
                  <input
                    type="text"
                    value={postTrack}
                    onChange={(e) => setPostTrack(e.target.value)}
                    placeholder="#23"
                    maxLength={12}
                    className="mt-1 w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] font-mono focus:border-[#24786A] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-[#364440]">
                  HTTPS link (optional)
                  <input
                    type="url"
                    value={postLink}
                    onChange={(e) => setPostLink(e.target.value)}
                    placeholder="https://yourproduct.com"
                    maxLength={300}
                    className="mt-1 w-full h-9 px-3 rounded-lg border border-[#C6CFC7] bg-white text-xs text-[#172321] focus:border-[#24786A] focus:outline-none"
                  />
                </label>
              </div>

              {composerError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {composerError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-10 px-4 rounded-lg border border-[#C6CFC7] text-xs font-medium text-[#43504C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={composerBusy}
                  className="h-10 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {composerBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isAuthenticated ? 'Publish Live' : 'Sign in & Publish'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
