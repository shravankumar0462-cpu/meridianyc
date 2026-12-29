import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
  deleteDoc,
  updateDoc,
  where,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ArenaActivityItem,
  ArenaCompetitor,
  ArenaTrackLot,
  SubmittedCommunityIdea,
} from '../utils/arena';
import type { CommunityCategory, CommunityPost } from '../utils/community';

export interface LiveArenaLotDoc {
  ventureNumber: number;
  title: string;
  division: string;
  currentBid: number;
  holderId: string;
  holderName: string;
  holderHandle: string;
  shieldUntilMs: number;
  bidsCount: number;
  stealsCount: number;
  updatedAtMs: number;
}

export interface LiveCommunityIdeaDoc extends SubmittedCommunityIdea {
  authorId: string;
  upvotesCount: number;
  aiScore?: number;
  aiVerdict?: string;
}

export function subscribeArenaLots(
  onData: (lotsByNumber: Record<number, LiveArenaLotDoc>) => void,
  onError?: (err: unknown) => void
) {
  const path = 'arenaLots';
  const q = query(collection(db, path), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<number, LiveArenaLotDoc> = {};
      for (const d of snap.docs) {
        const data = d.data();
        const num = Number(data.ventureNumber);
        if (!Number.isInteger(num) || num < 1) continue;
        const ts = data.updatedAt;
        map[num] = {
          ventureNumber: num,
          title: String(data.title ?? ''),
          division: String(data.division ?? ''),
          currentBid: Math.max(0, Number(data.currentBid ?? 0)),
          holderId: String(data.holderId ?? ''),
          holderName: String(data.holderName ?? ''),
          holderHandle: String(data.holderHandle ?? ''),
          shieldUntilMs: Math.max(0, Number(data.shieldUntilMs ?? 0)),
          bidsCount: Math.max(0, Number(data.bidsCount ?? 0)),
          stealsCount: Math.max(0, Number(data.stealsCount ?? 0)),
          updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      }
      onData(map);
    },
    (err) => {
      console.warn('Arena lots subscription error:', err.message);
      onError?.(err);
    }
  );
}

