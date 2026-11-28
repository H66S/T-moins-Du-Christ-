import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isValidFirestoreId } from '../lib/validation';
import type { UserInteractions } from '../types/testimony';

export const EMPTY_INTERACTIONS: Omit<UserInteractions, 'uid' | 'updatedAt'> = {
  amenedTestimonyIds: [],
  committedPrayerIds: [],
  prayedPrayerIds: [],
  favoriteVerseRefs: [],
};

function sanitizeIdList(arr: unknown, max: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((v): v is string => typeof v === 'string' && v.length >= 1 && v.length <= 128)
    .slice(0, max);
}

export function subscribeUserInteractions(
  uid: string,
  onData: (interactions: UserInteractions) => void
): Unsubscribe {
  if (!isValidFirestoreId(uid)) {
    return () => {};
  }
  const path = `users/${uid}/private/interactions`;
  const ref = doc(db, 'users', uid, 'private', 'interactions');

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({
          uid,
          ...EMPTY_INTERACTIONS,
          updatedAt: null,
        });
        return;
      }
      const data = snap.data();
      onData({
        uid,
        amenedTestimonyIds: sanitizeIdList(data.amenedTestimonyIds, 500),
        committedPrayerIds: sanitizeIdList(data.committedPrayerIds, 500),
        prayedPrayerIds: sanitizeIdList(data.prayedPrayerIds, 500),
        favoriteVerseRefs: sanitizeIdList(data.favoriteVerseRefs, 100),
        updatedAt: data.updatedAt ?? null,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function syncInteractionsDoc(
  uid: string,
  updater: (current: Omit<UserInteractions, 'uid' | 'updatedAt'>) => Omit<
    UserInteractions,
    'uid' | 'updatedAt'
  >
): Promise<void> {
  if (!isValidFirestoreId(uid)) return;
  const path = `users/${uid}/private/interactions`;
  const ref = doc(db, 'users', uid, 'private', 'interactions');

  try {
    const snap = await getDoc(ref);
    const current: Omit<UserInteractions, 'uid' | 'updatedAt'> = snap.exists()
      ? {
          amenedTestimonyIds: sanitizeIdList(snap.data().amenedTestimonyIds, 500),
          committedPrayerIds: sanitizeIdList(snap.data().committedPrayerIds, 500),
          prayedPrayerIds: sanitizeIdList(snap.data().prayedPrayerIds, 500),
          favoriteVerseRefs: sanitizeIdList(snap.data().favoriteVerseRefs, 100),
        }
      : { ...EMPTY_INTERACTIONS };

    const next = updater(current);
    const payload = {
      uid,
      amenedTestimonyIds: sanitizeIdList(next.amenedTestimonyIds, 500),
      committedPrayerIds: sanitizeIdList(next.committedPrayerIds, 500),
      prayedPrayerIds: sanitizeIdList(next.prayedPrayerIds, 500),
      favoriteVerseRefs: sanitizeIdList(next.favoriteVerseRefs, 100),
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, {
        amenedTestimonyIds: payload.amenedTestimonyIds,
        committedPrayerIds: payload.committedPrayerIds,
        prayedPrayerIds: payload.prayedPrayerIds,
        favoriteVerseRefs: payload.favoriteVerseRefs,
        updatedAt: payload.updatedAt,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleFavoriteVerse(uid: string, reference: string): Promise<boolean> {
  let added = false;
  await syncInteractionsDoc(uid, (curr) => {
    const exists = curr.favoriteVerseRefs.includes(reference);
    added = !exists;
    return {
      ...curr,
      favoriteVerseRefs: exists
        ? curr.favoriteVerseRefs.filter((r) => r !== reference)
        : [reference, ...curr.favoriteVerseRefs],
    };
  });
  return added;
}
