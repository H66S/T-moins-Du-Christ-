import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  BLUEPRINT_LIMITS,
  getAuthErrorMessage,
  validatePrayerRequestInput,
} from '../lib/validation';
import { createPrayerRequest, updatePrayerRequest } from '../services/prayersService';
import {
  TESTIMONY_CATEGORIES,
  type PrayerRequest,
  type TestimonyCategory,
} from '../types/testimony';

interface PrayerComposerModalProps {
  isOpen: boolean;
  editingRequest?: PrayerRequest | null;
  currentUser: User | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSaved: (message: string) => void;
}

export function PrayerComposerModal({
  isOpen,
  editingRequest,
  currentUser,
  onClose,
  onSignIn,
  onSaved,
}: PrayerComposerModalProps) {
  const [title, setTitle] = useState('');
  const [request, setRequest] = useState('');
  const [category, setCategory] = useState<TestimonyCategory>('Paix');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(isOpen, panelRef, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingRequest) {
      setTitle(editingRequest.title);
      setRequest(editingRequest.request);
      setCategory(editingRequest.category);
      setIsAnonymous(editingRequest.isAnonymous);
      setAuthorName(
        editingRequest.isAnonymous
          ? currentUser?.displayName || ''
          : editingRequest.authorName
      );
    } else {
      setTitle('');
      setRequest('');
      setCategory('Paix');
      setIsAnonymous(false);
      setAuthorName(
        currentUser?.displayName || currentUser?.email?.split('@')[0] || ''
      );
    }
  }, [isOpen, editingRequest, currentUser]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await onSignIn();
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      await handleGoogleLogin();
      return;
    }

    const input = {
      authorName,
      isAnonymous,
      title,
      request,
      category,
    };

    const validationError = validatePrayerRequestInput(input);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingRequest) {
        await updatePrayerRequest(editingRequest.id, input);
        onSaved('Votre sujet de prière a été mis à jour.');
      } else {
        await createPrayerRequest(currentUser.uid, input);
        onSaved('Votre sujet de prière a été confié à la communauté.');
      }
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg("Impossible d'enregistrer votre sujet de prière pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-composer-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-2xl bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm px-6 sm:px-8 py-5 border-b border-[#E5DFD3] dark:border-stone-800">
          <h2
            id="prayer-composer-title"
            className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100"
          >
            {editingRequest ? 'Modifier ce sujet de prière' : 'Envoyer un sujet de prière'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire"
            className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!currentUser ? (
          <div className="p-8 sm:p-10 space-y-6">
            <p className="text-base leading-relaxed text-stone-700 dark:text-stone-300">
              Connectez-vous avec votre compte Google pour déposer votre sujet de prière et demander à la communauté de prier avec vous. Vous pouvez choisir de rester anonyme.
            </p>
            {errorMsg && (
              <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                {errorMsg}
              </p>
            )}
            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleLogin}
                className="px-6 py-3 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {signingIn ? 'Connexion en cours…' : 'Continuer avec Google'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="prayer-title"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Objet de la prière
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {title.length}/{BLUEPRINT_LIMITS.PRAYER_TITLE_MAX}
                </span>
              </div>
              <input
                id="prayer-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.PRAYER_TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Guérison et sérénité avant une opération"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-stone-800 dark:text-stone-200">
                Thème
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TESTIMONY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      category === cat
                        ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                        : 'bg-white dark:bg-[#141210] text-stone-700 dark:text-stone-300 border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="prayer-request"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Votre demande de prière
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {request.length}/{BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX}
                </span>
              </div>
              <textarea
                id="prayer-request"
                required
                rows={5}
                maxLength={BLUEPRINT_LIMITS.PRAYER_REQUEST_MAX}
                value={request}
                onChange={(e) => setRequest(e.target.value)}
                placeholder="Partagez ce pour quoi vous souhaitez que la communauté prie avec vous…"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-3 text-sm leading-relaxed text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-[#E5DFD3] dark:border-stone-800">
              <span className="block text-sm font-medium text-stone-800 dark:text-stone-200">
                Signature
              </span>
              <label className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="accent-[#78350F] dark:accent-amber-500 w-4 h-4"
                />
                <span>Demander anonymement (« Un membre »)</span>
              </label>
              {!isAnonymous && (
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.AUTHOR_NAME_MAX}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Votre prénom ou pseudonyme"
                  className="w-full sm:w-80 bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                />
              )}
            </div>

            {errorMsg && (
              <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5DFD3] dark:border-stone-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Enregistrement…'
                  : editingRequest
                    ? 'Enregistrer les modifications'
                    : 'Confier ce sujet à la prière'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
