import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  generateMemberCode,
  generateSafeDocId,
  isValidFirestoreId,
  sanitizeText,
} from '../lib/validation';
import { syncInteractionsDoc } from './interactionsService';
import { buildNotificationDoc } from './notificationsService';
import type {
  Encouragement,
  Testimony,
  TestimonyFormInput,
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

function sortByCreatedAtAsc<T extends { createdAt: { toMillis: () => number } | null }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
    const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
    return aMs - bMs;
  });
}

export async function ensureUserProfile(user: User): Promise<string | null> {
  if (!isValidFirestoreId(user.uid) || !user.email) {
    return null;
  }
  const fallbackMemberCode = generateMemberCode(user.uid);
  if (!user.emailVerified) {
    return fallbackMemberCode;
  }

  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = sanitizeText(
    user.displayName || user.email.split('@')[0] || 'Témoin',
    BLUEPRINT_LIMITS.AUTHOR_NAME_MAX
  );
  const email = sanitizeText(user.email, BLUEPRINT_LIMITS.EMAIL_MAX);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        memberCode: fallbackMemberCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return fallbackMemberCode;
    } else {
      const existingData = existing.data();
      const memberCode =
        typeof existingData?.memberCode === 'string' && /^RG-[A-Z0-9]+$/.test(existingData.memberCode)
          ? existingData.memberCode
          : fallbackMemberCode;
      await updateDoc(ref, {
        displayName,
        email,
        memberCode,
        updatedAt: serverTimestamp(),
      });
      return memberCode;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublishedTestimonies(
  pageLimit: number,
  onData: (testimonies: Testimony[], hasMore: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'testimonies';
  const q = query(
    collection(db, path),
    where('status', '==', 'published'),
    limit(pageLimit + 1)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const hasMore = snapshot.docs.length > pageLimit;
      const docs = hasMore ? snapshot.docs.slice(0, pageLimit) : snapshot.docs;
      const items: Testimony[] = docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Un témoin'),
          isAnonymous: Boolean(data.isAnonymous),
          title: String(data.title ?? ''),
          story: String(data.story ?? ''),
          category: data.category,
          bibleVerse: String(data.bibleVerse ?? ''),
          status: data.status,
          amensCount: Number(data.amensCount ?? 0),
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

export function subscribeMyTestimonies(
  uid: string,
  onData: (testimonies: Testimony[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'testimonies';
  const q = query(
    collection(db, path),
    where('authorId', '==', uid),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Testimony[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Un témoin'),
          isAnonymous: Boolean(data.isAnonymous),
          title: String(data.title ?? ''),
          story: String(data.story ?? ''),
          category: data.category,
          bibleVerse: String(data.bibleVerse ?? ''),
          status: data.status,
          amensCount: Number(data.amensCount ?? 0),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      onData(sortByCreatedAtDesc(items));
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

export async function createTestimony(
  uid: string,
  input: TestimonyFormInput
): Promise<string> {
  const id = generateSafeDocId();
  const path = `testimonies/${id}`;
  const authorName = input.isAnonymous
    ? 'Un témoin'
    : sanitizeText(input.authorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un témoin';

  try {
    await setDoc(doc(db, 'testimonies', id), {
      authorId: uid,
      authorName,
      isAnonymous: Boolean(input.isAnonymous),
      title: sanitizeText(input.title, BLUEPRINT_LIMITS.TITLE_MAX),
      story: sanitizeText(input.story, BLUEPRINT_LIMITS.STORY_MAX),
      category: input.category,
      bibleVerse: sanitizeText(input.bibleVerse, BLUEPRINT_LIMITS.BIBLE_VERSE_MAX),
      status: input.status,
      amensCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTestimony(
  testimonyId: string,
  input: TestimonyFormInput
): Promise<void> {
  if (!isValidFirestoreId(testimonyId)) {
    throw new Error('Identifiant de témoignage invalide.');
  }
  const path = `testimonies/${testimonyId}`;
  const authorName = input.isAnonymous
    ? 'Un témoin'
    : sanitizeText(input.authorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un témoin';

  try {
    await updateDoc(doc(db, 'testimonies', testimonyId), {
      authorName,
      isAnonymous: Boolean(input.isAnonymous),
      title: sanitizeText(input.title, BLUEPRINT_LIMITS.TITLE_MAX),
      story: sanitizeText(input.story, BLUEPRINT_LIMITS.STORY_MAX),
      category: input.category,
      bibleVerse: sanitizeText(input.bibleVerse, BLUEPRINT_LIMITS.BIBLE_VERSE_MAX),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTestimony(testimonyId: string, actorUid?: string): Promise<void> {
  if (!isValidFirestoreId(testimonyId)) {
    throw new Error('Identifiant de témoignage invalide.');
  }
  const path = `testimonies/${testimonyId}`;
  try {
    const batch = writeBatch(db);
    // Clean up public encouragements in the same atomic batch
    const encSnap = await getDocs(
      query(
        collection(db, 'testimonies', testimonyId, 'encouragements'),
        where('isPublicParent', '==', true),
        limit(50)
      )
    );
    for (const d of encSnap.docs) {
      batch.delete(d.ref);
    }
    if (actorUid && isValidFirestoreId(actorUid)) {
      const ownAmenRef = doc(db, 'testimonies', testimonyId, 'amens', actorUid);
      const ownAmenSnap = await getDoc(ownAmenRef);
      if (ownAmenSnap.exists()) {
        batch.delete(ownAmenRef);
      }
    }
    batch.delete(doc(db, 'testimonies', testimonyId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleAmenAtomic(
  testimonyId: string,
  uid: string,
  currentlyHasAmen: boolean,
  currentAmensCount: number,
  actorName: string = 'Un membre'
): Promise<boolean> {
  if (!isValidFirestoreId(testimonyId) || !isValidFirestoreId(uid)) {
    throw new Error('Identifiant invalide.');
  }
  const path = `testimonies/${testimonyId}/amens/${uid}`;
  const testimonyRef = doc(db, 'testimonies', testimonyId);
  const amenRef = doc(db, 'testimonies', testimonyId, 'amens', uid);
  const batch = writeBatch(db);

  try {
    // Reconcile server state in case interactions cache was cold or count changed
    const [testimonySnap, serverAmen] = await Promise.all([
      getDoc(testimonyRef),
      getDoc(amenRef),
    ]);
    const hasAmenServer = serverAmen.exists();
    const serverData = testimonySnap.exists() ? testimonySnap.data() : null;
    const serverCount = serverData ? Number(serverData.amensCount ?? currentAmensCount) : currentAmensCount;

    if (hasAmenServer || currentlyHasAmen) {
      const nextCount = Math.max(0, serverCount - 1);
      if (hasAmenServer) {
        batch.delete(amenRef);
        batch.update(testimonyRef, {
          amensCount: nextCount,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }
      await syncInteractionsDoc(uid, (curr) => ({
        ...curr,
        amenedTestimonyIds: curr.amenedTestimonyIds.filter((id) => id !== testimonyId),
      }));
      return false;
    } else {
      batch.set(amenRef, {
        userId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(testimonyRef, {
        amensCount: serverCount + 1,
        updatedAt: serverTimestamp(),
      });

      const recipientId = serverData ? String(serverData.authorId ?? '') : '';
      const isPublished = serverData?.status === 'published';
      if (isPublished && recipientId && isValidFirestoreId(recipientId) && recipientId !== uid) {
        const notif = buildNotificationDoc({
          recipientId,
          actorId: uid,
          actorName,
          type: 'amen',
          targetType: 'testimony',
          targetId: testimonyId,
          targetTitle: serverData ? String(serverData.title ?? '') : 'Témoignage',
        });
        batch.set(notif.ref, notif.data);
      }

      await batch.commit();
      await syncInteractionsDoc(uid, (curr) => ({
        ...curr,
        amenedTestimonyIds: curr.amenedTestimonyIds.includes(testimonyId)
          ? curr.amenedTestimonyIds
          : [testimonyId, ...curr.amenedTestimonyIds],
      }));
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeEncouragements(
  testimonyId: string,
  onData: (encouragements: Encouragement[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `testimonies/${testimonyId}/encouragements`;
  const q = query(
    collection(db, 'testimonies', testimonyId, 'encouragements'),
    where('isPublicParent', '==', true),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Encouragement[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Un membre'),
          message: String(data.message ?? ''),
          isPublicParent: Boolean(data.isPublicParent),
          createdAt: data.createdAt ?? null,
        };
      });
      onData(sortByCreatedAtAsc(items));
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

export async function addEncouragement(
  testimonyId: string,
  uid: string,
  authorName: string,
  message: string
): Promise<string> {
  if (!isValidFirestoreId(testimonyId) || !isValidFirestoreId(uid)) {
    throw new Error('Identifiant invalide.');
  }
  const id = generateSafeDocId();
  const path = `testimonies/${testimonyId}/encouragements/${id}`;

  try {
    await setDoc(doc(db, 'testimonies', testimonyId, 'encouragements', id), {
      authorId: uid,
      authorName: sanitizeText(authorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un témoin',
      message: sanitizeText(message, BLUEPRINT_LIMITS.ENCOURAGEMENT_MAX),
      isPublicParent: true,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteEncouragement(
  testimonyId: string,
  encouragementId: string
): Promise<void> {
  if (!isValidFirestoreId(testimonyId) || !isValidFirestoreId(encouragementId)) {
    throw new Error('Identifiant invalide.');
  }
  const path = `testimonies/${testimonyId}/encouragements/${encouragementId}`;
  try {
    await deleteDoc(doc(db, 'testimonies', testimonyId, 'encouragements', encouragementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchTestimonyById(testimonyId: string): Promise<Testimony | null> {
  if (!isValidFirestoreId(testimonyId)) return null;
  const path = `testimonies/${testimonyId}`;
  try {
    const snap = await getDoc(doc(db, 'testimonies', testimonyId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      authorId: String(data.authorId ?? ''),
      authorName: String(data.authorName ?? 'Un témoin'),
      isAnonymous: Boolean(data.isAnonymous),
      title: String(data.title ?? ''),
      story: String(data.story ?? ''),
      category: data.category,
      bibleVerse: String(data.bibleVerse ?? ''),
      status: data.status,
      amensCount: Number(data.amensCount ?? 0),
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return null;
  }
}
