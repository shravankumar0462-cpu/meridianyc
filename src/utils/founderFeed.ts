import type { VentureIdea } from '../data/ventures';
import type { CommunityPost } from './community';
import type { FounderStory } from './founderStories';

export type FounderFeedKind = 'community' | 'idea' | 'story' | 'news';
export type FounderFeedTab =
  | 'for-you'
  | 'community'
  | 'future'
  | 'ideas'
  | 'stories'
  | 'news'
  | 'saved';

export type FounderFeedTopic =
  | 'all'
  | 'ai'
  | 'future-space'
  | 'robotics'
  | 'saas'
  | 'bio-science'
  | 'lessons';

export interface LiveFeedNewsStory {
  id: string;
  title: string;
  url: string;
  hnUrl: string;
  author: string;
  points: number;
  comments: number;
  createdAt: string;
  sourceTopic?: 'launches' | 'yc' | 'lessons';
}

export interface FounderReelItem {
  id: string;
  kind: FounderFeedKind;
  kicker: string;
  title: string;
  body: string;
  metaPrimary: string;
  metaSecondary: string;
  image: string;
  imageAlt: string;
  authorName: string;
  authorHandle?: string;
  authorInitials: string;
  likesCount?: number;
  trackNumber?: number;
  externalUrl?: string;
  discussionUrl?: string;
  topics: FounderFeedTopic[];
  tags: string[];
  isFutureFrontier?: boolean;
  communityPost?: CommunityPost;
  founderStory?: FounderStory;
  venture?: VentureIdea;
}

export const REEL_MEDIA_ASSETS = {
  studio: '/src/assets/images/founder_reels_studio_bg_1798392724145.jpg',
  loft: '/src/assets/images/pulse_founder_loft_1798394144580.jpg',
  futureRobotics: '/src/assets/images/pulse_future_robotics_1798394146418.jpg',
  biotechLab: '/src/assets/images/pulse_biotech_lab_1798394146969.jpg',
  horizon: '/src/assets/images/meridian_horizon_bg_1798394147987.jpg',
  summit: '/src/assets/images/founder_reels_summit_bg_1798392724627.jpg',
  campus: '/src/assets/images/hero_yc_campus_1798292532558.jpg',
  office: '/src/assets/images/yc_founders_office_1798292532308.jpg',
  demoday: '/src/assets/images/yc_demo_day_hall_1798292533079.jpg',
  hardware: '/src/assets/images/yc_hardware_bench_1798292534664.jpg',
  servers: '/src/assets/images/yc_server_aisle_1798292535229.jpg',
  robotics: '/src/assets/images/division_robotics_fab_1798173556573.jpg',
  wafer: '/src/assets/images/division_semiconductor_wafer_1798173557631.jpg',
  ocean: '/src/assets/images/division_floating_dc_1798173557377.jpg',
  orbital: '/src/assets/images/hero_meridian_orbital_1798173556587.jpg',
} as const;

export const FOUNDER_FEED_TABS: Array<{ id: FounderFeedTab; label: string }> = [
  { id: 'for-you', label: 'For You' },
  { id: 'future', label: 'Future' },
  { id: 'ideas', label: 'Startups' },
  { id: 'stories', label: 'Case Studies' },
  { id: 'news', label: 'Live News' },
  { id: 'community', label: 'Community' },
  { id: 'saved', label: 'Saved' },
];

export const FOUNDER_FEED_TOPICS: Array<{ id: FounderFeedTopic; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'ai', label: '#AI' },
  { id: 'future-space', label: '#Space&Future' },
  { id: 'robotics', label: '#Robotics' },
  { id: 'saas', label: '#SaaS&Money' },
  { id: 'bio-science', label: '#Bio&Science' },
  { id: 'lessons', label: '#Wins&Fails' },
];

