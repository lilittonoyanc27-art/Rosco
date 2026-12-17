import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
  Play,
  RotateCcw,
  Trophy,
  CheckCircle2,
  XCircle,
  Users,
  Timer,
  Send,
  Sparkles,
  Bot
} from 'lucide-react';
import gamesData from './data_games.json';
import vocabData from './data_vocab.json';
import roscosData from './data_roscos.json';
import {
  AppSettings,
  CategoryWord,
  PistaMusicalItem,
  QuizOption,
  QuizQuestion,
  RoscoSet,
  SopaPuzzle,
  TrueFalseItem,
  VocabItem
} from './types';
import {
  DICTIONARY,
  ENCOURAGE_MESSAGES,
  POSITIVE_MESSAGES,
  normalizeAnswer,
  playStudioSound,
  shuffleArray
} from './utils';
import { ConfettiBurst, RichFeedbackCard, TranslatableText } from './ArmenianUI';
import {
  GameResultPayload,
  MemoryGame,
  MillonarioGame,
  MultipleChoiceGameEngine,
  SopaDeLetrasGame,
  WordChallengeGame
} from './GamesClassicEngines';

const VOCAB_ALL = vocabData as VocabItem[];
const ROSCOS_ALL = roscosData as RoscoSet[];
const GAMES_BANK = gamesData as {
  unaDeCuatro: QuizQuestion[];
  sopaDeLetras: SopaPuzzle[];
  pistaMusical: PistaMusicalItem[];
  sinonimosAntonimos: QuizQuestion[];
  millonario: QuizQuestion[];
  verdaderoFalso: TrueFalseItem[];
  escuchaYResponde: QuizQuestion[];
  completaLaFrase: QuizQuestion[];
  elIntruso: QuizQuestion[];
  categorias: CategoryWord[];
};

type GameId =
  | 'rosco'
  | 'silla_azul'
  | 'una_de_cuatro'
  | 'sopa_de_letras'
  | 'pista_musical'
  | 'que_palabra'
  | 'sinonimos_antonimos'
  | 'memory'
  | 'completa_palabra'
  | 'ordena_letras'
  | 'millonario'
  | 'verdadero_falso'
  | 'escucha_responde'
  | 'adivina_definicion'
  | 'completa_frase'
  | 'duelo_palabras'
  | 'palabras_encadenadas'
  | 'el_intruso'
  | 'categorias'
  | 'desafio_60';

const GAME_CATALOG: { id: GameId; num: number; title: string; hy: string; desc: string; hyDesc: string }[] = [
  { id: 'rosco', num: 1, title: 'El Rosco', hy: 'Էլ Ռոսկո', desc: 'La ruleta circular completa de 27 letras (A–Z con Ñ) y 7 modos.', hyDesc: '27 տառերի շրջանաձև անիվ (A–Z, Ñ) և 7 խաղային ռեժիմ։' },
  { id: 'silla_azul', num: 2, title: 'La silla azul', hy: 'Կապույտ աթոռը', desc: 'Duelo de acceso con 2 letras: dos errores eliminan.', hyDesc: 'Մուտքի մենամարտ 2 տառով՝ 2 սխալը հեռացնում է։' },
  { id: 'una_de_cuatro', num: 3, title: 'Una de cuatro', hy: 'Չորսից մեկը', desc: 'Elige la respuesta correcta entre 4 opciones siempre mezcladas.', hyDesc: 'Ընտրիր ճիշտ պատասխանը միշտ խառնված 4 տարբերակներից։' },
  { id: 'sopa_de_letras', num: 4, title: 'Sopa de letras', hy: 'Տառերի ապուր', desc: 'Encuentra las palabras reales de los programas en la cuadrícula.', hyDesc: 'Գտիր հաղորդումների իրական բառերը տառերի աղյուսակում։' },
  { id: 'pista_musical', num: 5, title: 'La pista musical', hy: 'Երաժշտական հուշում', desc: 'Escucha fragmentos reales de los programas y adivina la canción.', hyDesc: 'Լսիր հաղորդումների իրական հատվածները և գուշակիր երգը։' },
  { id: 'que_palabra', num: 6, title: '¿Qué palabra es?', hy: 'Ո՞ր բառն է', desc: 'Lee la definición y escribe la palabra exacta en español.', hyDesc: 'Կարդա սահմանումը և գրիր ճշգրիտ իսպաներեն բառը։' },
  { id: 'sinonimos_antonimos', num: 7, title: 'Sinónimos y antónimos', hy: 'Հոմանիշներ և հականիշներ', desc: 'Amplía tu riqueza léxica buscando sinónimos y opuestos.', hyDesc: 'Ընդլայնիր բառապաշարդ՝ գտնելով հոմանիշներ և հականիշներ։' },
  { id: 'memory', num: 8, title: 'Memory', hy: 'Հիշողության խաղ', desc: 'Empareja tarjetas de español con su traducción al armenio.', hyDesc: 'Համադրիր իսպաներեն քարտերը հայերեն թարգմանության հետ։' },
  { id: 'completa_palabra', num: 9, title: 'Completa la palabra', hy: 'Լրացրու բառը', desc: 'Descubre las letras que faltan guiándote por la definición.', hyDesc: 'Գտիր պակասող տառերը՝ առաջնորդվելով սահմանմամբ։' },
  { id: 'ordena_letras', num: 10, title: 'Ordena las letras', hy: 'Դասավորիր տառերը', desc: 'Forma la palabra correcta pulsando las fichas desordenadas.', hyDesc: 'Կազմիր ճիշտ բառը՝ սեղմելով խառնված տառերի քարտերը։' },
  { id: 'millonario', num: 11, title: '¿Quién quiere ser millonario?', hy: 'Ո՞վ է ուզում դառնալ միլիոնատեր', desc: '15 niveles crecientes con comodines 50:50, público y llamada.', hyDesc: '15 աճող մակարդակ՝ 50:50, դահլիճի և զանգի հուշումներով։' },
  { id: 'verdadero_falso', num: 12, title: 'Verdadero o falso', hy: 'Ճիշտ թե սխալ', desc: 'Decide si cada afirmación sobre español y los programas es cierta.', hyDesc: 'Որոշիր՝ իսպաներենի և հաղորդումների մասին պնդումը ճի՞շտ է։' },
  { id: 'escucha_responde', num: 13, title: 'Escucha y responde', hy: 'Լսիր և պատասխանիր', desc: 'Reproduce fragmentos reales del vídeo y responde a la pregunta.', hyDesc: 'Նվագարկիր տեսանյութի իրական հատվածը և պատասխանիր հարցին։' },
  { id: 'adivina_definicion', num: 14, title: 'Adivina la definición', hy: 'Գուշակիր սահմանումը', desc: 'Una palabra en español y 4 definiciones mezcladas al azar.', hyDesc: 'Մեկ իսպաներեն բառ և պատահական խառնված 4 սահմանում։' },
  { id: 'completa_frase', num: 15, title: 'Completa la frase', hy: 'Լրացրու նախադասությունը', desc: 'Elige la palabra o expresión que completa frases del programa.', hyDesc: 'Ընտրիր այն բառը կամ արտահայտությունը, որը լրացնում է նախադասությունը։' },
  { id: 'duelo_palabras', num: 16, title: 'Duelo de palabras', hy: 'Բառերի մենամարտ', desc: 'Profesor contra alumno por turnos con marcador doble.', hyDesc: 'Ուսուցիչն ընդդեմ աշակերտի՝ հերթափոխով և կրկնակի հաշվով։' },
  { id: 'palabras_encadenadas', num: 17, title: 'Palabras encadenadas', hy: 'Շղթայված բառեր', desc: 'Cada palabra empieza por la última letra de la palabra anterior.', hyDesc: 'Յուրաքանչյուր բառ սկսվում է նախորդ բառի վերջին տառով։' },
  { id: 'el_intruso', num: 18, title: 'El intruso', hy: 'Ավելորդ բառը', desc: 'Descubre qué palabra no pertenece al grupo semántico.', hyDesc: 'Գտիր, թե որ բառը չի պատկանում իմաստային խմբին։' },
  { id: 'categorias', num: 19, title: 'Categorías', hy: 'Կատեգորիաներ', desc: 'Clasifica palabras en animales, deportes, profesiones, alimentos y más.', hyDesc: 'Դասակարգիր բառերը՝ կենդանիներ, սպորտ, մասնագիտություններ և այլն։' },
  { id: 'desafio_60', num: 20, title: 'Desafío de 60 segundos', hy: '60 վայրկյանի մարտահրավեր', desc: 'Contrarreloj trepidante: acierta tantas preguntas como puedas en 1 minuto.', hyDesc: 'Արագ մրցավազք՝ 1 րոպեում պատասխանիր հնարավորինս շատ հարցերի։' }
];

