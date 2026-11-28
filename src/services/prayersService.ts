import {
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  collection,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  generateSafeDocId,
  isValidFirestoreId,
  sanitizeText,
} from '../lib/validation';
import { syncInteractionsDoc } from './interactionsService';
import { buildNotificationDoc } from './notificationsService';
import type {
  PrayerRequest,
  PrayerRequestFormInput,
  PrayerStatus,
} from '../types/testimony';

function sortByCreatedAtDesc<T extends { createdAt: { toMillis: () => number } | null }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
    const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
    return bMs - aMs;
  });
}

export function subscribePrayerRequests(
  pageLimit: number,
  onData: (requests: PrayerRequest[], hasMore: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'prayerRequests';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(pageLimit + 1)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const hasMore = snapshot.docs.length > pageLimit;
      const docs = hasMore ? snapshot.docs.slice(0, pageLimit) : snapshot.docs;
      const items: PrayerRequest[] = docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Un membre'),
          isAnonymous: Boolean(data.isAnonymous),
          title: String(data.title ?? ''),
          request: String(data.request ?? ''),
          category: data.category,
          status: (data.status === 'answered' ? 'answered' : 'open') as PrayerStatus,
          isPublic: Boolean(data.isPublic),
          prayersCount: Number(data.prayersCount ?? 0),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onData(sortByCreatedAtDesc(items), hasMore);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createPrayerRequest(
  uid: string,
  input: PrayerRequestFormInput
): Promise<string> {
  const id = generateSafeDocId();
  const path = `prayerRequests/${id}`;
  const authorName = input.isAnonymous
    ? 'Un membre'
    : sanitizeText(input.authorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un membre';

  try {
    await setDoc(doc(db, 'prayerRequests', id), {
      authorId: uid,
      authorName,
      isAnonymous: Boolean(input.isAnonymous),
      title: sanitizeText(input.title, BLUEPRINT_LIMITS.PRAYER_TITLE_MAX),
      request: sanitizeText(input.request, BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX),
      category: input.category,
      status: 'open',
      isPublic: true,
      prayersCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePrayerRequest(
  requestId: string,
  input: PrayerRequestFormInput
): Promise<void> {
  if (!isValidFirestoreId(requestId)) {
    throw new Error('Identifiant de sujet invalide.');
  }
  const path = `prayerRequests/${requestId}`;
  const authorName = input.isAnonymous
    ? 'Un membre'
    : sanitizeText(input.authorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un membre';

  try {
    await updateDoc(doc(db, 'prayerRequests', requestId), {
      authorName,
      isAnonymous: Boolean(input.isAnonymous),
      title: sanitizeText(input.title, BLUEPRINT_LIMITS.PRAYER_TITLE_MAX),
      request: sanitizeText(input.request, BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX),
      category: input.category,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePrayerRequestStatus(
  requestId: string,
  status: PrayerStatus
): Promise<void> {
  if (!isValidFirestoreId(requestId)) {
    throw new Error('Identifiant de sujet invalide.');
  }
  const path = `prayerRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'prayerRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrayerRequest(requestId: string, actorUid?: string): Promise<void> {
  if (!isValidFirestoreId(requestId)) {
    throw new Error('Identifiant de sujet invalide.');
  }
  const path = `prayerRequests/${requestId}`;
  try {
    const batch = writeBatch(db);
    if (actorUid && isValidFirestoreId(actorUid)) {
      const ownCommitmentRef = doc(db, 'prayerRequests', requestId, 'commitments', actorUid);
      const ownSnap = await getDoc(ownCommitmentRef);
      if (ownSnap.exists()) {
        batch.delete(ownCommitmentRef);
      }
    }
    batch.delete(doc(db, 'prayerRequests', requestId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function acceptToPray(
  requestId: string,
  uid: string
): Promise<void> {
  if (!isValidFirestoreId(requestId) || !isValidFirestoreId(uid)) {
    throw new Error('Identifiant invalide.');
  }
  const path = `prayerRequests/${requestId}/commitments/${uid}`;
  const commitmentRef = doc(db, 'prayerRequests', requestId, 'commitments', uid);
  try {
    const snap = await getDoc(commitmentRef);
    if (!snap.exists()) {
      await setDoc(commitmentRef, {
        userId: uid,
        stage: 'committed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const stage = snap.exists() && snap.data().stage === 'prayed' ? 'prayed' : 'committed';
    await syncInteractionsDoc(uid, (curr) => ({
      ...curr,
      committedPrayerIds:
        stage === 'committed' && !curr.committedPrayerIds.includes(requestId)
          ? [requestId, ...curr.committedPrayerIds]
          : curr.committedPrayerIds,
      prayedPrayerIds:
        stage === 'prayed' && !curr.prayedPrayerIds.includes(requestId)
          ? [requestId, ...curr.prayedPrayerIds]
          : curr.prayedPrayerIds,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function confirmPrayerHeard(
  requestId: string,
  uid: string,
  currentPrayersCount: number,
  actorName: string = 'Un membre'
): Promise<void> {
  if (!isValidFirestoreId(requestId) || !isValidFirestoreId(uid)) {
    throw new Error('Identifiant invalide.');
  }
  const path = `prayerRequests/${requestId}/commitments/${uid}`;
  const requestRef = doc(db, 'prayerRequests', requestId);
  const commitmentRef = doc(db, 'prayerRequests', requestId, 'commitments', uid);
  const batch = writeBatch(db);

  try {
    const [requestSnap, snap] = await Promise.all([
      getDoc(requestRef),
      getDoc(commitmentRef),
    ]);
    const requestData = requestSnap.exists() ? requestSnap.data() : null;
    const serverCount = requestData ? Number(requestData.prayersCount ?? currentPrayersCount) : currentPrayersCount;

    if (snap.exists() && snap.data().stage === 'committed') {
      batch.update(commitmentRef, {
        stage: 'prayed',
        updatedAt: serverTimestamp(),
      });
      batch.update(requestRef, {
        prayersCount: serverCount + 1,
        updatedAt: serverTimestamp(),
      });

      const recipientId = requestData ? String(requestData.authorId ?? '') : '';
      const isPublic = requestData?.isPublic === true;
      if (isPublic && recipientId && isValidFirestoreId(recipientId) && recipientId !== uid) {
        const notif = buildNotificationDoc({
          recipientId,
          actorId: uid,
          actorName,
          type: 'prayer_heard',
          targetType: 'prayer',
          targetId: requestId,
          targetTitle: requestData ? String(requestData.title ?? '') : 'Sujet de prière',
        });
        batch.set(notif.ref, notif.data);
      }

      await batch.commit();
    }

    await syncInteractionsDoc(uid, (curr) => ({
      ...curr,
      committedPrayerIds: curr.committedPrayerIds.filter((id) => id !== requestId),
      prayedPrayerIds: curr.prayedPrayerIds.includes(requestId)
        ? curr.prayedPrayerIds
        : [requestId, ...curr.prayedPrayerIds],
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
