import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type User,
} from 'firebase/auth';
import { Check, Copy, Eye, EyeOff, KeyRound, MailCheck, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  BLUEPRINT_LIMITS,
  generateMemberCode,
  getAuthErrorMessage,
  sanitizeText,
} from '../lib/validation';

export type AuthModalMode = 'login' | 'register' | 'forgot' | 'verify';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  currentUser: User | null;
  memberCode: string | null;
  onClose: () => void;
  onAuthenticated: (message: string) => void;
  onVerifiedRefresh: () => Promise<boolean>;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  currentUser,
  memberCode,
  onClose,
  onAuthenticated,
  onVerifiedRefresh,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [assignedCode, setAssignedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [verificationResent, setVerificationResent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(isOpen, panelRef, onClose);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setResetSent(false);
    setVerificationResent(false);
    setCopiedCode(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);

    if (currentUser && !currentUser.emailVerified) {
      setMode('verify');
      setEmail(currentUser.email || '');
      setAssignedCode(memberCode || generateMemberCode(currentUser.uid));
    } else {
      setMode(initialMode);
      setAssignedCode(memberCode);
    }
  }, [isOpen, initialMode, currentUser, memberCode]);

  if (!isOpen) return null;

  const activeIdentifier =
    assignedCode ||
    memberCode ||
    (currentUser ? generateMemberCode(currentUser.uid) : null);

  const handleCopyIdentifier = async () => {
    if (!activeIdentifier) return;
    try {
      await navigator.clipboard.writeText(activeIdentifier);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Veuillez saisir votre adresse e-mail et votre mot de passe.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const code = generateMemberCode(cred.user.uid);
      setAssignedCode(code);

      if (!cred.user.emailVerified) {
        setMode('verify');
      } else {
        onAuthenticated(`Connexion réussie. Identifiant : ${code}`);
        onClose();
      }
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Veuillez indiquer une adresse e-mail valide.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Votre mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const cleanName = sanitizeText(displayName, BLUEPRINT_LIMITS.AUTHOR_NAME_MAX);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      const code = generateMemberCode(cred.user.uid);
      setAssignedCode(code);

      try {
        await sendEmailVerification(cred.user);
      } catch (verifErr) {
        console.error(verifErr);
      }

      setMode('verify');
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Veuillez indiquer votre adresse e-mail.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSent(true);
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const code = generateMemberCode(cred.user.uid);
      onAuthenticated(`Bienvenue ! Votre identifiant : ${code}`);
      onClose();
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setVerificationResent(true);
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const verified = await onVerifiedRefresh();
      if (verified) {
        onAuthenticated(
          `Compte activé ! Votre identifiant : ${activeIdentifier || ''}`.trim()
        );
        onClose();
      } else {
        setErrorMsg(
          "Votre adresse e-mail n'est pas encore confirmée. Cliquez sur le lien reçu dans votre boîte mail (vérifiez les spams), puis réessayez."
        );
      }
    } catch (err) {
      setErrorMsg(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-md bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm px-6 py-4 border-b border-[#E5DFD3] dark:border-stone-800">
          <div className="flex items-center gap-2 text-[#78350F] dark:text-amber-500">
            <KeyRound className="w-4 h-4" />
            <h2
              id="auth-modal-title"
              className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100"
            >
              {mode === 'login' && 'Connexion'}
              {mode === 'register' && 'Première connexion'}
              {mode === 'forgot' && 'Mot de passe oublié'}
              {mode === 'verify' && 'Votre identifiant & validation'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de connexion"
            className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {(mode === 'login' || mode === 'register') && (
            <div
              role="tablist"
              aria-label="Mode de connexion"
              className="grid grid-cols-2 p-1 bg-[#F3EFE7] dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#1E1B18] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#1E1B18] text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Première connexion
              </button>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-login-email"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Adresse e-mail
                </label>
                <input
                  id="auth-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-login-password"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <input
                    id="auth-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                    className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 pl-3.5 pr-10 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setResetSent(false);
                    setErrorMsg(null);
                  }}
                  className="text-xs font-medium text-[#78350F] dark:text-amber-400 hover:underline underline-offset-4 cursor-pointer"
                >
                  Mot de passe oublié ?
                </button>
              </div>

              {errorMsg && (
                <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Connexion…' : 'Se connecter'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Définissez votre mot de passe deux fois pour créer votre espace personnel. Un identifiant unique vous sera immédiatement attribué.
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-register-email"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Adresse e-mail
                </label>
                <input
                  id="auth-register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-register-name"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Prénom ou pseudonyme{' '}
                  <span className="text-stone-400 font-normal">(facultatif)</span>
                </label>
                <input
                  id="auth-register-name"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.AUTHOR_NAME_MAX}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex. Marie"
                  className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-register-password"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Mot de passe <span className="text-stone-400 font-normal">(6 caractères min.)</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choisissez un mot de passe"
                    className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 pl-3.5 pr-10 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-register-confirm"
                  className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                >
                  Confirmer le mot de passe (2e saisie)
                </label>
                <div className="relative">
                  <input
                    id="auth-register-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Réécrivez le même mot de passe"
                    className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 pl-3.5 pr-10 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={
                      showConfirmPassword
                        ? 'Masquer la confirmation'
                        : 'Afficher la confirmation'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-xs text-red-800 dark:text-red-400">
                    Les deux mots de passe ne sont pas identiques.
                  </p>
                )}
              </div>

              {errorMsg && (
                <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Création du compte…' : 'Créer mon compte'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-4">
              {resetSent ? (
                <div className="border border-[#E5DFD3] dark:border-stone-700 bg-[#F3EFE7] dark:bg-[#141210] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#14532D] dark:text-emerald-400">
                    <MailCheck className="w-5 h-5" />
                    <h3 className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
                      Lien envoyé par e-mail
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                    Si un compte correspond à <strong className="font-medium">{email}</strong>, un message contenant le lien de réinitialisation de votre mot de passe vient d'être envoyé. Pensez à vérifier vos courriers indésirables.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setResetSent(false);
                      setErrorMsg(null);
                    }}
                    className="px-4 py-2 text-xs font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 cursor-pointer"
                  >
                    Retour à la connexion
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    Saisissez l'adresse e-mail de votre compte pour recevoir un lien vous permettant de définir un nouveau mot de passe.
                  </p>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-forgot-email"
                      className="block text-sm font-medium text-stone-800 dark:text-stone-200"
                    >
                      Adresse e-mail
                    </label>
                    <input
                      id="auth-forgot-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vous@exemple.com"
                      className="w-full bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-sm text-red-800 dark:text-red-400" role="alert">
                      {errorMsg}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className="text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                    >
                      Retour à la connexion
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? 'Envoi…' : 'Envoyer le lien'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {mode === 'verify' && (
            <div className="space-y-5">
              {activeIdentifier && (
                <div className="border border-[#E5DFD3] dark:border-stone-700 bg-[#F3EFE7] dark:bg-[#141210] p-4 space-y-2">
                  <p className="text-xs font-medium text-[#78350F] dark:text-amber-500">
                    Votre identifiant personnel attribué
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xl font-semibold tracking-wider text-stone-900 dark:text-stone-100">
                      {activeIdentifier}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyIdentifier()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#1E1B18] text-stone-800 dark:text-stone-200 hover:border-[#78350F] cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-emerald-400" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[#78350F] dark:text-amber-500">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Confirmez votre adresse e-mail pour activer l'accès complet
                  </p>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  Un e-mail de confirmation a été envoyé à{' '}
                  <strong className="font-medium text-stone-900 dark:text-stone-100">
                    {currentUser?.email || email}
                  </strong>
                  . Ouvrez le lien reçu dans votre boîte mail (ou dans vos courriers indésirables), puis cliquez ci-dessous pour accéder à toutes les fonctionnalités.
                </p>
              </div>

              {verificationResent && (
                <p className="text-xs font-medium text-[#14532D] dark:text-emerald-400">
                  Un nouveau lien de confirmation vient d'être envoyé.
                </p>
              )}

              {errorMsg && (
                <p className="text-xs sm:text-sm text-red-800 dark:text-red-400" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCheckVerification()}
                  className="w-full py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Vérification…'
                    : "J'ai validé mon e-mail — Continuer"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleResendVerification()}
                  className="w-full py-2 text-xs font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-stone-700 dark:text-stone-300 hover:border-[#78350F] cursor-pointer disabled:opacity-60"
                >
                  Renvoyer l'e-mail de confirmation
                </button>
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <>
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[#E5DFD3] dark:border-stone-800" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-[#FBF9F5] dark:bg-[#1E1B18] px-3 text-xs text-stone-500 dark:text-stone-400">
                    ou
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-2.5 text-xs sm:text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 transition-colors cursor-pointer disabled:opacity-60"
              >
                Continuer avec Google
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