// --- JUEGO 12: VERDADERO O FALSO ---
const VerdaderoFalsoGame: React.FC<{
  items: TrueFalseItem[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ items, settings, onFinish, onBack }) => {
  const [deck, setDeck] = useState<TrueFalseItem[]>(() => shuffleArray(items));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [finished, setFinished] = useState(false);

  const cur = deck[idx];

  const handlePick = (val: boolean) => {
    if (picked !== null) return;
    setPicked(val);
    if (val === cur.isTrue) {
      playStudioSound('correct', settings.soundEnabled);
      setCorrect((c) => c + 1);
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setWrong((w) => w + 1);
    }
  };

  const next = () => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      if (correct >= Math.ceil(deck.length * 0.6)) playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: 'Verdadero o falso',
        playerName: 'Concursante',
        score: correct * 25,
        correct,
        wrong,
        streak: correct
      });
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  if (finished) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={correct >= Math.ceil(deck.length * 0.6)} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡Verdadero o falso completado!</h2>
        <p className="text-question text-[#38BDF8] font-extrabold">
          Aciertos: {correct} / {deck.length}
        </p>
        <div className="flex justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => {
              setDeck(shuffleArray(items));
              setIdx(0);
              setPicked(null);
              setCorrect(0);
              setWrong(0);
              setFinished(false);
            }}
            className="px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            Jugar de nuevo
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

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 flex flex-wrap justify-between items-center gap-3">
        <TranslatableText es="Verdadero o falso" hy="Ճիշտ թե սխալ" darkSurface className="text-section font-extrabold text-white" />
        <span className="px-4 py-2 rounded-full bg-white/15 text-white font-extrabold">
          Afirmación {idx + 1} / {deck.length} · ✓ {correct}
        </span>
      </div>
      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-6">
        <TranslatableText es={cur.statement} hy={cur.hyStatement} className="text-question font-extrabold text-[#082A68]" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handlePick(true)}
            disabled={picked !== null}
            className={`py-6 px-6 rounded-3xl border-2 font-extrabold text-2xl flex items-center justify-center gap-3 cursor-pointer transition-all ${
              picked === true
                ? cur.isTrue
                  ? 'bg-emerald-500 text-white border-emerald-300'
                  : 'bg-rose-500 text-white border-rose-300'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-400'
            }`}
          >
            <CheckCircle2 className="w-8 h-8" />
            <span>Verdadero</span>
          </button>
          <button
            type="button"
            onClick={() => handlePick(false)}
            disabled={picked !== null}
            className={`py-6 px-6 rounded-3xl border-2 font-extrabold text-2xl flex items-center justify-center gap-3 cursor-pointer transition-all ${
              picked === false
                ? !cur.isTrue
                  ? 'bg-emerald-500 text-white border-emerald-300'
                  : 'bg-rose-500 text-white border-rose-300'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-400'
            }`}
          >
            <XCircle className="w-8 h-8" />
            <span>Falso</span>
          </button>
        </div>

        {picked !== null && (
          <RichFeedbackCard
            isCorrect={picked === cur.isTrue}
            headlineEs={picked === cur.isTrue ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].es : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].es}
            headlineHy={picked === cur.isTrue ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].hy : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].hy}
            correctAnswerEs={cur.isTrue ? 'Verdadero' : 'Falso'}
            correctAnswerHy={cur.isTrue ? 'Ճիշտ է' : 'Սխալ է'}
            explanationEs={cur.explanation}
            explanationHy={cur.hyExplanation}
            exampleEs={cur.example}
            exampleHy={cur.hyExample}
            onRetry={picked !== cur.isTrue ? () => setPicked(null) : undefined}
            onNext={next}
          />
        )}
      </div>
    </div>
  );
};

