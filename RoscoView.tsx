import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Trophy,
  Users,
  Bot,
  GraduationCap,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Send
} from 'lucide-react';
import roscosData from './data_roscos.json';
import { AppSettings, RoscoItem, RoscoSet } from './types';
import {
  ENCOURAGE_MESSAGES,
  POSITIVE_MESSAGES,
  formatTime,
  isAnswerMatch,
  playStudioSound
} from './utils';
import { ConfettiBurst, RichFeedbackCard, TranslatableText } from './ArmenianUI';

const ALL_ROSCOS = roscosData as RoscoSet[];

type RoscoMode =
  | 'individual'
  | 'dos_jugadores'
  | 'profesor_alumno'
  | 'ordenador'
  | 'entrenamiento'
  | 'contrarreloj'
  | 'gran_final';

type LetterStatus = 'unanswered' | 'correct' | 'wrong' | 'skipped';

interface PlayerRoscoState {
  name: string;
  rosco: RoscoSet;
  statuses: LetterStatus[];
  currentIndex: number;
  timeLeft: number; // seconds, -1 for unlimited
  finished: boolean;
  isAI?: boolean;
}

const MODE_OPTIONS: { id: RoscoMode; title: string; hy: string; desc: string; hyDesc: string }[] = [
  {
    id: 'individual',
    title: 'Jugador individual',
    hy: 'Մենախաղ',
    desc: 'Completa las 27 letras del rosco a tu ritmo y suma puntos.',
    hyDesc: 'Լրացրու Ռոսկոյի 27 տառերը քո տեմպով և հավաքիր միավորներ։'
  },
  {
    id: 'dos_jugadores',
    title: 'Dos jugadores',
    hy: 'Երկու խաղացող',
    desc: 'Dos participantes compiten por turnos con su propio rosco de 27 letras.',
    hyDesc: 'Երկու մասնակից հերթով մրցում են իրենց 27-տառանոց Ռոսկոյով։'
  },
  {
    id: 'profesor_alumno',
    title: 'Profesor contra alumno',
    hy: 'Ուսուցիչն ընդդեմ աշակերտի',
    desc: 'Duelo educativo en clase con dos nombres, marcador doble y turnos alternos.',
    hyDesc: 'Ուսումնական մենամարտ դասարանում՝ երկու անունով, կրկնակի հաշվով և հերթափոխով։'
  },
  {
    id: 'ordenador',
    title: 'Contra el ordenador',
    hy: 'Համակարգչի դեմ',
    desc: 'Enfréntate a un rival automático con nivel fácil, medio o difícil.',
    hyDesc: 'Մրցիր ավտոմատ մրցակցի դեմ՝ հեշտ, միջին կամ բարդ մակարդակով։'
  },
  {
    id: 'entrenamiento',
    title: 'Modo entrenamiento',
    hy: 'Մարզման ռեժիմ',
    desc: 'Al abrir la traducción al armenio el reloj se detiene automáticamente para estudiar.',
    hyDesc: 'Հայերեն թարգմանությունը բացելիս ժամացույցը ավտոմատ կանգ է առնում սովորելու համար։'
  },
  {
    id: 'contrarreloj',
    title: 'Modo contrarreloj',
    hy: 'Ժամանակի դեմ մրցավազք',
    desc: 'Velocidad máxima: responde el mayor número de letras antes de llegar a cero.',
    hyDesc: 'Առավելագույն արագություն՝ պատասխանիր հնարավորինս շատ տառերի նախքան ժամանակի ավարտը։'
  },
  {
    id: 'gran_final',
    title: 'Gran final',
    hy: 'Մեծ եզրափակիչ',
    desc: 'Edición de campeonato con 120 segundos y bonificación especial por completar el rosco.',
    hyDesc: 'Առաջնության փուլ՝ 120 վայրկյանով և հատուկ բոնուսով Ռոսկոն ավարտելու համար։'
  }
];

const TIMER_CHOICES = [
  { sec: 30, label: '30 s' },
  { sec: 60, label: '60 s' },
  { sec: 90, label: '90 s' },
  { sec: 120, label: '120 s' },
  { sec: 180, label: '180 s' },
  { sec: 0, label: 'Sin límite' }
];

interface RoscoViewProps {
  settings: AppSettings;
  initialRoscoId?: string;
  onRecordResult: (payload: {
    gameName: string;
    playerName: string;
    score: number;
    correct: number;
    wrong: number;
    streak: number;
    isRoscoComplete?: boolean;
  }) => void;
}

