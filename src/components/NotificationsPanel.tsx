import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, HandHeart, Heart, Trash2, X } from 'lucide-react';
import type { UserNotification } from '../types/testimony';

interface NotificationsPanelProps {
  notifications: UserNotification[];
  unreadCount: number;
  onSelectNotification: (notification: UserNotification) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (notificationId: string) => void;
  onClearRead: () => void;
}

function formatRelativeFrenchTime(timestamp: UserNotification['createdAt']): string {
  if (!timestamp) return "À l'instant";
  const diffMs = Math.max(0, Date.now() - timestamp.toMillis());
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `Il y a ${diffDays} j`;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
  }).format(timestamp.toDate());
}

export function NotificationsPanel({
  notifications,
  unreadCount,
  onSelectNotification,
  onMarkAllRead,
  onDeleteNotification,
  onClearRead,
}: NotificationsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const hasReadItems = notifications.some((n) => n.read);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} non ${unreadCount > 1 ? 'lues' : 'lue'})`
            : 'Notifications'
        }
        className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 border text-xs font-medium transition-colors cursor-pointer ${
          isOpen
            ? 'bg-[#F3EFE7] dark:bg-[#1E1B18] border-[#78350F] dark:border-amber-500 text-[#78350F] dark:text-amber-400'
            : 'bg-white dark:bg-[#1E1B18] border-[#E5DFD3] dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400'
        }`}
      >
        <Bell className="w-4 h-4" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 text-[11px] font-semibold leading-none px-1.5 py-0.5 tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Centre de notifications"
          className="fixed left-4 right-4 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 z-50 bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-700 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5DFD3] dark:border-stone-800">
            <div>
              <h2 className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100 leading-none">
                Notifications
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
                {unreadCount > 0
                  ? `${unreadCount} non ${unreadCount > 1 ? 'lues' : 'lue'}`
                  : 'Tout est à jour'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#78350F] dark:text-amber-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Tout lire</span>
                </button>
              )}
              {hasReadItems && (
                <button
                  type="button"
                  onClick={onClearRead}
                  className="text-[11px] font-medium text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer whitespace-nowrap"
                >
                  Effacer lues
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer les notifications"
                className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#E5DFD3] dark:divide-stone-800">
            {notifications.length === 0 ? (
              <div className="px-5 py-8 text-center space-y-2">
                <Bell
                  className="w-6 h-6 text-stone-400 dark:text-stone-500 mx-auto"
                  strokeWidth={1.5}
                />
                <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                  Aucune notification pour l'instant
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  Vous serez prévenu ici en temps réel lorsqu'un membre priera pour l'un de vos sujets ou dira « Amen » sur votre témoignage.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isPrayer = item.type === 'prayer_heard';
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 px-4 py-3.5 transition-colors ${
                      !item.read
                        ? 'bg-[#F3EFE7]/85 dark:bg-[#27221D]'
                        : 'bg-white dark:bg-[#1E1B18]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 p-1.5 border shrink-0 ${
                        isPrayer
                          ? 'border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-[#78350F] dark:text-amber-400'
                          : 'border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-[#78350F] dark:text-amber-400'
                      }`}
                    >
                      {isPrayer ? (
                        <HandHeart className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Heart className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onSelectNotification(item);
                      }}
                      className="flex-1 min-w-0 text-left space-y-1 cursor-pointer group"
                    >
                      <p className="text-xs leading-snug text-stone-800 dark:text-stone-200">
                        <strong className="font-semibold text-stone-900 dark:text-stone-100">
                          {item.actorName}
                        </strong>{' '}
                        {isPrayer
                          ? 'a prié pour votre sujet :'
                          : 'a laissé un Amen sur votre témoignage :'}
                      </p>
                      <p className="font-serif text-sm font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#78350F] dark:group-hover:text-amber-400 truncate">
                        « {item.targetTitle} »
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                        <span>{formatRelativeFrenchTime(item.createdAt)}</span>
                        {!item.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#78350F] dark:text-amber-400">
                              Nouveau
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteNotification(item.id)}
                      aria-label="Supprimer cette notification"
                      title="Supprimer"
                      className="p-1 text-stone-400 hover:text-red-800 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
