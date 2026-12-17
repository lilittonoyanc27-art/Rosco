import React, { useEffect, useRef, useState } from 'react';
import { Languages, RotateCcw, Star, Volume2, X, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import { SubtitleLine } from './types';
import { lookupWordArmenian } from './utils';

interface TranslatableTextProps {
  es: string;
  hy: string;
  className?: string;
  armenianClassName?: string;
  onOpenTranslation?: () => void;
  defaultOpen?: boolean;
  inline?: boolean;
  darkSurface?: boolean;
}

/**
 * Clickable Spanish text that keeps Armenian hidden by default and reveals it smoothly on click.
 * Supports optional timer pause callback when a student opens translation during training mode.
 */
export const TranslatableText: React.FC<TranslatableTextProps> = ({
  es,
  hy,
  className = '',
  armenianClassName = '',
  onOpenTranslation,
  defaultOpen = false,
  inline = false,
  darkSurface = false
}) => {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    setOpen(defaultOpen);
  }, [es, defaultOpen]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !open;
    setOpen(next);
    if (next && onOpenTranslation) onOpenTranslation();
  };

  if (inline) {
    return (
      <span className="inline">
        <button
          type="button"
          onClick={toggle}
          className={`text-left cursor-pointer underline decoration-dotted decoration-[#38BDF8]/70 underline-offset-4 hover:decoration-solid transition-opacity ${className}`}
          title="Pulsa para ver la traducción al armenio"
        >
          {es}
        </button>
        {open && (
          <span
            className={`block mt-1.5 px-4 py-2 rounded-xl font-armenian text-armenian ${
              darkSurface
                ? 'bg-[#DBF4FF] text-[#082A68]'
                : 'bg-[#DBF4FF]/80 text-[#082A68] border border-[#38BDF8]/40'
            } ${armenianClassName}`}
          >
            {hy}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={toggle}
        className={`group w-full text-left cursor-pointer rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${className}`}
        title="Pulsa para ver la traducción al armenio"
      >
        <span>{es}</span>
        <span
          className={`inline-flex items-center gap-1 ml-2.5 align-middle text-sm font-semibold opacity-70 group-hover:opacity-100 transition-opacity ${
            darkSurface ? 'text-[#38BDF8]' : 'text-[#0758D6]'
          }`}
        >
          <Languages className="w-4 h-4 shrink-0" />
        </span>
      </button>
      {open && (
        <div
          className={`mt-2.5 px-5 py-3.5 rounded-2xl font-armenian text-armenian animate-pop-success ${
            darkSurface
              ? 'bg-white text-[#082A68] shadow-lg'
              : 'bg-[#DBF4FF] text-[#082A68] border border-[#38BDF8]/60'
          } ${armenianClassName}`}
        >
          {hy}
        </div>
      )}
    </div>
  );
};

interface ClickableWordSentenceProps {
  sentence: string;
  onWordClick: (word: string, hy: string) => void;
  className?: string;
}

/**
 * Splits a Spanish sentence into individually clickable words so the learner can inspect any word's Armenian meaning.
 */
export const ClickableWordSentence: React.FC<ClickableWordSentenceProps> = ({
  sentence,
  onWordClick,
  className = ''
}) => {
  const tokens = sentence.split(/(\s+)/);
  return (
    <span className={className}>
      {tokens.map((tok, idx) => {
        if (/^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
        const { clean, hy } = lookupWordArmenian(tok);
        if (!clean || clean.startsWith('[')) {
          return <span key={idx}>{tok}</span>;
        }
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onWordClick(clean, hy);
            }}
            className="inline px-1 py-0.5 rounded-lg hover:bg-[#38BDF8]/30 hover:text-[#082A68] transition-colors cursor-pointer"
            title="Pulsa para traducir esta palabra"
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
};

interface SubtitleDetailModalProps {
  line: SubtitleLine | null;
  onClose: () => void;
  onRepeatFragment: (line: SubtitleLine) => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}

/**
 * Beautiful light-blue / white studio modal that opens when clicking a subtitle line.
 * Shows original Spanish (with clickable individual words), full Armenian translation,
 * difficult word notes, and "Repetir fragmento" button.
 */
export const SubtitleDetailModal: React.FC<SubtitleDetailModalProps> = ({
  line,
  onClose,
  onRepeatFragment,
  isFavorite,
  onToggleFavorite
}) => {
  const [selectedWord, setSelectedWord] = useState<{ word: string; hy: string } | null>(null);

  useEffect(() => {
    setSelectedWord(null);
  }, [line?.id]);

  if (!line) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061E4D]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Traducción del subtítulo"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gradient-to-b from-white to-[#DBF4FF] text-[#082A68] border-2 border-[#38BDF8] shadow-2xl p-6 sm:p-8 animate-pop-success"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#0758D6]/15">
          <div className="flex items-center gap-3 text-body-lg font-bold text-[#0758D6]">
            <Languages className="w-6 h-6 shrink-0" />
            <span>Subtítulo interactivo · {line.timecode}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(line.id)}
              className={`p-3 rounded-full cursor-pointer transition-colors ${
                isFavorite ? 'bg-amber-400 text-[#082A68]' : 'bg-[#0758D6]/10 text-[#0758D6] hover:bg-[#0758D6]/20'
              }`}
              title="Añadir a favoritos"
              aria-label="Añadir a favoritos"
            >
              <Star className={`w-6 h-6 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-3 rounded-full bg-[#082A68] text-white hover:bg-[#0758D6] transition-colors cursor-pointer"
              aria-label="Cerrar ventana"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Original Spanish with word-by-word click */}
        <div className="mt-6">
          <p className="text-sm font-bold text-[#0758D6] mb-2">
            Español (pulsa cualquier palabra para ver su significado):
          </p>
          <div className="p-5 rounded-2xl bg-white border border-[#38BDF8]/50 text-subtitle-es font-bold text-[#082A68]">
            <ClickableWordSentence
              sentence={line.es}
              onWordClick={(word, hy) => setSelectedWord({ word, hy })}
            />
          </div>
        </div>

        {/* Clicked single word card */}
        {selectedWord && (
          <div className="mt-4 p-4 rounded-2xl bg-[#0758D6] text-white flex flex-wrap items-center justify-between gap-3 animate-pop-success">
            <div className="flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-[#38BDF8] shrink-0" />
              <div>
                <span className="text-option font-extrabold">{selectedWord.word}</span>
                <span className="mx-3 text-[#38BDF8]">→</span>
                <span className="text-armenian font-bold">{selectedWord.hy}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedWord(null)}
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-base font-semibold cursor-pointer"
            >
              Ocultar
            </button>
          </div>
        )}

        {/* Full Armenian translation */}
        <div className="mt-5">
          <p className="text-sm font-bold text-[#0758D6] mb-2">Traducción completa (Հայերեն):</p>
          <div className="p-5 rounded-2xl bg-[#082A68] text-white text-armenian font-semibold">
            {line.hy}
          </div>
        </div>

        {/* Difficult words & expressions explanation */}
        {line.notes && line.notes.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-bold text-[#0758D6] mb-2">
              Palabras y expresiones destacadas:
            </p>
            <div className="space-y-3">
              {line.notes.map((n, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white border border-[#0758D6]/20">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-option font-extrabold text-[#0758D6]">{n.term}</span>
                    <span className="text-armenian font-bold text-[#082A68]">{n.hy}</span>
                  </div>
                  <p className="text-body-lg text-[#082A68]/85 mt-1">{n.esNote}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              onRepeatFragment(line);
              onClose();
            }}
            className="inline-flex items-center gap-3 px-6 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-btn transition-colors cursor-pointer shadow-lg"
          >
            <RotateCcw className="w-6 h-6 shrink-0" />
            <span>Repetir fragmento</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white border-2 border-[#0758D6] text-[#0758D6] hover:bg-[#DBF4FF] font-bold text-btn transition-colors cursor-pointer"
          >
            <Volume2 className="w-6 h-6 shrink-0" />
            <span>Continuar vídeo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface RichFeedbackProps {
  isCorrect: boolean;
  headlineEs: string;
  headlineHy: string;
  correctAnswerEs: string;
  correctAnswerHy?: string;
  wrongReasonEs?: string;
  wrongReasonHy?: string;
  explanationEs: string;
  explanationHy: string;
  exampleEs?: string;
  exampleHy?: string;
  onRetry?: () => void;
  onNext?: () => void;
  nextLabel?: string;
}

/**
 * Rich educational feedback card required by Section 15:
 * Never just red — explains correct answer, why chosen option was wrong, example, Armenian on click, and retry button.
 */
export const RichFeedbackCard: React.FC<RichFeedbackProps> = ({
  isCorrect,
  headlineEs,
  headlineHy,
  correctAnswerEs,
  correctAnswerHy,
  wrongReasonEs,
  wrongReasonHy,
  explanationEs,
  explanationHy,
  exampleEs,
  exampleHy,
  onRetry,
  onNext,
  nextLabel = 'Siguiente pregunta'
}) => {
  return (
    <div
      className={`mt-6 rounded-3xl p-6 sm:p-7 border-2 animate-pop-success ${
        isCorrect
          ? 'bg-emerald-50 border-emerald-500 text-[#082A68]'
          : 'bg-white border-rose-500 text-[#082A68]'
      }`}
    >
      <div className="flex items-start gap-4">
        {isCorrect ? (
          <CheckCircle2 className="w-9 h-9 text-emerald-600 shrink-0 mt-1" />
        ) : (
          <AlertCircle className="w-9 h-9 text-rose-600 shrink-0 mt-1" />
        )}
        <div className="flex-1 space-y-3">
          <TranslatableText
            es={headlineEs}
            hy={headlineHy}
            className={`text-section font-extrabold ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}
          />

          <div className="p-4 rounded-2xl bg-[#DBF4FF]/70 border border-[#38BDF8]/50">
            <p className="text-sm font-bold text-[#0758D6] mb-1">Respuesta correcta:</p>
            <TranslatableText
              es={correctAnswerEs}
              hy={correctAnswerHy || explanationHy}
              className="text-option font-extrabold text-[#082A68]"
            />
          </div>

          {!isCorrect && wrongReasonEs && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
              <p className="text-sm font-bold text-rose-700 mb-1">¿Por qué no era esa opción?</p>
              <TranslatableText
                es={wrongReasonEs}
                hy={wrongReasonHy || explanationHy}
                className="text-body-lg font-medium text-[#082A68]"
              />
            </div>
          )}

          <div>
            <p className="text-sm font-bold text-[#0758D6] mb-1">Explicación:</p>
            <TranslatableText
              es={explanationEs}
              hy={explanationHy}
              className="text-body-lg font-medium text-[#082A68]"
            />
          </div>

          {exampleEs && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-[#0758D6] mb-1">Ejemplo adicional:</p>
              <TranslatableText
                es={exampleEs}
                hy={exampleHy || explanationHy}
                className="text-body-lg italic text-[#082A68]"
              />
            </div>
          )}

          <div className="pt-3 flex flex-wrap gap-3">
            {!isCorrect && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-6 py-3.5 rounded-full bg-[#DBF4FF] hover:bg-[#38BDF8]/40 text-[#082A68] font-bold text-btn transition-colors cursor-pointer"
              >
                Repetir pregunta
              </button>
            )}
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                className="px-7 py-3.5 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-btn transition-colors cursor-pointer shadow-md"
              >
                {nextLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Confetti celebration canvas burst on winning El Rosco or completing a game.
 */
export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#38BDF8', '#0758D6', '#FACC15', '#34D399', '#FFFFFF', '#F472B6'];
    const particles = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 240,
      w: 8 + Math.random() * 8,
      h: 6 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame++;
      if (frame < 210) {
        rafId = requestAnimationFrame(render);
      }
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  if (!active) return null;
  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
};
