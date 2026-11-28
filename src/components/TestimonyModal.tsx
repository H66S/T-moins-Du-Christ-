import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Flag,
  Heart,
  Lock,
  Pencil,
  Send,
  Share2,
  Trash2,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  addEncouragement,
  deleteEncouragement,
  subscribeEncouragements,
} from '../services/testimoniesService';
import { BLUEPRINT_LIMITS, validateEncouragementMessage } from '../lib/validation';
import type { Encouragement, Testimony } from '../types/testimony';

interface TestimonyModalProps {
  testimony: Testimony | null;
  currentUser: User | null;
  hasAmen: boolean;
  isTogglingAmen: boolean;
  isSpeaking: boolean;
  onToggleSpeak: (testimony: Testimony) => void;
  onClose: () => void;
  onToggleAmen: (testimony: Testimony) => void;
  onEdit: (testimony: Testimony) => void;
  onDelete: (testimony: Testimony) => void;
  onShare: (testimony: Testimony) => void;
  onReport: (testimony: Testimony) => void;
  onRequireAuth: () => void;
}

export function formatFrenchDate(timestamp: { toDate: () => Date } | null): string {
  if (!timestamp) return "À l'instant";
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(timestamp.toDate());
}

export function TestimonyModal({
  testimony,
  currentUser,
  hasAmen,
  isTogglingAmen,
  isSpeaking,
  onToggleSpeak,
  onClose,
  onToggleAmen,
  onEdit,
  onDelete,
  onShare,
  onReport,
  onRequireAuth,
}: TestimonyModalProps) {
  const [encouragements, setEncouragements] = useState<Encouragement[]>([]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(Boolean(testimony), panelRef, onClose);

  useEffect(() => {
    setConfirmDelete(false);
    setErrorMsg(null);
    setMessage('');
    setScrollProgress(0);
    if (panelRef.current) panelRef.current.scrollTop = 0;
    if (!testimony || testimony.status !== 'published') {
      setEncouragements([]);
      return;
    }

    const unsubscribe = subscribeEncouragements(
      testimony.id,
      (items) => setEncouragements(items),
      (err) => {
        console.error(err);
      }
    );
    return () => unsubscribe();
  }, [testimony]);

  if (!testimony) return null;

  const isAuthor = currentUser?.uid === testimony.authorId;

  const handleSubmitEncouragement = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || !currentUser.emailVerified) {
      onRequireAuth();
      return;
    }
    const validationError = validateEncouragementMessage(message);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const displayName =
        currentUser.displayName ||
        currentUser.email?.split('@')[0] ||
        'Un membre';
      await addEncouragement(testimony.id, currentUser.uid, displayName, message);
      setMessage('');
    } catch {
      setErrorMsg("Impossible d'envoyer votre encouragement pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEncouragement = async (encouragementId: string) => {
    try {
      await deleteEncouragement(testimony.id, encouragementId);
    } catch {
      setErrorMsg("Impossible de supprimer cet encouragement.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimony-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const maxScroll = el.scrollHeight - el.clientHeight;
          setScrollProgress(maxScroll > 0 ? Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)) : 0);
        }}
        className="relative w-full max-w-3xl bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm border-b border-[#E5DFD3] dark:border-stone-800">
          <div className="flex items-center justify-between gap-4 px-6 sm:px-10 py-5">
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400 min-w-0">
              <span className="text-[#78350F] dark:text-amber-500 whitespace-nowrap">
                {testimony.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{testimony.authorName}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{formatFrenchDate(testimony.createdAt)}</span>
              {testimony.status === 'private' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-stone-700 dark:text-stone-300 whitespace-nowrap">
                    <Lock className="w-3 h-3" />
                    Privé
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la lecture"
              className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78350F]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
            <div
              className="h-full bg-[#78350F] dark:bg-amber-500 transition-[width] duration-150 ease-out"
              style={{ width: `${scrollProgress}%` }}
            />
          </div>
        </div>

        <article className="px-6 sm:px-10 py-8 sm:py-10 space-y-8">
          <header className="space-y-4">
            <h2
              id="testimony-modal-title"
              className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-[1.15] text-balance"
            >
              {testimony.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                aria-pressed={isSpeaking}
                onClick={() => onToggleSpeak(testimony)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  isSpeaking
                    ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                    : 'bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Arrêter l'écoute</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Écouter le témoignage</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-pressed={largeText}
                onClick={() => setLargeText((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  largeText
                    ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                    : 'bg-white dark:bg-[#141210] text-stone-700 dark:text-stone-300 border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>{largeText ? 'Texte normal' : 'Grand texte'}</span>
              </button>

              {testimony.status === 'published' && (
                <button
                  type="button"
                  onClick={() => onShare(testimony)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] hover:border-stone-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Partager</span>
                </button>
              )}

              {testimony.status === 'published' && !isAuthor && (
                <button
                  type="button"
                  onClick={() => onReport(testimony)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Signaler</span>
                </button>
              )}

              {isAuthor && (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(testimony)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] hover:border-stone-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] hover:text-red-800 dark:hover:text-red-400 hover:border-red-300 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDelete(testimony)}
                        className="px-3 py-1.5 text-xs font-medium bg-red-800 text-white hover:bg-red-900 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Confirmer la suppression
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer whitespace-nowrap"
                      >
                        Annuler
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </header>

          {testimony.bibleVerse && (
            <blockquote className="py-5 border-y border-[#E5DFD3] dark:border-stone-800 text-center max-w-2xl mx-auto">
              <p className="font-serif text-xl sm:text-2xl italic text-stone-800 dark:text-stone-200 leading-relaxed">
                « {testimony.bibleVerse} »
              </p>
            </blockquote>
          )}

          <div
            className={`max-w-prose space-y-5 text-stone-800 dark:text-stone-200 transition-[font-size] duration-150 ${
              largeText ? 'text-[19px] leading-[1.85]' : 'text-[16px] leading-[1.75]'
            }`}
          >
            {testimony.story
              .split(/\n{2,}/)
              .map((paragraph) => paragraph.trim())
              .filter(Boolean)
              .map((paragraph, idx) => (
                <p
                  key={idx}
                  className={idx === 0 ? 'editorial-drop-cap whitespace-pre-line' : 'whitespace-pre-line'}
                >
                  {paragraph}
                </p>
              ))}
          </div>

          {testimony.status === 'published' && (
            <div className="pt-6 border-t border-[#E5DFD3] dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Unissez votre reconnaissance à ce récit en disant Amen.
              </p>
              <button
                type="button"
                disabled={isTogglingAmen}
                onClick={() => onToggleAmen(testimony)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                  hasAmen
                    ? 'bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#78350F] dark:border-amber-600'
                    : 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 border-stone-300 dark:border-stone-700 hover:border-[#78350F] hover:text-[#78350F] dark:hover:border-amber-500 dark:hover:text-amber-400'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${hasAmen ? 'fill-current' : ''}`}
                  strokeWidth={1.75}
                />
                <span>Amen</span>
                <span className="tabular-nums">({testimony.amensCount})</span>
              </button>
            </div>
          )}

          {testimony.status === 'published' && (
            <section className="pt-8 border-t border-[#E5DFD3] dark:border-stone-800 space-y-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                  Prières et encouragements
                </h3>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {encouragements.length} {encouragements.length > 1 ? 'messages' : 'message'}
                </span>
              </div>

              {encouragements.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-stone-400 italic">
                  Soyez la première personne à déposer une parole d'encouragement ou une prière d'action de grâce.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5DFD3] dark:divide-stone-800 border-y border-[#E5DFD3] dark:border-stone-800">
                  {encouragements.map((item) => (
                    <li key={item.id} className="py-4 flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-medium text-stone-800 dark:text-stone-200">
                            {item.authorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatFrenchDate(item.createdAt)}</span>
                        </div>
                        <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-line">
                          {item.message}
                        </p>
                      </div>
                      {currentUser?.uid === item.authorId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEncouragement(item.id)}
                          aria-label="Supprimer mon encouragement"
                          className="p-1.5 text-stone-400 hover:text-red-800 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleSubmitEncouragement} className="space-y-3">
                <label
                  htmlFor="encouragement-input"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Laisser un mot d'encouragement
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <textarea
                    id="encouragement-input"
                    rows={2}
                    maxLength={BLUEPRINT_LIMITS.ENCOURAGEMENT_MAX}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      currentUser && currentUser.emailVerified
                        ? 'Ex. Gloire à Dieu pour cette grâce, je me réjouis avec vous…'
                        : 'Connectez-vous pour encourager ce témoin…'
                    }
                    className="flex-1 bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap self-end sm:self-stretch disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {currentUser && currentUser.emailVerified
                        ? 'Envoyer'
                        : currentUser
                          ? "Valider l'e-mail"
                          : 'Se connecter'}
                    </span>
                  </button>
                </div>
                {errorMsg && (
                  <p className="text-xs text-red-800 dark:text-red-400" role="alert">
                    {errorMsg}
                  </p>
                )}
              </form>
            </section>
          )}
        </article>
      </div>
    </div>
  );
}
