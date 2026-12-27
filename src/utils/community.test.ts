import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArenaRankShareText,
  buildLinkedInShareHref,
  buildStreakShareText,
  buildXShareHref,
  computeStreakUpdate,
  getDailyStreakBonus,
  getStreakBadgeLabel,
  getTodayDayKey,
  getYesterdayDayKey,
  validateCommunityPostInput,
} from './community.ts';

test('computeStreakUpdate starts at day 1 with +50 FC when no prior check-in', () => {
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const res = computeStreakUpdate({ streakDays: 0, longestStreak: 0, lastCheckInDay: null }, now);
  assert.equal(res.alreadyCheckedIn, false);
  assert.equal(res.nextStreakDays, 1);
  assert.equal(res.nextLongestStreak, 1);
  assert.equal(res.bonusCredits, 50);
  assert.equal(res.lastCheckInDay, getTodayDayKey(now));
});

test('computeStreakUpdate is idempotent when already checked in today', () => {
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const today = getTodayDayKey(now);
  const res = computeStreakUpdate({ streakDays: 4, longestStreak: 6, lastCheckInDay: today }, now);
  assert.equal(res.alreadyCheckedIn, true);
  assert.equal(res.nextStreakDays, 4);
  assert.equal(res.nextLongestStreak, 6);
  assert.equal(res.bonusCredits, 0);
});

test('computeStreakUpdate increments consecutive day and escalates bonus credits', () => {
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const yesterday = getYesterdayDayKey(now);

  const day3 = computeStreakUpdate({ streakDays: 2, longestStreak: 2, lastCheckInDay: yesterday }, now);
  assert.equal(day3.nextStreakDays, 3);
  assert.equal(day3.nextLongestStreak, 3);
  assert.equal(day3.bonusCredits, 100);
  assert.equal(day3.streakBadge, 'Consistent');

  const day7 = computeStreakUpdate({ streakDays: 6, longestStreak: 6, lastCheckInDay: yesterday }, now);
  assert.equal(day7.nextStreakDays, 7);
  assert.equal(day7.bonusCredits, 200);
  assert.equal(day7.streakBadge, '7-Day Momentum');
});

test('computeStreakUpdate resets current streak after a missed day while keeping longestStreak', () => {
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const res = computeStreakUpdate({ streakDays: 9, longestStreak: 12, lastCheckInDay: '2026-12-20' }, now);
  assert.equal(res.nextStreakDays, 1);
  assert.equal(res.nextLongestStreak, 12);
  assert.equal(res.bonusCredits, 50);
  assert.equal(getDailyStreakBonus(14), 200);
  assert.equal(getStreakBadgeLabel(30), 'Unstoppable');
});

test('validateCommunityPostInput enforces length limits and safe https URLs', () => {
  assert.equal(
    validateCommunityPostInput({
      title: 'Hi',
      body: 'Short body text here',
      category: 'win',
    }).ok,
    false
  );
  assert.equal(
    validateCommunityPostInput({
      title: 'Booked first paid pilot',
      body: 'Sent our Google Form intake to 12 robotics ops leads and signed 2 pilots.',
      category: 'win',
      linkUrl: 'javascript:alert(1)',
    }).ok,
    false
  );
  assert.equal(
    validateCommunityPostInput({
      title: 'Booked first paid pilot',
      body: 'Sent our Google Form intake to 12 robotics ops leads and signed 2 pilots.',
      category: 'win',
      linkUrl: 'https://example.com/pilot',
    }).ok,
    true
  );
});

test('share helpers generate clean encoded links and copy', () => {
  const text = buildArenaRankShareText({
    rank: 2,
    portfolioValueFc: 1450,
    stealsWon: 3,
    streakDays: 7,
    handle: '@builder',
  });
  assert.match(text, /Ranked #2/);
  assert.match(text, /1,450 FC/);
  assert.match(text, /7-day streak/);

  assert.match(buildStreakShareText(5, '@builder'), /5-day builder streak/);
  assert.match(buildXShareHref('Hello', 'https://meridian.example'), /^https:\/\/twitter\.com\/intent\/tweet\?/);
  assert.match(buildLinkedInShareHref('https://meridian.example'), /^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?/);
});