const CATEGORY_LABEL: Record<CommunityPost['category'], string> = {
  win: 'Founder Win',
  feedback: 'Feedback Ask',
  teammate: 'Co-Builder',
  launch: 'Live Launch',
};

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function classifyTopicsFromText(text: string, fallback: FounderFeedTopic[] = []): FounderFeedTopic[] {
  const lower = text.toLowerCase();
  const out = new Set<FounderFeedTopic>(fallback);
  if (/\b(ai|agent|llm|model|inference|copilot|automation)\b/.test(lower)) out.add('ai');
  if (/\b(space|orbit|launch|nuclear|fusion|energy|quantum|climate|city|spatial|ocean)\b/.test(lower)) {
    out.add('future-space');
  }
  if (/\b(robot|hardware|chip|semiconductor|wafer|drone|cnc|manufactur|actuator|factory)\b/.test(lower)) {
    out.add('robotics');
  }
  if (/\b(saas|fintech|revenue|bank|payment|capital|hedge|pricing|credit|b2b|startup)\b/.test(lower)) {
    out.add('saas');
  }
  if (/\b(bio|health|drug|medicine|longevity|wet-lab|agricultur|clinical|science|cell)\b/.test(lower)) {
    out.add('bio-science');
  }
  if (/\b(postmortem|post-mortem|fail|shutdown|bankrupt|lesson|mistake)\b/.test(lower)) {
    out.add('lessons');
  }
  return Array.from(out);
}

function pickVentureMedia(v: VentureIdea): { img: string; alt: string } {
  const lower = `${v.title} ${v.summary}`.toLowerCase();
  if (/\b(robot|actuator|factory|manufactur|cnc|drone)\b/.test(lower)) {
    return {
      img: REEL_MEDIA_ASSETS.futureRobotics,
      alt: 'American robotics engineering bench at blue hour overlooking the skyline',
    };
  }
  if (/\b(bio|health|medicine|clinical|drug|science|lab|agricultur)\b/.test(lower)) {
    return {
      img: REEL_MEDIA_ASSETS.biotechLab,
      alt: 'Sunlit precision biotech and materials science research laboratory',
    };
  }
  if (/\b(space|orbit|rocket|launch|lunar|satellite)\b/.test(lower)) {
    return {
      img: REEL_MEDIA_ASSETS.orbital,
      alt: 'Orbital manufacturing spacecraft above Earth twilight limb',
    };
  }
  if (/\b(chip|semiconductor|wafer|silicon|quantum)\b/.test(lower)) {
    return {
      img: REEL_MEDIA_ASSETS.wafer,
      alt: 'Macro view of precision silicon wafer pattern under directional light',
    };
  }
  if (/\b(ocean|floating|power|cooling|grid|nuclear)\b/.test(lower)) {
    return {
      img: REEL_MEDIA_ASSETS.ocean,
      alt: 'Offshore high-density compute facility at calm dusk',
    };
  }
  const byDivision: Record<string, { img: string; alt: string }> = {
    'ai-infra': {
      img: REEL_MEDIA_ASSETS.loft,
      alt: 'Startup founder building beside a golden-hour window overlooking the Bay Bridge',
    },
    'space-hardware': {
      img: REEL_MEDIA_ASSETS.futureRobotics,
      alt: 'Robotics arm on a clean engineering workbench at twilight',
    },
    'defense-civic': {
      img: REEL_MEDIA_ASSETS.servers,
      alt: 'High-density server rack corridor inside modern infrastructure facility',
    },
    'finance-saas': {
      img: REEL_MEDIA_ASSETS.summit,
      alt: 'Glass and steel startup headquarters atrium overlooking misty skyline',
    },
    'science-bio': {
      img: REEL_MEDIA_ASSETS.biotechLab,
      alt: 'Sunlit modern biotech lab with microscope and amber glass flasks',
    },
    'consumer-edu': {
      img: REEL_MEDIA_ASSETS.office,
      alt: 'Founders collaborating around a wooden table in a brick loft office',
    },
  };
  return (
    byDivision[v.divisionId] ?? {
      img: REEL_MEDIA_ASSETS.studio,
      alt: 'San Francisco founder loft studio overlooking skyline at golden hour',
    }
  );
}

