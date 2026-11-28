import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  generateSafeDocId,
  isValidFirestoreId,
  sanitizeText,
} from '../lib/validation';
import type {
  NotificationTargetType,
  NotificationType,
  UserNotification,
} from '../types/testimony';

interface BuildNotificationParams {
  recipientId: string;
  actorId: string;
  actorName: string;
  type: NotificationType;
  targetType: NotificationTargetType;
  targetId: string;
  targetTitle: string;
}

export function buildNotificationDoc(params: BuildNotificationParams) {
  const id = generateSafeDocId();
  const safeActorName =
    sanitizeText(params.actorName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) || 'Un membre';
  const safeTargetTitle =
    sanitizeText(params.targetTitle, BLUEPRINT_LIMITS.TITLE_MAX) ||
    (params.targetType === 'testimony' ? 'Témoignage' : 'Sujet de prière');

  return {
    ref: doc(db, 'users', params.recipientId, 'notifications', id),
    data: {
      recipientId: params.recipientId,
      actorId: params.actorId,
      actorName: safeActorName,
      type: params.type,
      targetType: params.targetType,
      targetId: params.targetId,
      targetTitle: safeTargetTitle,
      read: false,
      createdAt: serverTimestamp(),
    },
  };
}

function mapNotificationDoc(id: string, data: Record<string, unknown>): UserNotification {
  return {
    id,
    recipientId: String(data.recipientId ?? ''),
    actorId: String(data.actorId ?? ''),
    actorName: String(data.actorName ?? 'Un membre'),
    type: data.type === 'prayer_heard' ? 'prayer_heard' : 'amen',
    targetType: data.targetType === 'prayer' ? 'prayer' : 'testimony',
    targetId: String(data.targetId ?? ''),
    targetTitle: String(data.targetTitle ?? ''),
    read: Boolean(data.read),
    createdAt: (data.createdAt as UserNotification['createdAt']) ?? null,
  };
}

export function subscribeUserNotifications(
  uid: string,
  onData: (notifications: UserNotification[]) => void,
  onNewUnread: (notification: UserNotification) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isValidFirestoreId(uid)) {
    onData([]);
    return () => {};
  }

  const path = `users/${uid}/notifications`;
  const q = query(
    collection(db, 'users', uid, 'notifications'),
    where('recipientId', '==', uid),
    limit(40)
  );

  let initialized = false;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapNotificationDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return bMs - aMs;
        });

      if (!initialized) {
        for (const item of items) {
          seenIds.add(item.id);
        }
        initialized = true;
      } else {
        for (const change of snapshot.docChanges()) {
          if (change.type === 'added' && !seenIds.has(change.doc.id)) {
            seenIds.add(change.doc.id);
            const addedItem = mapNotificationDoc(
              change.doc.id,
              change.doc.data() as Record<string, unknown>
            );
            if (!addedItem.read) {
              onNewUnread(addedItem);
            }
          }
        }
      }

      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function markNotificationAsRead(
  uid: string,
  notificationId: string
): Promise<void> {
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(notificationId)) {
    return;
  }
  const path = `users/${uid}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsAsRead(
  uid: string,
  notifications: UserNotification[]
): Promise<void> {
  if (!isValidFirestoreId(uid)) return;
  const unread = notifications.filter((n) => !n.read && isValidFirestoreId(n.id));
  if (unread.length === 0) return;

  const path = `users/${uid}/notifications`;
  try {
    const batch = writeBatch(db);
    for (const item of unread.slice(0, 40)) {
      batch.update(doc(db, 'users', uid, 'notifications', item.id), {
        read: true,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserNotification(
  uid: string,
  notificationId: string
): Promise<void> {
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(notificationId)) {
    return;
  }
  const path = `users/${uid}/notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearReadNotifications(
  uid: string,
  notifications: UserNotification[]
): Promise<void> {
  if (!isValidFirestoreId(uid)) return;
  const readItems = notifications.filter((n) => n.read && isValidFirestoreId(n.id));
  if (readItems.length === 0) return;

  const path = `users/${uid}/notifications`;
  try {
    const batch = writeBatch(db);
    for (const item of readItems.slice(0, 40)) {
      batch.delete(doc(db, 'users', uid, 'notifications', item.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
