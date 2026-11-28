import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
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
  ContentReport,
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from '../types/testimony';

export async function submitContentReport(
  reporterId: string,
  targetType: ReportTargetType,
  targetId: string,
  targetTitle: string,
  reason: ReportReason,
  details: string
): Promise<string> {
  if (!isValidFirestoreId(reporterId) || !isValidFirestoreId(targetId)) {
    throw new Error('Identifiant invalide.');
  }
  const id = generateSafeDocId();
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterId,
      targetType,
      targetId,
      targetTitle: sanitizeText(targetTitle, BLUEPRINT_LIMITS.TITLE_MAX) || 'Contenu',
      reason,
      details: sanitizeText(details, BLUEPRINT_LIMITS.REPORT_DETAILS_MAX),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeContentReports(
  onData: (reports: ContentReport[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'reports';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ContentReport[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reporterId: String(data.reporterId ?? ''),
          targetType: (data.targetType === 'prayer' ? 'prayer' : 'testimony') as ReportTargetType,
          targetId: String(data.targetId ?? ''),
          targetTitle: String(data.targetTitle ?? ''),
          reason: data.reason as ReportReason,
          details: String(data.details ?? ''),
          status: data.status as ReportStatus,
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => {
        const aMs = a.createdAt ? a.createdAt.toMillis() : Date.now();
        const bMs = b.createdAt ? b.createdAt.toMillis() : Date.now();
        return bMs - aMs;
      });
      onData(items);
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

export async function updateContentReportStatus(
  reportId: string,
  status: ReportStatus
): Promise<void> {
  if (!isValidFirestoreId(reportId)) return;
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContentReport(reportId: string): Promise<void> {
  if (!isValidFirestoreId(reportId)) return;
  const path = `reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