function pickCommunityBackdrop(index: number): { img: string; alt: string } {
  const pool = [
    { img: REEL_MEDIA_ASSETS.loft, alt: 'Founder working beside golden-hour Bay Bridge skyline' },
    { img: REEL_MEDIA_ASSETS.studio, alt: 'Sunlit founder loft studio with blueprints and city skyline' },
    { img: REEL_MEDIA_ASSETS.summit, alt: 'Modern glass startup headquarters atrium at twilight' },
    { img: REEL_MEDIA_ASSETS.campus, alt: 'Founders gathered outside brick startup campus buildings' },
    { img: REEL_MEDIA_ASSETS.demoday, alt: 'Bright timber auditorium during startup Demo Day' },
  ];
  return pool[index % pool.length];
}

function pickStoryBackdrop(index: number, outcome: FounderStory['outcome']): { img: string; alt: string } {
  if (outcome === 'failure') {
    const failPool = [
      { img: REEL_MEDIA_ASSETS.summit, alt: 'Quiet twilight startup headquarters atrium' },
      { img: REEL_MEDIA_ASSETS.hardware, alt: 'Hardware workbench testing actuators and boards' },
      { img: REEL_MEDIA_ASSETS.servers, alt: 'Minimal charcoal infrastructure corridor' },
      { img: REEL_MEDIA_ASSETS.ocean, alt: 'Offshore facility at calm dusk' },
    ];
    return failPool[index % failPool.length];
  }
  const winPool = [
    { img: REEL_MEDIA_ASSETS.demoday, alt: 'Startup founder auditorium during pitch day' },
    { img: REEL_MEDIA_ASSETS.campus, alt: 'Startup campus courtyard at golden hour' },
    { img: REEL_MEDIA_ASSETS.office, alt: 'Founding team collaborating at oak desk' },
    { img: REEL_MEDIA_ASSETS.futureRobotics, alt: 'Robotics engineering workbench overlooking twilight skyline' },
  ];
  return winPool[index % winPool.length];
}

function pickNewsBackdrop(index: number, sourceTopic?: LiveFeedNewsStory['sourceTopic']): { img: string; alt: string } {
  if (sourceTopic === 'lessons') {
    return index % 2 === 0
      ? { img: REEL_MEDIA_ASSETS.summit, alt: 'Quiet twilight headquarters atrium' }
      : { img: REEL_MEDIA_ASSETS.hardware, alt: 'Hardware prototype workbench' };
  }
  const pool = [
    { img: REEL_MEDIA_ASSETS.biotechLab, alt: 'Modern sunlit biotech lab' },
    { img: REEL_MEDIA_ASSETS.servers, alt: 'Infrastructure server aisle' },
    { img: REEL_MEDIA_ASSETS.wafer, alt: 'Semiconductor silicon wafer macro view' },
    { img: REEL_MEDIA_ASSETS.futureRobotics, alt: 'Modern robotics engineering bench' },
    { img: REEL_MEDIA_ASSETS.loft, alt: 'Founder studio overlooking San Francisco skyline' },
  ];
  return pool[index % pool.length];
}

function topicToTagLabel(t: FounderFeedTopic): string {
  switch (t) {
    case 'ai':
      return '#AI';
    case 'future-space':
      return '#Future';
    case 'robotics':
      return '#Robotics';
    case 'saas':
      return '#SaaS';
    case 'bio-science':
      return '#Bio';
    case 'lessons':
      return '#Lesson';
    default:
      return '#Startups';
  }
}

export function tagLabelToTopic(tag: string): FounderFeedTopic | null {
  switch (tag) {
    case '#AI':
      return 'ai';
    case '#Future':
    case '#Space&Future':
      return 'future-space';
    case '#Robotics':
      return 'robotics';
    case '#SaaS':
    case '#SaaS&Money':
      return 'saas';
    case '#Bio':
    case '#Bio&Science':
      return 'bio-science';
    case '#Lesson':
    case '#PostMortem':
    case '#FounderWin':
    case '#Wins&Fails':
      return 'lessons';
    default:
      return null;
  }
}