export function subscribeArenaProfiles(
  onData: (profiles: ArenaCompetitor[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'arenaProfiles';
  const q = query(collection(db, path), orderBy('weeklyPoints', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: ArenaCompetitor[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.displayName ?? 'Founder'),
          handle: String(data.handle ?? '@founder'),
          studio: String(data.studio ?? 'Independent Studio'),
          tracksHeld: Math.max(0, Number(data.tracksHeld ?? 0)),
          portfolioValue: Math.max(0, Number(data.portfolioValue ?? 0)),
          stealsWon: Math.max(0, Number(data.stealsWon ?? 0)),
          ideasSubmitted: Math.max(0, Number(data.ideasSubmitted ?? 0)),
          weeklyPoints: Math.max(0, Number(data.weeklyPoints ?? 0)),
          streakDays: Math.max(0, Number(data.streakDays ?? 0)),
          longestStreak: Math.max(0, Number(data.longestStreak ?? 0)),
          lastCheckInDay: typeof data.lastCheckInDay === 'string' ? data.lastCheckInDay : undefined,
          tierLabel: (data.tierLabel as ArenaCompetitor['tierLabel']) || 'Free Preview',
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Arena profiles subscription error:', err.message);
      onError?.(err);
    }
  );
}

export function subscribeArenaActivity(
  onData: (items: ArenaActivityItem[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'arenaActivity';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const items: ArenaActivityItem[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        return {
          id: d.id,
          actor: String(data.actorName ?? 'Founder'),
          actorId: String(data.actorId ?? ''),
          verb: (data.verb as ArenaActivityItem['verb']) || 'bid on',
          target: String(data.target ?? ''),
          amountFc: typeof data.amountFc === 'number' ? data.amountFc : undefined,
          timestampMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('Arena activity subscription error:', err.message);
      onError?.(err);
    }
  );
}

export function subscribeCommunityIdeas(
  onData: (ideas: LiveCommunityIdeaDoc[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'communityIdeas';
  const q = query(collection(db, path), orderBy('upvotesCount', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list: LiveCommunityIdeaDoc[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Founder'),
          title: String(data.title ?? ''),
          division: String(data.division ?? ''),
          summary: String(data.summary ?? ''),
          tamLabel: typeof data.tamLabel === 'string' ? data.tamLabel : undefined,
          baseUpvotes: Math.max(0, Number(data.upvotesCount ?? 0)),
          upvotesCount: Math.max(0, Number(data.upvotesCount ?? 0)),
          aiScore: typeof data.aiScore === 'number' ? data.aiScore : undefined,
          aiVerdict: typeof data.aiVerdict === 'string' ? data.aiVerdict : undefined,
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Community ideas subscription error:', err.message);
      onError?.(err);
    }
  );
}

export function subscribeArenaVoteCounts(
  onData: (counts: Record<string, number>) => void,
  onError?: (err: unknown) => void
) {
  const path = 'arenaVoteCounts';
  const q = query(collection(db, path), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const counts: Record<string, number> = {};
      for (const d of snap.docs) {
        const data = d.data();
        counts[d.id] = Math.max(0, Number(data.count ?? 0));
      }
      onData(counts);
    },
    (err) => {
      console.warn('Arena vote counts subscription error:', err.message);
      onError?.(err);
    }
  );
}

export async function fetchUserVotedItems(
  uid: string,
  itemIds: string[],
  ideaIds: string[]
): Promise<{ votedArenaIds: string[]; votedIdeaIds: string[] }> {
  const votedArenaIds: string[] = [];
  const votedIdeaIds: string[] = [];
  await Promise.all([
    ...itemIds.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'arenaVotes', id, 'voters', uid));
        if (snap.exists()) votedArenaIds.push(id);
      } catch {
        // Ignore single read failures
      }
    }),
    ...ideaIds.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'communityIdeas', id, 'votes', uid));
        if (snap.exists()) votedIdeaIds.push(id);
      } catch {
        // Ignore single read failures
      }
    }),
  ]);
  return { votedArenaIds, votedIdeaIds };
}