function findNextPlayableIndex(statuses: LetterStatus[], fromIndex: number): number {
  const n = statuses.length;
  // First pass: search strictly after fromIndex for unanswered or skipped
  for (let step = 1; step <= n; step++) {
    const idx = (fromIndex + step) % n;
    if (statuses[idx] === 'unanswered' || statuses[idx] === 'skipped') {
      return idx;
    }
  }
  return -1;
}

export const RoscoView: React.FC<RoscoViewProps> = ({
  settings,
  initialRoscoId,
  onRecordResult
}) => {
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [mode, setMode] = useState<RoscoMode>('individual');
  const [selectedRoscoId, setSelectedRoscoId] = useState<string>(initialRoscoId || ALL_ROSCOS[0].id);
  const [timerSec, setTimerSec] = useState<number>(settings.defaultTimer);
  const [player1Name, setPlayer1Name] = useState<string>('Alumno');
  const [player2Name, setPlayer2Name] = useState<string>('Profesor');
  const [aiDifficulty, setAiDifficulty] = useState<'facil' | 'medio' | 'dificil'>('medio');

  // Playing state
  const [players, setPlayers] = useState<PlayerRoscoState[]>([]);
  const [activePlayerIdx, setActivePlayerIdx] = useState<number>(0);
  const [answerInput, setAnswerInput] = useState<string>('');
  const [timerPaused, setTimerPaused] = useState<boolean>(false);
  const [pauseReason, setPauseReason] = useState<string>('');
  const [streak, setStreak] = useState<number>(0);
  const [bestSessionStreak, setBestSessionStreak] = useState<number>(0);
  const [aiMessage, setAiMessage] = useState<string>('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    item: RoscoItem;
    userAnswer: string;
    headlineEs: string;
    headlineHy: string;
    switchTurnAfter: boolean;
  } | null>(null);
  const [confetti, setConfetti] = useState<boolean>(false);
  const [recorded, setRecorded] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialRoscoId && ALL_ROSCOS.some((r) => r.id === initialRoscoId)) {
      setSelectedRoscoId(initialRoscoId);
    }
  }, [initialRoscoId]);

  const isDualMode =
    mode === 'dos_jugadores' || mode === 'profesor_alumno' || mode === 'ordenador';

  const startGame = () => {
    const primaryIdx = Math.max(
      0,
      ALL_ROSCOS.findIndex((r) => r.id === selectedRoscoId)
    );
    const primaryRosco = ALL_ROSCOS[primaryIdx];
    const secondaryRosco = ALL_ROSCOS[(primaryIdx + 1) % ALL_ROSCOS.length];

    let effectiveTimer = timerSec;
    if (mode === 'contrarreloj' && effectiveTimer === 0) effectiveTimer = 60;
    if (mode === 'gran_final') effectiveTimer = 120;
    const initTime = effectiveTimer === 0 ? -1 : effectiveTimer;

    const p1Label =
      mode === 'profesor_alumno'
        ? player1Name.trim() || 'Profesor'
        : mode === 'dos_jugadores'
        ? player1Name.trim() || 'Jugador 1'
        : player1Name.trim() || 'Concursante';

    const p1: PlayerRoscoState = {
      name: p1Label,
      rosco: primaryRosco,
      statuses: primaryRosco.items.map(() => 'unanswered'),
      currentIndex: 0,
      timeLeft: initTime,
      finished: false
    };

    const list: PlayerRoscoState[] = [p1];
    if (isDualMode) {
      const p2Label =
        mode === 'ordenador'
          ? `Ordenador (${aiDifficulty === 'facil' ? 'Fácil' : aiDifficulty === 'medio' ? 'Medio' : 'Difícil'})`
          : mode === 'profesor_alumno'
          ? player2Name.trim() || 'Alumno'
          : player2Name.trim() || 'Jugador 2';

      list.push({
        name: p2Label,
        rosco: secondaryRosco,
        statuses: secondaryRosco.items.map(() => 'unanswered'),
        currentIndex: 0,
        timeLeft: initTime,
        finished: false,
        isAI: mode === 'ordenador'
      });
    }

    setPlayers(list);
    setActivePlayerIdx(0);
    setAnswerInput('');
    setTimerPaused(false);
    setPauseReason('');
    setStreak(0);
    setBestSessionStreak(0);
    setFeedback(null);
    setAiMessage('');
    setConfetti(false);
    setRecorded(false);
    setPhase('playing');
  };

  const activePlayer = players[activePlayerIdx];
  const currentItem: RoscoItem | null =
    activePlayer && activePlayer.currentIndex >= 0
      ? activePlayer.rosco.items[activePlayer.currentIndex]
      : null;

  const checkAllFinished = useCallback(
    (nextPlayers: PlayerRoscoState[]) => {
      if (nextPlayers.length > 0 && nextPlayers.every((p) => p.finished)) {
        setPhase('summary');
        const p1 = nextPlayers[0];
        const correctCount = p1.statuses.filter((s) => s === 'correct').length;
        const wrongCount = p1.statuses.filter((s) => s === 'wrong').length;
        const p2Correct = nextPlayers[1]
          ? nextPlayers[1].statuses.filter((s) => s === 'correct').length
          : -1;
        if (correctCount >= 18 || (nextPlayers.length === 2 && correctCount >= p2Correct && correctCount > 0)) {
          setConfetti(true);
          playStudioSound('win', settings.soundEnabled);
        }
        if (!recorded) {
          setRecorded(true);
          const bonus = correctCount === 27 ? 500 : mode === 'gran_final' ? 150 : 0;
          const score = Math.max(0, correctCount * 30 - wrongCount * 10 + bonus);
          onRecordResult({
            gameName: 'El Gran Rosco',
            playerName: p1.name,
            score,
            correct: correctCount,
            wrong: wrongCount,
            streak: bestSessionStreak,
            isRoscoComplete: true
          });
        }
      }
    },
    [bestSessionStreak, mode, onRecordResult, recorded, settings.soundEnabled]
  );

  // Countdown timer
  useEffect(() => {
    if (phase !== 'playing' || !activePlayer || activePlayer.finished || timerPaused || feedback) return;
    if (activePlayer.timeLeft < 0) return; // Unlimited

    const timerId = window.setInterval(() => {
      setPlayers((prev) => {
        const copy = prev.map((p, idx) => {
          if (idx !== activePlayerIdx) return p;
          if (p.timeLeft <= 1) {
            return { ...p, timeLeft: 0, finished: true };
          }
          if (p.timeLeft <= 11) {
            playStudioSound('tick', settings.soundEnabled);
          }
          return { ...p, timeLeft: p.timeLeft - 1 };
        });

        const updatedActive = copy[activePlayerIdx];
        if (updatedActive.finished) {
          const otherIdx = (activePlayerIdx + 1) % copy.length;
          if (copy.length > 1 && !copy[otherIdx].finished) {
            setActivePlayerIdx(otherIdx);
          } else {
            checkAllFinished(copy);
          }
        }
        return copy;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase, activePlayer, activePlayerIdx, timerPaused, feedback, settings.soundEnabled, checkAllFinished]);

  // AI turn automation when playing Contra el ordenador
  useEffect(() => {
    if (phase !== 'playing' || !activePlayer || !activePlayer.isAI || activePlayer.finished) return;

    const timeout = window.setTimeout(() => {
      const item = activePlayer.rosco.items[activePlayer.currentIndex];
      if (!item) return;

      const accuracy = aiDifficulty === 'facil' ? 0.5 : aiDifficulty === 'medio' ? 0.72 : 0.88;
      const passChance = aiDifficulty === 'facil' ? 0.25 : aiDifficulty === 'medio' ? 0.16 : 0.08;
      const roll = Math.random();

      let outcome: 'correct' | 'wrong' | 'skipped';
      if (roll < passChance) {
        outcome = 'skipped';
      } else if (roll < passChance + accuracy) {
        outcome = 'correct';
      } else {
        outcome = 'wrong';
      }

      playStudioSound(outcome === 'skipped' ? 'pass' : outcome, settings.soundEnabled);

      setAiMessage(
        outcome === 'correct'
          ? `${activePlayer.name} acierta la letra ${item.letter}: «${item.answer}».`
          : outcome === 'skipped'
          ? `${activePlayer.name} dice ¡Pasapalabra! en la letra ${item.letter}.`
          : `${activePlayer.name} falla la letra ${item.letter}. Turno para ti.`
      );

      setPlayers((prev) => {
        const next = prev.map((p, idx) => {
          if (idx !== activePlayerIdx) return p;
          const newStatuses = [...p.statuses];
          newStatuses[p.currentIndex] = outcome;
          const nextIdx = findNextPlayableIndex(newStatuses, p.currentIndex);
          const finished = nextIdx === -1;
          return {
            ...p,
            statuses: newStatuses,
            currentIndex: finished ? p.currentIndex : nextIdx,
            finished
          };
        });

        const aiFinished = next[activePlayerIdx].finished;
        if (outcome !== 'correct' || aiFinished) {
          const humanIdx = 0;
          if (!next[humanIdx].finished) {
            setActivePlayerIdx(humanIdx);
          } else {
            checkAllFinished(next);
          }
        }
        return next;
      });
    }, 1350);

    return () => window.clearTimeout(timeout);
  }, [phase, activePlayer, activePlayerIdx, aiDifficulty, settings.soundEnabled, checkAllFinished]);

  // Focus input on human turn
  useEffect(() => {
    if (phase === 'playing' && activePlayer && !activePlayer.isAI && !feedback) {
      inputRef.current?.focus();
    }
  }, [phase, activePlayerIdx, activePlayer?.currentIndex, feedback]);

  const advanceAfterMove = useCallback(
    (outcome: 'correct' | 'wrong' | 'skipped', switchTurn: boolean) => {
      setPlayers((prev) => {
        const next = prev.map((p, idx) => {
          if (idx !== activePlayerIdx) return p;
          const newStatuses = [...p.statuses];
          newStatuses[p.currentIndex] = outcome;
          const nextIdx = findNextPlayableIndex(newStatuses, p.currentIndex);
          const finished = nextIdx === -1;
          return {
            ...p,
            statuses: newStatuses,
            currentIndex: finished ? p.currentIndex : nextIdx,
            finished
          };
        });

        const currentFinished = next[activePlayerIdx].finished;
        if (next.every((p) => p.finished)) {
          checkAllFinished(next);
        } else if ((switchTurn || currentFinished) && next.length > 1) {
          const otherIdx = (activePlayerIdx + 1) % next.length;
          if (!next[otherIdx].finished) {
            setActivePlayerIdx(otherIdx);
          }
        }
        return next;
      });
    },
    [activePlayerIdx, checkAllFinished]
  );

  const handleSubmitAnswer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activePlayer || activePlayer.isAI || !currentItem || feedback) return;
    if (!answerInput.trim()) return;

    const correct = isAnswerMatch(answerInput, currentItem.answer, currentItem.acceptedAnswers);
    setTimerPaused(false);
    setPauseReason('');

    if (correct) {
      playStudioSound('correct', settings.soundEnabled);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestSessionStreak((b) => Math.max(b, nextStreak));
      const msg = POSITIVE_MESSAGES[Math.floor(Math.random() * POSITIVE_MESSAGES.length)];

      // In training mode show positive card briefly or proceed; let's show clean quick banner & advance immediately on correct so Rosco feels super snappy like TV!
      setAiMessage(`${msg.es} (${currentItem.letter}: ${currentItem.answer})`);
      setAnswerInput('');
      advanceAfterMove('correct', false);
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setStreak(0);
      const msg = ENCOURAGE_MESSAGES[Math.floor(Math.random() * ENCOURAGE_MESSAGES.length)];
      setFeedback({
        isCorrect: false,
        item: currentItem,
        userAnswer: answerInput.trim(),
        headlineEs: msg.es,
        headlineHy: msg.hy,
        switchTurnAfter: isDualMode
      });
    }
  };

  const handlePass = () => {
    if (!activePlayer || activePlayer.isAI || !currentItem || feedback) return;
    playStudioSound('pass', settings.soundEnabled);
    setAnswerInput('');
    setTimerPaused(false);
    setPauseReason('');
    setAiMessage(`¡Pasapalabra! Volveremos a la letra ${currentItem.letter} en la siguiente vuelta.`);
    advanceAfterMove('skipped', isDualMode);
  };

  const handleContinueAfterError = () => {
    if (!feedback) return;
    const shouldSwitch = feedback.switchTurnAfter;
    setFeedback(null);
    setAnswerInput('');
    advanceAfterMove('wrong', shouldSwitch);
  };

  const handleOpenTranslation = () => {
    if (mode === 'entrenamiento' || settings.pauseTimerOnTranslationInCompetitive) {
      setTimerPaused(true);
      setPauseReason('Temporizador en pausa mientras lees la traducción al armenio.');
    }
  };

  // SETUP SCREEN
  if (phase === 'setup') {
    const selectedSet = ALL_ROSCOS.find((r) => r.id === selectedRoscoId) || ALL_ROSCOS[0];
    return (
      <div className="space-y-6">
        <div className="studio-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[#38BDF8] font-bold text-base mb-1">Prueba reina de la televisión española</p>
              <h1 className="text-hero font-extrabold text-white">El Gran Rosco</h1>
              <TranslatableText
                es="Responde las 27 letras del abecedario español (de la A a la Z, incluida la Ñ). Si dudas, pulsa «Pasapalabra» para volver más tarde."
                hy="Պատասխանիր իսպաներենի այբուբենի բոլոր 27 տառերին (A-ից Z՝ ներառյալ Ñ-ն)։ Եթե կասկածում ես, սեղմիր «Pasapalabra»՝ ավելի ուշ վերադառնալու համար։"
                darkSurface
                className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
              />
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/10 border border-[#38BDF8]/40">
              <Sparkles className="w-7 h-7 text-amber-300" />
              <div>
                <div className="text-2xl font-extrabold text-white">10 roscos</div>
                <div className="text-sm text-[#DBF4FF]">270 definiciones listas</div>
              </div>
            </div>
          </div>
        </div>

        {/* Step 1: Mode selection */}
        <div className="studio-card-light rounded-3xl p-6 sm:p-7 space-y-5">
          <h2 className="text-section font-extrabold text-[#082A68]">1. Elige el modo de juego</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {MODE_OPTIONS.map((m) => {
              const active = mode === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setMode(m.id);
                    }
                  }}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                    active
                      ? 'bg-[#DBF4FF] border-[#0758D6] shadow-md'
                      : 'bg-white border-slate-200 hover:border-[#38BDF8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-option font-extrabold text-[#082A68]">{m.title}</span>
                    {active && <CheckCircle2 className="w-6 h-6 text-[#0758D6] shrink-0" />}
                  </div>
                  <TranslatableText
                    es={m.desc}
                    hy={m.hyDesc}
                    className="text-base text-[#082A68]/85 font-medium"
                  />
                </div>
              );
            })}
          </div>

          {/* Player names & AI difficulty */}
          <div className="pt-4 border-t border-[#0758D6]/15 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-base font-bold text-[#082A68] mb-1.5">
                {mode === 'profesor_alumno'
                  ? 'Nombre del Jugador 1 (Profesor o Alumno):'
                  : isDualMode
                  ? 'Nombre del Jugador 1:'
                  : 'Tu nombre de concursante:'}
              </label>
              <input
                type="text"
                value={player1Name}
                onChange={(e) => setPlayer1Name(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 focus:border-[#0758D6] focus:outline-none text-option font-bold text-[#082A68]"
              />
            </div>

            {(mode === 'dos_jugadores' || mode === 'profesor_alumno') && (
              <div>
                <label className="block text-base font-bold text-[#082A68] mb-1.5">
                  {mode === 'profesor_alumno' ? 'Nombre del Jugador 2:' : 'Nombre del Jugador 2:'}
                </label>
                <input
                  type="text"
                  value={player2Name}
                  onChange={(e) => setPlayer2Name(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 focus:border-[#0758D6] focus:outline-none text-option font-bold text-[#082A68]"
                />
              </div>
            )}

            {mode === 'ordenador' && (
              <div>
                <label className="block text-base font-bold text-[#082A68] mb-1.5">
                  Nivel del ordenador:
                </label>
                <div className="flex gap-2">
                  {(
                    [
                      { id: 'facil', label: 'Fácil' },
                      { id: 'medio', label: 'Medio' },
                      { id: 'dificil', label: 'Difícil' }
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setAiDifficulty(d.id)}
                      className={`flex-1 py-3 rounded-2xl font-bold text-base cursor-pointer transition-colors ${
                        aiDifficulty === d.id
                          ? 'bg-[#0758D6] text-white'
                          : 'bg-[#DBF4FF] text-[#082A68] hover:bg-[#38BDF8]/40'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Select from 10 complete Roscos */}
        <div className="studio-card-light rounded-3xl p-6 sm:p-7 space-y-5">
          <h2 className="text-section font-extrabold text-[#082A68]">
            2. Selecciona uno de los 10 roscos completos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ALL_ROSCOS.map((r) => {
              const selected = r.id === selectedRoscoId;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRoscoId(r.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedRoscoId(r.id);
                    }
                  }}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    selected
                      ? 'bg-[#082A68] text-white border-[#38BDF8] shadow-lg'
                      : 'bg-white text-[#082A68] border-slate-200 hover:border-[#0758D6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-extrabold text-option">{r.title}</span>
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                        selected ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-[#DBF4FF] text-[#0758D6]'
                      }`}
                    >
                      {r.level} · {r.source}
                    </span>
                  </div>
                  <p className={`text-base ${selected ? 'text-[#DBF4FF]' : 'text-[#082A68]/75'}`}>
                    {r.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 3: Timer + Start Button */}
        <div className="studio-panel rounded-3xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#DBF4FF] font-bold text-base">
              <Clock className="w-5 h-5 text-[#38BDF8]" />
              <span>3. Duración del reloj:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TIMER_CHOICES.map((tc) => (
                <button
                  key={tc.sec}
                  type="button"
                  onClick={() => setTimerSec(tc.sec)}
                  className={`px-4 py-2.5 rounded-full font-bold text-base cursor-pointer transition-colors ${
                    timerSec === tc.sec
                      ? 'bg-[#38BDF8] text-[#082A68]'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                  }`}
                >
                  {tc.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-3 px-9 py-5 rounded-full bg-gradient-to-r from-[#38BDF8] to-white text-[#082A68] font-extrabold text-xl shadow-2xl hover:scale-[1.02] transition-transform cursor-pointer"
          >
            <Play className="w-7 h-7 fill-current" />
            <span>¡Empezar {selectedSet.title.split('—')[0].trim()}!</span>
          </button>
        </div>
      </div>
    );
  }

  // SUMMARY SCREEN
  if (phase === 'summary') {
    return (
      <div className="space-y-6">
        <ConfettiBurst active={confetti} />
        <div className="studio-panel rounded-3xl p-7 sm:p-10 text-center space-y-5">
          <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
          <h1 className="text-hero font-extrabold text-white">¡Rosco terminado!</h1>
          <TranslatableText
            es="Excelente participación en el plató de Pasapalabra. Revisa tus aciertos y sigue entrenando tu español."
            hy="Գերազանց մասնակցություն «Pasapalabra» ստուդիայում։ Ստուգիր քո ճիշտ պատասխանները և շարունակիր մարզել իսպաներենը։"
            darkSurface
            className="text-body-lg text-[#DBF4FF] max-w-2xl mx-auto text-center"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto pt-4">
            {players.map((p, idx) => {
              const ok = p.statuses.filter((s) => s === 'correct').length;
              const err = p.statuses.filter((s) => s === 'wrong').length;
              const pend = p.statuses.filter((s) => s === 'unanswered' || s === 'skipped').length;
              return (
                <div key={idx} className="rounded-3xl bg-white text-[#082A68] p-6 shadow-xl text-left">
                  <div className="text-xl font-extrabold text-[#0758D6] mb-1">{p.name}</div>
                  <div className="text-sm font-bold text-[#082A68]/70 mb-4">{p.rosco.title}</div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-2xl bg-emerald-100">
                      <div className="text-3xl font-extrabold text-emerald-700">{ok}</div>
                      <div className="text-sm font-bold text-emerald-900">Aciertos</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-rose-100">
                      <div className="text-3xl font-extrabold text-rose-700">{err}</div>
                      <div className="text-sm font-bold text-rose-900">Fallos</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-100">
                      <div className="text-3xl font-extrabold text-amber-800">{pend}</div>
                      <div className="text-sm font-bold text-amber-900">Sin responder</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-5">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#38BDF8] hover:bg-white text-[#082A68] font-extrabold text-btn cursor-pointer shadow-lg"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Jugar otra vez</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-btn border border-white/30 cursor-pointer"
            >
              <span>Elegir otro rosco o modo</span>
            </button>
          </div>
        </div>

        {/* Review all 27 words of Player 1 */}
        {players[0] && (
          <div className="studio-card-light rounded-3xl p-6 sm:p-7">
            <h2 className="text-section font-extrabold text-[#082A68] mb-4">
              Repaso completo de las 27 letras ({players[0].name})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {players[0].rosco.items.map((item, i) => {
                const st = players[0].statuses[i];
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border-2 ${
                      st === 'correct'
                        ? 'bg-emerald-50 border-emerald-400'
                        : st === 'wrong'
                        ? 'bg-rose-50 border-rose-400'
                        : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-1">
                      <span className="w-9 h-9 rounded-full bg-[#0758D6] text-white font-extrabold flex items-center justify-center shrink-0">
                        {item.letter}
                      </span>
                      <span className="text-option font-extrabold text-[#082A68]">{item.answer}</span>
                      <span className="ml-auto font-armenian text-base font-bold text-[#0758D6]">
                        {item.hyAnswer}
                      </span>
                    </div>
                    <TranslatableText
                      es={`${item.mode} ${item.letter}: ${item.definition}`}
                      hy={item.hyDefinition}
                      className="text-base text-[#082A68]/85"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // PLAYING SCREEN — AUTHENTIC 27-LETTER CIRCULAR WHEEL
  const pCorrect = activePlayer.statuses.filter((s) => s === 'correct').length;
  const pWrong = activePlayer.statuses.filter((s) => s === 'wrong').length;
  const pSkipped = activePlayer.statuses.filter((s) => s === 'skipped').length;

  return (
    <div className="space-y-6">
      {/* Top Scoreboard Bar (supports 1 or 2 players) */}
      <div className="studio-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {players.map((p, idx) => {
            const isActive = idx === activePlayerIdx;
            const ok = p.statuses.filter((s) => s === 'correct').length;
            const err = p.statuses.filter((s) => s === 'wrong').length;
            return (
              <div
                key={idx}
                className={`px-5 py-3 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                  isActive
                    ? 'bg-[#38BDF8] text-[#082A68] border-white shadow-lg'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-base">
                  {p.isAI ? (
                    <Bot className="w-5 h-5" />
                  ) : mode === 'profesor_alumno' ? (
                    <GraduationCap className="w-5 h-5" />
                  ) : (
                    <Users className="w-5 h-5" />
                  )}
                  <span>{p.name}</span>
                </div>
                <div className="flex items-center gap-2.5 font-extrabold text-base tabular-nums">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-white">{ok}</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-rose-500 text-white">{err}</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#082A68] text-white">
                    {p.timeLeft < 0 ? '∞' : `${p.timeLeft} s`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTimerPaused((v) => !v);
              setPauseReason('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm cursor-pointer"
          >
            {timerPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            <span>{timerPaused ? 'Reanudar reloj' : 'Pausar reloj'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const forced = players.map((p) => ({ ...p, finished: true }));
              setPlayers(forced);
              checkAllFinished(forced);
            }}
            className="px-4 py-2.5 rounded-full bg-rose-500/80 hover:bg-rose-500 text-white font-bold text-sm cursor-pointer"
          >
            Terminar partida
          </button>
        </div>
      </div>

      {/* Main Split Stage: Circular 27-Letter Wheel + Active Question Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* LEFT: 27-LETTER CIRCULAR ROSCO WHEEL */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative w-full max-w-[490px] aspect-square flex items-center justify-center">
            {/* Subtle outer studio ring */}
            <div className="absolute inset-5 rounded-full border-2 border-[#38BDF8]/30 bg-[#061E4D]/45 shadow-inner" />

            {/* 27 Circular Letters around the circumference */}
            {activePlayer.rosco.items.map((item, idx) => {
              const angle = (idx / activePlayer.rosco.items.length) * Math.PI * 2 - Math.PI / 2;
              const radiusPct = 43.5; // percentage of container
              const x = 50 + radiusPct * Math.cos(angle);
              const y = 50 + radiusPct * Math.sin(angle);

              const st = activePlayer.statuses[idx];
              const isCurrent = idx === activePlayer.currentIndex && !activePlayer.finished;

              let bgClass = 'bg-[#38BDF8] text-[#082A68] border-white/70'; // sin responder
              if (st === 'correct') bgClass = 'bg-emerald-500 text-white border-emerald-200';
              else if (st === 'wrong') bgClass = 'bg-rose-500 text-white border-rose-200';
              else if (st === 'skipped') bgClass = 'bg-amber-400 text-[#082A68] border-amber-100';

              if (isCurrent) {
                bgClass =
                  'bg-[#082A68] text-white border-[#38BDF8] ring-4 ring-[#38BDF8]/80 scale-125 z-20 rosco-letter-active';
              }

              return (
                <div
                  key={item.id}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 font-display font-extrabold text-sm sm:text-lg flex items-center justify-center shadow-lg transition-all duration-300 select-none ${bgClass}`}
                  aria-label={`Letra ${item.letter}: ${
                    isCurrent
                      ? 'actual'
                      : st === 'correct'
                      ? 'acierto'
                      : st === 'wrong'
                      ? 'error'
                      : st === 'skipped'
                      ? 'pasapalabra'
                      : 'sin responder'
                  }`}
                >
                  {item.letter}
                </div>
              );
            })}

            {/* Center Hub of the Wheel */}
            <div className="relative z-10 w-[56%] h-[56%] rounded-full bg-gradient-to-b from-[#0758D6] to-[#082A68] border-4 border-[#38BDF8]/70 shadow-2xl flex flex-col items-center justify-center text-center p-4">
              {currentItem && (
                <div className="text-5xl sm:text-6xl font-display font-black text-white leading-none">
                  {currentItem.letter}
                </div>
              )}
              <div className="text-xs sm:text-sm font-bold text-[#38BDF8] mt-1">
                {currentItem?.mode} {currentItem?.letter}
              </div>

              <div
                className={`mt-3 font-display font-black text-3xl sm:text-4xl tabular-nums ${
                  activePlayer.timeLeft >= 0 && activePlayer.timeLeft <= 15
                    ? 'text-amber-300 animate-pulse'
                    : 'text-white'
                }`}
              >
                {activePlayer.timeLeft < 0 ? 'Sin límite' : formatTime(activePlayer.timeLeft)}
              </div>

              <div className="mt-2 flex items-center gap-3 text-xs sm:text-sm font-bold text-[#DBF4FF]">
                <span className="text-emerald-300">✓ {pCorrect}</span>
                <span className="text-rose-300">✗ {pWrong}</span>
                <span className="text-amber-300">↻ {pSkipped}</span>
              </div>
            </div>
          </div>

          {/* 5-State Color Legend */}
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs sm:text-sm font-bold text-[#DBF4FF]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#38BDF8]" /> Sin responder
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#082A68] border-2 border-[#38BDF8]" /> Actual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500" /> Acierto
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-500" /> Error
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-400" /> Pasapalabra
            </span>
          </div>
        </div>

        {/* RIGHT: DEFINITION CARD & ANSWER CONTROLS */}
        <div className="lg:col-span-6 space-y-4">
          {aiMessage && (
            <div className="px-5 py-3.5 rounded-2xl bg-[#DBF4FF] text-[#082A68] border-2 border-[#38BDF8] font-bold text-body-lg">
              {aiMessage}
            </div>
          )}

          {timerPaused && (
            <div className="px-5 py-3.5 rounded-2xl bg-amber-300 text-[#082A68] font-extrabold text-base flex flex-wrap items-center justify-between gap-3">
              <span>{pauseReason || 'Reloj en pausa.'}</span>
              <button
                type="button"
                onClick={() => {
                  setTimerPaused(false);
                  setPauseReason('');
                }}
                className="px-4 py-1.5 rounded-full bg-[#082A68] text-white font-bold text-sm cursor-pointer"
              >
                Reanudar
              </button>
            </div>
          )}

          {currentItem && (
            <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-4 py-1.5 rounded-full bg-[#0758D6] text-white font-extrabold text-base">
                  {currentItem.mode} {currentItem.letter}
                </span>
                <span className="text-sm font-bold text-[#0758D6]">
                  Turno de: {activePlayer.name}
                </span>
              </div>

              {/* Clickable Definition (Armenian hidden until clicked) */}
              <TranslatableText
                es={currentItem.definition}
                hy={currentItem.hyDefinition}
                onOpenTranslation={handleOpenTranslation}
                className="text-question font-extrabold text-[#082A68]"
              />

              {activePlayer.isAI ? (
                <div className="p-5 rounded-2xl bg-[#DBF4FF] text-[#082A68] font-bold text-option flex items-center gap-3">
                  <Bot className="w-7 h-7 text-[#0758D6] animate-bounce" />
                  <span>{activePlayer.name} está pensando su respuesta...</span>
                </div>
              ) : !feedback ? (
                <form onSubmit={handleSubmitAnswer} className="space-y-4 pt-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={answerInput}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    placeholder={`Escribe la palabra (${currentItem.mode.toLowerCase()} ${currentItem.letter})...`}
                    autoComplete="off"
                    className="w-full px-5 py-4 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] focus:border-[#0758D6] focus:outline-none text-option font-extrabold text-[#082A68] placeholder:text-[#082A68]/45"
                  />

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-btn transition-colors cursor-pointer shadow-lg"
                    >
                      <Send className="w-5 h-5" />
                      <span>Responder</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePass}
                      className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-[#082A68] font-extrabold text-btn transition-colors cursor-pointer shadow-md"
                    >
                      <SkipForward className="w-5 h-5" />
                      <span>¡Pasapalabra!</span>
                    </button>
                  </div>
                </form>
              ) : (
                <RichFeedbackCard
                  isCorrect={false}
                  headlineEs={feedback.headlineEs}
                  headlineHy={feedback.headlineHy}
                  correctAnswerEs={`${feedback.item.answer} (${feedback.item.hyAnswer})`}
                  correctAnswerHy={feedback.item.hyAnswer}
                  wrongReasonEs={`Escribiste «${feedback.userAnswer}», pero la definición correspondía a la palabra «${feedback.item.answer}».`}
                  wrongReasonHy={`Դու գրեցիր «${feedback.userAnswer}», բայց սահմանումը համապատասխանում էր «${feedback.item.answer}» բառին։`}
                  explanationEs={feedback.item.explanation}
                  explanationHy={feedback.item.hyExplanation}
                  exampleEs={feedback.item.example}
                  exampleHy={feedback.item.hyExample}
                  onNext={handleContinueAfterError}
                  nextLabel="Continuar con el rosco"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