export function buildFounderFeedItems(input: {
  communityPosts: CommunityPost[];
  ventures: VentureIdea[];
  stories: FounderStory[];
  newsStories: LiveFeedNewsStory[];
  maxIdeas?: number;
}): FounderReelItem[] {
  const communityItems: FounderReelItem[] = input.communityPosts.map((post, idx) => {
    const media = pickCommunityBackdrop(idx);
    const trackNum = post.trackCode ? Number(post.trackCode.replace('#', '')) : undefined;
    const topics = classifyTopicsFromText(`${post.title} ${post.body}`, ['saas']);
    return {
      id: `community:${post.id}`,
      kind: 'community',
      kicker: CATEGORY_LABEL[post.category] ?? 'Community Post',
      title: post.title,
      body: post.body,
      metaPrimary: post.tierLabel,
      metaSecondary: post.trackCode ? `Track ${post.trackCode}` : 'Live Community',
      image: media.img,
      imageAlt: media.alt,
      authorName: post.authorName,
      authorHandle: post.authorHandle,
      authorInitials: makeInitials(post.authorName),
      likesCount: post.likesCount,
      trackNumber: Number.isInteger(trackNum) && (trackNum ?? 0) > 0 ? trackNum : undefined,
      externalUrl: post.linkUrl,
      topics,
      tags: ['#Community', ...topics.slice(0, 2).map(topicToTagLabel)],
      communityPost: post,
    };
  });

  const sortedIdeas = [...input.ventures]
    .sort((a, b) => b.convictionScore - a.convictionScore || b.tamBillions - a.tamBillions)
    .slice(0, input.maxIdeas ?? input.ventures.length);

  const ideaItems: FounderReelItem[] = sortedIdeas.map((v) => {
    const media = pickVentureMedia(v);
    const fallbackTopics: FounderFeedTopic[] = [];
    if (v.divisionId === 'ai-infra') fallbackTopics.push('ai');
    if (v.divisionId === 'space-hardware') fallbackTopics.push('future-space', 'robotics');
    if (v.divisionId === 'science-bio') fallbackTopics.push('bio-science');
    if (v.divisionId === 'finance-saas') fallbackTopics.push('saas');
    if (v.divisionId === 'defense-civic') fallbackTopics.push('future-space');
    const topics = classifyTopicsFromText(`${v.title} ${v.summary} ${v.thesis}`, fallbackTopics);
    const isFutureFrontier =
      v.divisionId === 'space-hardware' ||
      v.divisionId === 'science-bio' ||
      topics.includes('future-space') ||
      topics.includes('robotics');
    const derivedTags = topics.slice(0, 3).map(topicToTagLabel);

    return {
      id: `idea:${v.number}`,
      kind: 'idea',
      kicker: isFutureFrontier
        ? `Future Frontier · #${String(v.number).padStart(2, '0')}`
        : `Startup Thesis · #${String(v.number).padStart(2, '0')}`,
      title: v.title,
      body: v.summary,
      metaPrimary: `$${v.tamBillions}B TAM`,
      metaSecondary: `${v.convictionScore}% conviction · ${v.status}`,
      image: media.img,
      imageAlt: media.alt,
      authorName: 'Meridian Library',
      authorHandle: v.division,
      authorInitials: 'ML',
      trackNumber: v.number,
      topics,
      tags: derivedTags.length > 0 ? derivedTags : ['#Startups'],
      isFutureFrontier,
      venture: v,
    };
  });

  const storyItems: FounderReelItem[] = input.stories.map((story, idx) => {
    const media = pickStoryBackdrop(idx, story.outcome);
    const topics = classifyTopicsFromText(`${story.company} ${story.headline} ${story.turningPoint}`, [
      'lessons',
    ]);
    return {
      id: `story:${story.id}`,
      kind: 'story',
      kicker: story.outcome === 'success' ? 'Verified Win' : 'Post-Mortem Lesson',
      title: `${story.company}: ${story.headline}`,
      body: story.turningPoint,
      metaPrimary: story.backingLabel,
      metaSecondary: `${story.yearSpan}${story.ycBatch ? ` · ${story.ycBatch}` : ''}`,
      image: media.img,
      imageAlt: media.alt,
      authorName: story.founders,
      authorHandle: story.outcome === 'success' ? 'Verified Success' : 'Failure Post-Mortem',
      authorInitials: makeInitials(story.company),
      trackNumber: story.relatedTrackNumber,
      externalUrl: story.sources[0]?.url,
      topics,
      tags: [
        story.outcome === 'success' ? '#FounderWin' : '#PostMortem',
        ...(story.ycBatch ? ['#YC'] : ['#History']),
      ],
      founderStory: story,
    };
  });

  const newsItems: FounderReelItem[] = input.newsStories.slice(0, 18).map((n, idx) => {
    const media = pickNewsBackdrop(idx, n.sourceTopic);
    const extra: FounderFeedTopic[] = n.sourceTopic === 'lessons' ? ['lessons'] : [];
    const topics = classifyTopicsFromText(n.title, extra);
    const kicker =
      n.sourceTopic === 'lessons'
        ? 'Live Post-Mortem Thread'
        : n.sourceTopic === 'yc'
        ? 'Live YC Ecosystem'
        : 'Live Launch HN';
    return {
      id: `news:${n.id}`,
      kind: 'news',
      kicker,
      title: n.title,
      body: `${n.points} points and ${n.comments} comments from founders and engineers discussing this live on Hacker News.`,
      metaPrimary: `${n.points} pts`,
      metaSecondary: `${n.comments} comments`,
      image: media.img,
      imageAlt: media.alt,
      authorName: n.author || 'HN Founder',
      authorHandle: 'news.ycombinator.com',
      authorInitials: makeInitials(n.author || 'HN'),
      externalUrl: n.url,
      discussionUrl: n.hnUrl,
      topics,
      tags: ['#LiveHN', ...topics.slice(0, 2).map(topicToTagLabel)],
    };
  });

  // Interleave real streams for dynamic TikTok-style founder variety
  const mixed: FounderReelItem[] = [];
  const maxLen = Math.max(
    communityItems.length,
    ideaItems.length,
    storyItems.length,
    newsItems.length
  );
  for (let i = 0; i < maxLen; i += 1) {
    if (i < communityItems.length) mixed.push(communityItems[i]);
    if (i < ideaItems.length) mixed.push(ideaItems[i]);
    if (i < storyItems.length) mixed.push(storyItems[i]);
    if (i < newsItems.length) mixed.push(newsItems[i]);
  }
  return mixed;
}

