import React, { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trophy,
  AlertCircle,
  CheckCircle2,
  Bot,
  Users,
  GraduationCap,
  Send
} from 'lucide-react';
import gamesData from './data_games.json';
import { AppSettings, SillaAzulItem, SillaAzulRound } from './types';
import {
  ENCOURAGE_MESSAGES,
  POSITIVE_MESSAGES,
  isAnswerMatch,
  playStudioSound,
  shuffleArray
} from './utils';
import { ConfettiBurst, RichFeedbackCard, TranslatableText } from './ArmenianUI';

const SILLA_ROUNDS = (gamesData as unknown as { sillaAzul: SillaAzulRound[] }).sillaAzul;

type SillaMode = 'solo' | 'dos_jugadores' | 'profesor_alumno' | 'ordenador';

interface SillaAzulViewProps {
  settings: AppSettings;
  onRecordResult: (payload: {
    gameName: string;
    playerName: string;
    score: number;
    correct: number;
    wrong: number;
    streak: number;
  }) => void;
}

export const SillaAzulView: React.FC<SillaAzulViewProps> = ({ settings, onRecordResult }) => {
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [selectedRoundId, setSelectedRoundId] = useState<string>(SILLA_ROUNDS[0].id);
  const [mode, setMode] = useState<SillaMode>('solo');
  const [p1Name, setP1Name] = useState('Aspirante');
  const [p2Name, setP2Name] = useState('Veterano');

  // Playing state
  const [round, setRound] = useState<SillaAzulRound>(SILLA_ROUNDS[0]);
  const [queueA, setQueueA] = useState<SillaAzulItem[]>([]);
  const [queueB, setQueueB] = useState<SillaAzulItem[]>([]);
  const [idxA, setIdxA] = useState(0);
  const [idxB, setIdxB] = useState(0);
  const [activeTurn, setActiveTurn] = useState<0 | 1>(0);
  const [errors, setErrors] = useState<[number, number]>([0, 0]);
  const [corrects, setCorrects] = useState<[number, number]>([0, 0]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const [feedback, setFeedback] = useState<{
    item: SillaAzulItem;
    userAnswer: string;
    eliminated: boolean;
  } | null>(null);
  const [winnerLabel, setWinnerLabel] = useState('');
  const [confetti, setConfetti] = useState(false);

  const isDual = mode !== 'solo';

  const startSilla = () => {
    const chosen = SILLA_ROUNDS.find((r) => r.id === selectedRoundId) || SILLA_ROUNDS[0];
    setRound(chosen);
    // Shuffle each letter's questions on every start using Fisher-Yates
    setQueueA(shuffleArray(chosen.itemsA));
    setQueueB(shuffleArray(chosen.itemsB));
    setIdxA(0);
    setIdxB(0);
    setActiveTurn(0);
    setErrors([0, 0]);
    setCorrects([0, 0]);
    setStreak(0);
    setBestStreak(0);
    setAnswerInput('');
    setStatusBanner('');
    setFeedback(null);
    setWinnerLabel('');
    setConfetti(false);
    setPhase('playing');
  };

  const p1Display = p1Name.trim() || (mode === 'profesor_alumno' ? 'Profesor' : 'Jugador 1');
  const p2Display =
    mode === 'ordenador'
      ? 'Ordenador'
      : p2Name.trim() || (mode === 'profesor_alumno' ? 'Alumno' : 'Jugador 2');

  const currentItem: SillaAzulItem | null =
    activeTurn === 0 ? queueA[idxA] || null : queueB[idxB] || null;

  const finishMatch = (
    winner: string,
    finalCorrects: [number, number],
    finalErrors: [number, number],
    winCelebrate: boolean
  ) => {
    setWinnerLabel(winner);
    setPhase('summary');
    if (winCelebrate) {
      setConfetti(true);
      playStudioSound('win', settings.soundEnabled);
    }
    const score = Math.max(0, finalCorrects[0] * 40 - finalErrors[0] * 15 + (winCelebrate ? 120 : 0));
    onRecordResult({
      gameName: 'La silla azul',
      playerName: p1Display,
      score,
      correct: finalCorrects[0],
      wrong: finalErrors[0],
      streak: bestStreak
    });
  };

  // AI turn for Ordenador
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'ordenador' || activeTurn !== 1 || feedback) return;
    const item = queueB[idxB];
    if (!item) return;

    const timer = window.setTimeout(() => {
      const ok = Math.random() < 0.72;
      if (ok) {
        playStudioSound('correct', settings.soundEnabled);
        const nextC: [number, number] = [corrects[0], corrects[1] + 1];
        setCorrects(nextC);
        setStatusBanner(`Ordenador acierta con la letra ${item.letter}: «${item.answer}».`);
        const nextIdxB = idxB + 1;
        setIdxB(nextIdxB);
        if (nextIdxB >= queueB.length && idxA >= queueA.length) {
          finishMatch(
            nextC[0] >= nextC[1] ? p1Display : 'Ordenador',
            nextC,
            errors,
            nextC[0] >= nextC[1]
          );
        } else {
          setActiveTurn(0);
        }
      } else {
        playStudioSound('wrong', settings.soundEnabled);
        const nextE: [number, number] = [errors[0], errors[1] + 1];
        setErrors(nextE);
        setStatusBanner(
          `Ordenador falla la letra ${item.letter} (fallo ${nextE[1]}/2). La respuesta era «${item.answer}».`
        );
        if (nextE[1] >= 2) {
          finishMatch(p1Display, corrects, nextE, true);
        } else {
          setIdxB((v) => v + 1);
          setActiveTurn(0);
        }
      }
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [phase, mode, activeTurn, feedback, queueB, idxB, idxA, queueA.length, corrects, errors]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentItem || feedback || !answerInput.trim()) return;
    if (mode === 'ordenador' && activeTurn === 1) return;

    const ok = isAnswerMatch(answerInput, currentItem.answer, currentItem.acceptedAnswers);
    if (ok) {
      playStudioSound('correct', settings.soundEnabled);
      const nextC: [number, number] = [...corrects] as [number, number];
      nextC[activeTurn] += 1;
      setCorrects(nextC);
      if (activeTurn === 0) {
        const ns = streak + 1;
        setStreak(ns);
        setBestStreak((b) => Math.max(b, ns));
      }
      const msg = POSITIVE_MESSAGES[Math.floor(Math.random() * POSITIVE_MESSAGES.length)];
      setStatusBanner(`${msg.es} Respuesta correcta: «${currentItem.answer}».`);
      setAnswerInput('');

      const nextIdxA = activeTurn === 0 ? idxA + 1 : idxA;
      const nextIdxB = activeTurn === 1 ? idxB + 1 : idxB;
      setIdxA(nextIdxA);
      setIdxB(nextIdxB);

      if (!isDual) {
        if (nextIdxA >= queueA.length) {
          finishMatch(p1Display, nextC, errors, true);
        }
      } else {
        const otherTurn: 0 | 1 = activeTurn === 0 ? 1 : 0;
        const otherDone = otherTurn === 0 ? nextIdxA >= queueA.length : nextIdxB >= queueB.length;
        const selfDone = activeTurn === 0 ? nextIdxA >= queueA.length : nextIdxB >= queueB.length;
        if (selfDone && otherDone) {
          const winner =
            nextC[0] > nextC[1] ? p1Display : nextC[1] > nextC[0] ? p2Display : 'Empate técnico';
          finishMatch(winner, nextC, errors, nextC[0] >= nextC[1]);
        } else if (!otherDone) {
          setActiveTurn(otherTurn);
        }
      }
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      if (activeTurn === 0) setStreak(0);
      const nextE: [number, number] = [...errors] as [number, number];
      nextE[activeTurn] += 1;
      setErrors(nextE);
      setFeedback({
        item: currentItem,
        userAnswer: answerInput.trim(),
        eliminated: nextE[activeTurn] >= 2
      });
    }
  };

  const handleContinueAfterError = () => {
    if (!feedback) return;
    const wasEliminated = feedback.eliminated;
    setFeedback(null);
    setAnswerInput('');

    if (wasEliminated) {
      if (!isDual) {
        finishMatch('Eliminado (2 fallos)', corrects, errors, false);
      } else {
        const winner = activeTurn === 0 ? p2Display : p1Display;
        finishMatch(winner, corrects, errors, activeTurn === 1);
      }
      return;
    }

    const nextIdxA = activeTurn === 0 ? idxA + 1 : idxA;
    const nextIdxB = activeTurn === 1 ? idxB + 1 : idxB;
    setIdxA(nextIdxA);
    setIdxB(nextIdxB);

    if (!isDual) {
      if (nextIdxA >= queueA.length) {
        finishMatch(p1Display, corrects, errors, true);
      }
    } else {
      const otherTurn: 0 | 1 = activeTurn === 0 ? 1 : 0;
      const otherDone = otherTurn === 0 ? nextIdxA >= queueA.length : nextIdxB >= queueB.length;
      const selfDone = activeTurn === 0 ? nextIdxA >= queueA.length : nextIdxB >= queueB.length;
      if (selfDone && otherDone) {
        const winner =
          corrects[0] >= corrects[1] ? p1Display : p2Display;
        finishMatch(winner, corrects, errors, corrects[0] >= corrects[1]);
      } else if (!otherDone) {
        setActiveTurn(otherTurn);
      }
    }
  };

  if (phase === 'setup') {
    return (
      <div className="space-y-6">
        <div className="studio-panel rounded-3xl p-6 sm:p-8">
          <p className="text-[#38BDF8] font-bold text-base mb-1">Prueba de acceso al plató</p>
          <h1 className="text-hero font-extrabold text-white">La silla azul</h1>
          <TranslatableText
            es="Dos letras en juego. Cada participante responde palabras que empiezan por su letra. Quien comete 2 errores queda eliminado."
            hy="Խաղում երկու տառ է։ Յուրաքանչյուր մասնակից պատասխանում է իր տառով սկսվող բառերով։ Ով անում է 2 սխալ, դուրս է մնում խաղից։"
            darkSurface
            className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
          />
        </div>

        <div className="studio-card-light rounded-3xl p-6 sm:p-7 space-y-6">
          <div>
            <h2 className="text-section font-extrabold text-[#082A68] mb-3">
              1. Elige la ronda de letras
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SILLA_ROUNDS.map((r) => {
                const selected = r.id === selectedRoundId;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRoundId(r.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedRoundId(r.id);
                      }
                    }}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                      selected
                        ? 'bg-[#082A68] text-white border-[#38BDF8] shadow-lg'
                        : 'bg-white text-[#082A68] border-slate-200 hover:border-[#0758D6]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-10 h-10 rounded-full bg-[#38BDF8] text-[#082A68] font-display font-black text-xl flex items-center justify-center">
                        {r.letters[0]}
                      </span>
                      <span className="font-bold">vs</span>
                      <span className="w-10 h-10 rounded-full bg-[#0758D6] text-white border border-white/50 font-display font-black text-xl flex items-center justify-center">
                        {r.letters[1]}
                      </span>
                    </div>
                    <div className="font-extrabold text-option">{r.title}</div>
                    <div className={`text-sm mt-1 ${selected ? 'text-[#DBF4FF]' : 'text-[#0758D6]'}`}>
                      {r.source}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-section font-extrabold text-[#082A68] mb-3">2. Modo de juego</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  { id: 'solo', label: 'Jugador individual', icon: CheckCircle2 },
                  { id: 'dos_jugadores', label: 'Dos jugadores', icon: Users },
                  { id: 'profesor_alumno', label: 'Profesor contra alumno', icon: GraduationCap },
                  { id: 'ordenador', label: 'Contra el ordenador', icon: Bot }
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`p-4 rounded-2xl border-2 font-bold text-base flex items-center gap-3 cursor-pointer transition-all ${
                      active
                        ? 'bg-[#DBF4FF] border-[#0758D6] text-[#082A68]'
                        : 'bg-white border-slate-200 text-[#082A68] hover:border-[#38BDF8]'
                    }`}
                  >
                    <Icon className="w-6 h-6 text-[#0758D6] shrink-0" />
                    <span className="text-left">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-[#082A68] mb-1">Jugador 1:</label>
                <input
                  type="text"
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 text-option font-bold text-[#082A68]"
                />
              </div>
              {(mode === 'dos_jugadores' || mode === 'profesor_alumno') && (
                <div>
                  <label className="block text-sm font-bold text-[#082A68] mb-1">Jugador 2:</label>
                  <input
                    type="text"
                    value={p2Name}
                    onChange={(e) => setP2Name(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 text-option font-bold text-[#082A68]"
                  />
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={startSilla}
            className="inline-flex items-center gap-3 px-9 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-xl cursor-pointer shadow-xl"
          >
            <Play className="w-6 h-6 fill-current" />
            <span>Empezar La silla azul</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    return (
      <div className="studio-panel rounded-3xl p-8 sm:p-10 text-center space-y-5">
        <ConfettiBurst active={confetti} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h1 className="text-hero font-extrabold text-white">Resultado de La silla azul</h1>
        <p className="text-question font-extrabold text-[#38BDF8]">Ganador: {winnerLabel}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
          <div className="p-5 rounded-2xl bg-white text-[#082A68]">
            <div className="font-extrabold text-xl text-[#0758D6]">
              {p1Display} (Letra {round.letters[0]})
            </div>
            <div className="mt-2 text-lg font-bold">
              Aciertos: {corrects[0]} · Fallos: {errors[0]}/2
            </div>
          </div>
          {isDual && (
            <div className="p-5 rounded-2xl bg-white text-[#082A68]">
              <div className="font-extrabold text-xl text-[#0758D6]">
                {p2Display} (Letra {round.letters[1]})
              </div>
              <div className="mt-2 text-lg font-bold">
                Aciertos: {corrects[1]} · Fallos: {errors[1]}/2
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-4 pt-4">
          <button
            type="button"
            onClick={startSilla}
            className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Jugar de nuevo</span>
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-7 py-4 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
          >
            Cambiar letras o modo
          </button>
        </div>
      </div>
    );
  }

  // PLAYING SILLA AZUL
  return (
    <div className="space-y-6">
      {/* Dual Silla Scoreboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className={`p-5 rounded-3xl border-2 transition-all ${
            activeTurn === 0
              ? 'bg-[#38BDF8] text-[#082A68] border-white shadow-xl'
              : 'bg-white/10 text-white border-white/20'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-[#082A68] text-white font-display font-black text-2xl flex items-center justify-center">
                {round.letters[0]}
              </span>
              <div>
                <div className="font-extrabold text-xl">{p1Display}</div>
                <div className="text-sm font-bold opacity-85">Aciertos: {corrects[0]}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {[0, 1].map((slot) => (
                <span
                  key={slot}
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold ${
                    errors[0] > slot ? 'bg-rose-600 text-white' : 'bg-white/30 text-current'
                  }`}
                >
                  {errors[0] > slot ? '✗' : '○'}
                </span>
              ))}
            </div>
          </div>
        </div>

        {isDual && (
          <div
            className={`p-5 rounded-3xl border-2 transition-all ${
              activeTurn === 1
                ? 'bg-[#38BDF8] text-[#082A68] border-white shadow-xl'
                : 'bg-white/10 text-white border-white/20'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-full bg-[#0758D6] text-white border border-white/40 font-display font-black text-2xl flex items-center justify-center">
                  {round.letters[1]}
                </span>
                <div>
                  <div className="font-extrabold text-xl">{p2Display}</div>
                  <div className="text-sm font-bold opacity-85">Aciertos: {corrects[1]}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {[0, 1].map((slot) => (
                  <span
                    key={slot}
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold ${
                      errors[1] > slot ? 'bg-rose-600 text-white' : 'bg-white/30 text-current'
                    }`}
                  >
                    {errors[1] > slot ? '✗' : '○'}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {statusBanner && (
        <div className="px-5 py-3.5 rounded-2xl bg-[#DBF4FF] text-[#082A68] border-2 border-[#38BDF8] font-bold text-body-lg">
          {statusBanner}
        </div>
      )}

      {currentItem && (
        <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="px-5 py-2 rounded-full bg-[#0758D6] text-white font-extrabold text-lg">
              Empieza por la letra {currentItem.letter}
            </span>
            <span className="text-base font-bold text-[#0758D6]">
              Turno de: {activeTurn === 0 ? p1Display : p2Display}
            </span>
          </div>

          <TranslatableText
            es={currentItem.definition}
            hy={currentItem.hyDefinition}
            className="text-question font-extrabold text-[#082A68]"
          />

          {mode === 'ordenador' && activeTurn === 1 ? (
            <div className="p-5 rounded-2xl bg-[#DBF4FF] text-[#082A68] font-bold text-option flex items-center gap-3">
              <Bot className="w-7 h-7 text-[#0758D6] animate-bounce" />
              <span>Ordenador está respondiendo su letra {currentItem.letter}...</span>
            </div>
          ) : !feedback ? (
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={`Escribe una palabra que empiece por ${currentItem.letter}...`}
                autoFocus
                className="flex-1 px-5 py-4 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] focus:border-[#0758D6] focus:outline-none text-option font-extrabold text-[#082A68]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-btn cursor-pointer shadow-lg"
              >
                <Send className="w-5 h-5" />
                <span>Responder</span>
              </button>
            </form>
          ) : (
            <RichFeedbackCard
              isCorrect={false}
              headlineEs={
                feedback.eliminated
                  ? '¡Segundo fallo! Eliminación en La silla azul'
                  : ENCOURAGE_MESSAGES[0].es
              }
              headlineHy={
                feedback.eliminated
                  ? 'Երկրորդ սխալը՝ դուրս մնալ «Կապույտ աթոռից»։'
                  : ENCOURAGE_MESSAGES[0].hy
              }
              correctAnswerEs={`${feedback.item.answer} (${feedback.item.hyAnswer})`}
              correctAnswerHy={feedback.item.hyAnswer}
              wrongReasonEs={`Has escrito «${feedback.userAnswer}», pero la palabra buscada con la letra ${feedback.item.letter} era «${feedback.item.answer}».`}
              wrongReasonHy={`Դու գրեցիր «${feedback.userAnswer}», բայց ${feedback.item.letter} տառով փնտրվող բառը «${feedback.item.answer}» էր։`}
              explanationEs={`Recuerda: en La silla azul todas las palabras empiezan por la letra elegida (${feedback.item.letter}).`}
              explanationHy={`Հիշիր՝ «Կապույտ աթոռում» բոլոր բառերը սկսվում են ընտրված տառով (${feedback.item.letter})։`}
              exampleEs={feedback.item.example}
              exampleHy={feedback.item.hyExample}
              onNext={handleContinueAfterError}
              nextLabel={feedback.eliminated ? 'Ver resultado final' : 'Siguiente turno'}
            />
          )}

          <div className="pt-2 flex items-center gap-2 text-sm text-[#082A68]/70 font-semibold">
            <AlertCircle className="w-4 h-4 text-[#0758D6]" />
            <span>Recuerda: dos fallos te eliminan de La silla azul.</span>
          </div>
        </div>
      )}
    </div>
  );
};
