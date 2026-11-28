import type { Timestamp } from 'firebase/firestore';

export const TESTIMONY_CATEGORIES = [
  'Guérison',
  'Provision',
  'Paix',
  'Famille',
  'Délivrance',
  'Orientation',
] as const;

export type TestimonyCategory = (typeof TESTIMONY_CATEGORIES)[number];

export type TestimonyStatus = 'published' | 'private';

export interface Testimony {
  id: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  title: string;
  story: string;
  category: TestimonyCategory;
  bibleVerse: string;
  status: TestimonyStatus;
  amensCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Encouragement {
  id: string;
  authorId: string;
  authorName: string;
  message: string;
  isPublicParent: boolean;
  createdAt: Timestamp | null;
}

export interface TestimonyFormInput {
  authorName: string;
  isAnonymous: boolean;
  title: string;
  story: string;
  category: TestimonyCategory;
  bibleVerse: string;
  status: TestimonyStatus;
}

export type PrayerStatus = 'open' | 'answered';
export type PrayerCommitmentStage = 'committed' | 'prayed';

export interface PrayerRequest {
  id: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  title: string;
  request: string;
  category: TestimonyCategory;
  status: PrayerStatus;
  isPublic: boolean;
  prayersCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PrayerRequestFormInput {
  authorName: string;
  isAnonymous: boolean;
  title: string;
  request: string;
  category: TestimonyCategory;
}

export interface UserInteractions {
  uid: string;
  amenedTestimonyIds: string[];
  committedPrayerIds: string[];
  prayedPrayerIds: string[];
  favoriteVerseRefs: string[];
  updatedAt: Timestamp | null;
}

export type ReportTargetType = 'testimony' | 'prayer';
export type ReportReason = 'spam' | 'inappropriate' | 'offtopic' | 'other';
export type ReportStatus = 'pending' | 'resolved' | 'dismissed';

export interface ContentReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  createdAt: Timestamp | null;
}

export type NotificationType = 'amen' | 'prayer_heard';
export type NotificationTargetType = 'testimony' | 'prayer';

export interface UserNotification {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  type: NotificationType;
  targetType: NotificationTargetType;
  targetId: string;
  targetTitle: string;
  read: boolean;
  createdAt: Timestamp | null;
}