export function filterFounderFeedItems(
  items: FounderReelItem[],
  tab: FounderFeedTab,
  savedIds: readonly string[],
  topic: FounderFeedTopic = 'all'
): FounderReelItem[] {
  let result = items;
  if (tab === 'saved') {
    const set = new Set(savedIds);
    result = result.filter((item) => set.has(item.id));
  } else if (tab === 'future') {
    result = result.filter(
      (item) =>
        Boolean(item.isFutureFrontier) ||
        item.topics.includes('future-space') ||
        item.topics.includes('robotics') ||
        item.topics.includes('bio-science')
    );
  } else if (tab !== 'for-you') {
    const map: Record<Exclude<FounderFeedTab, 'for-you' | 'saved' | 'future'>, FounderFeedKind> = {
      community: 'community',
      ideas: 'idea',
      stories: 'story',
      news: 'news',
    };
    result = result.filter((item) => item.kind === map[tab]);
  }

  if (topic !== 'all') {
    result = result.filter((item) => item.topics.includes(topic));
  }
  return result;
}

export function searchFounderFeedItems(
  items: FounderReelItem[],
  query: string
): FounderReelItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.body.toLowerCase().includes(q) ||
      item.kicker.toLowerCase().includes(q) ||
      item.authorName.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q)) ||
      (item.metaPrimary && item.metaPrimary.toLowerCase().includes(q))
  );
}

