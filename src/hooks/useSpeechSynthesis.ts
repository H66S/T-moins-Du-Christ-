import { useCallback, useEffect, useRef, useState } from 'react';
import type { Testimony } from '../types/testimony';

export type SpeechRate = 0.85 | 1 | 1.15;
export type SpeechVolume = 0.6 | 0.85 | 1;

interface UseSpeechSynthesisOptions {
  onUnavailable?: (reason?: string) => void;
}

function splitIntoSpeechChunks(text: string, maxLen: number = 190): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const sentences = clean.match(/[^.!?…;:]+[.!?…;:]*/g) || [clean];
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if ((buffer + ' ' + trimmed).trim().length <= maxLen) {
      buffer = (buffer + ' ' + trimmed).trim();
    } else {
      if (buffer) chunks.push(buffer);
      if (trimmed.length <= maxLen) {
        buffer = trimmed;
      } else {
        const words = trimmed.split(' ');
        let sub = '';
        for (const word of words) {
          if ((sub + ' ' + word).trim().length <= maxLen) {
            sub = (sub + ' ' + word).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = word;
          }
        }
        buffer = sub;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

function rankFrenchVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith('fr'))
    .sort((a, b) => {
      const score = (v: SpeechSynthesisVoice) => {
        let s = 0;
        if (v.lang.toLowerCase() === 'fr-fr') s += 4;
        if (v.localService) s += 2;
        if (v.default) s += 1;
        return s;
      };
      return score(b) - score(a);
    });
}

