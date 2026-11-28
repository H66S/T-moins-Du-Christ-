import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  PenLine,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DailyVerse } from '../data/dailyVerses';

interface DailyVerseSectionProps {
  verse: DailyVerse;
  verseDate: Date;
  dayOffset: number;
  isFavorite: boolean;
  relatedTestimoniesCount: number;
  isSpeaking: boolean;
  onChangeDayOffset: (nextOffset: number) => void;
  onToggleFavorite: (verse: DailyVerse) => void;
  onShareVerse: (verse: DailyVerse) => void;
  onToggleSpeak: () => void;
  onTestifyOnVerse: (verse: DailyVerse) => void;
  onFilterByVerse?: () => void;
}

export function DailyVerseSection({
  verse,
  verseDate,
  dayOffset,
  isFavorite,
  relatedTestimoniesCount,
  isSpeaking,
  onChangeDayOffset,
  onToggleFavorite,
  onShareVerse,
  onToggleSpeak,
  onTestifyOnVerse,
  onFilterByVerse,
}: DailyVerseSectionProps) {
  const [showMeditation, setShowMeditation] = useState(true);

  const formattedDate = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(verseDate);

  return (
    <section
      id="verset-du-jour"
      aria-labelledby="daily-verse-heading"
      className="max-w-6xl mx-auto px-6 py-6"
    >
      <div className="border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7]/70 dark:bg-[#1E1B18] p-7 sm:p-10 space-y-7">
        {/* Clean book-like top bar: only date kicker + day stepper */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-600 dark:text-stone-400">
            <span className="text-[#78350F] dark:text-amber-500 font-semibold">
              {dayOffset === 0 ? 'Verset du jour' : 'Verset précédent'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span>{verse.category}</span>
          </div>

          <div className="inline-flex items-center border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210]">
            <button
              type="button"
              onClick={() => onChangeDayOffset(Math.max(-30, dayOffset - 1))}
              disabled={dayOffset <= -30}
              aria-label="Verset du jour précédent"
              title="Jour précédent"
              className="p-2 text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDayOffset(0)}
              disabled={dayOffset === 0}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Aujourd'hui
            </button>
            <button
              type="button"
              onClick={() => onChangeDayOffset(Math.min(0, dayOffset + 1))}
              disabled={dayOffset >= 0}
              aria-label="Verset du jour suivant"
              title="Jour suivant"
              className="p-2 text-stone-700 dark:text-stone-300 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Breathing Typographic Quote */}
        <blockquote className="space-y-4 max-w-4xl py-1">
          <h2
            id="daily-verse-heading"
            className="font-serif text-2xl sm:text-3xl lg:text-[2.25rem] italic font-medium text-stone-900 dark:text-stone-100 leading-[1.32] text-balance"
          >
            « {verse.text} »
          </h2>
          <footer className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#78350F] dark:text-amber-500">
            <span>— {verse.reference}</span>
            {isSpeaking && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300">
                <Volume2 className="w-3.5 h-3.5 text-[#78350F] dark:text-amber-500" />
                <span>Lecture vocale en cours…</span>
              </span>
            )}
          </footer>
        </blockquote>

        {showMeditation && (
          <div className="py-4 border-y border-[#E5DFD3] dark:border-stone-800 max-w-3xl space-y-1.5">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Piste de méditation
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-stone-700 dark:text-stone-300">
              {verse.meditation}
            </p>
          </div>
        )}

        {/* Balanced Action Footer beneath quote & meditation */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onTestifyOnVerse(verse)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4" />
              <span>Témoigner sur ce verset</span>
            </button>

            <button
              type="button"
              aria-pressed={isSpeaking}
              onClick={onToggleSpeak}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isSpeaking
                  ? 'bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 border-[#78350F] dark:border-amber-600'
                  : 'bg-white dark:bg-[#141210] text-stone-900 dark:text-stone-100 border-[#E5DFD3] dark:border-stone-700 hover:border-[#78350F] dark:hover:border-amber-500'
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Arrêter la voix</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>Écouter à voix haute</span>
                </>
              )}
            </button>

            {relatedTestimoniesCount > 0 && onFilterByVerse && (
              <button
                type="button"
                onClick={onFilterByVerse}
                className="text-sm font-medium text-stone-800 dark:text-stone-200 hover:text-[#78350F] dark:hover:text-amber-400 underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap px-1"
              >
                Voir {relatedTestimoniesCount}{' '}
                {relatedTestimoniesCount > 1 ? 'témoignages liés' : 'témoignage lié'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-stone-700 dark:text-stone-300">
            <button
              type="button"
              onClick={() => setShowMeditation((v) => !v)}
              className="inline-flex items-center gap-1.5 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showMeditation ? 'Masquer la méditation' : 'Méditer'}</span>
            </button>

            <button
              type="button"
              aria-pressed={isFavorite}
              onClick={() => onToggleFavorite(verse)}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isFavorite
                  ? 'text-[#78350F] dark:text-amber-400 font-semibold'
                  : 'hover:text-[#78350F] dark:hover:text-amber-400'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? 'Enregistré' : 'Sauvegarder'}</span>
            </button>

            <button
              type="button"
              onClick={() => onShareVerse(verse)}
              className="inline-flex items-center gap-1.5 hover:text-[#78350F] dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Partager</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