export function getUpNextReels(
  items: FounderReelItem[],
  activeIdx: number,
  count = 3
): Array<{ item: FounderReelItem; index: number }> {
  if (items.length <= 1) return [];
  const out: Array<{ item: FounderReelItem; index: number }> = [];
  for (let step = 1; step <= Math.min(count, items.length - 1); step += 1) {
    const idx = (activeIdx + step) % items.length;
    out.push({ item: items[idx], index: idx });
  }
  return out;
}

export function exportReelNotesMarkdown(
  items: FounderReelItem[],
  notesById: Record<string, string>
): string {
  const lines: string[] = [
    '# Meridian Founder Pulse — Saved Notes',
    '',
  ];
  const byId = new Map(items.map((item) => [item.id, item]));
  for (const [id, rawNote] of Object.entries(notesById)) {
    const note = rawNote.trim();
    if (!note) continue;
    const item = byId.get(id);
    if (item) {
      lines.push(`## ${item.title}`);
      lines.push(`*${item.kicker} · ${item.metaPrimary}*`);
    } else {
      lines.push(`## Reel (${id})`);
    }
    lines.push('');
    lines.push(note);
    lines.push('');
  }
  return lines.join('\n').trim() + '\n';
}

export function buildReelShareText(item: FounderReelItem): string {
  return `${item.title} — ${item.metaPrimary} (${item.kicker}) on Meridian Pulse`;
}

export function buildReelSpeechText(item: FounderReelItem): string {
  return `${item.kicker}. ${item.title}. ${item.body}`;
}

export interface HomepagePulsePreviewCard {
  id: string;
  label: string;
  title: string;
  stat: string;
  image: string;
  alt: string;
  targetTab: FounderFeedTab;
}

export function buildHomepagePulsePreview(
  ventures: VentureIdea[],
  stories: FounderStory[]
): HomepagePulsePreviewCard[] {
  const spaceOrFuture =
    ventures.find((v) => v.number === 1) ?? ventures[0];
  const aiAgent =
    ventures.find((v) => v.number === 54) ?? ventures.find((v) => v.divisionId === 'ai-infra') ?? ventures[1];
  const winStory = stories.find((s) => s.outcome === 'success');
  const failStory = stories.find((s) => s.outcome === 'failure');

  const cards: HomepagePulsePreviewCard[] = [];
  if (spaceOrFuture) {
    cards.push({
      id: `preview-future-${spaceOrFuture.number}`,
      label: 'Future Tech',
      title: spaceOrFuture.title,
      stat: `$${spaceOrFuture.tamBillions}B TAM`,
      image: REEL_MEDIA_ASSETS.orbital,
      alt: 'Orbital manufacturing spacecraft above Earth twilight limb',
      targetTab: 'future',
    });
  }
  if (aiAgent) {
    cards.push({
      id: `preview-ai-${aiAgent.number}`,
      label: 'Startup Thesis',
      title: aiAgent.title,
      stat: `${aiAgent.convictionScore}% conviction`,
      image: REEL_MEDIA_ASSETS.loft,
      alt: 'Founder working beside golden-hour Bay Bridge skyline window',
      targetTab: 'ideas',
    });
  }
  if (winStory) {
    cards.push({
      id: `preview-win-${winStory.id}`,
      label: 'Verified Win',
      title: `${winStory.company}: Early Playbook`,
      stat: winStory.ycBatch ?? winStory.backingLabel,
      image: REEL_MEDIA_ASSETS.futureRobotics,
      alt: 'Robotics engineering workshop overlooking twilight skyline',
      targetTab: 'stories',
    });
  }
  if (failStory) {
    cards.push({
      id: `preview-fail-${failStory.id}`,
      label: 'Post-Mortem',
      title: `${failStory.company}: What Broke`,
      stat: failStory.yearSpan,
      image: REEL_MEDIA_ASSETS.biotechLab,
      alt: 'Sunlit modern science and hardware research lab',
      targetTab: 'stories',
    });
  }
  return cards;
}
