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
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
              <Newspaper className="w-3.5 h-3.5" />
              Live Y Combinator & Launch HN Pulse
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
              Latest YC ecosystem news & official sources
            </h2>
            <p className="text-sm text-[#43504C] max-w-2xl">
              Live stories pulled directly from Y Combinator’s official Hacker News API alongside verified YC Request-for-Startups, Startup Library, and batch directories.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => void loadFeed(topic)}
              disabled={loading}
              className="h-9 px-3.5 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] dark:border-[#2A3140] dark:bg-[#171B24] dark:hover:border-[#3A4356] dark:text-[#F4F6FA] text-xs font-medium text-[#172321] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Feed
            </button>
            <button
              type="button"
              onClick={onOpenArena}
              className="h-9 px-3.5 rounded-lg bg-[#172321] hover:bg-[#233330] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Weekly Drops
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Stories List */}
          <div className="lg:col-span-8 rounded-2xl border border-[#DCE2DC] bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-[#DCE2DC] bg-[#F2F3ED] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4E7DF] dark:bg-[#0E1513] p-0.5" role="tablist" aria-label="Live YC news topic">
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
                          ? 'bg-white text-[#172321] shadow-xs'
                          : 'text-[#68736F] hover:text-[#172321]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-[#68736F]">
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
                <p className="text-sm font-medium text-[#172321]">
                  Live updates are temporarily unavailable
                </p>
                <p className="text-xs text-[#68736F] max-w-md mx-auto leading-relaxed">
                  {errorMsg}
                </p>
                <button
                  type="button"
                  onClick={() => void loadFeed(topic)}
                  className="h-9 px-4 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-xs font-medium text-[#172321]"
                >
                  Try again
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#EAECE5]">
                {stories.map((story) => {
                  const ts = Date.parse(story.createdAt);
                  return (
                    <li
                      key={story.id}
                      className="px-5 py-4 hover:bg-[#F2F3ED] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <a
                          href={story.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold text-[#172321] hover:text-[#24786A] transition-colors inline-flex items-start gap-1.5"
                        >
                          <span>{story.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-60" />
                        </a>
                        <div className="text-[11px] font-mono text-[#68736F]">
                          {story.points} pts · {story.comments} comments · by {story.author}
                          {Number.isFinite(ts) ? ` · ${formatStoryAge(ts)}` : ''}
                        </div>
                      </div>
                      <a
                        href={story.hnUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#43504C] hover:text-[#24786A] whitespace-nowrap shrink-0"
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
          <div className="lg:col-span-4 rounded-2xl border border-[#DCE2DC] bg-white p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#172321]">Official YC Sources</h3>
              <p className="text-xs text-[#68736F] mt-0.5">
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
                  className="block rounded-xl border border-[#DCE2DC] hover:border-[#24786A] p-3 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#172321] group-hover:text-[#24786A]">
                      {res.label}
                    </span>
                    <ExternalLink className="w-3 h-3 text-[#68736F] shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#68736F] mt-0.5 leading-snug">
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
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#24786A]">
              <Workflow className="w-3.5 h-3.5" />
              Real Workspace Automations
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#172321]">
              Automate research, intake, and deal briefs
            </h2>
            <p className="text-sm text-[#43504C] max-w-2xl">
              Save recurring workflow rules inside Workspace, trigger real strategy execution memos, and turn Google Form responses straight into CRM deals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="h-9 px-4 rounded-lg bg-[#172321] hover:bg-[#233330] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              Open Automations
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenCheckout}
              className="h-9 px-4 rounded-lg border border-[#DCE2DC] bg-white hover:border-[#C6CFC7] text-xs font-semibold text-[#172321]"
            >
              Unlock 50 Rules
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {AUTOMATION_BLUEPRINTS.map((rule) => (
            <div
              key={rule.id}
              className="rounded-2xl border border-[#DCE2DC] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#C6CFC7] transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[#24786A] font-semibold">{rule.tierLabel}</span>
                  <span className="text-[#68736F]">Rule</span>
                </div>
                <h3 className="text-sm font-semibold text-[#172321] leading-snug">{rule.name}</h3>
                <p className="text-xs text-[#43504C] leading-relaxed">{rule.description}</p>
              </div>
              <div className="pt-3 border-t border-[#DCE2DC] space-y-1 text-[11px] font-mono text-[#68736F]">
                <div>
                  <strong className="text-[#172321]">Trigger:</strong> {rule.triggerLabel}
                </div>
                <div>
                  <strong className="text-[#172321]">Output:</strong> {rule.outputLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
