import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Workflow,
} from 'lucide-react';
import {
  AUTOMATION_BLUEPRINTS,
  OFFICIAL_YC_RESOURCES,
} from '../utils/playbook';
import { formatRelativeTime } from '../utils/arena';

interface YcStory {
  id: string;
  title: string;
  url: string;
  hnUrl: string;
  author: string;
  points: number;
  comments: number;
  createdAt: string;
}

function formatStoryAge(ts: number): string {
  if (!Number.isFinite(ts)) return '';
  const diffDays = (Date.now() - ts) / 86_400_000;
  if (diffDays <= 30) return formatRelativeTime(ts);
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

interface Props {
  onOpenWorkspace: () => void;
  onOpenArena: () => void;
  onOpenCheckout: () => void;
}

type NewsTopic = 'launches' | 'yc' | 'lessons';

const NEWS_TOPICS: Array<{ id: NewsTopic; label: string }> = [
  { id: 'launches', label: 'Latest Launches' },
  { id: 'yc', label: 'YC Ecosystem' },
  { id: 'lessons', label: 'Failures & Post-Mortems' },
];

export function YcNewsAndAutomations({
  onOpenWorkspace,
  onOpenArena,
  onOpenCheckout,
}: Props) {
  const [topic, setTopic] = useState<NewsTopic>('launches');
  const [stories, setStories] = useState<YcStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [fetchedLabel, setFetchedLabel] = useState<string>('');

  const loadFeed = useCallback(async (selectedTopic: NewsTopic) => {
    setLoading(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch(`/api/news/yc?topic=${encodeURIComponent(selectedTopic)}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data?.error || 'Live updates are temporarily unavailable. Use the official YC resources alongside.'
        );
        setStories([]);
      } else {
        const list = Array.isArray(data.stories) ? data.stories : [];
        setStories(list);
        setFetchedLabel(data.source || 'Hacker News (Official Y Combinator API)');
        if (data.liveAvailable === false && data.message) {
          if (list.length > 0) setNoticeMsg(String(data.message));
          else setErrorMsg(String(data.message));
        } else if (list.length === 0) {
          setErrorMsg('Live updates are temporarily unavailable. Use the official Y Combinator resources alongside.');
        }
      }
    } catch {
      setErrorMsg('Live updates are temporarily unavailable. Use the official Y Combinator resources alongside.');
      setStories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(topic);
  }, [loadFeed, topic]);

  return (
    <div className="space-y-20">
      {/* Live Official YC News & Weekly Updates Feed */}
      <section id="yc-news" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F26522]">
              <Newspaper className="w-3.5 h-3.5" />
              Live Y Combinator & Launch HN Pulse
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Latest YC ecosystem news & official sources
            </h2>
            <p className="text-sm text-[#4B5563] max-w-2xl">
              Live stories pulled directly from Y Combinator’s official Hacker News API alongside verified YC Request-for-Startups, Startup Library, and batch directories.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => void loadFeed(topic)}
              disabled={loading}
              className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] dark:border-[#2A3140] dark:bg-[#171B24] dark:hover:border-[#3A4356] dark:text-[#F4F6FA] text-xs font-medium text-[#111318] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Feed
            </button>
            <button
              type="button"
              onClick={onOpenArena}
              className="h-9 px-3.5 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Weekly Drops
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Stories List */}
          <div className="lg:col-span-8 rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#ECEEF2] dark:bg-[#0B0D12] p-0.5" role="tablist" aria-label="Live YC news topic">
                {NEWS_TOPICS.map((t) => {
                  const active = topic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTopic(t.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#111318] shadow-xs'
                          : 'text-[#6B7280] hover:text-[#111318]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-[#6B7280]">
                {noticeMsg ? 'Cached snapshot' : stories.length > 0 ? `${stories.length} live` : fetchedLabel || 'Official YC API'}
              </span>
            </div>

            {noticeMsg && (
              <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
                {noticeMsg}
              </div>
            )}

            {loading ? (
              <div className="p-5 space-y-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="h-14 rounded-lg skeleton-shimmer" />
                ))}
              </div>
            ) : errorMsg ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#111318]">
                  Live updates are temporarily unavailable
                </p>
                <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                  {errorMsg}
                </p>
                <button
                  type="button"
                  onClick={() => void loadFeed(topic)}
                  className="h-9 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-xs font-medium text-[#111318]"
                >
                  Try again
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0F1F4]">
                {stories.map((story) => {
                  const ts = Date.parse(story.createdAt);
                  return (
                    <li
                      key={story.id}
                      className="px-5 py-4 hover:bg-[#F9FAFB] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <a
                          href={story.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold text-[#111318] hover:text-[#F26522] transition-colors inline-flex items-start gap-1.5"
                        >
                          <span>{story.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-60" />
                        </a>
                        <div className="text-[11px] font-mono text-[#6B7280]">
                          {story.points} pts · {story.comments} comments · by {story.author}
                          {Number.isFinite(ts) ? ` · ${formatStoryAge(ts)}` : ''}
                        </div>
                      </div>
                      <a
                        href={story.hnUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#4B5563] hover:text-[#F26522] whitespace-nowrap shrink-0"
                      >
                        Discuss →
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Official YC Resources */}
          <div className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#111318]">Official YC Sources</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Jump straight to primary Request-for-Startups & partner essays.
              </p>
            </div>
            <div className="space-y-2">
              {OFFICIAL_YC_RESOURCES.map((res) => (
                <a
                  key={res.id}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-[#E5E7EB] hover:border-[#F26522] p-3 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111318] group-hover:text-[#F26522]">
                      {res.label}
                    </span>
                    <ExternalLink className="w-3 h-3 text-[#6B7280] shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">
                    {res.description}
                  </p>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Studio Workflow Automations Showcase */}
      <section id="automations" className="scroll-mt-24 max-w-[1360px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F26522]">
              <Workflow className="w-3.5 h-3.5" />
              Real Workspace Automations
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              Automate research, intake, and deal briefs
            </h2>
            <p className="text-sm text-[#4B5563] max-w-2xl">
              Save recurring workflow rules inside Workspace, trigger real strategy execution memos, and turn Google Form responses straight into CRM deals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="h-9 px-4 rounded-lg bg-[#111318] hover:bg-[#252932] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Open Automations
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenCheckout}
              className="h-9 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] text-xs font-semibold text-[#111318]"
            >
              Unlock 50 Rules
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AUTOMATION_BLUEPRINTS.map((rule) => (
            <div
              key={rule.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#D1D5DB] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#F26522] font-semibold">{rule.tierLabel}</span>
                  <span className="text-[#6B7280]">Rule</span>
                </div>
                <h3 className="text-sm font-semibold text-[#111318] leading-snug">{rule.name}</h3>
                <p className="text-xs text-[#4B5563] leading-relaxed">{rule.description}</p>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] space-y-1 text-[11px] font-mono text-[#6B7280]">
                <div>
                  <strong className="text-[#111318]">Trigger:</strong> {rule.triggerLabel}
                </div>
                <div>
                  <strong className="text-[#111318]">Output:</strong> {rule.outputLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
