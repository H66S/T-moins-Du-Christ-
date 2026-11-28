import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Download, Share2, X } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface ShareCardData {
  kindLabel: string;
  quote: string;
  attribution: string;
  category?: string;
  shareUrl: string;
  shareTitle: string;
  shareText: string;
}

interface ShareQuoteCardModalProps {
  data: ShareCardData | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

type CardTone = 'alabaster' | 'obsidian';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function ShareQuoteCardModal({
  data,
  onClose,
  onNotify,
}: ShareQuoteCardModalProps) {
  const [tone, setTone] = useState<CardTone>('alabaster');
  const [canShareFiles, setCanShareFiles] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(Boolean(data), panelRef, onClose);

  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 1080;
    canvas.width = size;
    canvas.height = size;

    const isDark = tone === 'obsidian';
    const bg = isDark ? '#141210' : '#FBF9F5';
    const cardBg = isDark ? '#1E1B18' : '#F3EFE7';
    const border = isDark ? '#3F3A34' : '#E5DFD3';
    const ink = isDark ? '#F5F2EC' : '#1C1917';
    const muted = isDark ? '#A8A29E' : '#57534E';
    const accent = isDark ? '#F59E0B' : '#78350F';

    // Outer background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Inner archival mat
    const pad = 72;
    ctx.fillStyle = cardBg;
    ctx.fillRect(pad, pad, size - pad * 2, size - pad * 2);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);

    // Inner inset frame
    const innerPad = 104;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(innerPad, innerPad, size - innerPad * 2, size - innerPad * 2);

    // Top editorial label
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const topLabel = data.category
      ? `${data.kindLabel}  ·  ${data.category}`
      : data.kindLabel;
    ctx.fillText(topLabel, size / 2, 185);

    // Subtle hairline under label
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(size / 2 - 70, 218);
    ctx.lineTo(size / 2 + 70, 218);
    ctx.stroke();

    // Main serif quote
    const cleanQuote =
      data.quote.length > 260 ? `${data.quote.slice(0, 257).trim()}…` : data.quote;
    const formattedQuote = `« ${cleanQuote} »`;
    const quoteFontSize = cleanQuote.length > 160 ? 44 : cleanQuote.length > 90 ? 52 : 60;
    const lineHeight = Math.round(quoteFontSize * 1.38);

    ctx.fillStyle = ink;
    ctx.font = `italic 500 ${quoteFontSize}px "Cormorant Garamond", Georgia, serif`;
    const lines = wrapLines(ctx, formattedQuote, size - 290).slice(0, 8);

    const totalTextHeight = lines.length * lineHeight;
    let startY = Math.max(300, Math.round(size / 2 - totalTextHeight / 2 + 10));

    for (const line of lines) {
      ctx.fillText(line, size / 2, startY);
      startY += lineHeight;
    }

    // Attribution
    ctx.fillStyle = accent;
    ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`— ${data.attribution}`, size / 2, Math.min(820, startY + 34));

    // Bottom brand footer
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(innerPad + 60, 895);
    ctx.lineTo(size - innerPad - 60, 895);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('Récits de Grâce', size / 2, 945);

    ctx.fillStyle = muted;
    ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Témoignages, versets et prières', size / 2, 976);
  }, [data, tone]);

  useEffect(() => {
    if (!data) return;
    drawCard();
    void document.fonts?.ready?.then(() => {
      drawCard();
    });

    if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
      try {
        const testFile = new File(['x'], 'test.png', { type: 'image/png' });
        setCanShareFiles(navigator.canShare({ files: [testFile] }));
      } catch {
        setCanShareFiles(false);
      }
    }
  }, [data, drawCard]);

  if (!data) return null;

  const handleDownloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recits-de-grace-citation.png';
    a.click();
    onNotify('Image enregistrée sur votre appareil.');
  };

  const handleShareImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'recits-de-grace-citation.png', { type: 'image/png' });
      try {
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: data.shareTitle,
            text: data.shareText,
            files: [file],
          });
        } else if (navigator.share) {
          await navigator.share({
            title: data.shareTitle,
            text: data.shareText,
            url: data.shareUrl,
          });
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        handleDownloadImage();
      }
    }, 'image/png');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(data.shareUrl);
      onNotify('Lien copié dans le presse-papiers.');
    } catch {
      onNotify('Impossible de copier le lien.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="relative w-full max-w-xl bg-[#FBF9F5] dark:bg-[#1E1B18] border border-[#E5DFD3] dark:border-stone-800 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#FBF9F5]/95 dark:bg-[#1E1B18]/95 backdrop-blur-sm px-6 py-4 border-b border-[#E5DFD3] dark:border-stone-800">
          <h2
            id="share-card-title"
            className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100"
          >
            Partager en image ou par lien
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de partage"
            className="p-2 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
              Style de la carte
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE7] dark:bg-[#141210] border border-[#E5DFD3] dark:border-stone-800">
              <button
                type="button"
                onClick={() => setTone('alabaster')}
                className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  tone === 'alabaster'
                    ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Papier clair
              </button>
              <button
                type="button"
                onClick={() => setTone('obsidian')}
                className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  tone === 'obsidian'
                    ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Nocturne
              </button>
            </div>
          </div>

          <div className="border border-[#E5DFD3] dark:border-stone-800 bg-[#F3EFE7] dark:bg-[#141210] p-3 flex justify-center">
            <canvas
              ref={canvasRef}
              aria-label={`Aperçu visuel : ${data.quote}`}
              className="w-full max-w-[340px] aspect-square block shadow-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5DFD3] dark:border-stone-800">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 hover:border-stone-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-4 h-4" />
              <span>Copier le lien</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {canShareFiles && (
                <button
                  type="button"
                  onClick={() => void handleShareImage()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium border border-[#E5DFD3] dark:border-stone-700 bg-white dark:bg-[#141210] text-stone-800 dark:text-stone-200 hover:border-[#78350F] dark:hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Partager l'image</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadImage}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Télécharger l'image</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
