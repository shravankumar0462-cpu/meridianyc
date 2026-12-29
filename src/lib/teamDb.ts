import {
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeOrgSlug } from '../utils/saas';

export interface CloudTeamWorkspace {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  memberUids: string[];
}

export interface CloudTeamReviewNote {
  id: string;
  teamId: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  category: 'research' | 'evidence' | 'experiment' | 'decision' | 'mentor';
  createdAtMs: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function fetchMyTeams(uid: string): Promise<CloudTeamWorkspace[]> {
  const path = 'teams';
  try {
    const q = query(
      collection(db, path),
      where('memberUids', 'array-contains', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        name: String(data.name ?? 'Team Workspace'),
        slug: String(data.slug ?? 'team'),
        memberUids: Array.isArray(data.memberUids)
          ? data.memberUids.filter((m): m is string => typeof m === 'string')
          : [],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCloudTeam(
  uid: string,
  name: string
): Promise<CloudTeamWorkspace> {
  const cleanName = name.trim().slice(0, 100);
  if (cleanName.length < 2) {
    throw new Error('Team name must be at least 2 characters.');
  }
  const slug = sanitizeOrgSlug(cleanName).slice(0, 80);
  const teamId = `team_${slug.slice(0, 24)}_${Date.now().toString(36)}`;
  const path = `teams/${teamId}`;
  try {
    await setDoc(doc(db, 'teams', teamId), {
      ownerId: uid,
      name: cleanName,
      slug,
      memberUids: [uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: teamId, ownerId: uid, name: cleanName, slug, memberUids: [uid] };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudTeamMembers(
  team: CloudTeamWorkspace,
  nextMemberUids: string[]
): Promise<string[]> {
  const deduped = Array.from(
    new Set([team.ownerId, ...nextMemberUids.map((m) => m.trim()).filter((m) => VALID_ID_RE.test(m))])
  ).slice(0, 20);

  const path = `teams/${team.id}`;
  try {
    await updateDoc(doc(db, 'teams', team.id), {
      memberUids: deduped,
      updatedAt: serverTimestamp(),
    });
    return deduped;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTeam(teamId: string): Promise<void> {
  const notesPath = `teams/${teamId}/notes`;
  try {
    const snap = await getDocs(query(collection(db, notesPath), limit(50)));
    for (const d of snap.docs) {
      await deleteDoc(doc(db, 'teams', teamId, 'notes', d.id));
    }
  } catch {
    // Proceed to delete team doc; owner rule checks parent
  }
  const path = `teams/${teamId}`;
  try {
    await deleteDoc(doc(db, 'teams', teamId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchTeamNotes(teamId: string): Promise<CloudTeamReviewNote[]> {
  const path = `teams/${teamId}/notes`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        return {
          id: d.id,
          teamId: String(data.teamId ?? teamId),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Member'),
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          category: (data.category ?? 'research') as CloudTeamReviewNote['category'],
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createTeamNote(
  teamId: string,
  authorId: string,
  authorName: string,
  input: {
    title: string;
    body: string;
    category: CloudTeamReviewNote['category'];
  }
): Promise<string> {
  const path = `teams/${teamId}/notes`;
  try {
    const res = await addDoc(collection(db, path), {
      teamId,
      authorId,
      authorName: authorName.trim().slice(0, 80) || 'Member',
      title: input.title.trim().slice(0, 160),
      body: input.body.trim().slice(0, 2000),
      category: input.category,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return res.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteTeamNote(teamId: string, noteId: string): Promise<void> {
  const path = `teams/${teamId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'teams', teamId, 'notes', noteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
