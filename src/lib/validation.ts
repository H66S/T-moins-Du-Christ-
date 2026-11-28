import {
  TESTIMONY_CATEGORIES,
  type PrayerRequestFormInput,
  type ReportReason,
  type TestimonyCategory,
  type TestimonyFormInput,
} from '../types/testimony';

// Synchronized verbatim with firebase-blueprint.json constraints
export const BLUEPRINT_LIMITS = {
  UID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  UID_MAX: 128,
  AUTHOR_NAME_MIN: 1,
  AUTHOR_NAME_MAX: 80,
  TITLE_MIN: 4,
  TITLE_MAX: 140,
  STORY_MIN: 20,
  STORY_MAX: 4000,
  BIBLE_VERSE_MAX: 320,
  EMAIL_MAX: 160,
  ENCOURAGEMENT_MIN: 3,
  ENCOURAGEMENT_MAX: 600,
  PRAYER_TITLE_MIN: 4,
  PRAYER_TITLE_MAX: 120,
  PRAYER_REQUEST_MIN: 10,
  PRAYER_REQUEST_MAX: 2000,
  REPORT_DETAILS_MAX: 500,
} as const;

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.UID_MAX &&
    BLUEPRINT_LIMITS.UID_PATTERN.test(id)
  );
}

export function generateSafeDocId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidCategory(value: string): value is TestimonyCategory {
  return (TESTIMONY_CATEGORIES as readonly string[]).includes(value);
}

export function validateTestimonyInput(input: TestimonyFormInput): string | null {
  const title = input.title.trim();
  const story = input.story.trim();
  const verse = input.bibleVerse.trim();
  const authorName = input.isAnonymous ? 'Un témoin' : input.authorName.trim();

  if (authorName.length < BLUEPRINT_LIMITS.AUTHOR_NAME_MIN || authorName.length > BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) {
    return `Le nom affiché doit contenir entre ${BLUEPRINT_LIMITS.AUTHOR_NAME_MIN} et ${BLUEPRINT_LIMITS.AUTHOR_NAME_MAX} caractères.`;
  }

  if (title.length < BLUEPRINT_LIMITS.TITLE_MIN || title.length > BLUEPRINT_LIMITS.TITLE_MAX) {
    return `Le titre doit contenir entre ${BLUEPRINT_LIMITS.TITLE_MIN} et ${BLUEPRINT_LIMITS.TITLE_MAX} caractères.`;
  }

  if (story.length < BLUEPRINT_LIMITS.STORY_MIN || story.length > BLUEPRINT_LIMITS.STORY_MAX) {
    return `Votre témoignage doit contenir entre ${BLUEPRINT_LIMITS.STORY_MIN} et ${BLUEPRINT_LIMITS.STORY_MAX} caractères.`;
  }

  if (!isValidCategory(input.category)) {
    return 'Veuillez sélectionner une catégorie valide.';
  }

  if (verse.length > BLUEPRINT_LIMITS.BIBLE_VERSE_MAX) {
    return `Le verset biblique ne doit pas dépasser ${BLUEPRINT_LIMITS.BIBLE_VERSE_MAX} caractères.`;
  }

  return null;
}

export function validatePrayerRequestInput(input: PrayerRequestFormInput): string | null {
  const title = input.title.trim();
  const request = input.request.trim();
  const authorName = input.isAnonymous ? 'Un membre' : input.authorName.trim();

  if (authorName.length < BLUEPRINT_LIMITS.AUTHOR_NAME_MIN || authorName.length > BLUEPRINT_LIMITS.AUTHOR_NAME_MAX) {
    return `Le nom affiché doit contenir entre ${BLUEPRINT_LIMITS.AUTHOR_NAME_MIN} et ${BLUEPRINT_LIMITS.AUTHOR_NAME_MAX} caractères.`;
  }

  if (title.length < BLUEPRINT_LIMITS.PRAYER_TITLE_MIN || title.length > BLUEPRINT_LIMITS.PRAYER_TITLE_MAX) {
    return `Le titre du sujet doit contenir entre ${BLUEPRINT_LIMITS.PRAYER_TITLE_MIN} et ${BLUEPRINT_LIMITS.PRAYER_TITLE_MAX} caractères.`;
  }

  if (request.length < BLUEPRINT_LIMITS.PRAYER_REQUEST_MIN || request.length > BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX) {
    return `Votre sujet de prière doit contenir entre ${BLUEPRINT_LIMITS.PRAYER_REQUEST_MIN} et ${BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX} caractères.`;
  }

  if (!isValidCategory(input.category)) {
    return 'Veuillez sélectionner un thème valide.';
  }

  return null;
}

export function validateEncouragementMessage(message: string): string | null {
  const trimmed = message.trim();
  if (trimmed.length < BLUEPRINT_LIMITS.ENCOURAGEMENT_MIN || trimmed.length > BLUEPRINT_LIMITS.ENCOURAGEMENT_MAX) {
    return `Votre message d'encouragement doit contenir entre ${BLUEPRINT_LIMITS.ENCOURAGEMENT_MIN} et ${BLUEPRINT_LIMITS.ENCOURAGEMENT_MAX} caractères.`;
  }
  return null;
}

export function validateReportDetails(reason: ReportReason, details: string): string | null {
  if (!['spam', 'inappropriate', 'offtopic', 'other'].includes(reason)) {
    return 'Veuillez choisir un motif de signalement.';
  }
  if (details.trim().length > BLUEPRINT_LIMITS.REPORT_DETAILS_MAX) {
    return `Les précisions ne doivent pas dépasser ${BLUEPRINT_LIMITS.REPORT_DETAILS_MAX} caractères.`;
  }
  return null;
}

export function generateMemberCode(uid: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h1 = 2166136261;
  let h2 = 2654435761;
  for (let i = 0; i < uid.length; i++) {
    const ch = uid.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i * 31), 2246822519) >>> 0;
  }
  let suffix = '';
  for (let i = 0; i < 3; i++) {
    suffix += alphabet[h1 % alphabet.length];
    h1 = Math.floor(h1 / alphabet.length);
  }
  for (let i = 0; i < 3; i++) {
    suffix += alphabet[h2 % alphabet.length];
    h2 = Math.floor(h2 / alphabet.length);
  }
  return `RG-${suffix}`;
}

export function getAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (code === 'auth/email-already-in-use') {
    return "Cette adresse e-mail possède déjà un compte. Utilisez l'onglet Connexion.";
  }
  if (code === 'auth/invalid-email') {
    return "L'adresse e-mail saisie n'est pas valide.";
  }
  if (code === 'auth/weak-password') {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential'
  ) {
    return 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Trop de tentatives récentes. Patientez quelques instants avant de réessayer.';
  }
  if (code === 'auth/operation-not-allowed') {
    return "La connexion par e-mail et mot de passe n'est pas encore activée dans la console Firebase.";
  }
  if (code === 'auth/requires-recent-login') {
    return 'Veuillez vous reconnecter pour effectuer cette opération.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Votre navigateur a bloqué la fenêtre de connexion Google. Autorisez les pop-ups ou utilisez la connexion par e-mail.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'La connexion Google a été annulée.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Connexion réseau impossible. Vérifiez votre accès internet.';
  }
  return "L'authentification a échoué. Veuillez vérifier vos informations et réessayer.";
}
