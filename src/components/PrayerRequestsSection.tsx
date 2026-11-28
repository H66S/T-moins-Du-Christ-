import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Flag,
  HandHeart,
  Pencil,
  PenLine,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { formatFrenchDate } from './TestimonyModal';
import {
  TESTIMONY_CATEGORIES,
  type PrayerCommitmentStage,
  type PrayerRequest,
  type TestimonyCategory,
} from '../types/testimony';

interface PrayerRequestsSectionProps {
  prayerRequests: PrayerRequest[];
  loading: boolean;
  hasMore: boolean;
  highlightedRequestId?: string | null;
  currentUser: User | null;
  commitments: Map<string, PrayerCommitmentStage>;
  busyRequestIds: Set<string>;
  onOpenComposer: () => void;
  onEditRequest: (request: PrayerRequest) => void;
  onLoadMore: () => void;
  onAcceptToPray: (request: PrayerRequest) => void;
  onConfirmPrayerHeard: (request: PrayerRequest) => void;
  onToggleAnswered: (request: PrayerRequest) => void;
  onTestifyFromPrayer: (request: PrayerRequest) => void;
  onShareRequest: (request: PrayerRequest) => void;
  onReportRequest: (request: PrayerRequest) => void;
  onDeleteRequest: (request: PrayerRequest) => void;
}

type PrayerFilter = 'all' | 'open' | 'answered';

