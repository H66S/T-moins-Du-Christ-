import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Flag, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  BLUEPRINT_LIMITS,
  getAuthErrorMessage,
  validateReportDetails,
} from '../lib/validation';
import { submitContentReport } from '../services/reportsService';
import type { ReportReason, ReportTargetType } from '../types/testimony';

interface ReportModalProps {
  target: {
    type: ReportTargetType;
    id: string;
    title: string;
  } | null;
  currentUser: User | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSubmitted: (message: string) => void;
}

const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'inappropriate', label: 'Contenu offensant ou inapproprié' },
  { value: 'spam', label: 'Publicité, lien indésirable ou spam' },
  { value: 'offtopic', label: 'Hors sujet par rapport à la vocation du lieu' },
  { value: 'other', label: 'Autre motif' },
];

export function ReportModal({
  target,
  currentUser,
  onClose,
  onSignIn,
  onSubmitted,
}: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('inappropriate');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(Boolean(target), panelRef, onClose);

  useEffect(() => {
    if (!target) return;
    setReason('inappropriate');
    setDetails('');
    setErrorMsg(null);
  }, [target]);

  if (!target) return null;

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

    const validationError = validateReportDetails(reason, details);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await submitContentReport(
        currentUser.uid,
        target.type,
        target.id,
        target.title,
        reason,
        details
      );
      onSubmitted('Merci. Ce contenu a été signalé à la modération.');
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg("Impossible d'envoyer ce signalement pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-lg bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm px-6 py-4 border-b border-[#E5DFD3] dark:border-stone-800">
          <div className="flex items-center gap-2 text-[#78350F] dark:text-amber-500">
            <Flag className="w-4 h-4" />
            <h2
              id="report-modal-title"
              className="font-serif text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-100"
            >
              Signaler un contenu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire de signalement"
            className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!currentUser ? (
          <div className="p-6 sm:p-8 space-y-5">
            <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              Pour prévenir les abus, veuillez vous connecter avec votre compte Google avant d'envoyer un signalement à l'équipe de modération.
            </p>
            {errorMsg && (
              <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                {errorMsg}
              </p>
            )}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleLogin}
                className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {signingIn ? 'Connexion…' : 'Continuer avec Google'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="py-2.5 border-y border-[#E5DFD3] dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400">
              <span className="font-medium text-stone-800 dark:text-stone-200">
                {target.type === 'prayer' ? 'Sujet de prière' : 'Témoignage'} :
              </span>{' '}
              <span className="italic">{target.title}</span>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="text-sm font-medium text-stone-800 dark:text-stone-200">
                Motif du signalement
              </legend>
              <div className="space-y-2 pt-1">
                {REPORT_REASONS.map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={item.value}
                      checked={reason === item.value}
                      onChange={() => setReason(item.value)}
                      className="accent-[#78350F] dark:accent-amber-500 w-4 h-4"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="report-details"
                  className="text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Précisions <span className="text-stone-400 font-normal">(facultatif)</span>
                </label>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {details.length}/{BLUEPRINT_LIMITS.REPORT_DETAILS_MAX}
                </span>
              </div>
              <textarea
                id="report-details"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.REPORT_DETAILS_MAX}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Expliquez brièvement pourquoi ce contenu nécessite une vérification…"
                className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
              />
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
                className="px-4 py-2 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Envoi…' : 'Envoyer le signalement'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
