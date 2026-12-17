import React, { useMemo, useState } from 'react';
import {
  RotateCcw,
  Trophy,
  ExternalLink,
  Volume2,
  Lightbulb,
  Users,
  PhoneCall,
  Sparkles,
  CheckCircle2,
  Delete,
  Send
} from 'lucide-react';
import {
  AppSettings,
  QuizOption,
  QuizQuestion,
  SopaPuzzle,
  VocabItem
} from './types';
import {
  ENCOURAGE_MESSAGES,
  POSITIVE_MESSAGES,
  isAnswerMatch,
  playStudioSound,
  shuffleArray
} from './utils';
import { ConfettiBurst, RichFeedbackCard, TranslatableText } from './ArmenianUI';

export interface GameResultPayload {
  gameName: string;
  playerName: string;
  score: number;
  correct: number;
  wrong: number;
  streak: number;
}

/**
 * Reusable embedded YouTube clip box starting at an exact second with unlimited "Repetir fragmento".
 */
export const ClipPlayerBox: React.FC<{
  youtubeId: string;
  startSec: number;
  endSec?: number;
  timecode?: string;
  label?: string;
}> = ({ youtubeId, startSec, endSec, timecode, label = 'Fragmento original del programa' }) => {
  const [replayKey, setReplayKey] = useState(0);
  const start = Math.max(0, Math.floor(startSec));
  const endParam = endSec ? `&end=${Math.floor(endSec)}` : '';
  const embedSrc = `https://www.youtube.com/embed/${youtubeId}?start=${start}${endParam}&rel=0&modestbranding=1&hl=es&autoplay=${
    replayKey > 0 ? 1 : 0
  }`;

  return (
    <div className="rounded-2xl overflow-hidden bg-[#082A68] border-2 border-[#38BDF8]/60 shadow-lg">
      <div className="px-4 py-2.5 bg-[#061E4D] flex flex-wrap items-center justify-between gap-2 text-sm text-[#DBF4FF]">
        <div className="flex items-center gap-2 font-bold">
          <Volume2 className="w-4 h-4 text-[#38BDF8]" />
          <span>
            {label} {timecode ? `(${timecode})` : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#38BDF8] hover:bg-white text-[#082A68] font-extrabold text-xs cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Repetir fragmento</span>
          </button>
          <a
            href={`https://www.youtube.com/watch?v=${youtubeId}&t=${start}s`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-xs"
          >
            <span>YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
      <div className="aspect-video max-h-[300px] w-full bg-black">
        <iframe
          key={`${youtubeId}-${start}-${replayKey}`}
          src={embedSrc}
          title={label}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
};

interface ShuffledQ {
  question: QuizQuestion;
  shuffledOptions: QuizOption[];
  youtubeId?: string;
}

/**
 * Unbiased Fisher-Yates multiple choice engine verifying answers strictly by unique option ID.
 * Never reshuffles options while answering the current question.
 */
export const MultipleChoiceGameEngine: React.FC<{
  gameTitle: string;
  gameHyTitle: string;
  ruleEs: string;
  ruleHy: string;
  questions: (QuizQuestion & { youtubeId?: string })[];
  maxQuestions?: number;
  settings: AppSettings;
  onFinish: (result: GameResultPayload) => void;
  onBack: () => void;
}> = ({
  gameTitle,
  gameHyTitle,
  ruleEs,
  ruleHy,
  questions,
  maxQuestions = 10,
  settings,
  onFinish,
  onBack
}) => {
  const buildDeck = (): ShuffledQ[] =>
    shuffleArray(questions)
      .slice(0, Math.min(maxQuestions, questions.length))
      .map((q) => ({
        question: q,
        shuffledOptions: shuffleArray(q.options),
        youtubeId: q.youtubeId
      }));

  const [deck, setDeck] = useState<ShuffledQ[]>(() => buildDeck());
  const [idx, setIdx] = useState(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = deck[idx];

  const handleRestart = () => {
    setDeck(buildDeck());
    setIdx(0);
    setSelectedOptId(null);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
  };

  const handlePickOption = (opt: QuizOption) => {
    if (selectedOptId) return;
    setSelectedOptId(opt.id);
    if (opt.isCorrect) {
      playStudioSound('correct', settings.soundEnabled);
      setCorrectCount((c) => c + 1);
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setWrongCount((w) => w + 1);
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      const score = correctCount * 25 + bestStreak * 10;
      if (correctCount >= Math.ceil(deck.length * 0.6)) {
        playStudioSound('win', settings.soundEnabled);
      }
      onFinish({
        gameName: gameTitle,
        playerName: 'Concursante',
        score,
        correct: correctCount,
        wrong: wrongCount,
        streak: bestStreak
      });
    } else {
      setIdx((i) => i + 1);
      setSelectedOptId(null);
    }
  };

  if (finished) {
    const score = correctCount * 25 + bestStreak * 10;
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={correctCount >= Math.ceil(deck.length * 0.6)} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡{gameTitle} completado!</h2>
        <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto">
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-emerald-600">{correctCount}</div>
            <div className="text-sm font-bold">Aciertos</div>
          </div>
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-rose-600">{wrongCount}</div>
            <div className="text-sm font-bold">Fallos</div>
          </div>
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-[#0758D6]">{score}</div>
            <div className="text-sm font-bold">Puntos</div>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Volver a jugar (nuevo orden)</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-7 py-4 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
          >
            Ver los 20 juegos
          </button>
        </div>
      </div>
    );
  }

  const chosenOption = current.shuffledOptions.find((o) => o.id === selectedOptId) || null;
  const correctOption = current.shuffledOptions.find((o) => o.isCorrect);

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <TranslatableText
            es={gameTitle}
            hy={gameHyTitle}
            darkSurface
            className="text-section font-extrabold text-white"
          />
          <TranslatableText
            es={ruleEs}
            hy={ruleHy}
            darkSurface
            className="text-base text-[#DBF4FF] mt-1"
          />
        </div>
        <div className="flex items-center gap-3 font-extrabold text-base">
          <span className="px-4 py-2 rounded-full bg-white/15 text-white">
            Pregunta {idx + 1} / {deck.length}
          </span>
          <span className="px-4 py-2 rounded-full bg-emerald-500 text-white">✓ {correctCount}</span>
          <span className="px-4 py-2 rounded-full bg-amber-400 text-[#082A68]">Racha: {streak}</span>
        </div>
      </div>

      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
        {current.youtubeId && current.question.startSec != null && (
          <ClipPlayerBox
            youtubeId={current.youtubeId}
            startSec={current.question.startSec}
            endSec={current.question.endSec}
            timecode={current.question.timecode}
          />
        )}

        {current.question.topic && (
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#DBF4FF] text-[#0758D6] font-extrabold text-sm">
            {current.question.topic}
          </span>
        )}

        <TranslatableText
          es={current.question.prompt}
          hy={current.question.hyPrompt}
          className="text-question font-extrabold text-[#082A68]"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
          {current.shuffledOptions.map((opt, optIndex) => {
            const letterTag = ['A', 'B', 'C', 'D'][optIndex] || String(optIndex + 1);
            const isSelected = selectedOptId === opt.id;
            let stateStyle =
              'bg-white border-slate-200 hover:border-[#0758D6] hover:bg-[#DBF4FF]/35 text-[#082A68]';

            if (selectedOptId) {
              if (opt.isCorrect) {
                stateStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950';
              } else if (isSelected && !opt.isCorrect) {
                stateStyle = 'bg-rose-50 border-rose-500 text-rose-950';
              } else {
                stateStyle = 'bg-slate-50 border-slate-200 text-slate-500 opacity-75';
              }
            }

            return (
              <div
                key={opt.id}
                onClick={() => handlePickOption(opt)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePickOption(opt);
                  }
                }}
                className={`p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${stateStyle}`}
              >
                <span className="w-9 h-9 rounded-full bg-[#0758D6] text-white font-display font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {letterTag}
                </span>
                <div className="flex-1">
                  <TranslatableText
                    es={opt.text}
                    hy={opt.hy}
                    className="text-option font-bold"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {chosenOption && correctOption && (
          <RichFeedbackCard
            isCorrect={chosenOption.isCorrect}
            headlineEs={
              chosenOption.isCorrect
                ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].es
                : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].es
            }
            headlineHy={
              chosenOption.isCorrect
                ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].hy
                : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].hy
            }
            correctAnswerEs={correctOption.text}
            correctAnswerHy={correctOption.hy}
            wrongReasonEs={!chosenOption.isCorrect ? chosenOption.wrongReason : undefined}
            wrongReasonHy={!chosenOption.isCorrect ? chosenOption.hyWrongReason : undefined}
            explanationEs={current.question.explanation}
            explanationHy={current.question.hyExplanation}
            exampleEs={current.question.example}
            exampleHy={current.question.hyExample}
            onRetry={!chosenOption.isCorrect ? () => setSelectedOptId(null) : undefined}
            onNext={handleNext}
            nextLabel={idx + 1 >= deck.length ? 'Ver resultado final' : 'Siguiente pregunta'}
          />
        )}
      </div>
    </div>
  );
};

/**
 * Juego 4: Interactive Sopa de Letras (real 10x10 letter grid placing all puzzle words H/V/D)
 */
interface PlacedWord {
  word: string;
  hy: string;
  clue: string;
  hyClue: string;
  cells: [number, number][];
}

function generateSopaGrid(puzzle: SopaPuzzle, size = 10): { grid: string[][]; placed: PlacedWord[] } {
  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [0, -1],
    [-1, 0]
  ];

  const sortedWords = [...puzzle.words].sort((a, b) => b.word.length - a.word.length);

  for (const wObj of sortedWords) {
    const clean = wObj.word.toUpperCase().replace(/[^A-ZÑ]/g, '');
    if (clean.length > size) continue;
    let success = false;
    for (let attempt = 0; attempt < 220 && !success; attempt++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const rEnd = r0 + dr * (clean.length - 1);
      const cEnd = c0 + dc * (clean.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;

      let fits = true;
      const cells: [number, number][] = [];
      for (let i = 0; i < clean.length; i++) {
        const r = r0 + dr * i;
        const c = c0 + dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== clean[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }
      if (fits) {
        cells.forEach(([r, c], i) => {
          grid[r][c] = clean[i];
        });
        placed.push({ ...wObj, word: clean, cells });
        success = true;
      }
    }
  }

  const alphabet = 'ABCDEEFGHIIJLMNÑOOOPQRSTUUVZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  return { grid, placed };
}

export const SopaDeLetrasGame: React.FC<{
  puzzles: SopaPuzzle[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ puzzles, settings, onFinish, onBack }) => {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = puzzles[puzzleIdx];
  const [board, setBoard] = useState(() => generateSopaGrid(puzzle, 10));
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<[number, number] | null>(null);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const [banner, setBanner] = useState('Pulsa la primera letra y después la última letra de cada palabra oculta.');

  const switchPuzzle = (nextIdx: number) => {
    const p = puzzles[nextIdx];
    setPuzzleIdx(nextIdx);
    setBoard(generateSopaGrid(p, 10));
    setFoundWords([]);
    setStartCell(null);
    setHintCell(null);
    setBanner('Pulsa la primera letra y después la última letra de cada palabra oculta.');
  };

  const foundCellSet = useMemo(() => {
    const set = new Set<string>();
    board.placed.forEach((pw) => {
      if (foundWords.includes(pw.word)) {
        pw.cells.forEach(([r, c]) => set.add(`${r}-${c}`));
      }
    });
    return set;
  }, [board.placed, foundWords]);

  const handleCellClick = (r: number, c: number) => {
    if (!startCell) {
      setStartCell([r, c]);
      return;
    }
    const [r0, c0] = startCell;
    setStartCell(null);

    const matched = board.placed.find((pw) => {
      if (foundWords.includes(pw.word)) return false;
      const first = pw.cells[0];
      const last = pw.cells[pw.cells.length - 1];
      return (
        (first[0] === r0 && first[1] === c0 && last[0] === r && last[1] === c) ||
        (first[0] === r && first[1] === c && last[0] === r0 && last[1] === c0)
      );
    });

    if (matched) {
      playStudioSound('correct', settings.soundEnabled);
      const nextFound = [...foundWords, matched.word];
      setFoundWords(nextFound);
      setHintCell(null);
      setBanner(`¡Muy bien! Encontraste «${matched.word}».`);
      if (nextFound.length === board.placed.length) {
        playStudioSound('win', settings.soundEnabled);
        onFinish({
          gameName: 'Sopa de letras',
          playerName: 'Concursante',
          score: nextFound.length * 40,
          correct: nextFound.length,
          wrong: 0,
          streak: nextFound.length
        });
      }
    } else {
      playStudioSound('pass', settings.soundEnabled);
      setBanner('Esa selección no corresponde a una palabra de la lista. Inténtalo de nuevo.');
    }
  };

  const showHint = () => {
    const remaining = board.placed.find((pw) => !foundWords.includes(pw.word));
    if (!remaining) return;
    const [r, c] = remaining.cells[0];
    setHintCell(`${r}-${c}`);
    setBanner(`Pista: la palabra «${remaining.word}» empieza en la casilla iluminada en amarillo.`);
  };

  const allFound = foundWords.length === board.placed.length && board.placed.length > 0;

  return (
    <div className="space-y-5">
      <ConfettiBurst active={allFound} />
      <div className="studio-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <TranslatableText
            es={`Sopa de letras · ${puzzle.title}`}
            hy={`Տառերի ապուր · ${puzzle.hyTitle}`}
            darkSurface
            className="text-section font-extrabold text-white"
          />
          <p className="text-base text-[#DBF4FF] mt-1">{banner}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {puzzles.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => switchPuzzle(i)}
              className={`px-4 py-2 rounded-full font-bold text-sm cursor-pointer ${
                i === puzzleIdx
                  ? 'bg-[#38BDF8] text-[#082A68]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Tablero {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 10x10 Interactive Grid */}
        <div className="lg:col-span-7 studio-card-light rounded-3xl p-4 sm:p-6">
          <div className="grid grid-cols-10 gap-1.5 sm:gap-2 max-w-[520px] mx-auto select-none">
            {board.grid.map((row, r) =>
              row.map((letter, c) => {
                const key = `${r}-${c}`;
                const isFound = foundCellSet.has(key);
                const isStart = startCell && startCell[0] === r && startCell[1] === c;
                const isHint = hintCell === key;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    className={`aspect-square rounded-xl font-display font-black text-base sm:text-xl flex items-center justify-center transition-all cursor-pointer border-2 ${
                      isStart
                        ? 'bg-[#082A68] text-white border-[#38BDF8] scale-105 shadow-md'
                        : isFound
                        ? 'bg-emerald-500 text-white border-emerald-300'
                        : isHint
                        ? 'bg-amber-300 text-[#082A68] border-amber-500 animate-pulse'
                        : 'bg-[#DBF4FF]/60 hover:bg-[#38BDF8]/50 text-[#082A68] border-transparent'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={showHint}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-[#082A68] font-extrabold text-base cursor-pointer"
            >
              <Lightbulb className="w-5 h-5" />
              <span>Ver pista</span>
            </button>
            <button
              type="button"
              onClick={() => switchPuzzle(puzzleIdx)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0758D6] text-white font-bold text-base cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Mezclar tablero</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-3 rounded-full bg-slate-200 text-[#082A68] font-bold text-base cursor-pointer"
            >
              Volver a juegos
            </button>
          </div>
        </div>

        {/* Word list with clues & Armenian on click */}
        <div className="lg:col-span-5 studio-card-light rounded-3xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-extrabold text-[#082A68]">
              Palabras ocultas ({foundWords.length}/{board.placed.length})
            </h3>
            {allFound && <span className="text-emerald-600 font-extrabold">¡Completado!</span>}
          </div>
          <div className="space-y-2.5">
            {board.placed.map((pw) => {
              const isDone = foundWords.includes(pw.word);
              return (
                <div
                  key={pw.word}
                  className={`p-3.5 rounded-2xl border-2 ${
                    isDone ? 'bg-emerald-50 border-emerald-400' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <TranslatableText
                      es={pw.word}
                      hy={pw.hy}
                      className={`font-extrabold text-option ${
                        isDone ? 'line-through text-emerald-700' : 'text-[#082A68]'
                      }`}
                    />
                    {isDone && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  </div>
                  <TranslatableText
                    es={pw.clue}
                    hy={pw.hyClue}
                    className="text-sm text-[#082A68]/75 mt-1"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Juego 11: ¿Quién quiere ser millonario? (15 ascending levels + 50:50, Público, Llamada + Plantarse)
 */
export const MillonarioGame: React.FC<{
  questions: QuizQuestion[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ questions, settings, onFinish, onBack }) => {
  const [deck, setDeck] = useState<ShuffledQ[]>(() =>
    questions.map((q) => ({ question: q, shuffledOptions: shuffleArray(q.options) }))
  );
  const [levelIdx, setLevelIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hiddenOptIds, setHiddenOptIds] = useState<string[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [usedAudience, setUsedAudience] = useState(false);
  const [usedCall, setUsedCall] = useState(false);
  const [lifelineHint, setLifelineHint] = useState<string>('');
  const [gameOver, setGameOver] = useState<'won' | 'lost' | 'walked' | null>(null);

  const current = deck[levelIdx];
  const currentPrize = current?.question.difficulty || '100 €';
  const securedPrize = levelIdx > 0 ? deck[levelIdx - 1].question.difficulty || '0 €' : '0 €';

  const restart = () => {
    setDeck(questions.map((q) => ({ question: q, shuffledOptions: shuffleArray(q.options) })));
    setLevelIdx(0);
    setSelectedId(null);
    setHiddenOptIds([]);
    setUsed5050(false);
    setUsedAudience(false);
    setUsedCall(false);
    setLifelineHint('');
    setGameOver(null);
  };

  const handle5050 = () => {
    if (used5050 || selectedId) return;
    const wrongs = shuffleArray(current.shuffledOptions.filter((o) => !o.isCorrect)).slice(0, 2);
    setHiddenOptIds(wrongs.map((w) => w.id));
    setUsed5050(true);
    setLifelineHint('Comodín 50:50 activado: se han eliminado dos respuestas incorrectas.');
  };

  const handleAudience = () => {
    if (usedAudience || selectedId) return;
    const correct = current.shuffledOptions.find((o) => o.isCorrect);
    setUsedAudience(true);
    setLifelineHint(
      `Ayuda del público: el 74 % del plató vota por «${correct?.text || ''}».`
    );
  };

  const handleCall = () => {
    if (usedCall || selectedId) return;
    const correct = current.shuffledOptions.find((o) => o.isCorrect);
    setUsedCall(true);
    setLifelineHint(
      `Llamada a un amigo: «Estoy casi seguro de que la respuesta correcta es "${correct?.text || ''}"».`
    );
  };

  const handleWalkAway = () => {
    setGameOver('walked');
    onFinish({
      gameName: '¿Quién quiere ser millonario?',
      playerName: 'Concursante',
      score: levelIdx * 60,
      correct: levelIdx,
      wrong: 0,
      streak: levelIdx
    });
  };

  const handleAnswer = (opt: QuizOption) => {
    if (selectedId) return;
    setSelectedId(opt.id);
    if (opt.isCorrect) {
      playStudioSound('correct', settings.soundEnabled);
    } else {
      playStudioSound('wrong', settings.soundEnabled);
    }
  };

  const handleNext = () => {
    const chosen = current.shuffledOptions.find((o) => o.id === selectedId);
    if (!chosen) return;
    if (!chosen.isCorrect) {
      setGameOver('lost');
      onFinish({
        gameName: '¿Quién quiere ser millonario?',
        playerName: 'Concursante',
        score: levelIdx * 40,
        correct: levelIdx,
        wrong: 1,
        streak: levelIdx
      });
      return;
    }
    if (levelIdx + 1 >= deck.length) {
      setGameOver('won');
      playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: '¿Quién quiere ser millonario?',
        playerName: 'Concursante',
        score: 1000,
        correct: deck.length,
        wrong: 0,
        streak: deck.length
      });
    } else {
      setLevelIdx((i) => i + 1);
      setSelectedId(null);
      setHiddenOptIds([]);
      setLifelineHint('');
    }
  };

  if (gameOver) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={gameOver === 'won'} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">
          {gameOver === 'won'
            ? '¡1.000.000 €! ¡Eres millonario del español!'
            : gameOver === 'walked'
            ? `Te plantas con ${securedPrize}`
            : `Fin de la escalera en el nivel ${levelIdx + 1}`}
        </h2>
        <p className="text-body-lg text-[#DBF4FF]">
          Preguntas superadas: <strong className="text-white">{gameOver === 'won' ? deck.length : levelIdx}</strong> de {deck.length}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Nueva partida</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-7 py-4 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
          >
            Ver los 20 juegos
          </button>
        </div>
      </div>
    );
  }

  const chosenOpt = current.shuffledOptions.find((o) => o.id === selectedId);
  const correctOpt = current.shuffledOptions.find((o) => o.isCorrect);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5">
        <div className="studio-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <TranslatableText
              es="¿Quién quiere ser millonario?"
              hy="Ո՞վ է ուզում դառնալ միլիոնատեր"
              darkSurface
              className="text-section font-extrabold text-white"
            />
            <div className="text-[#38BDF8] font-extrabold text-lg">
              Nivel {levelIdx + 1}/15 · Premio actual: {currentPrize}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={used5050}
              onClick={handle5050}
              className={`px-4 py-2 rounded-full font-extrabold text-sm cursor-pointer ${
                used5050 ? 'bg-white/10 text-white/40 line-through' : 'bg-amber-400 text-[#082A68]'
              }`}
            >
              50:50
            </button>
            <button
              type="button"
              disabled={usedAudience}
              onClick={handleAudience}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-extrabold text-sm cursor-pointer ${
                usedAudience ? 'bg-white/10 text-white/40 line-through' : 'bg-[#38BDF8] text-[#082A68]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Público</span>
            </button>
            <button
              type="button"
              disabled={usedCall}
              onClick={handleCall}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-extrabold text-sm cursor-pointer ${
                usedCall ? 'bg-white/10 text-white/40 line-through' : 'bg-emerald-400 text-[#082A68]'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              <span>Llamada</span>
            </button>
            {levelIdx > 0 && !selectedId && (
              <button
                type="button"
                onClick={handleWalkAway}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm cursor-pointer"
              >
                Plantarse ({securedPrize})
              </button>
            )}
          </div>
        </div>

        {lifelineHint && (
          <div className="p-4 rounded-2xl bg-amber-300 text-[#082A68] font-extrabold text-base">
            {lifelineHint}
          </div>
        )}

        <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
          <TranslatableText
            es={current.question.prompt}
            hy={current.question.hyPrompt}
            className="text-question font-extrabold text-[#082A68]"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {current.shuffledOptions.map((opt, idx) => {
              const hidden = hiddenOptIds.includes(opt.id);
              const isSelected = selectedId === opt.id;
              let cls = 'bg-white border-slate-200 hover:border-[#0758D6] text-[#082A68]';
              if (selectedId) {
                if (opt.isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                else if (isSelected) cls = 'bg-rose-50 border-rose-500 text-rose-950';
              }
              return (
                <div
                  key={opt.id}
                  onClick={() => !hidden && handleAnswer(opt)}
                  role="button"
                  tabIndex={hidden ? -1 : 0}
                  onKeyDown={(e) => {
                    if (!hidden && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleAnswer(opt);
                    }
                  }}
                  className={`p-4 rounded-2xl border-2 flex items-start gap-3 transition-all ${
                    hidden ? 'opacity-20 pointer-events-none' : 'cursor-pointer'
                  } ${cls}`}
                >
                  <span className="w-8 h-8 rounded-full bg-[#082A68] text-white font-bold flex items-center justify-center shrink-0">
                    {['A', 'B', 'C', 'D'][idx]}
                  </span>
                  <TranslatableText es={opt.text} hy={opt.hy} className="text-option font-bold" />
                </div>
              );
            })}
          </div>

          {chosenOpt && correctOpt && (
            <RichFeedbackCard
              isCorrect={chosenOpt.isCorrect}
              headlineEs={chosenOpt.isCorrect ? '¡Subes de nivel!' : '¡Has caído de la escalera!'}
              headlineHy={chosenOpt.isCorrect ? 'Բարձրանում ես հաջորդ մակարդակ։' : 'Ցավոք, պատասխանը սխալ էր։'}
              correctAnswerEs={correctOpt.text}
              correctAnswerHy={correctOpt.hy}
              wrongReasonEs={!chosenOpt.isCorrect ? chosenOpt.wrongReason : undefined}
              wrongReasonHy={!chosenOpt.isCorrect ? chosenOpt.hyWrongReason : undefined}
              explanationEs={current.question.explanation}
              explanationHy={current.question.hyExplanation}
              exampleEs={current.question.example}
              exampleHy={current.question.hyExample}
              onNext={handleNext}
              nextLabel={chosenOpt.isCorrect ? 'Siguiente nivel' : 'Ver resultado'}
            />
          )}
        </div>
      </div>

      {/* Prize Ladder */}
      <div className="lg:col-span-4 studio-panel rounded-3xl p-5">
        <h3 className="text-lg font-extrabold text-[#38BDF8] mb-3">Escalera de premios (15 niveles)</h3>
        <div className="space-y-1.5">
          {[...deck].reverse().map((q, revIdx) => {
            const realIdx = deck.length - 1 - revIdx;
            const isCurrent = realIdx === levelIdx;
            const isPassed = realIdx < levelIdx;
            return (
              <div
                key={q.question.id}
                className={`px-4 py-2 rounded-xl flex items-center justify-between font-bold text-sm ${
                  isCurrent
                    ? 'bg-amber-400 text-[#082A68] scale-[1.02] shadow'
                    : isPassed
                    ? 'bg-emerald-500/30 text-emerald-200'
                    : 'bg-white/5 text-[#DBF4FF]'
                }`}
              >
                <span>Nivel {realIdx + 1}</span>
                <span className="font-display font-extrabold">{q.question.difficulty}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Juego 8: Memory (match Spanish words with Armenian translations)
 */
interface MemoryCard {
  uid: string;
  pairId: string;
  text: string;
  lang: 'es' | 'hy';
}

export const MemoryGame: React.FC<{
  vocab: VocabItem[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ vocab, settings, onFinish, onBack }) => {
  const buildCards = (): MemoryCard[] => {
    const sample = shuffleArray(vocab).slice(0, 6);
    const pairs: MemoryCard[] = [];
    sample.forEach((v) => {
      pairs.push({ uid: `${v.id}-es`, pairId: v.id, text: v.word, lang: 'es' });
      pairs.push({ uid: `${v.id}-hy`, pairId: v.id, text: v.hy, lang: 'hy' });
    });
    return shuffleArray(pairs);
  };

  const [cards, setCards] = useState<MemoryCard[]>(() => buildCards());
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const restart = () => {
    setCards(buildCards());
    setFlipped([]);
    setMatchedPairs([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (card: MemoryCard) => {
    if (locked || flipped.includes(card.uid) || matchedPairs.includes(card.pairId)) return;
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [firstUid, secondUid] = nextFlipped;
      const c1 = cards.find((c) => c.uid === firstUid)!;
      const c2 = cards.find((c) => c.uid === secondUid)!;
      if (c1.pairId === c2.pairId) {
        playStudioSound('correct', settings.soundEnabled);
        const nextMatched = [...matchedPairs, c1.pairId];
        setMatchedPairs(nextMatched);
        setFlipped([]);
        if (nextMatched.length === 6) {
          playStudioSound('win', settings.soundEnabled);
          onFinish({
            gameName: 'Memory',
            playerName: 'Concursante',
            score: Math.max(80, 300 - moves * 10),
            correct: 6,
            wrong: Math.max(0, moves - 6),
            streak: 6
          });
        }
      } else {
        playStudioSound('pass', settings.soundEnabled);
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 850);
      }
    }
  };

  const won = matchedPairs.length === 6;

  return (
    <div className="space-y-5">
      <ConfettiBurst active={won} />
      <div className="studio-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <TranslatableText
            es="Memory — Parejas de español y armenio"
            hy="Հիշողության խաղ — Իսպաներեն և հայերեն զույգեր"
            darkSurface
            className="text-section font-extrabold text-white"
          />
          <p className="text-base text-[#DBF4FF] mt-1">
            Encuentra las 6 parejas uniendo cada palabra en español con su traducción armenia.
          </p>
        </div>
        <div className="flex items-center gap-3 font-extrabold">
          <span className="px-4 py-2 rounded-full bg-emerald-500 text-white">
            Parejas: {matchedPairs.length}/6
          </span>
          <span className="px-4 py-2 rounded-full bg-white/15 text-white">Intentos: {moves}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {cards.map((card) => {
          const isOpen = flipped.includes(card.uid) || matchedPairs.includes(card.pairId);
          const isMatched = matchedPairs.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className={`min-h-[125px] p-4 rounded-3xl border-2 font-extrabold transition-all cursor-pointer flex items-center justify-center text-center shadow-lg ${
                isMatched
                  ? 'bg-emerald-500 text-white border-emerald-200'
                  : isOpen
                  ? 'bg-white text-[#082A68] border-[#38BDF8]'
                  : 'bg-gradient-to-br from-[#0758D6] to-[#082A68] text-[#38BDF8] border-[#38BDF8]/50 hover:scale-[1.02]'
              }`}
            >
              {isOpen ? (
                <span className={card.lang === 'hy' ? 'font-armenian text-lg' : 'text-option'}>
                  {card.text}
                </span>
              ) : (
                <Sparkles className="w-9 h-9 opacity-80" />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Nuevas parejas</span>
        </button>
        <button
          type="button"
          onClick={onBack}
          className="px-7 py-3.5 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
        >
          Ver los 20 juegos
        </button>
      </div>
    </div>
  );
};

/**
 * Powers Juego 6 (¿Qué palabra es?), Juego 9 (Completa la palabra), and Juego 10 (Ordena las letras)
 */
export const WordChallengeGame: React.FC<{
  variant: 'que_palabra' | 'completa_palabra' | 'ordena_letras';
  vocab: VocabItem[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ variant, vocab, settings, onFinish, onBack }) => {
  const buildItems = () =>
    shuffleArray(vocab.filter((v) => !v.word.includes(' ') && v.word.length >= 4 && v.word.length <= 11)).slice(
      0,
      8
    );

  const [items, setItems] = useState<VocabItem[]>(() => buildItems());
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [selectedTileIndices, setSelectedTileIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ correct: boolean; userAns: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = items[idx];

  // Memoize shuffled anagram tiles per question so they never reshuffle while playing the same word
  const anagramTiles = useMemo(() => {
    if (!current) return [];
    const chars = current.word.toUpperCase().split('');
    return shuffleArray(chars.map((ch, i) => ({ id: i, ch })));
  }, [current]);

  // Masked word for Juego 9 (Completa la palabra)
  const maskedWord = useMemo(() => {
    if (!current) return '';
    return current.word
      .toUpperCase()
      .split('')
      .map((ch, i) => (i === 0 || i === current.word.length - 1 || i % 3 === 0 ? ch : '_'))
      .join(' ');
  }, [current]);

  const title =
    variant === 'que_palabra'
      ? '¿Qué palabra es?'
      : variant === 'completa_palabra'
      ? 'Completa la palabra'
      : 'Ordena las letras';
  const hyTitle =
    variant === 'que_palabra'
      ? 'Ո՞ր բառն է'
      : variant === 'completa_palabra'
      ? 'Լրացրու բառը'
      : 'Դասավորիր տառերը';

  const restart = () => {
    setItems(buildItems());
    setIdx(0);
    setInput('');
    setSelectedTileIndices([]);
    setFeedback(null);
    setCorrectCount(0);
    setWrongCount(0);
    setFinished(false);
  };

  const evaluateAnswer = (rawAns: string) => {
    if (!rawAns.trim() || feedback) return;
    const ok = isAnswerMatch(rawAns, current.word);
    if (ok) {
      playStudioSound('correct', settings.soundEnabled);
      setCorrectCount((c) => c + 1);
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setWrongCount((w) => w + 1);
    }
    setFeedback({ correct: ok, userAns: rawAns.trim() });
  };

  const handleNext = () => {
    if (idx + 1 >= items.length) {
      setFinished(true);
      if (correctCount >= 5) playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: title,
        playerName: 'Concursante',
        score: correctCount * 30,
        correct: correctCount,
        wrong: wrongCount,
        streak: correctCount
      });
    } else {
      setIdx((i) => i + 1);
      setInput('');
      setSelectedTileIndices([]);
      setFeedback(null);
    }
  };

  if (finished) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={correctCount >= 5} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡{title} completado!</h2>
        <p className="text-question text-[#38BDF8] font-extrabold">
          Aciertos: {correctCount} / {items.length}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Jugar otra vez</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-7 py-4 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
          >
            Ver los 20 juegos
          </button>
        </div>
      </div>
    );
  }

  const builtAnagram = selectedTileIndices.map((ti) => anagramTiles[ti]?.ch || '').join('');

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <TranslatableText es={title} hy={hyTitle} darkSurface className="text-section font-extrabold text-white" />
        <div className="flex items-center gap-3 font-extrabold">
          <span className="px-4 py-2 rounded-full bg-white/15 text-white">
            Palabra {idx + 1} / {items.length}
          </span>
          <span className="px-4 py-2 rounded-full bg-emerald-500 text-white">✓ {correctCount}</span>
        </div>
      </div>

      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
        <span className="inline-block px-4 py-1.5 rounded-full bg-[#DBF4FF] text-[#0758D6] font-extrabold text-sm">
          Nivel {current.level} · {current.category}
        </span>

        <TranslatableText
          es={current.definition}
          hy={current.hyDefinition}
          className="text-question font-extrabold text-[#082A68]"
        />

        {variant === 'completa_palabra' && (
          <div className="p-5 rounded-2xl bg-[#082A68] text-[#38BDF8] font-display font-black text-3xl sm:text-4xl tracking-[0.2em] text-center">
            {maskedWord}
          </div>
        )}

        {variant === 'ordena_letras' && !feedback && (
          <div className="space-y-4">
            <div className="min-h-[68px] p-4 rounded-2xl bg-[#DBF4FF] border-2 border-[#38BDF8] flex items-center justify-center font-display font-black text-3xl tracking-widest text-[#082A68]">
              {builtAnagram || 'Pulsa las letras en orden...'}
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {anagramTiles.map((tile, tIdx) => {
                const used = selectedTileIndices.includes(tIdx);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={used}
                    onClick={() => setSelectedTileIndices((prev) => [...prev, tIdx])}
                    className={`w-13 h-13 rounded-2xl font-display font-black text-2xl transition-all cursor-pointer shadow ${
                      used
                        ? 'bg-slate-200 text-slate-400 scale-90'
                        : 'bg-[#0758D6] hover:bg-[#082A68] text-white'
                    }`}
                  >
                    {tile.ch}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTileIndices((prev) => prev.slice(0, -1))}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-slate-200 text-[#082A68] font-bold text-base cursor-pointer"
              >
                <Delete className="w-5 h-5" />
                <span>Borrar última</span>
              </button>
              <button
                type="button"
                onClick={() => evaluateAnswer(builtAnagram)}
                disabled={builtAnagram.length === 0}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-btn cursor-pointer"
              >
                <Send className="w-5 h-5" />
                <span>Comprobar palabra</span>
              </button>
            </div>
          </div>
        )}

        {variant !== 'ordena_letras' && !feedback && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              evaluateAnswer(input);
            }}
            className="flex flex-col sm:flex-row gap-3 pt-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe la palabra en español..."
              autoFocus
              className="flex-1 px-5 py-4 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] focus:border-[#0758D6] focus:outline-none text-option font-extrabold text-[#082A68]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-btn cursor-pointer shadow-lg"
            >
              <Send className="w-5 h-5" />
              <span>Comprobar</span>
            </button>
          </form>
        )}

        {feedback && (
          <RichFeedbackCard
            isCorrect={feedback.correct}
            headlineEs={feedback.correct ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].es : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].es}
            headlineHy={feedback.correct ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].hy : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].hy}
            correctAnswerEs={`${current.word} (${current.hy})`}
            correctAnswerHy={current.hy}
            wrongReasonEs={!feedback.correct ? `Escribiste «${feedback.userAns}», pero la palabra correcta es «${current.word}».` : undefined}
            wrongReasonHy={!feedback.correct ? `Դու գրեցիր «${feedback.userAns}», բայց ճիշտ բառը «${current.word}» է։` : undefined}
            explanationEs={current.definition}
            explanationHy={current.hyDefinition}
            exampleEs={current.example}
            exampleHy={current.hyExample}
            onRetry={!feedback.correct ? () => { setFeedback(null); setInput(''); setSelectedTileIndices([]); } : undefined}
            onNext={handleNext}
            nextLabel={idx + 1 >= items.length ? 'Ver puntuación' : 'Siguiente palabra'}
          />
        )}
      </div>
    </div>
  );
};