export function useSpeechSynthesis({ onUnavailable }: UseSpeechSynthesisOptions = {}) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speakingTitle, setSpeakingTitle] = useState<string | null>(null);
  const [chunkProgress, setChunkProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [rate, setRateState] = useState<SpeechRate>(1);
  const [volume, setVolumeState] = useState<SpeechVolume>(1);
  const [frenchVoices, setFrenchVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURIState] = useState<string | null>(null);

  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const sessionTokenRef = useRef(0);
  const rateRef = useRef<SpeechRate>(1);
  const volumeRef = useRef<SpeechVolume>(1);
  const selectedVoiceURIRef = useRef<string | null>(null);
  const lastPlaybackRef = useRef<{ id: string; text: string; title: string } | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const ranked = rankFrenchVoices(window.speechSynthesis.getVoices());
      setFrenchVoices(ranked);
      setSelectedVoiceURIState((prev) => {
        const next =
          prev && ranked.some((v) => v.voiceURI === prev)
            ? prev
            : ranked[0]?.voiceURI ?? null;
        selectedVoiceURIRef.current = next;
        return next;
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      sessionTokenRef.current += 1;
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
      activeUtteranceRef.current = null;
    };
  }, [isSupported]);

  // Prevent Chromium's silent 15-second pause bug on longer verses/testimonies
  useEffect(() => {
    if (!isSupported || !speakingId) return;
    const keepAlive = window.setInterval(() => {
      if (window.speechSynthesis.speaking && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 3500);
    return () => window.clearInterval(keepAlive);
  }, [isSupported, speakingId]);

  const stopSpeech = useCallback(() => {
    if (!isSupported) return;
    sessionTokenRef.current += 1;
    window.speechSynthesis.cancel();
    activeUtteranceRef.current = null;
    lastPlaybackRef.current = null;
    setSpeakingId(null);
    setSpeakingTitle(null);
    setChunkProgress(null);
  }, [isSupported]);

  const speakChunks = useCallback(
    (
      id: string,
      title: string,
      chunks: string[],
      token: number,
      startIndex: number = 0
    ) => {
      let index = startIndex;
      let retriedWithoutVoice = false;

      const speakNext = () => {
        if (sessionTokenRef.current !== token) return;
        if (index >= chunks.length) {
          activeUtteranceRef.current = null;
          lastPlaybackRef.current = null;
          setSpeakingId(null);
          setSpeakingTitle(null);
          setChunkProgress(null);
          return;
        }

        setChunkProgress({ current: index + 1, total: chunks.length });

        const currentVoice =
          frenchVoices.find((v) => v.voiceURI === selectedVoiceURIRef.current) ||
          frenchVoices[0] ||
          null;

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = !retriedWithoutVoice && currentVoice?.lang ? currentVoice.lang : 'fr-FR';
        if (!retriedWithoutVoice && currentVoice) {
          utterance.voice = currentVoice;
        }
        utterance.rate = rateRef.current;
        utterance.volume = volumeRef.current;
        utterance.pitch = 1;

        utterance.onend = () => {
          if (sessionTokenRef.current !== token) return;
          retriedWithoutVoice = false;
          index += 1;
          speakNext();
        };

        utterance.onerror = (event) => {
          if (sessionTokenRef.current !== token) return;
          const errCode = (event as SpeechSynthesisErrorEvent).error;
          if (errCode === 'interrupted' || errCode === 'canceled') return;

          // Retry once with system default French lang if a specific voice URI failed
          if (!retriedWithoutVoice && currentVoice) {
            retriedWithoutVoice = true;
            speakNext();
            return;
          }

          activeUtteranceRef.current = null;
          lastPlaybackRef.current = null;
          setSpeakingId(null);
          setSpeakingTitle(null);
          setChunkProgress(null);
          onUnavailable?.(
            "La lecture vocale n'a pas pu démarrer. Vérifiez le volume de votre appareil ou essayez une autre voix."
          );
        };

        activeUtteranceRef.current = utterance;
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        } catch {
          activeUtteranceRef.current = null;
          setSpeakingId(null);
          setSpeakingTitle(null);
          setChunkProgress(null);
          onUnavailable?.("Impossible de lancer la synthèse vocale sur ce navigateur.");
        }
      };

      setSpeakingId(id);
      setSpeakingTitle(title);
      speakNext();
    },
    [frenchVoices, onUnavailable]
  );

  const toggleSpeechText = useCallback(
    (id: string, text: string, title: string = 'Lecture audio') => {
      if (!isSupported) {
        onUnavailable?.("La synthèse vocale n'est pas prise en charge par ce navigateur.");
        return;
      }

      if (speakingId === id) {
        stopSpeech();
        return;
      }

      const chunks = splitIntoSpeechChunks(text);
      if (chunks.length === 0) return;

      sessionTokenRef.current += 1;
      const token = sessionTokenRef.current;
      lastPlaybackRef.current = { id, text, title };

      const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (wasBusy) {
        window.speechSynthesis.cancel();
        // Brief pause after cancel avoids Chromium/Safari dropping the next utterance
        window.setTimeout(() => {
          if (sessionTokenRef.current !== token) return;
          speakChunks(id, title, chunks, token, 0);
        }, 65);
      } else {
        // Call speak synchronously inside user click gesture for Safari/iOS/Chrome reliability
        speakChunks(id, title, chunks, token, 0);
      }
    },
    [isSupported, onUnavailable, speakChunks, speakingId, stopSpeech]
  );

  const restartActiveChunk = useCallback(() => {
    if (isSupported && lastPlaybackRef.current && speakingId) {
      const { id, text, title } = lastPlaybackRef.current;
      const chunks = splitIntoSpeechChunks(text);
      const startIdx = chunkProgress ? Math.max(0, chunkProgress.current - 1) : 0;
      sessionTokenRef.current += 1;
      const token = sessionTokenRef.current;
      window.speechSynthesis.cancel();
      window.setTimeout(() => {
        if (sessionTokenRef.current !== token) return;
        speakChunks(id, title, chunks, token, startIdx);
      }, 55);
    }
  }, [chunkProgress, isSupported, speakChunks, speakingId]);

  const setRate = useCallback(
    (nextRate: SpeechRate) => {
      rateRef.current = nextRate;
      setRateState(nextRate);
      restartActiveChunk();
    },
    [restartActiveChunk]
  );

  const setVolume = useCallback(
    (nextVol: SpeechVolume) => {
      volumeRef.current = nextVol;
      setVolumeState(nextVol);
      restartActiveChunk();
    },
    [restartActiveChunk]
  );

  const setSelectedVoiceURI = useCallback(
    (uri: string | null) => {
      selectedVoiceURIRef.current = uri;
      setSelectedVoiceURIState(uri);
      restartActiveChunk();
    },
    [restartActiveChunk]
  );

  const toggleSpeech = useCallback(
    (testimony: Testimony) => {
      const spokenParts = [
        testimony.title + '.',
        `Témoignage de ${testimony.authorName}.`,
        testimony.story,
      ];
      if (testimony.bibleVerse) {
        spokenParts.push(`Verset d'appui : ${testimony.bibleVerse}.`);
      }
      toggleSpeechText(testimony.id, spokenParts.join(' '), testimony.title);
    },
    [toggleSpeechText]
  );

  return {
    isSupported,
    speakingId,
    speakingTitle,
    chunkProgress,
    rate,
    setRate,
    volume,
    setVolume,
    frenchVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    toggleSpeech,
    toggleSpeechText,
    stopSpeech,
  };
}
