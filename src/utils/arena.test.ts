import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextMinBid,
  computeStealPrice,
  validateBidAction,
  computeWeeklyDropCountdown,
  computeLeaderboard,
  OPENING_BID_FC,
  SHIELD_COST_FC,
  type ArenaCompetitor,
} from './arena.ts';

test('computeNextMinBid returns opening bid for unclaimed lots and +50 FC or +10% otherwise', () => {
  assert.equal(computeNextMinBid(0), OPENING_BID_FC);
  assert.equal(computeNextMinBid(200), 250);
  assert.equal(computeNextMinBid(1000), 1100);
  assert.equal(computeNextMinBid(1450), 1600);
});

test('computeStealPrice applies 35% steal premium rounded to nearest 10', () => {
  assert.equal(computeStealPrice(1000), 1350);
  assert.equal(computeStealPrice(400), 540);
});

test('validateBidAction blocks bids below minimum and insufficient credits', () => {
  const lot = { currentBid: 400, shieldUntilMs: null, isUserHolder: false };
  const tooLow = validateBidAction({ action: 'bid', lot, creditsAvailable: 1000, customAmount: 420 });
  assert.equal(tooLow.ok, false);

  const broke = validateBidAction({ action: 'bid', lot, creditsAvailable: 200 });
  assert.equal(broke.ok, false);

  const valid = validateBidAction({ action: 'bid', lot, creditsAvailable: 1000 });
  assert.equal(valid.ok, true);
  assert.equal(valid.cost, 450);

  const unclaimed = { currentBid: 0, shieldUntilMs: null, isUserHolder: false };
  const claim = validateBidAction({ action: 'bid', lot: unclaimed, creditsAvailable: 500 });
  assert.equal(claim.ok, true);
  assert.equal(claim.cost, OPENING_BID_FC);
});

test('validateBidAction blocks steals on unclaimed, shielded, or owned tracks', () => {
  const now = 1_700_000_000_000;
  const unclaimed = { currentBid: 0, shieldUntilMs: null, isUserHolder: false };
  assert.equal(validateBidAction({ action: 'steal', lot: unclaimed, creditsAvailable: 5000, nowMs: now }).ok, false);

  const shielded = { currentBid: 400, shieldUntilMs: now + 60_000, isUserHolder: false };
  assert.equal(validateBidAction({ action: 'steal', lot: shielded, creditsAvailable: 5000, nowMs: now }).ok, false);

  const owned = { currentBid: 400, shieldUntilMs: null, isUserHolder: true };
  assert.equal(validateBidAction({ action: 'steal', lot: owned, creditsAvailable: 5000, nowMs: now }).ok, false);

  const open = { currentBid: 400, shieldUntilMs: null, isUserHolder: false };
  const res = validateBidAction({ action: 'steal', lot: open, creditsAvailable: 5000, nowMs: now });
  assert.equal(res.ok, true);
  assert.equal(res.cost, 540);
});

test('validateBidAction handles shields properly', () => {
  const now = 1_700_000_000_000;
  const notOwned = { currentBid: 400, shieldUntilMs: null, isUserHolder: false };
  assert.equal(validateBidAction({ action: 'shield', lot: notOwned, creditsAvailable: 1000, nowMs: now }).ok, false);

  const owned = { currentBid: 400, shieldUntilMs: null, isUserHolder: true };
  const okRes = validateBidAction({ action: 'shield', lot: owned, creditsAvailable: SHIELD_COST_FC, nowMs: now });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.cost, SHIELD_COST_FC);
});

test('computeWeeklyDropCountdown returns valid non-negative fields', () => {
  const sat = Date.parse('2026-12-26T12:00:00Z');
  const cd = computeWeeklyDropCountdown(sat);
  assert.equal(cd.days, 1);
  assert.equal(cd.hours, 21);
  assert.equal(cd.minutes, 0);
  assert.equal(cd.seconds, 0);
});

test('computeLeaderboard deduplicates currentUser by uid and sorts cleanly', () => {
  const rivals: ArenaCompetitor[] = [
    {
      id: 'uid-me',
      name: 'Alex',
      handle: '@alex',
      studio: 'Old Snapshot',
      tracksHeld: 1,
      portfolioValue: 100,
      stealsWon: 0,
      ideasSubmitted: 0,
      weeklyPoints: 100,
      tierLabel: 'Starter',
    },
    {
      id: 'uid-other',
      name: 'Jordan',
      handle: '@jordan',
      studio: 'Studio B',
      tracksHeld: 2,
      portfolioValue: 1800,
      stealsWon: 7,
      ideasSubmitted: 5,
      weeklyPoints: 950,
      tierLabel: 'Growth',
    },
  ];
  const me = {
    id: 'uid-me',
    name: 'Alex',
    handle: '@alex',
    studio: 'Live Workspace',
    tracksHeld: 3,
    portfolioValue: 4000,
    stealsWon: 1,
    ideasSubmitted: 1,
    weeklyPoints: 600,
    tierLabel: 'Starter' as const,
  };

  const byPortfolio = computeLeaderboard(rivals, me, 'portfolio');
  assert.equal(byPortfolio.length, 2);
  assert.equal(byPortfolio[0].isCurrentUser, true);
  assert.equal(byPortfolio[0].studio, 'Live Workspace');
  assert.equal(byPortfolio[0].rank, 1);

  const bySteals = computeLeaderboard(rivals, me, 'steals');
  assert.equal(bySteals[0].id, 'uid-other');

  const byContrib = computeLeaderboard(rivals, me, 'contributors');
  assert.equal(byContrib[0].id, 'uid-other');
});

test('computeLeaderboard returns empty array when no rivals and no current user exist', () => {
  assert.deepEqual(computeLeaderboard([], null, 'portfolio'), []);
});
