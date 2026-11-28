import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  BLUEPRINT_LIMITS,
  getAuthErrorMessage,
  validateTestimonyInput,
} from '../lib/validation';
import { createTestimony, updateTestimony } from '../services/testimoniesService';
import {
  TESTIMONY_CATEGORIES,
  type Testimony,
  type TestimonyCategory,
  type TestimonyStatus,
} from '../types/testimony';

export interface TestimonyComposerPrefill {
  title?: string;
  story?: string;
  bibleVerse?: string;
  category?: TestimonyCategory;
}

interface TestimonyComposerModalProps {
  isOpen: boolean;
  editingTestimony: Testimony | null;
  prefill?: TestimonyComposerPrefill | null;
  currentUser: User | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSaved: (message: string) => void;
}

export function TestimonyComposerModal({
  isOpen,
  editingTestimony,
  prefill,
  currentUser,
  onClose,
  onSignIn,
  onSaved,
}: TestimonyComposerModalProps) {
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [category, setCategory] = useState<TestimonyCategory>('Guérison');
  const [bibleVerse, setBibleVerse] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [status, setStatus] = useState<TestimonyStatus>('published');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(isOpen, panelRef, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingTestimony) {
      setTitle(editingTestimony.title);
      setStory(editingTestimony.story);
      setCategory(editingTestimony.category);
      setBibleVerse(editingTestimony.bibleVerse);
      setIsAnonymous(editingTestimony.isAnonymous);
      setAuthorName(
        editingTestimony.isAnonymous
          ? currentUser?.displayName || ''
          : editingTestimony.authorName
      );
      setStatus(editingTestimony.status);
    } else {
      setTitle((prefill?.title || '').slice(0, BLUEPRINT_LIMITS.TITLE_MAX));
      setStory((prefill?.story || '').slice(0, BLUEPRINT_LIMITS.STORY_MAX));
      setCategory(prefill?.category || 'Guérison');
      setBibleVerse((prefill?.bibleVerse || '').slice(0, BLUEPRINT_LIMITS.BIBLE_VERSE_MAX));
      setIsAnonymous(false);
      setAuthorName(
        currentUser?.displayName ||
          currentUser?.email?.split('@')[0] ||
          ''
      );
      setStatus('published');
    }
  }, [isOpen, editingTestimony, prefill, currentUser]);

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
      story,
      category,
      bibleVerse,
      status,
    };

    const validationError = validateTestimonyInput(input);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (editingTestimony) {
        await updateTestimony(editingTestimony.id, input);
        onSaved('Votre témoignage a été mis à jour.');
      } else {
        await createTestimony(currentUser.uid, input);
        onSaved(
          status === 'published'
            ? 'Merci pour votre témoignage. Il est désormais visible par la communauté.'
            : 'Votre témoignage a été enregistré dans votre journal privé.'
        );
      }
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg("Une erreur s'est produite lors de l'enregistrement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-2xl bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm px-6 sm:px-8 py-5 border-b border-[#E5DFD3] dark:border-stone-800">
          <h2
            id="composer-modal-title"
            className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100"
          >
            {editingTestimony ? 'Modifier votre témoignage' : 'Déposer un témoignage'}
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
              Pour préserver la bienveillance et l'authenticité des témoignages partagés sur Récits de Grâce, connectez-vous simplement avec votre compte Google. Vous pourrez choisir de publier sous votre nom ou de manière anonyme.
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
                  htmlFor="testimony-title"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Titre du témoignage
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {title.length}/{BLUEPRINT_LIMITS.TITLE_MAX}
                </span>
              </div>
              <input
                id="testimony-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Une paix inattendue au cœur de l'épreuve"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-stone-800 dark:text-stone-200">
                Thème principal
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
                  htmlFor="testimony-story"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Ce que Dieu a accompli
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {story.length}/{BLUEPRINT_LIMITS.STORY_MAX}
                </span>
              </div>
              <textarea
                id="testimony-story"
                required
                rows={7}
                maxLength={BLUEPRINT_LIMITS.STORY_MAX}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Racontez ce que vous traversiez, comment vous avez prié ou espéré, et ce que Dieu a fait pour vous…"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-3 text-sm leading-relaxed text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="testimony-verse"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Verset d'appui <span className="text-stone-400 font-normal">(facultatif)</span>
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {bibleVerse.length}/{BLUEPRINT_LIMITS.BIBLE_VERSE_MAX}
                </span>
              </div>
              <input
                id="testimony-verse"
                type="text"
                maxLength={BLUEPRINT_LIMITS.BIBLE_VERSE_MAX}
                value={bibleVerse}
                onChange={(e) => setBibleVerse(e.target.value)}
                placeholder="Ex. Psaume 34:5 — J'ai cherché l'Éternel, et il m'a répondu"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-6 pt-2 border-t border-[#E5DFD3] dark:border-stone-800">
              <div className="space-y-3">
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
                  <span>Publier anonymement (« Un témoin »)</span>
                </label>
                {!isAnonymous && (
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.AUTHOR_NAME_MAX}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Votre prénom ou pseudonyme"
                    className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                  />
                )}
              </div>

              <div className="space-y-3">
                <span className="block text-sm font-medium text-stone-800 dark:text-stone-200">
                  Visibilité
                </span>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer">
                    <input
                      type="radio"
                      name="testimony-status"
                      checked={status === 'published'}
                      onChange={() => setStatus('published')}
                      className="accent-[#78350F] dark:accent-amber-500 w-4 h-4"
                    />
                    <span>Publier pour la communauté</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer">
                    <input
                      type="radio"
                      name="testimony-status"
                      checked={status === 'private'}
                      onChange={() => setStatus('private')}
                      className="accent-[#78350F] dark:accent-amber-500 w-4 h-4"
                    />
                    <span>Garder en privé dans mon journal</span>
                  </label>
                </div>
              </div>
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
                  : editingTestimony
                    ? 'Enregistrer les modifications'
                    : status === 'published'
                      ? 'Publier le témoignage'
                      : 'Enregistrer en privé'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