export async function fetchUserDropAlerts(uid: string): Promise<Record<string, string>> {
  const path = `users/${uid}/dropAlerts`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const map: Record<string, string> = {};
    for (const d of snap.docs) {
      const data = d.data();
      map[d.id] = String(data.email ?? '');
    }
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserDropAlert(uid: string, dropId: string, email: string) {
  const path = `users/${uid}/dropAlerts/${dropId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'dropAlerts', dropId), {
      ownerId: uid,
      dropId,
      email: email.trim().slice(0, 254),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeUserDropAlert(uid: string, dropId: string) {
  const path = `users/${uid}/dropAlerts/${dropId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dropAlerts', dropId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncArenaProfile(
  uid: string,
  profile: {
    displayName: string;
    handle: string;
    studio: string;
    tierLabel: ArenaCompetitor['tierLabel'];
    credits: number;
    tracksHeld: number;
    portfolioValue: number;
    stealsWon: number;
    ideasSubmitted: number;
    weeklyPoints: number;
    streakDays?: number;
    longestStreak?: number;
    lastCheckInDay?: string;
  }
) {
  const path = `arenaProfiles/${uid}`;
  const ref = doc(db, 'arenaProfiles', uid);
  try {
    await setDoc(ref, {
      uid,
      displayName: (profile.displayName || 'Founder').trim().slice(0, 80),
      handle: (profile.handle || '@founder').trim().slice(0, 50),
      studio: (profile.studio || 'Meridian Studio').trim().slice(0, 80),
      tierLabel: profile.tierLabel,
      credits: Math.max(0, Math.min(25000, Math.round(profile.credits))),
      tracksHeld: Math.max(0, Math.min(100, Math.round(profile.tracksHeld))),
      portfolioValue: Math.max(0, Math.min(500000, Math.round(profile.portfolioValue))),
      stealsWon: Math.max(0, Math.min(10000, Math.round(profile.stealsWon))),
      ideasSubmitted: Math.max(0, Math.min(1000, Math.round(profile.ideasSubmitted))),
      weeklyPoints: Math.max(0, Math.min(500000, Math.round(profile.weeklyPoints))),
      ...(profile.streakDays !== undefined
        ? { streakDays: Math.max(0, Math.min(3650, Math.round(profile.streakDays))) }
        : {}),
      ...(profile.longestStreak !== undefined
        ? { longestStreak: Math.max(0, Math.min(3650, Math.round(profile.longestStreak))) }
        : {}),
      ...(profile.lastCheckInDay
        ? { lastCheckInDay: profile.lastCheckInDay.slice(0, 10) }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Arena profile sync failed:', err instanceof Error ? err.message : err);
    throw err;
  }
}

export async function fetchMyArenaProfile(uid: string): Promise<{
  credits: number;
  stealsWon: number;
  streakDays: number;
  longestStreak: number;
  lastCheckInDay: string | null;
} | null> {
  try {
    const snap = await getDoc(doc(db, 'arenaProfiles', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      credits: Math.max(0, Math.min(25000, Number(data.credits ?? 500))),
      stealsWon: Math.max(0, Number(data.stealsWon ?? 0)),
      streakDays: Math.max(0, Number(data.streakDays ?? 0)),
      longestStreak: Math.max(0, Number(data.longestStreak ?? 0)),
      lastCheckInDay: typeof data.lastCheckInDay === 'string' ? data.lastCheckInDay : null,
    };
  } catch {
    return null;
  }
}

export async function postArenaActivity(entry: {
  actorId: string;
  actorName: string;
  verb: ArenaActivityItem['verb'];
  target: string;
  amountFc?: number;
}) {
  try {
    await addDoc(collection(db, 'arenaActivity'), {
      actorId: entry.actorId,
      actorName: (entry.actorName || 'Founder').trim().slice(0, 80),
      verb: entry.verb,
      target: entry.target.trim().slice(0, 200),
      ...(entry.amountFc !== undefined ? { amountFc: Math.max(0, Math.min(100000, Math.round(entry.amountFc))) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Arena activity write skipped:', err instanceof Error ? err.message : err);
  }
}

function buildDefaultProfilePayload(params: {
  uid: string;
  actorName: string;
  handle: string;
  credits: number;
  tracksHeld: number;
  portfolioValue: number;
}) {
  return {
    uid: params.uid,
    displayName: (params.actorName || 'Founder').trim().slice(0, 80),
    handle: (params.handle || '@founder').trim().slice(0, 50),
    studio: 'Meridian Workspace',
    tierLabel: 'Free Preview' as const,
    credits: Math.max(0, Math.min(25000, Math.round(params.credits))),
    tracksHeld: Math.max(0, Math.min(100, Math.round(params.tracksHeld))),
    portfolioValue: Math.max(0, Math.min(500000, Math.round(params.portfolioValue))),
    stealsWon: 0,
    ideasSubmitted: 0,
    weeklyPoints: Math.max(0, Math.round(params.tracksHeld * 140)),
    streakDays: 0,
    longestStreak: 0,
    updatedAt: serverTimestamp(),
  };
}

export async function commitArenaBid(params: {
  uid: string;
  actorName: string;
  handle: string;
  lot: ArenaTrackLot;
  amount: number;
}): Promise<{ nextCredits: number }> {
  const lotId = `lot_${params.lot.ventureNumber}`;
  const ref = doc(db, 'arenaLots', lotId);
  const profileRef = doc(db, 'arenaProfiles', params.uid);
  let nextCredits = 0;

  await runTransaction(db, async (tx) => {
    const [snap, profileSnap] = await Promise.all([tx.get(ref), tx.get(profileRef)]);
    const bidAmount = Math.round(params.amount);
    if (!Number.isFinite(bidAmount) || bidAmount < 100) {
      throw new Error('Minimum opening bid is 100 FC.');
    }

    const currentCredits = profileSnap.exists()
      ? Math.max(0, Number(profileSnap.data().credits ?? 0))
      : 500;
    if (currentCredits < bidAmount) {
      throw new Error(
        `Insufficient Founder Credits. Balance is ${currentCredits.toLocaleString('en-US')} FC, need ${bidAmount.toLocaleString('en-US')} FC.`
      );
    }

    if (!snap.exists()) {
      if (bidAmount > 500) {
        throw new Error('Opening claim must be between 100 FC and 500 FC.');
      }
      nextCredits = currentCredits - bidAmount;
      tx.set(ref, {
        ventureNumber: params.lot.ventureNumber,
        title: params.lot.title.slice(0, 160),
        division: params.lot.division.slice(0, 80),
        currentBid: bidAmount,
        holderId: params.uid,
        holderName: params.actorName.slice(0, 80),
        holderHandle: params.handle.slice(0, 50),
        shieldUntilMs: 0,
        bidsCount: 1,
        stealsCount: 0,
        updatedAt: serverTimestamp(),
      });
      if (!profileSnap.exists()) {
        tx.set(
          profileRef,
          buildDefaultProfilePayload({
            uid: params.uid,
            actorName: params.actorName,
            handle: params.handle,
            credits: nextCredits,
            tracksHeld: 1,
            portfolioValue: bidAmount,
          })
        );
      } else {
        const pd = profileSnap.data();
        const nextTracks = Math.min(100, Math.max(0, Number(pd.tracksHeld ?? 0)) + 1);
        const nextPort = Math.min(500000, Math.max(0, Number(pd.portfolioValue ?? 0)) + bidAmount);
        const nextPts = Math.min(500000, Math.max(0, Number(pd.weeklyPoints ?? 0)) + 140);
        tx.update(profileRef, {
          credits: nextCredits,
          tracksHeld: nextTracks,
          portfolioValue: nextPort,
          weeklyPoints: nextPts,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      if (!profileSnap.exists()) {
        throw new Error('Profile balance not initialized yet. Refresh and try again.');
      }
      const data = snap.data();
      const existingBid = Number(data.currentBid ?? 0);
      if (bidAmount < existingBid + 50) {
        throw new Error(`Minimum bid is ${(existingBid + 50).toLocaleString('en-US')} FC (track was just updated).`);
      }
      nextCredits = currentCredits - bidAmount;
      const alreadyHolder = data.holderId === params.uid;
      const pd = profileSnap.data();
      const nextTracks = Math.min(100, Math.max(0, Number(pd.tracksHeld ?? 0)) + (alreadyHolder ? 0 : 1));
      const portDelta = alreadyHolder ? Math.max(0, bidAmount - existingBid) : bidAmount;
      const nextPort = Math.min(500000, Math.max(0, Number(pd.portfolioValue ?? 0)) + portDelta);
      const nextPts = Math.min(500000, Math.max(0, Number(pd.weeklyPoints ?? 0)) + (alreadyHolder ? 20 : 140));
      tx.update(ref, {
        currentBid: bidAmount,
        holderId: params.uid,
        holderName: params.actorName.slice(0, 80),
        holderHandle: params.handle.slice(0, 50),
        bidsCount: Number(data.bidsCount ?? 0) + 1,
        updatedAt: serverTimestamp(),
      });
      tx.update(profileRef, {
        credits: nextCredits,
        tracksHeld: nextTracks,
        portfolioValue: nextPort,
        weeklyPoints: nextPts,
        updatedAt: serverTimestamp(),
      });
    }
  });
  await postArenaActivity({
    actorId: params.uid,
    actorName: params.actorName,
    verb: 'bid on',
    target: `#${String(params.lot.ventureNumber).padStart(2, '0')} ${params.lot.title}`,
    amountFc: Math.round(params.amount),
  });
  return { nextCredits };
}

export async function commitArenaSteal(params: {
  uid: string;
  actorName: string;
  handle: string;
  lot: ArenaTrackLot;
  amount: number;
}): Promise<{ nextCredits: number; nextSteals: number }> {
  const lotId = `lot_${params.lot.ventureNumber}`;
  const ref = doc(db, 'arenaLots', lotId);
  const profileRef = doc(db, 'arenaProfiles', params.uid);
  let nextCredits = 0;
  let nextSteals = 0;

  await runTransaction(db, async (tx) => {
    const [snap, profileSnap] = await Promise.all([tx.get(ref), tx.get(profileRef)]);
    if (!snap.exists()) {
      throw new Error('This track is unclaimed — place a standard opening bid instead.');
    }
    if (!profileSnap.exists()) {
      throw new Error('Claim an opening track or check in first to initialize your balance.');
    }
    const data = snap.data();
    const shieldUntilMs = Number(data.shieldUntilMs ?? 0);
    if (shieldUntilMs > Date.now()) {
      throw new Error('This track is currently shielded by its holder.');
    }
    if (data.holderId === params.uid) {
      throw new Error('You already hold this track.');
    }
    const existingBid = Number(data.currentBid ?? 0);
    const stealAmount = Math.round(params.amount);
    const minSteal = Math.max(existingBid + 50, Math.ceil((existingBid * 130) / 100));
    if (stealAmount < minSteal) {
      throw new Error(`Minimum steal price is ${minSteal.toLocaleString('en-US')} FC (+30% premium).`);
    }
    const pd = profileSnap.data();
    const currentCredits = Math.max(0, Number(pd.credits ?? 0));
    if (currentCredits < stealAmount) {
      throw new Error(
        `Insufficient Founder Credits. Balance is ${currentCredits.toLocaleString('en-US')} FC, need ${stealAmount.toLocaleString('en-US')} FC.`
      );
    }
    nextCredits = currentCredits - stealAmount;
    nextSteals = Math.min(10000, Math.max(0, Number(pd.stealsWon ?? 0)) + 1);
    tx.update(ref, {
      currentBid: stealAmount,
      holderId: params.uid,
      holderName: params.actorName.slice(0, 80),
      holderHandle: params.handle.slice(0, 50),
      stealsCount: Number(data.stealsCount ?? 0) + 1,
      shieldUntilMs: 0,
      updatedAt: serverTimestamp(),
    });
    tx.update(profileRef, {
      credits: nextCredits,
      stealsWon: nextSteals,
      tracksHeld: Math.min(100, Math.max(0, Number(pd.tracksHeld ?? 0)) + 1),
      portfolioValue: Math.min(500000, Math.max(0, Number(pd.portfolioValue ?? 0)) + stealAmount),
      weeklyPoints: Math.min(500000, Math.max(0, Number(pd.weeklyPoints ?? 0)) + 360),
      updatedAt: serverTimestamp(),
    });
  });
  await postArenaActivity({
    actorId: params.uid,
    actorName: params.actorName,
    verb: 'stole',
    target: `#${String(params.lot.ventureNumber).padStart(2, '0')} ${params.lot.title}`,
    amountFc: Math.round(params.amount),
  });
  return { nextCredits, nextSteals };
}

export async function commitArenaShield(params: {
  uid: string;
  actorName: string;
  lot: ArenaTrackLot;
  shieldUntilMs: number;
  costFc: number;
}): Promise<{ nextCredits: number }> {
  const lotId = `lot_${params.lot.ventureNumber}`;
  const ref = doc(db, 'arenaLots', lotId);
  const profileRef = doc(db, 'arenaProfiles', params.uid);
  let nextCredits = 0;

  await runTransaction(db, async (tx) => {
    const [snap, profileSnap] = await Promise.all([tx.get(ref), tx.get(profileRef)]);
    if (!snap.exists() || snap.data().holderId !== params.uid) {
      throw new Error('Only the current holder can shield this track.');
    }
    if (!profileSnap.exists()) {
      throw new Error('Profile balance not found. Refresh and try again.');
    }
    if (Number(snap.data().shieldUntilMs ?? 0) > Date.now()) {
      throw new Error('This track already has an active 24h shield.');
    }
    const cost = 250;
    const currentCredits = Math.max(0, Number(profileSnap.data().credits ?? 0));
    if (currentCredits < cost) {
      throw new Error(`Need ${cost} FC to activate a 24h shield.`);
    }
    nextCredits = currentCredits - cost;
    tx.update(ref, {
      shieldUntilMs: Math.round(params.shieldUntilMs),
      updatedAt: serverTimestamp(),
    });
    tx.update(profileRef, {
      credits: nextCredits,
      updatedAt: serverTimestamp(),
    });
  });
  await postArenaActivity({
    actorId: params.uid,
    actorName: params.actorName,
    verb: 'shielded',
    target: `#${String(params.lot.ventureNumber).padStart(2, '0')} ${params.lot.title}`,
    amountFc: 250,
  });
  return { nextCredits };
}

export async function claimDailyStreakAtomic(params: {
  uid: string;
  actorName: string;
  handle: string;
  computeNext: (state: {
    streakDays: number;
    longestStreak: number;
    lastCheckInDay: string | null;
  }) => {
    alreadyCheckedIn: boolean;
    nextStreakDays: number;
    nextLongestStreak: number;
    lastCheckInDay: string;
    bonusCredits: number;
  };
}): Promise<{
  alreadyCheckedIn: boolean;
  bonusCredits: number;
  nextStreakDays: number;
  nextLongestStreak: number;
  lastCheckInDay: string;
  nextCredits: number;
}> {
  const profileRef = doc(db, 'arenaProfiles', params.uid);
  let result = {
    alreadyCheckedIn: true,
    bonusCredits: 0,
    nextStreakDays: 0,
    nextLongestStreak: 0,
    lastCheckInDay: '',
    nextCredits: 500,
  };

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(profileRef);
    const pd = snap.exists() ? snap.data() : null;
    const state = {
      streakDays: Math.max(0, Number(pd?.streakDays ?? 0)),
      longestStreak: Math.max(0, Number(pd?.longestStreak ?? 0)),
      lastCheckInDay: typeof pd?.lastCheckInDay === 'string' ? pd.lastCheckInDay : null,
    };
    const next = params.computeNext(state);
    if (next.alreadyCheckedIn) {
      result = {
        ...next,
        nextCredits: Math.max(0, Number(pd?.credits ?? 500)),
      };
      return;
    }
    if (!snap.exists()) {
      const initialCredits = 500;
      tx.set(profileRef, {
        uid: params.uid,
        displayName: (params.actorName || 'Founder').trim().slice(0, 80),
        handle: (params.handle || '@founder').trim().slice(0, 50),
        studio: 'Meridian Workspace',
        tierLabel: 'Free Preview',
        credits: initialCredits,
        tracksHeld: 0,
        portfolioValue: 0,
        stealsWon: 0,
        ideasSubmitted: 0,
        weeklyPoints: 25,
        streakDays: 1,
        longestStreak: 1,
        lastCheckInDay: next.lastCheckInDay,
        updatedAt: serverTimestamp(),
      });
      result = {
        alreadyCheckedIn: false,
        bonusCredits: 0,
        nextStreakDays: 1,
        nextLongestStreak: 1,
        lastCheckInDay: next.lastCheckInDay,
        nextCredits: initialCredits,
      };
      return;
    }
    const currentCredits = Math.max(0, Number(pd?.credits ?? 0));
    const cappedBonus = Math.min(200, Math.max(0, Math.round(next.bonusCredits)));
    const nextCredits = Math.min(25000, currentCredits + cappedBonus);
    tx.update(profileRef, {
      credits: nextCredits,
      streakDays: Math.min(3650, next.nextStreakDays),
      longestStreak: Math.min(3650, next.nextLongestStreak),
      lastCheckInDay: next.lastCheckInDay,
      weeklyPoints: Math.min(500000, Math.max(0, Number(pd?.weeklyPoints ?? 0)) + 25),
      updatedAt: serverTimestamp(),
    });
    result = {
      alreadyCheckedIn: false,
      bonusCredits: nextCredits - currentCredits,
      nextStreakDays: next.nextStreakDays,
      nextLongestStreak: next.nextLongestStreak,
      lastCheckInDay: next.lastCheckInDay,
      nextCredits,
    };
  });

  if (!result.alreadyCheckedIn) {
    await postArenaActivity({
      actorId: params.uid,
      actorName: params.actorName,
      verb: 'checked in',
      target: `Day ${result.nextStreakDays} streak`,
      amountFc: result.bonusCredits,
    });
  }
  return result;
}

export async function toggleArenaItemUpvote(params: {
  uid: string;
  actorName: string;
  itemId: string;
  title: string;
  currentlyVoted: boolean;
}) {
  const voterRef = doc(db, 'arenaVotes', params.itemId, 'voters', params.uid);
  const countRef = doc(db, 'arenaVoteCounts', params.itemId);
  const countSnap = await getDoc(countRef);
  const batch = writeBatch(db);

  if (params.currentlyVoted) {
    batch.delete(voterRef);
    const current = countSnap.exists() ? Math.max(1, Number(countSnap.data().count ?? 1)) : 1;
    batch.update(countRef, {
      count: current - 1,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(voterRef, {
      voterId: params.uid,
      createdAt: serverTimestamp(),
    });
    if (countSnap.exists()) {
      batch.update(countRef, {
        count: Number(countSnap.data().count ?? 0) + 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(countRef, {
        itemId: params.itemId,
        count: 1,
        updatedAt: serverTimestamp(),
      });
    }
  }
  await batch.commit();
  if (!params.currentlyVoted) {
    await postArenaActivity({
      actorId: params.uid,
      actorName: params.actorName,
      verb: 'upvoted',
      target: params.title,
    });
  }
}

export async function createCommunityIdea(params: {
  uid: string;
  authorName: string;
  title: string;
  division: string;
  summary: string;
  tamLabel?: string;
}): Promise<string> {
  const path = 'communityIdeas';
  try {
    const res = await addDoc(collection(db, path), {
      authorId: params.uid,
      authorName: (params.authorName || 'Founder').trim().slice(0, 80),
      title: params.title.trim().slice(0, 120),
      division: params.division.trim().slice(0, 80),
      summary: params.summary.trim().slice(0, 600),
      ...(params.tamLabel ? { tamLabel: params.tamLabel.trim().slice(0, 40) } : {}),
      upvotesCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await postArenaActivity({
      actorId: params.uid,
      actorName: params.authorName,
      verb: 'submitted',
      target: params.title.trim().slice(0, 120),
    });
    return res.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleCommunityIdeaUpvote(params: {
  uid: string;
  ideaId: string;
  currentlyVoted: boolean;
}) {
  const ideaRef = doc(db, 'communityIdeas', params.ideaId);
  const voterRef = doc(db, 'communityIdeas', params.ideaId, 'votes', params.uid);
  const ideaSnap = await getDoc(ideaRef);
  if (!ideaSnap.exists()) return;
  const current = Math.max(0, Number(ideaSnap.data().upvotesCount ?? 0));
  const batch = writeBatch(db);
  if (params.currentlyVoted) {
    batch.delete(voterRef);
    batch.update(ideaRef, {
      upvotesCount: Math.max(0, current - 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(voterRef, {
      voterId: params.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(ideaRef, {
      upvotesCount: current + 1,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function saveCommunityIdeaAiScore(
  ideaId: string,
  score: number,
  verdict: string
) {
  const ref = doc(db, 'communityIdeas', ideaId);
  await updateDoc(ref, {
    aiScore: Math.max(1, Math.min(100, Math.round(score))),
    aiVerdict: verdict.trim().slice(0, 600),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCommunityIdea(ideaId: string) {
  await deleteDoc(doc(db, 'communityIdeas', ideaId));
}

// =========================================================================
// Live Community Hub Posts (Wins, Feedback, Teammates, Launches)
// =========================================================================

export function subscribeCommunityPosts(
  onData: (posts: CommunityPost[]) => void,
  onError?: (err: unknown) => void
) {
  const path = 'communityPosts';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityPost[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Founder'),
          authorHandle: String(data.authorHandle ?? '@founder'),
          tierLabel: (data.tierLabel as CommunityPost['tierLabel']) || 'Free Preview',
          category: (data.category as CommunityCategory) || 'win',
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          trackCode: typeof data.trackCode === 'string' ? data.trackCode : undefined,
          linkUrl: typeof data.linkUrl === 'string' ? data.linkUrl : undefined,
          likesCount: Math.max(0, Number(data.likesCount ?? 0)),
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Community posts subscription error:', err.message);
      onError?.(err);
    }
  );
}

export async function fetchUserLikedPosts(uid: string, postIds: string[]): Promise<string[]> {
  const liked: string[] = [];
  await Promise.all(
    postIds.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'communityPosts', id, 'likes', uid));
        if (snap.exists()) liked.push(id);
      } catch {
        // Ignore single read failures
      }
    })
  );
  return liked;
}

export async function createCommunityPost(params: {
  uid: string;
  authorName: string;
  authorHandle: string;
  tierLabel: CommunityPost['tierLabel'];
  category: CommunityCategory;
  title: string;
  body: string;
  trackCode?: string;
  linkUrl?: string;
}): Promise<string> {
  const path = 'communityPosts';
  try {
    const cleanLink = params.linkUrl?.trim();
    const cleanTrack = params.trackCode?.trim();
    const res = await addDoc(collection(db, path), {
      authorId: params.uid,
      authorName: (params.authorName || 'Founder').trim().slice(0, 80),
      authorHandle: (params.authorHandle || '@founder').trim().slice(0, 50),
      tierLabel: params.tierLabel,
      category: params.category,
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 1000),
      ...(cleanTrack ? { trackCode: cleanTrack.slice(0, 12) } : {}),
      ...(cleanLink ? { linkUrl: cleanLink.slice(0, 300) } : {}),
      likesCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await postArenaActivity({
      actorId: params.uid,
      actorName: params.authorName,
      verb: 'posted',
      target: params.title.trim().slice(0, 120),
    });
    return res.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleCommunityPostLike(params: {
  uid: string;
  postId: string;
  currentlyLiked: boolean;
}) {
  const postRef = doc(db, 'communityPosts', params.postId);
  const likeRef = doc(db, 'communityPosts', params.postId, 'likes', params.uid);
  const snap = await getDoc(postRef);
  if (!snap.exists()) return;
  const current = Math.max(0, Number(snap.data().likesCount ?? 0));
  const batch = writeBatch(db);
  if (params.currentlyLiked) {
    batch.delete(likeRef);
    batch.update(postRef, {
      likesCount: Math.max(0, current - 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      voterId: params.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(postRef, {
      likesCount: current + 1,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function deleteCommunityPost(postId: string) {
  await deleteDoc(doc(db, 'communityPosts', postId));
}

export interface CommunityReply {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  body: string;
  createdAtMs: number;
}

export function subscribePostReplies(
  postId: string,
  onData: (replies: CommunityReply[]) => void,
  onError?: (err: unknown) => void
) {
  const q = query(
    collection(db, 'communityPosts', postId, 'replies'),
    orderBy('createdAt', 'asc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityReply[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Founder'),
          authorHandle: String(data.authorHandle ?? '@founder'),
          body: String(data.body ?? ''),
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('Replies subscription error:', err.message);
      onError?.(err);
    }
  );
}

export async function createPostReply(params: {
  postId: string;
  uid: string;
  authorName: string;
  authorHandle: string;
  body: string;
}) {
  const cleanBody = params.body.trim().slice(0, 600);
  if (!cleanBody) throw new Error('Write a short reply before sending.');
  await addDoc(collection(db, 'communityPosts', params.postId, 'replies'), {
    authorId: params.uid,
    authorName: (params.authorName || 'Founder').trim().slice(0, 80),
    authorHandle: (params.authorHandle || '@founder').trim().slice(0, 50),
    body: cleanBody,
    createdAt: serverTimestamp(),
  });
}

export async function deletePostReply(postId: string, replyId: string) {
  await deleteDoc(doc(db, 'communityPosts', postId, 'replies', replyId));
}


