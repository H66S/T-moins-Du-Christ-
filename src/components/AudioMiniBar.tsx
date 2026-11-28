import { Volume2, VolumeX } from 'lucide-react';
import type { SpeechRate, SpeechVolume } from '../hooks/useSpeechSynthesis';

interface AudioMiniBarProps {
  speakingId: string | null;
  speakingTitle: string | null;
  chunkProgress: { current: number; total: number } | null;
  rate: SpeechRate;
  volume: SpeechVolume;
  frenchVoices: SpeechSynthesisVoice[];
  selectedVoiceURI: string | null;
  onChangeRate: (rate: SpeechRate) => void;
  onChangeVolume: (volume: SpeechVolume) => void;
  onChangeVoice: (uri: string) => void;
  onStop: () => void;
}

const RATES: readonly SpeechRate[] = [0.85, 1, 1.15];
const VOLUMES: readonly { value: SpeechVolume; label: string }[] = [
  { value: 0.6, label: 'Doux' },
  { value: 0.85, label: 'Moyen' },
  { value: 1, label: 'Fort' },
];

export function AudioMiniBar({
  speakingId,
  speakingTitle,
  chunkProgress,
  rate,
  volume,
  frenchVoices,
  selectedVoiceURI,
  onChangeRate,
  onChangeVolume,
  onChangeVoice,
  onStop,
}: AudioMiniBarProps) {
  if (!speakingId) return null;

  return (
    <div
      role="region"
      aria-label="Lecteur audio actif"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:left-6 sm:bottom-6 z-40 sm:max-w-lg bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-700 shadow-xl px-4 py-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Volume2 className="w-4 h-4 text-[#78350F] dark:text-amber-500 shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#78350F] dark:text-amber-500 tabular-nums">
              Lecture vocale active
              {chunkProgress ? ` · ${chunkProgress.current}/${chunkProgress.total}` : ''}
            </p>
            <p className="text-xs font-medium text-stone-900 dark:text-stone-100 truncate">
              {speakingTitle || 'Lecture audio'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStop}
          aria-label="Arrêter l'écoute"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#1C1917] dark:bg-stone-800 text-[#FBF9F5] hover:bg-[#78350F] dark:hover:bg-amber-600 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>Arrêter</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5DFD3] dark:border-stone-800 text-[11px]">
        <div
          className="inline-flex items-center border border-[#E5DFD3] dark:border-stone-700 bg-[#F3EFE7] dark:bg-[#141210]"
          role="group"
          aria-label="Vitesse de lecture"
        >
          {RATES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChangeRate(r)}
              aria-pressed={rate === r}
              className={`px-2 py-1 font-medium tabular-nums transition-colors cursor-pointer ${
                rate === r
                  ? 'bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {r}x
            </button>
          ))}
        </div>

        <div
          className="inline-flex items-center border border-[#E5DFD3] dark:border-stone-700 bg-[#F3EFE7] dark:bg-[#141210]"
          role="group"
          aria-label="Volume de la voix"
        >
          {VOLUMES.map((v) => (
            <button
              key={v.value}
              type="button"
              onClick={() => onChangeVolume(v.value)}
              aria-pressed={volume === v.value}
              className={`px-2 py-1 font-medium transition-colors cursor-pointer ${
                volume === v.value
                  ? 'bg-[#78350F] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        {frenchVoices.length > 1 && (
          <select
            aria-label="Choisir la voix française"
            value={selectedVoiceURI || ''}
            onChange={(e) => onChangeVoice(e.target.value)}
            className="flex-1 min-w-[120px] max-w-[180px] bg-white dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-700 px-2 py-1 text-[11px] text-stone-800 dark:text-stone-200 focus:outline-none"
          >
            {frenchVoices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