// --- JUEGO 16: DUELO DE PALABRAS (PROFESOR VS ALUMNO) ---
const DueloPalabrasGame: React.FC<{
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ settings, onFinish, onBack }) => {
  const [started, setStarted] = useState(false);
  const [name1, setName1] = useState('Profesor');
  const [name2, setName2] = useState('Alumno');
  const [deck, setDeck] = useState<{ q: QuizQuestion; opts: QuizOption[] }[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const startDuel = () => {
    const pool = shuffleArray([
      ...GAMES_BANK.unaDeCuatro,
      ...GAMES_BANK.sinonimosAntonimos,
      ...GAMES_BANK.completaLaFrase
    ]).slice(0, 10);
    setDeck(pool.map((q) => ({ q, opts: shuffleArray(q.options) })));
    setRoundIdx(0);
    setTurn(0);
    setScores([0, 0]);
    setSelectedId(null);
    setFinished(false);
    setStarted(true);
  };

  if (!started) {
    return (
      <div className="studio-card-light rounded-3xl p-7 space-y-5">
        <TranslatableText
          es="Duelo de palabras — Profesor contra alumno"
          hy="Բառերի մենամարտ — Ուսուցիչն ընդդեմ աշակերտի"
          className="text-section font-extrabold text-[#082A68]"
        />
        <TranslatableText
          es="10 rondas por turnos alternos con marcador doble. Cada acierto suma 50 puntos."
          hy="10 փուլ հերթափոխով և կրկնակի հաշվով։ Յուրաքանչյուր ճիշտ պատասխան տալիս է 50 միավոր։"
          className="text-body-lg text-[#082A68]/80"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-sm text-[#082A68] mb-1">Nombre del Jugador 1:</label>
            <input
              type="text"
              value={name1}
              onChange={(e) => setName1(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] text-option font-bold text-[#082A68]"
            />
          </div>
          <div>
            <label className="block font-bold text-sm text-[#082A68] mb-1">Nombre del Jugador 2:</label>
            <input
              type="text"
              value={name2}
              onChange={(e) => setName2(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] text-option font-bold text-[#082A68]"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={startDuel}
          className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#0758D6] text-white font-extrabold text-btn cursor-pointer shadow-lg"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>¡Comenzar duelo!</span>
        </button>
      </div>
    );
  }

  if (finished) {
    const winner =
      scores[0] > scores[1] ? name1 : scores[1] > scores[0] ? name2 : 'Empate en el plató';
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡Fin del duelo!</h2>
        <p className="text-question text-[#38BDF8] font-extrabold">Ganador: {winner}</p>
        <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
          <div className="p-5 rounded-2xl bg-white text-[#082A68]">
            <div className="font-bold text-lg text-[#0758D6]">{name1}</div>
            <div className="text-4xl font-extrabold">{scores[0]}</div>
          </div>
          <div className="p-5 rounded-2xl bg-white text-[#082A68]">
            <div className="font-bold text-lg text-[#0758D6]">{name2}</div>
            <div className="text-4xl font-extrabold">{scores[1]}</div>
          </div>
        </div>
        <div className="flex justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={startDuel}
            className="px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            Revancha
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

  const cur = deck[roundIdx];
  const chosen = cur.opts.find((o) => o.id === selectedId);
  const correctOpt = cur.opts.find((o) => o.isCorrect);

  const pick = (opt: QuizOption) => {
    if (selectedId) return;
    setSelectedId(opt.id);
    if (opt.isCorrect) {
      playStudioSound('correct', settings.soundEnabled);
      setScores((prev) => {
        const copy: [number, number] = [...prev] as [number, number];
        copy[turn] += 50;
        return copy;
      });
    } else {
      playStudioSound('wrong', settings.soundEnabled);
    }
  };

  const next = () => {
    if (roundIdx + 1 >= deck.length) {
      setFinished(true);
      playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: 'Duelo de palabras',
        playerName: scores[0] >= scores[1] ? name1 : name2,
        score: Math.max(scores[0], scores[1]),
        correct: Math.round((scores[0] + scores[1]) / 50),
        wrong: deck.length - Math.round((scores[0] + scores[1]) / 50),
        streak: 3
      });
    } else {
      setRoundIdx((i) => i + 1);
      setTurn((t) => (t === 0 ? 1 : 0));
      setSelectedId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        {[0, 1].map((pIdx) => (
          <div
            key={pIdx}
            className={`p-5 rounded-3xl border-2 flex items-center justify-between ${
              turn === pIdx
                ? 'bg-[#38BDF8] text-[#082A68] border-white shadow-xl'
                : 'bg-white/10 text-white border-white/20'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold text-xl">
              <Users className="w-6 h-6" />
              <span>{pIdx === 0 ? name1 : name2}</span>
            </div>
            <div className="text-3xl font-display font-black">{scores[pIdx]}</div>
          </div>
        ))}
      </div>

      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex justify-between items-center text-sm font-extrabold text-[#0758D6]">
          <span>Turno de: {turn === 0 ? name1 : name2}</span>
          <span>Ronda {roundIdx + 1} / {deck.length}</span>
        </div>
        <TranslatableText es={cur.q.prompt} hy={cur.q.hyPrompt} className="text-question font-extrabold text-[#082A68]" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {cur.opts.map((opt, idx) => (
            <div
              key={opt.id}
              onClick={() => pick(opt)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick(opt);
                }
              }}
              className={`p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
                selectedId
                  ? opt.isCorrect
                    ? 'bg-emerald-50 border-emerald-500'
                    : selectedId === opt.id
                    ? 'bg-rose-50 border-rose-500'
                    : 'bg-slate-50 border-slate-200 opacity-70'
                  : 'bg-white border-slate-200 hover:border-[#0758D6]'
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-[#0758D6] text-white font-bold flex items-center justify-center shrink-0">
                {['A', 'B', 'C', 'D'][idx]}
              </span>
              <TranslatableText es={opt.text} hy={opt.hy} className="text-option font-bold text-[#082A68]" />
            </div>
          ))}
        </div>

        {chosen && correctOpt && (
          <RichFeedbackCard
            isCorrect={chosen.isCorrect}
            headlineEs={chosen.isCorrect ? '¡50 puntos para el marcador!' : 'Turno sin puntos'}
            headlineHy={chosen.isCorrect ? '50 միավոր հաշվին։' : 'Այս փուլում միավոր չգրանցվեց։'}
            correctAnswerEs={correctOpt.text}
            correctAnswerHy={correctOpt.hy}
            explanationEs={cur.q.explanation}
            explanationHy={cur.q.hyExplanation}
            exampleEs={cur.q.example}
            exampleHy={cur.q.hyExample}
            onNext={next}
            nextLabel="Siguiente turno"
          />
        )}
      </div>
    </div>
  );
};

// --- JUEGO 17: PALABRAS ENCADENADAS ---
const PalabrasEncadenadasGame: React.FC<{
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ settings, onFinish, onBack }) => {
  const validBank = useMemo(() => {
    const map = new Map<string, { word: string; hy: string }>();
    VOCAB_ALL.forEach((v) => {
      if (!v.word.includes(' ')) map.set(normalizeAnswer(v.word), { word: v.word, hy: v.hy });
    });
    ROSCOS_ALL.forEach((r) =>
      r.items.forEach((it) => {
        if (!it.answer.includes(' ')) map.set(normalizeAnswer(it.answer), { word: it.answer, hy: it.hyAnswer });
      })
    );
    Object.entries(DICTIONARY).forEach(([k, hy]) => {
      if (k.length >= 3 && !k.includes(' ') && /^[a-záéíóúüñ]+$/i.test(k)) {
        const nk = normalizeAnswer(k);
        if (!map.has(nk)) map.set(nk, { word: k, hy });
      }
    });
    return map;
  }, []);

  const [vsBot, setVsBot] = useState(true);
  const [chain, setChain] = useState<{ word: string; hy: string; by: string }[]>([
    { word: 'pasapalabra', hy: 'Փասապալաբրա', by: 'Inicio' }
  ]);
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('Escribe una palabra en español que empiece por la letra «A».');

  const lastWord = chain[chain.length - 1].word;
  const requiredLetter = normalizeAnswer(lastWord).slice(-1).toUpperCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeAnswer(input);
    if (norm.length < 3) {
      setMessage('La palabra debe tener al menos 3 letras.');
      return;
    }
    if (norm[0].toUpperCase() !== requiredLetter) {
      playStudioSound('wrong', settings.soundEnabled);
      setMessage(`Tu palabra debe empezar por la letra «${requiredLetter}».`);
      return;
    }
    if (chain.some((c) => normalizeAnswer(c.word) === norm)) {
      playStudioSound('wrong', settings.soundEnabled);
      setMessage('Esa palabra ya salió en la cadena. Prueba otra distinta.');
      return;
    }

    const foundEntry = validBank.get(norm) || {
      word: input.trim(),
      hy: 'Բառը ընդունվել է շղթայում։'
    };

    playStudioSound('correct', settings.soundEnabled);
    const updated = [...chain, { word: foundEntry.word, hy: foundEntry.hy, by: 'Tú' }];
    setInput('');

    if (vsBot) {
      const nextLetter = normalizeAnswer(foundEntry.word).slice(-1);
      const usedSet = new Set(updated.map((u) => normalizeAnswer(u.word)));
      const botCandidates: { word: string; hy: string }[] = [];
      validBank.forEach((val, key) => {
        if (key.startsWith(nextLetter) && key.length >= 4 && !usedSet.has(key)) {
          botCandidates.push(val);
        }
      });
      if (botCandidates.length > 0) {
        const pick = botCandidates[Math.floor(Math.random() * botCandidates.length)];
        updated.push({ word: pick.word, hy: pick.hy, by: 'Ordenador' });
        const nextReq = normalizeAnswer(pick.word).slice(-1).toUpperCase();
        setMessage(`El ordenador responde «${pick.word}». Ahora te toca una palabra con «${nextReq}».`);
      } else {
        setMessage('¡El ordenador no encontró palabra! ¡Has ganado la cadena!');
        playStudioSound('win', settings.soundEnabled);
      }
    } else {
      const nextReq = normalizeAnswer(foundEntry.word).slice(-1).toUpperCase();
      setMessage(`¡Excelente! Ahora escribe una palabra que empiece por «${nextReq}».`);
    }

    setChain(updated);
    if (updated.filter((u) => u.by === 'Tú').length === 8) {
      playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: 'Palabras encadenadas',
        playerName: 'Concursante',
        score: 200,
        correct: 8,
        wrong: 0,
        streak: 8
      });
    }
  };

  const userWords = chain.filter((c) => c.by === 'Tú').length;

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <TranslatableText
            es="Palabras encadenadas"
            hy="Շղթայված բառեր"
            darkSurface
            className="text-section font-extrabold text-white"
          />
          <p className="text-base text-[#DBF4FF] mt-1">{message}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVsBot((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-sm cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>{vsBot ? 'Modo: Contra ordenador' : 'Modo: Solo'}</span>
          </button>
          <span className="px-4 py-2 rounded-full bg-emerald-500 text-white font-extrabold text-sm">
            Tus palabras: {userWords}
          </span>
        </div>
      </div>

      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <div className="text-center">
            <div className="text-sm font-bold text-[#0758D6]">Última palabra</div>
            <div className="text-3xl sm:text-4xl font-display font-black text-[#082A68]">
              {lastWord.slice(0, -1)}
              <span className="text-[#0758D6] underline">{lastWord.slice(-1)}</span>
            </div>
          </div>
          <span className="text-3xl font-black text-[#38BDF8]">→</span>
          <div className="w-16 h-16 rounded-full bg-[#0758D6] text-white font-display font-black text-3xl flex items-center justify-center shadow-lg">
            {requiredLetter}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Escribe una palabra que empiece por ${requiredLetter}...`}
            autoFocus
            className="flex-1 px-5 py-4 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] text-option font-extrabold text-[#082A68]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#0758D6] text-white font-extrabold text-btn cursor-pointer"
          >
            <Send className="w-5 h-5" />
            <span>Encadenar</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2.5 pt-2">
          {chain.map((item, i) => (
            <div
              key={i}
              className={`px-4 py-2 rounded-2xl border font-bold text-base ${
                item.by === 'Tú'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : item.by === 'Ordenador'
                  ? 'bg-[#DBF4FF] border-[#38BDF8] text-[#082A68]'
                  : 'bg-[#082A68] text-white border-[#082A68]'
              }`}
            >
              <TranslatableText es={item.word} hy={item.hy} inline />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setChain([{ word: 'español', hy: 'Իսպաներեն', by: 'Inicio' }]);
              setMessage('Nueva cadena: escribe una palabra que empiece por «L».');
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar cadena</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-3 rounded-full bg-slate-200 text-[#082A68] font-bold cursor-pointer"
          >
            Volver a juegos
          </button>
        </div>
      </div>
    </div>
  );
};

// --- JUEGO 19: CATEGORÍAS (7 categorías oficiales) ---
const CATEGORY_DEFS: { id: CategoryWord['category']; label: string; hy: string }[] = [
  { id: 'animales', label: 'Animales', hy: 'Կենդանիներ' },
  { id: 'deportes', label: 'Deportes', hy: 'Սպորտ' },
  { id: 'profesiones', label: 'Profesiones', hy: 'Մասնագիտություններ' },
  { id: 'alimentos', label: 'Alimentos', hy: 'Սննդամթերք' },
  { id: 'transporte', label: 'Transporte', hy: 'Տրանսպորտ' },
  { id: 'objetos', label: 'Objetos', hy: 'Առարկաներ' },
  { id: 'emociones', label: 'Emociones', hy: 'Զգացմունքներ' }
];

const CategoriasGame: React.FC<{
  words: CategoryWord[];
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ words, settings, onFinish, onBack }) => {
  const [deck, setDeck] = useState<CategoryWord[]>(() => shuffleArray(words).slice(0, 14));
  const [idx, setIdx] = useState(0);
  const [pickedCat, setPickedCat] = useState<CategoryWord['category'] | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [finished, setFinished] = useState(false);

  const cur = deck[idx];

  const handleCat = (cat: CategoryWord['category']) => {
    if (pickedCat) return;
    setPickedCat(cat);
    if (cat === cur.category) {
      playStudioSound('correct', settings.soundEnabled);
      setCorrect((c) => c + 1);
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setWrong((w) => w + 1);
    }
  };

  const next = () => {
    if (idx + 1 >= deck.length) {
      setFinished(true);
      if (correct >= 10) playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: 'Categorías',
        playerName: 'Concursante',
        score: correct * 20,
        correct,
        wrong,
        streak: correct
      });
    } else {
      setIdx((i) => i + 1);
      setPickedCat(null);
    }
  };

  if (finished) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={correct >= 10} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡Categorías completado!</h2>
        <p className="text-question text-[#38BDF8] font-extrabold">
          Palabras clasificadas correctamente: {correct} / {deck.length}
        </p>
        <div className="flex justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={() => {
              setDeck(shuffleArray(words).slice(0, 14));
              setIdx(0);
              setPickedCat(null);
              setCorrect(0);
              setWrong(0);
              setFinished(false);
            }}
            className="px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            Jugar de nuevo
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

  const correctCatDef = CATEGORY_DEFS.find((c) => c.id === cur.category)!;

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 flex flex-wrap justify-between items-center gap-3">
        <TranslatableText es="Categorías — Clasifica cada palabra" hy="Կատեգորիաներ — Դասակարգիր յուրաքանչյուր բառը" darkSurface className="text-section font-extrabold text-white" />
        <span className="px-4 py-2 rounded-full bg-white/15 text-white font-extrabold">
          {idx + 1} / {deck.length} · ✓ {correct}
        </span>
      </div>
      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center p-6 rounded-3xl bg-[#DBF4FF] border-2 border-[#38BDF8]">
          <p className="text-sm font-bold text-[#0758D6] mb-1">¿A qué categoría pertenece esta palabra?</p>
          <TranslatableText es={cur.word} hy={cur.hy} className="text-hero font-extrabold text-[#082A68] text-center" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {CATEGORY_DEFS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCat(cat.id)}
              disabled={pickedCat !== null}
              className={`p-4 rounded-2xl border-2 font-extrabold text-option cursor-pointer transition-all ${
                pickedCat
                  ? cat.id === cur.category
                    ? 'bg-emerald-500 text-white border-emerald-300'
                    : pickedCat === cat.id
                    ? 'bg-rose-500 text-white border-rose-300'
                    : 'bg-slate-100 text-slate-400 border-slate-200'
                  : 'bg-white hover:bg-[#DBF4FF] text-[#082A68] border-slate-200 hover:border-[#0758D6]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {pickedCat && (
          <RichFeedbackCard
            isCorrect={pickedCat === cur.category}
            headlineEs={pickedCat === cur.category ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].es : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].es}
            headlineHy={pickedCat === cur.category ? POSITIVE_MESSAGES[idx % POSITIVE_MESSAGES.length].hy : ENCOURAGE_MESSAGES[idx % ENCOURAGE_MESSAGES.length].hy}
            correctAnswerEs={`${correctCatDef.label} (${correctCatDef.hy})`}
            correctAnswerHy={correctCatDef.hy}
            explanationEs={`«${cur.word}» pertenece a la categoría de ${correctCatDef.label.toLowerCase()}.`}
            explanationHy={`«${cur.word}» բառը պատկանում է «${correctCatDef.hy}» կատեգորիային։`}
            exampleEs={cur.example}
            exampleHy={cur.hyExample}
            onRetry={pickedCat !== cur.category ? () => setPickedCat(null) : undefined}
            onNext={next}
          />
        )}
      </div>
    </div>
  );
};

// --- JUEGO 20: DESAFÍO DE 60 SEGUNDOS ---
const Desafio60Game: React.FC<{
  settings: AppSettings;
  onFinish: (r: GameResultPayload) => void;
  onBack: () => void;
}> = ({ settings, onFinish, onBack }) => {
  const buildPool = () =>
    shuffleArray([
      ...GAMES_BANK.unaDeCuatro,
      ...GAMES_BANK.sinonimosAntonimos,
      ...GAMES_BANK.completaLaFrase,
      ...GAMES_BANK.elIntruso,
      ...GAMES_BANK.millonario
    ]).map((q) => ({ q, opts: shuffleArray(q.options) }));

  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [pool, setPool] = useState(() => buildPool());
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);

  const start = () => {
    setPool(buildPool());
    setIdx(0);
    setTimeLeft(60);
    setScore(0);
    setCorrect(0);
    setWrong(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
    setRunning(true);
  };

  useEffect(() => {
    if (!running || finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          return 0;
        }
        if (prev <= 11) playStudioSound('tick', settings.soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, finished, settings.soundEnabled]);

  useEffect(() => {
    if (finished) {
      if (correct >= 8) playStudioSound('win', settings.soundEnabled);
      onFinish({
        gameName: 'Desafío de 60 segundos',
        playerName: 'Concursante',
        score,
        correct,
        wrong,
        streak: bestStreak
      });
    }
  }, [finished]);

  const answer = (opt: QuizOption) => {
    if (!running || finished) return;
    if (opt.isCorrect) {
      playStudioSound('correct', settings.soundEnabled);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrect((c) => c + 1);
      setScore((s) => s + 25 + nextStreak * 5);
      setFlash('ok');
    } else {
      playStudioSound('wrong', settings.soundEnabled);
      setStreak(0);
      setWrong((w) => w + 1);
      setFlash('err');
    }
    window.setTimeout(() => {
      setFlash(null);
      setIdx((i) => (i + 1) % pool.length);
    }, 260);
  };

  if (!running && !finished) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <Timer className="w-16 h-16 text-[#38BDF8] mx-auto" />
        <h2 className="text-hero font-extrabold text-white">Desafío de 60 segundos</h2>
        <TranslatableText
          es="Responde el máximo número de preguntas en un minuto. Las rachas consecutivas multiplican tus puntos."
          hy="Մեկ րոպեում պատասխանիր հնարավորինս շատ հարցերի։ Անընդմեջ ճիշտ պատասխանները բազմապատկում են միավորներդ։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] max-w-xl mx-auto text-center"
        />
        <button
          type="button"
          onClick={start}
          className="inline-flex items-center gap-3 px-9 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-xl cursor-pointer shadow-xl"
        >
          <Play className="w-6 h-6 fill-current" />
          <span>¡Empezar los 60 segundos!</span>
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="studio-panel rounded-3xl p-8 text-center space-y-5">
        <ConfettiBurst active={correct >= 8} />
        <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
        <h2 className="text-hero font-extrabold text-white">¡Tiempo cumplido!</h2>
        <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto">
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-emerald-600">{correct}</div>
            <div className="text-sm font-bold">Aciertos</div>
          </div>
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-[#0758D6]">{score}</div>
            <div className="text-sm font-bold">Puntos</div>
          </div>
          <div className="p-4 rounded-2xl bg-white text-[#082A68]">
            <div className="text-3xl font-extrabold text-amber-600">{bestStreak}</div>
            <div className="text-sm font-bold">Mejor racha</div>
          </div>
        </div>
        <div className="flex justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={start}
            className="px-7 py-4 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer"
          >
            Intentar batir mi récord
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

  const cur = pool[idx];

  return (
    <div className="space-y-5">
      <div className="studio-panel rounded-3xl p-5 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`px-5 py-2 rounded-full font-display font-black text-3xl tabular-nums ${
              timeLeft <= 10 ? 'bg-rose-500 text-white animate-pulse' : 'bg-[#38BDF8] text-[#082A68]'
            }`}
          >
            {timeLeft} s
          </span>
          <span className="font-extrabold text-xl text-white">Puntos: {score}</span>
        </div>
        <div className="flex gap-3 font-extrabold">
          <span className="px-4 py-2 rounded-full bg-emerald-500 text-white">✓ {correct}</span>
          <span className="px-4 py-2 rounded-full bg-amber-400 text-[#082A68]">Racha ×{streak}</span>
        </div>
      </div>

      <div
        className={`studio-card-light rounded-3xl p-6 sm:p-8 space-y-5 transition-colors ${
          flash === 'ok' ? 'ring-4 ring-emerald-400' : flash === 'err' ? 'ring-4 ring-rose-400' : ''
        }`}
      >
        <TranslatableText es={cur.q.prompt} hy={cur.q.hyPrompt} className="text-question font-extrabold text-[#082A68]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {cur.opts.map((opt, oIdx) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => answer(opt)}
              className="p-5 rounded-2xl bg-white hover:bg-[#DBF4FF] border-2 border-slate-200 hover:border-[#0758D6] text-left font-bold text-option text-[#082A68] flex items-center gap-3 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-full bg-[#0758D6] text-white font-bold flex items-center justify-center shrink-0">
                {['A', 'B', 'C', 'D'][oIdx]}
              </span>
              <span>{opt.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- MAIN 20-GAME HUB ---
interface GamesViewProps {
  settings: AppSettings;
  onNavigateToRosco: () => void;
  onNavigateToSillaAzul: () => void;
  onRecordResult: (r: GameResultPayload) => void;
}

export const GamesView: React.FC<GamesViewProps> = ({
  settings,
  onNavigateToRosco,
  onNavigateToSillaAzul,
  onRecordResult
}) => {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  // Dynamically generate Juego 14 (Adivina la definición) from all 200 vocab words with 4 shuffled definitions
  const adivinaDefinicionQuestions: QuizQuestion[] = useMemo(() => {
    const picked = shuffleArray(VOCAB_ALL).slice(0, 12);
    return picked.map((target) => {
      const distractors = shuffleArray(VOCAB_ALL.filter((v) => v.id !== target.id)).slice(0, 3);
      return {
        id: `adiv-${target.id}`,
        topic: `Nivel ${target.level} · ${target.category}`,
        prompt: `¿Cuál es la definición correcta de la palabra «${target.word}»?`,
        hyPrompt: `Ո՞րն է «${target.word}» բառի ճիշտ սահմանումը։`,
        options: [
          {
            id: `adiv-${target.id}-ok`,
            text: target.definition,
            hy: target.hyDefinition,
            isCorrect: true
          },
          ...distractors.map((d, i) => ({
            id: `adiv-${target.id}-err-${i}`,
            text: d.definition,
            hy: d.hyDefinition,
            isCorrect: false,
            wrongReason: `Esa definición corresponde en realidad a la palabra «${d.word}».`,
            hyWrongReason: `Այդ սահմանումը իրականում պատկանում է «${d.word}» բառին։`
          }))
        ],
        explanation: `«${target.word}» significa: ${target.definition}`,
        hyExplanation: `«${target.word}» նշանակում է՝ ${target.hy}։`,
        example: target.example,
        hyExample: target.hyExample
      };
    });
  }, [activeGame]);

  const pistaMusicalQuestions = useMemo(
    () =>
      GAMES_BANK.pistaMusical.map((pm) => ({
        id: pm.id,
        topic: `La pista musical · Año ${pm.year}`,
        prompt: pm.clueEs,
        hyPrompt: pm.clueHy,
        options: pm.options,
        explanation: pm.explanation,
        hyExplanation: pm.hyExplanation,
        example: `Escucha el fragmento en el minuto ${pm.timecode} del ${
          pm.episode === 'p1' ? 'Programa 1' : 'Programa 2'
        }.`,
        hyExample: `Լսիր հատվածը ${pm.timecode} րոպեում։`,
        youtubeId: pm.youtubeId,
        startSec: pm.startSec,
        endSec: pm.endSec,
        timecode: pm.timecode
      })),
    []
  );

  const escuchaQuestions = useMemo(
    () =>
      GAMES_BANK.escuchaYResponde.map((q) => ({
        ...q,
        youtubeId: q.episode === 'p2' ? 'X0MZHNSvWWI' : 'DlzFNDQD7gU'
      })),
    []
  );

  const launchGame = (id: GameId) => {
    if (id === 'rosco') {
      onNavigateToRosco();
      return;
    }
    if (id === 'silla_azul') {
      onNavigateToSillaAzul();
      return;
    }
    setActiveGame(id);
  };

  if (activeGame) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setActiveGame(null)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-base border border-white/25 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Volver al catálogo de 20 juegos</span>
        </button>

        {activeGame === 'una_de_cuatro' && (
          <MultipleChoiceGameEngine
            gameTitle="Una de cuatro"
            gameHyTitle="Չորսից մեկը"
            ruleEs="Elige la única respuesta correcta entre las cuatro opciones. Cada partida mezcla preguntas y respuestas."
            ruleHy="Ընտրիր միակ ճիշտ պատասխանը չորս տարբերակներից։ Ամեն խաղում հարցերն ու տարբերակները խառնվում են։"
            questions={GAMES_BANK.unaDeCuatro}
            maxQuestions={10}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'sopa_de_letras' && (
          <SopaDeLetrasGame
            puzzles={GAMES_BANK.sopaDeLetras}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'pista_musical' && (
          <MultipleChoiceGameEngine
            gameTitle="La pista musical"
            gameHyTitle="Երաժշտական հուշում"
            ruleEs="Reproduce el fragmento real del programa, lee la pista y acierta la canción."
            ruleHy="Նվագարկիր հաղորդման իրական հատվածը, կարդա հուշումը և գուշակիր երգը։"
            questions={pistaMusicalQuestions}
            maxQuestions={4}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {(activeGame === 'que_palabra' ||
          activeGame === 'completa_palabra' ||
          activeGame === 'ordena_letras') && (
          <WordChallengeGame
            variant={activeGame}
            vocab={VOCAB_ALL}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'sinonimos_antonimos' && (
          <MultipleChoiceGameEngine
            gameTitle="Sinónimos y antónimos"
            gameHyTitle="Հոմանիշներ և հականիշներ"
            ruleEs="Identifica el sinónimo o el antónimo adecuado para cada palabra de Pasapalabra."
            ruleHy="Գտիր ճիշտ հոմանիշը կամ հականիշը «Pasapalabra»-ի յուրաքանչյուր բառի համար։"
            questions={GAMES_BANK.sinonimosAntonimos}
            maxQuestions={10}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'memory' && (
          <MemoryGame
            vocab={VOCAB_ALL}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'millonario' && (
          <MillonarioGame
            questions={GAMES_BANK.millonario}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'verdadero_falso' && (
          <VerdaderoFalsoGame
            items={GAMES_BANK.verdaderoFalso}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'escucha_responde' && (
          <MultipleChoiceGameEngine
            gameTitle="Escucha y responde"
            gameHyTitle="Լսիր և պատասխանիր"
            ruleEs="Escucha el momento exacto del vídeo de Pasapalabra y responde a la pregunta."
            ruleHy="Լսիր «Pasapalabra» տեսանյութի ճշգրիտ հատվածը և պատասխանիր հարցին։"
            questions={escuchaQuestions}
            maxQuestions={5}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'adivina_definicion' && (
          <MultipleChoiceGameEngine
            gameTitle="Adivina la definición"
            gameHyTitle="Գուշակիր սահմանումը"
            ruleEs="Lee la palabra en español y selecciona cuál de las 4 definiciones le corresponde."
            ruleHy="Կարդա իսպաներեն բառը և ընտրիր, թե 4 սահմանումներից որն է համապատասխանում։"
            questions={adivinaDefinicionQuestions}
            maxQuestions={10}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'completa_frase' && (
          <MultipleChoiceGameEngine
            gameTitle="Completa la frase"
            gameHyTitle="Լրացրու նախադասությունը"
            ruleEs="Elige la palabra correcta para completar cada oración real de los programas."
            ruleHy="Ընտրիր ճիշտ բառը հաղորդումների իրական նախադասությունները լրացնելու համար։"
            questions={GAMES_BANK.completaLaFrase}
            maxQuestions={8}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'duelo_palabras' && (
          <DueloPalabrasGame
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'palabras_encadenadas' && (
          <PalabrasEncadenadasGame
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'el_intruso' && (
          <MultipleChoiceGameEngine
            gameTitle="El intruso"
            gameHyTitle="Ավելորդ բառը"
            ruleEs="Tres palabras comparten una relación clara y una es la intrusa. ¡Descúbrela!"
            ruleHy="Երեք բառ ունեն ընդհանուր կապ, իսկ մեկը ավելորդ է։ Գտի՛ր այն։"
            questions={GAMES_BANK.elIntruso}
            maxQuestions={8}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'categorias' && (
          <CategoriasGame
            words={GAMES_BANK.categorias}
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}

        {activeGame === 'desafio_60' && (
          <Desafio60Game
            settings={settings}
            onFinish={onRecordResult}
            onBack={() => setActiveGame(null)}
          />
        )}
      </div>
    );
  }

  // 20-GAME HUB CATALOG
  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
            <Gamepad2 className="w-5 h-5" />
            <span>Plató interactivo de pruebas</span>
          </div>
          <h1 className="text-hero font-extrabold text-white">20 juegos de Pasapalabra</h1>
          <TranslatableText
            es="Todos los juegos mezclan automáticamente preguntas y respuestas en cada partida. Pulsa cualquier texto español para ver su traducción armenia."
            hy="Բոլոր խաղերը ավտոմատ կերպով խառնում են հարցերն ու պատասխանները ամեն խաղի սկզբում։ Սեղմիր ցանկացած իսպաներեն տեքստ՝ հայերեն թարգմանությունը տեսնելու համար։"
            darkSurface
            className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
          />
        </div>
        <div className="px-5 py-3 rounded-2xl bg-white/10 border border-[#38BDF8]/50 flex items-center gap-3">
          <Sparkles className="w-7 h-7 text-amber-300" />
          <div>
            <div className="text-2xl font-extrabold text-white">20 / 20</div>
            <div className="text-sm text-[#DBF4FF]">Juegos activos</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {GAME_CATALOG.map((g) => (
          <div
            key={g.id}
            className="studio-card-light rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-[#0758D6] transition-all"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-full bg-[#0758D6] text-white font-display font-extrabold text-base flex items-center justify-center">
                  {g.num}
                </span>
                <span className="text-xs font-extrabold text-[#0758D6] bg-[#DBF4FF] px-3 py-1 rounded-full">
                  Juego #{g.num}
                </span>
              </div>
              <TranslatableText
                es={g.title}
                hy={g.hy}
                className="text-xl font-extrabold text-[#082A68]"
              />
              <TranslatableText
                es={g.desc}
                hy={g.hyDesc}
                className="text-base text-[#082A68]/80 font-medium"
              />
            </div>

            <button
              type="button"
              onClick={() => launchGame(g.id)}
              className="w-full py-3.5 px-5 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer shadow"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Jugar ahora</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
