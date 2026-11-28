import { useEffect, useState } from 'react';
import { Check, ShieldAlert, Trash2, XCircle } from 'lucide-react';
import {
  deleteContentReport,
  subscribeContentReports,
  updateContentReportStatus,
} from '../services/reportsService';
import { deletePrayerRequest } from '../services/prayersService';
import { deleteTestimony } from '../services/testimoniesService';
import type { ContentReport, ReportReason } from '../types/testimony';
import { formatFrenchDate } from './TestimonyModal';

interface AdminModerationPanelProps {
  onNotify: (message: string) => void;
  onInspectTarget?: (type: 'testimony' | 'prayer', targetId: string) => void;
}

const REASON_LABELS: Record<ReportReason, string> = {
  inappropriate: 'Inapproprié',
  spam: 'Spam / publicité',
  offtopic: 'Hors sujet',
  other: 'Autre motif',
};

export function AdminModerationPanel({
  onNotify,
  onInspectTarget,
}: AdminModerationPanelProps) {
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTargetDeleteId, setConfirmTargetDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeContentReports(
      (items) => {
        setReports(items);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSetStatus = async (report: ContentReport, status: 'resolved' | 'dismissed') => {
    setBusyId(report.id);
    try {
      await updateContentReportStatus(report.id, status);
      onNotify(
        status === 'resolved'
          ? 'Signalement marqué comme résolu.'
          : 'Signalement classé sans suite.'
      );
    } catch {
      onNotify('Impossible de mettre à jour ce signalement.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFlaggedTarget = async (report: ContentReport) => {
    setBusyId(report.id);
    try {
      if (report.targetType === 'prayer') {
        await deletePrayerRequest(report.targetId);
      } else {
        await deleteTestimony(report.targetId);
      }
      await updateContentReportStatus(report.id, 'resolved');
      setConfirmTargetDeleteId(null);
      onNotify('Le contenu signalé a été supprimé et le signalement résolu.');
    } catch {
      onNotify("Ce contenu n'existe plus ou n'a pas pu être supprimé.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    setBusyId(reportId);
    try {
      await deleteContentReport(reportId);
      onNotify('Signalement archivé.');
    } catch {
      onNotify('Impossible de supprimer ce signalement.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = reports.filter((r) => r.status === 'pending').length;

  return (
    <section
      aria-labelledby="admin-moderation-heading"
      className="border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7]/80 dark:bg-[#1E1B18] p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] dark:border-stone-800 pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-[#78350F] dark:text-amber-500" />
          <div>
            <h3
              id="admin-moderation-heading"
              className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100"
            >
              Modération de la communauté
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Espace réservé à l'administration · {pendingCount}{' '}
              {pendingCount > 1 ? 'signalements en attente' : 'signalement en attente'}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Chargement des signalements…
        </p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-stone-600 dark:text-stone-400 italic">
          Aucun signalement en cours. La communauté est sereine.
        </p>
      ) : (
        <ul className="divide-y divide-[#E5DFD3] dark:divide-stone-800">
          {reports.map((report) => {
            const isBusy = busyId === report.id;
            const statusLabel =
              report.status === 'pending'
                ? 'En attente'
                : report.status === 'resolved'
                  ? 'Résolu'
                  : 'Classé sans suite';

            return (
              <li key={report.id} className="py-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                    <span className="font-semibold text-[#78350F] dark:text-amber-500">
                      {report.targetType === 'prayer' ? 'Sujet de prière' : 'Témoignage'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Motif : {REASON_LABELS[report.reason]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFrenchDate(report.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        report.status === 'pending'
                          ? 'text-amber-800 dark:text-amber-400'
                          : 'text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  {onInspectTarget && (
                    <button
                      type="button"
                      onClick={() => onInspectTarget(report.targetType, report.targetId)}
                      className="text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer"
                    >
                      Voir le contenu
                    </button>
                  )}
                </div>

                <p className="font-serif text-lg font-medium text-stone-900 dark:text-stone-100">
                  {report.targetTitle}
                </p>

                {report.details && (
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-800 p-3">
                    {report.details}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {report.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSetStatus(report, 'dismissed')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#141210] text-stone-700 dark:text-stone-300 border border-[#E5DFD3] dark:border-stone-700 hover:border-stone-400 cursor-pointer disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Classer sans suite</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSetStatus(report, 'resolved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 border border-[#E5DFD3] dark:border-stone-700 hover:border-[#78350F] cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Marquer résolu</span>
                      </button>

                      {confirmTargetDeleteId !== report.id ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmTargetDeleteId(report.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-800 dark:text-red-400 bg-white dark:bg-[#141210] border border-red-200 dark:border-red-900/60 hover:border-red-500 cursor-pointer disabled:opacity-60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Retirer le contenu</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRemoveFlaggedTarget(report)}
                            className="px-3 py-1.5 text-xs font-medium bg-red-800 text-white hover:bg-red-900 cursor-pointer disabled:opacity-60"
                          >
                            Confirmer le retrait
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTargetDeleteId(null)}
                            className="px-2 py-1.5 text-xs text-stone-600 dark:text-stone-400 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {report.status !== 'pending' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteReport(report.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-red-800 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer l'archive</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