export function PrayerRequestsSection({
  prayerRequests,
  loading,
  hasMore,
  highlightedRequestId,
  currentUser,
  commitments,
  busyRequestIds,
  onOpenComposer,
  onEditRequest,
  onLoadMore,
  onAcceptToPray,
  onConfirmPrayerHeard,
  onToggleAnswered,
  onTestifyFromPrayer,
  onShareRequest,
  onReportRequest,
  onDeleteRequest,
}: PrayerRequestsSectionProps) {
  const [filter, setFilter] = useState<PrayerFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<'Tous' | TestimonyCategory>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prayerRequests.filter((item) => {
      if (filter === 'open' && item.status !== 'open') return false;
      if (filter === 'answered' && item.status !== 'answered') return false;
      if (selectedCategory !== 'Tous' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.request.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q)
      );
    });
  }, [filter, prayerRequests, searchQuery, selectedCategory]);

  return (
    <section
      id="prieres"
      aria-labelledby="prayer-section-heading"
      className="max-w-6xl mx-auto px-6 py-14 border-t border-[#E5DFD3] dark:border-stone-800 mt-10 space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-sm font-medium text-[#78350F] dark:text-amber-500">
            Intercession fraternelle
          </p>
          <h2
            id="prayer-section-heading"
            className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-tight text-balance"
          >
            Sujets de prière de la communauté
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-400">
            Déposez un fardeau pour que d'autres prient à vos côtés. Choisissez un sujet, engagez-vous à prier, puis confirmez votre prière en cliquant sur « Dieu a déjà entendu tes prières ».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenComposer}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Envoyer un sujet de prière</span>
          </button>
        </div>
      </div>

      {/* Search + Status Filter + Theme Filter */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 self-start">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Tous ({prayerRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('open')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'open'
                  ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              À porter
            </button>
            <button
              type="button"
              onClick={() => setFilter('answered')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'answered'
                  ? 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Exaucés
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un sujet de prière…"
              aria-label="Rechercher un sujet de prière"
              className="w-full sm:w-64 bg-white dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-700 pl-10 pr-4 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#78350F] dark:focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['Tous', ...TESTIMONY_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#1C1917] dark:border-amber-600'
                  : 'bg-white dark:bg-[#1E1B18] text-stone-700 dark:text-stone-300 border-[#E5DFD3] dark:border-stone-800 hover:border-stone-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2].map((skeleton) => (
            <div
              key={skeleton}
              className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-7 space-y-4 animate-pulse"
            >
              <div className="h-3 w-36 bg-stone-200 dark:bg-stone-700" />
              <div className="h-6 w-2/3 bg-stone-200 dark:bg-stone-700" />
              <div className="h-4 w-full bg-stone-100 dark:bg-stone-800" />
            </div>
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-8 sm:p-10 text-center space-y-4">
          <HandHeart className="w-7 h-7 text-[#78350F] dark:text-amber-500 mx-auto" strokeWidth={1.5} />
          <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
            {searchQuery || selectedCategory !== 'Tous' || filter !== 'all'
              ? 'Aucun sujet ne correspond à ces critères'
              : 'Aucun sujet de prière pour le moment'}
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
            {searchQuery || selectedCategory !== 'Tous' || filter !== 'all'
              ? 'Essayez de modifier votre recherche ou de réinitialiser les filtres.'
              : 'Confiez votre sujet à la prière de la communauté afin que des frères et sœurs prient avec vous.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {(searchQuery || selectedCategory !== 'Tous' || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSelectedCategory('Tous');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400 cursor-pointer"
              >
                Tout afficher
              </button>
            )}
            <button
              type="button"
              onClick={onOpenComposer}
              className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
            >
              Envoyer un sujet de prière
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {filteredRequests.map((item) => {
              const stage = commitments.get(item.id);
              const isBusy = busyRequestIds.has(item.id);
              const isAuthor = currentUser?.uid === item.authorId;
              const isHighlighted = highlightedRequestId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;

              const isAnswered = item.status === 'answered';

              return (
                <article
                  key={item.id}
                  id={`prayer-${item.id}`}
                  className={`border p-7 flex flex-col justify-between gap-6 transition-[transform,box-shadow,border-color,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-12px_rgba(28,25,23,0.12)] ${
                    isHighlighted
                      ? 'bg-white dark:bg-[#1E1B18] border-[#78350F] dark:border-amber-500 ring-1 ring-[#78350F]/30 dark:ring-amber-500/30'
                      : isAnswered
                        ? 'bg-white dark:bg-[#1E1B18] border-[#E5DFD3] dark:border-stone-800 border-t-2 border-t-[#78350F] dark:border-t-amber-500'
                        : 'bg-[#F3EFE7]/75 dark:bg-[#191613] border-[#E5DFD3] dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-600'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500 dark:text-stone-400">
                        <span className="text-[#78350F] dark:text-amber-500">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFrenchDate(item.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        {isAnswered ? (
                          <span className="inline-flex items-center gap-1 text-[#14532D] dark:text-emerald-400 font-semibold">
                            <Check className="w-3.5 h-3.5" />
                            <span>Exaucé</span>
                          </span>
                        ) : (
                          <span className="text-stone-600 dark:text-stone-400">En attente</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onShareRequest(item)}
                          aria-label="Partager ce sujet de prière"
                          title="Partager"
                          className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>

                        {!isAuthor && (
                          <button
                            type="button"
                            onClick={() => onReportRequest(item)}
                            aria-label="Signaler ce sujet de prière"
                            title="Signaler"
                            className="p-1 text-stone-400 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isAuthor && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEditRequest(item)}
                              aria-label="Modifier ce sujet de prière"
                              title="Modifier"
                              className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleAnswered(item)}
                              className="text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 cursor-pointer whitespace-nowrap px-1"
                            >
                              {item.status === 'answered' ? 'Rouvrir' : 'Marquer exaucé'}
                            </button>
                            {!isConfirmingDelete ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label="Supprimer ce sujet de prière"
                                title="Supprimer"
                                className="p-1 text-stone-400 hover:text-red-800 dark:hover:text-red-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(null);
                                    onDeleteRequest(item);
                                  }}
                                  className="px-2 py-1 text-[11px] font-medium bg-red-800 text-white hover:bg-red-900 cursor-pointer"
                                >
                                  Confirmer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 text-[11px] text-stone-600 dark:text-stone-400 cursor-pointer"
                                >
                                  Annuler
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-snug text-balance">
                      {item.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300 whitespace-pre-line">
                      {item.request}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E5DFD3] dark:border-stone-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                        {item.prayersCount}{' '}
                        {item.prayersCount > 1 ? 'prières accomplies' : 'prière accomplie'}
                      </span>

                      {!stage && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onAcceptToPray(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium bg-[#FBF9F5] dark:bg-[#141210] text-stone-900 dark:text-stone-100 border border-stone-300 dark:border-stone-700 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          <HandHeart className="w-4 h-4" strokeWidth={1.75} />
                          <span>Accepter de prier</span>
                        </button>
                      )}

                      {stage === 'prayed' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] dark:text-emerald-400">
                          <Check className="w-4 h-4" strokeWidth={2} />
                          <span>Vous avez prié · Dieu a entendu</span>
                        </span>
                      )}
                    </div>

                    {stage === 'committed' && (
                      <div className="pt-3 border-t border-[#E5DFD3] dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                          Vous avez accepté de prier pour ce sujet. Une fois votre prière faite :
                        </p>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onConfirmPrayerHeard(item)}
                          className="px-4 py-2 text-xs font-medium bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#1C1917] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                        >
                          Dieu a déjà entendu tes prières
                        </button>
                      </div>
                    )}

                    {isAuthor && item.status === 'answered' && (
                      <div className="pt-3 border-t border-[#E5DFD3] dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-[#14532D] dark:text-emerald-400">
                          Votre prière a été exaucée — voulez-vous rendre grâce ?
                        </span>
                        <button
                          type="button"
                          onClick={() => onTestifyFromPrayer(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <PenLine className="w-3.5 h-3.5" />
                          <span>Témoigner de cet exaucement</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={onLoadMore}
                className="px-6 py-2.5 text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#1E1B18] text-stone-800 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer"
              >
                Charger plus de sujets de prière
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
