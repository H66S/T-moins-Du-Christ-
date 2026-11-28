import { useRef, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';

export function PWAInstallButton({ className = '' }: { className?: string }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(showIOSGuide, modalRef, () => setShowIOSGuide(false));

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isIOS && !isInstallable) {
      setShowIOSGuide(true);
      return;
    }
    await install();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap ${className}`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Installer l'application</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            ref={modalRef}
            className="w-full max-w-md bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="ios-pwa-title"
                className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100"
              >
                Installer sur iPhone ou iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fermer les instructions"
                className="p-1.5 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-stone-700 dark:text-stone-300">
              <li className="flex items-start gap-2.5">
                <span className="font-semibold text-[#78350F] dark:text-amber-500">1.</span>
                <span>
                  Appuyez sur le bouton <Share className="inline w-4 h-4 mx-0.5" />{' '}
                  <strong>Partager</strong> dans la barre de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-semibold text-[#78350F] dark:text-amber-500">2.</span>
                <span>
                  Faites défiler vers le bas puis choisissez{' '}
                  <strong>Sur l'écran d'accueil</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-semibold text-[#78350F] dark:text-amber-500">3.</span>
                <span>
                  Appuyez sur <strong>Ajouter</strong> en haut à droite.
                </span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C1917] dark:bg-stone-800 text-[#FBF9F5] border border-stone-700 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>Mode hors ligne — Lecture des contenus enregistrés</span>
    </div>
  );
}
