import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ExternalLink,
  Flame,
  Heart,
  Loader2,
  MessageSquare,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { PostRepliesThread } from './PostRepliesThread';
import {
  COMMUNITY_CATEGORIES,
  buildLinkedInShareHref,
  buildStreakShareText,
  buildXShareHref,
  getStreakBadgeLabel,
  getTodayDayKey,
  validateCommunityPostInput,
  type CommunityCategory,
  type CommunityPost,
} from '../utils/community';
import { formatRelativeTime } from '../utils/arena';

interface Props {
  isAuthenticated: boolean;
  currentUserId?: string | null;
  userHandle: string;
  streakDays: number;
  longestStreak: number;
  lastCheckInDay: string | null;
  posts: CommunityPost[];
  likedPostIds: string[];
  onSignIn: () => Promise<void> | void;
  onClaimDailyStreak: () => Promise<{ bonusCredits: number; nextStreakDays: number } | null>;
  onCreatePost: (post: {
    category: CommunityCategory;
    title: string;
    body: string;
    trackCode?: string;
    linkUrl?: string;
  }) => Promise<void>;
  onToggleLikePost: (postId: string, currentlyLiked: boolean) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
}

export function CommunityTab({
  isAuthenticated,
  currentUserId,
  userHandle,
  streakDays,
  longestStreak,
  lastCheckInDay,
  posts,
  likedPostIds,
  onSignIn,
  onClaimDailyStreak,
  onCreatePost,
  onToggleLikePost,
  onDeletePost,
}: Props) {
  const [filterCat, setFilterCat] = useState<'all' | CommunityCategory>('all');
  const [showComposer, setShowComposer] = useState(false);
  const [category, setCategory] = useState<CommunityCategory>('win');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [trackCode, setTrackCode] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);

  const checkedInToday = lastCheckInDay === getTodayDayKey();
  const badgeLabel = getStreakBadgeLabel(streakDays);

  const filteredPosts = useMemo(() => {
    if (filterCat === 'all') return posts;
    return posts.filter((p) => p.category === filterCat);
  }, [posts, filterCat]);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const streakShareText = buildStreakShareText(Math.max(1, streakDays), userHandle);

  const handleCheckIn = async () => {
    if (!isAuthenticated) {
      await onSignIn();
      return;
    }
    setBusyKey('checkin');
    setStatusMsg(null);
    try {
      const res = await onClaimDailyStreak();
      if (res) {
        setStatusMsg(
          `Checked in! Day ${res.nextStreakDays} streak active · +${res.bonusCredits} Founder Credits added.`
        );
      } else {
        setStatusMsg('Already checked in today — come back tomorrow to extend your streak.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Check-in failed. Please retry.');
    } finally {
      setBusyKey(null);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isAuthenticated) {
      await onSignIn();
      return;
    }
    const validation = validateCommunityPostInput({
      title,
      body,
      category,
      trackCode,
      linkUrl,
    });
    if (!validation.ok) {
      setFormError(validation.error ?? 'Please review your post.');
      return;
    }
    setBusyKey('publish');
    try {
      await onCreatePost({
        category,
        title: title.trim(),
        body: body.trim(),
        trackCode: trackCode.trim() || undefined,
        linkUrl: linkUrl.trim() || undefined,
      });
      setTitle('');
      setBody('');
      setTrackCode('');
      setLinkUrl('');
      setShowComposer(false);
      setStatusMsg('Published live to the founder community feed.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopyShare = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(`${text} ${appUrl}`.trim());
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      {/* Daily Check-In Streak Banner */}
      <div className="rounded-2xl border border-[#DCE2DC] bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#24786A]">
              <Flame className="w-4 h-4" />
              Daily Builder Streak
            </span>
            <span className="text-[11px] font-mono text-[#68736F] border border-[#DCE2DC] rounded-md px-2 py-0.5">
              {badgeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <div className="text-3xl font-semibold tracking-tight text-[#172321] font-mono tabular-nums">
              {streakDays} <span className="text-sm font-sans font-normal text-[#68736F]">days current</span>
            </div>
            <div className="text-sm text-[#68736F] font-mono tabular-nums">
              Longest: <strong className="text-[#172321]">{longestStreak}d</strong>
            </div>
          </div>

          {/* 7-day visual streak cadence */}
          <div className="grid grid-cols-7 gap-1.5 max-w-sm">
            {Array.from({ length: 7 }).map((_, i) => {
              const filled = i < Math.min(7, streakDays % 7 || (streakDays > 0 && checkedInToday ? 7 : 0));
              const reward = i >= 6 ? '+200' : i >= 2 ? '+100' : '+50';
              return (
                <div
                  key={i}
                  className={`rounded-lg border px-1 py-2 text-center transition-colors ${
                    filled
                      ? 'border-[#24786A] bg-[#EAF3F0] text-[#24786A]'
                      : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#68736F]'
                  }`}
                >
                  <div className="text-[11px] font-mono font-semibold">D{i + 1}</div>
                  <div className="text-[11px] font-mono mt-0.5 tabular-nums">{reward}</div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-[#68736F]">
            Check in daily to earn bonus Founder Credits (+50 FC days 1–2, +100 FC days 3–6, +200 FC day 7+). Non-monetary credits saved directly to your Firestore profile.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={busyKey === 'checkin' || (isAuthenticated && checkedInToday)}
            onClick={() => void handleCheckIn()}
            className={`h-10 px-5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              isAuthenticated && checkedInToday
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-900 cursor-default'
                : 'bg-[#24786A] hover:bg-[#1C6055] text-white'
            }`}
          >
            {busyKey === 'checkin' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isAuthenticated && checkedInToday ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Flame className="w-3.5 h-3.5" />
            )}
            {!isAuthenticated
              ? 'Sign in to Check In'
              : checkedInToday
              ? 'Checked in Today'
              : 'Claim Daily Streak Bonus'}
          </button>

          <div className="flex items-center gap-2">
            <a
              href={buildXShareHref(streakShareText, appUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-lg border border-[#DCE2DC] hover:border-[#C6CFC7] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3 h-3" />
              Share on X
            </a>
            <a
              href={buildLinkedInShareHref(appUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-lg border border-[#DCE2DC] hover:border-[#C6CFC7] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors"
            >
              LinkedIn
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center justify-between gap-3"
        >
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter & Compose Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All Posts (${posts.length})` },
              { id: 'win', label: 'Wins' },
              { id: 'feedback', label: 'Feedback' },
              { id: 'teammate', label: 'Teammates' },
              { id: 'launch', label: 'Launches' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterCat(cat.id)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium transition-colors ${
                filterCat === cat.id
                  ? 'border-[#172321] bg-[#172321] text-white'
                  : 'border-[#DCE2DC] bg-white text-[#43504C] hover:text-[#172321]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => (isAuthenticated ? setShowComposer((s) => !s) : void onSignIn())}
          className="h-9 px-4 rounded-lg bg-[#172321] hover:bg-[#233330] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          {showComposer ? 'Close Composer' : 'Post to Community'}
        </button>
      </div>

      {/* Live Composer */}
      <AnimatePresence initial={false}>
        {showComposer && (
          <motion.form
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            onSubmit={(e) => void handlePublish(e)}
            className="rounded-2xl border border-[#DCE2DC] bg-white p-5 space-y-4"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMMUNITY_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    category === c.id
                      ? 'border-[#24786A] bg-[#EAF3F0] text-[#172321]'
                      : 'border-[#DCE2DC] bg-[#F2F3ED] text-[#43504C]'
                  }`}
                >
                  <div className="text-xs font-semibold">{c.label}</div>
                  <div className="text-[11px] text-[#68736F] mt-0.5 line-clamp-1">{c.description}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline (e.g., Signed 2 paid pilot customers this week)"
                maxLength={120}
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-[#DCE2DC] text-xs outline-none focus:border-[#24786A]"
                required
              />
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Track code (optional, #04)"
                maxLength={12}
                className="h-10 px-3 rounded-lg border border-[#DCE2DC] text-xs font-mono outline-none focus:border-[#24786A]"
              />
            </div>

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share what you shipped, what worked, or the exact feedback you need from fellow founders..."
              rows={3}
              maxLength={1000}
              className="w-full p-3 rounded-lg border border-[#DCE2DC] text-xs outline-none focus:border-[#24786A]"
              required
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="Optional https:// link (waitlist, form, demo)"
                className="flex-1 h-9 px-3 rounded-lg border border-[#DCE2DC] text-xs outline-none focus:border-[#24786A]"
              />
              <button
                type="submit"
                disabled={busyKey === 'publish'}
                className="h-9 px-5 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {busyKey === 'publish' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Publish Live
              </button>
            </div>
            {formError && <p className="text-xs text-red-700 font-medium">{formError}</p>}
          </motion.form>
        )}
      </AnimatePresence>

      {/* Live Feed */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE2DC] bg-white p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#172321]">
            No community updates yet in this view
          </h3>
          <p className="text-xs text-[#68736F] max-w-md mx-auto leading-relaxed">
            Every post here is real and synced live across signed-in founders via Firestore — zero fake posts or seeded bots. Share the first win, launch, or feedback request.
          </p>
          <button
            type="button"
            onClick={() => (isAuthenticated ? setShowComposer(true) : void onSignIn())}
            className="h-9 px-4 rounded-lg bg-[#24786A] hover:bg-[#1C6055] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {isAuthenticated ? 'Write First Post' : 'Sign in to Post'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPosts.map((post) => {
            const liked = likedPostIds.includes(post.id);
            const isAuthor = Boolean(currentUserId && post.authorId === currentUserId);
            const shareText = `"${post.title}" by ${post.authorHandle} on Meridian Community`;
            return (
              <article
                key={post.id}
                className="rounded-2xl border border-[#DCE2DC] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#C6CFC7] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex items-center gap-2">
                      <span className="uppercase text-[#24786A] font-semibold">{post.category}</span>
                      {post.trackCode && <span className="text-[#68736F]">· {post.trackCode}</span>}
                    </div>
                    <span className="text-[#68736F]">{formatRelativeTime(post.createdAtMs)}</span>
                  </div>

                  <h3 className="text-base font-semibold text-[#172321] leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-xs text-[#43504C] leading-relaxed whitespace-pre-line">
                    {post.body}
                  </p>

                  {post.linkUrl && (
                    <a
                      href={post.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#24786A] hover:underline"
                    >
                      Open link
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-[#DCE2DC] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#172321] truncate">
                      {post.authorName}
                    </div>
                    <div className="text-[11px] font-mono text-[#68736F] truncate">
                      {post.authorHandle} · {post.tierLabel}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenThreadId((prev) => (prev === post.id ? null : post.id))}
                      aria-label="Toggle discussion thread"
                      className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                        openThreadId === post.id
                          ? 'border-[#172321] bg-[#172321] text-white'
                          : 'border-[#DCE2DC] text-[#43504C] hover:text-[#172321]'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Talk
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isAuthenticated
                          ? void onToggleLikePost(post.id, liked)
                          : void onSignIn()
                      }
                      aria-label={liked ? 'Unlike post' : 'Like post'}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-mono inline-flex items-center gap-1 tabular-nums transition-colors ${
                        liked
                          ? 'border-[#24786A] bg-[#EAF3F0] text-[#24786A]'
                          : 'border-[#DCE2DC] text-[#43504C] hover:text-[#172321]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                      {post.likesCount}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyShare(post.id, shareText)}
                      aria-label="Copy share link"
                      className="h-8 px-2.5 rounded-lg border border-[#DCE2DC] text-xs font-medium text-[#43504C] hover:text-[#172321] inline-flex items-center gap-1"
                    >
                      {copiedId === post.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {isAuthor && (
                      <button
                        type="button"
                        onClick={() => void onDeletePost(post.id)}
                        aria-label="Delete post"
                        className="h-8 w-8 rounded-lg border border-[#DCE2DC] text-[#68736F] hover:text-red-600 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {openThreadId === post.id && (
                  <PostRepliesThread
                    postId={post.id}
                    isAuthenticated={isAuthenticated}
                    currentUserId={currentUserId}
                    authorName={userHandle.replace(/^@/, '') || 'Founder'}
                    authorHandle={userHandle}
                    onSignIn={onSignIn}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
