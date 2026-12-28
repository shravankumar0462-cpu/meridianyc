import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFounderFeedItems,
  buildHomepagePulsePreview,
  buildReelShareText,
  buildReelSpeechText,
  exportReelNotesMarkdown,
  filterFounderFeedItems,
  getUpNextReels,
  searchFounderFeedItems,
} from './founderFeed';
import { ALL_VENTURES } from '../data/ventures';
import { FOUNDER_STORIES } from './founderStories';
import type { CommunityPost } from './community';

const SAMPLE_POST: CommunityPost = {
  id: 'post_1',
  authorId: 'u_1',
  authorName: 'Maya Chen',
  authorHandle: '@mayachen',
  tierLabel: 'Starter',
  category: 'launch',
  title: 'Shipped our autonomous freight pilot',
  body: 'Closed two paid logistics pilots in 11 days from direct founder outreach.',
  trackCode: '#70',
  linkUrl: 'https://example.com',
  likesCount: 4,
  createdAtMs: 1700000000000,
};

test('buildFounderFeedItems interleaves real community, ideas, stories, and live news', () => {
  const items = buildFounderFeedItems({
    communityPosts: [SAMPLE_POST],
    ventures: ALL_VENTURES.slice(0, 6),
    stories: FOUNDER_STORIES.slice(0, 3),
    newsStories: [
      {
        id: 'hn1',
        title: 'Launch HN: Fast local evals for agents',
        url: 'https://news.ycombinator.com/item?id=1',
        hnUrl: 'https://news.ycombinator.com/item?id=1',
        author: 'alice',
        points: 120,
        comments: 42,
        createdAt: '2026-12-27T00:00:00.000Z',
        sourceTopic: 'launches',
      },
    ],
  });

  assert.equal(items[0].kind, 'community');
  assert.equal(items[1].kind, 'idea');
  assert.equal(items[2].kind, 'story');
  assert.equal(items[3].kind, 'news');
  assert.ok(items.every((item) => item.authorInitials.length >= 1));
  assert.ok(items.every((item) => item.tags.length >= 1));
});

test('filterFounderFeedItems filters tabs, Future frontier, topic hashtags, and saved bookmarks', () => {
  const items = buildFounderFeedItems({
    communityPosts: [SAMPLE_POST],
    ventures: ALL_VENTURES,
    stories: FOUNDER_STORIES,
    newsStories: [],
  });

  assert.equal(filterFounderFeedItems(items, 'community', []).length, 1);
  assert.equal(filterFounderFeedItems(items, 'stories', []).length, FOUNDER_STORIES.length);
  assert.equal(filterFounderFeedItems(items, 'ideas', []).length, ALL_VENTURES.length);
  assert.ok(filterFounderFeedItems(items, 'future', []).length >= 5);
  assert.ok(filterFounderFeedItems(items, 'for-you', [], 'ai').length >= 3);
  assert.equal(filterFounderFeedItems(items, 'saved', [items[0].id]).length, 1);
});

test('buildReelShareText, buildReelSpeechText, and buildHomepagePulsePreview format cleanly', () => {
  const items = buildFounderFeedItems({
    communityPosts: [SAMPLE_POST],
    ventures: ALL_VENTURES,
    stories: FOUNDER_STORIES,
    newsStories: [],
  });
  const text = buildReelShareText(items[0]);
  assert.ok(text.includes(SAMPLE_POST.title));
  assert.ok(text.includes('Meridian Pulse'));

  const speech = buildReelSpeechText(items[0]);
  assert.ok(speech.includes(SAMPLE_POST.body));

  const preview = buildHomepagePulsePreview(ALL_VENTURES, FOUNDER_STORIES);
  assert.equal(preview.length, 4);
  assert.ok(preview.every((c) => c.image.startsWith('/src/assets/images/')));
});

test('searchFounderFeedItems, getUpNextReels, and exportReelNotesMarkdown work accurately', () => {
  const items = buildFounderFeedItems({
    communityPosts: [SAMPLE_POST],
    ventures: ALL_VENTURES,
    stories: FOUNDER_STORIES,
    newsStories: [],
  });

  const freightMatches = searchFounderFeedItems(items, 'freight');
  assert.ok(freightMatches.length >= 1);
  assert.equal(searchFounderFeedItems(items, '   ').length, items.length);

  const upNext = getUpNextReels(items, items.length - 1, 3);
  assert.equal(upNext.length, 3);
  assert.equal(upNext[0].index, 0);
  assert.equal(upNext[1].index, 1);
  assert.equal(upNext[2].index, 2);

  const md = exportReelNotesMarkdown(items, {
    [items[0].id]: 'Reach out to 3 freight brokers next Monday.',
    empty_note: '   ',
  });
  assert.ok(md.includes(items[0].title));
  assert.ok(md.includes('Reach out to 3 freight brokers next Monday.'));
  assert.ok(!md.includes('empty_note'));
});
