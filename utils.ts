import { AppProgress, AppSettings, EpisodeMeta } from './types';
import dictData from './data_dictionary.json';

export const DICTIONARY: Record<string, string> = dictData as Record<string, string>;

export const BUILTIN_EPISODES: EpisodeMeta[] = [
  {
    id: 'p1',
    title: 'Programa 1 — Pasapalabra (01/05/2017)',
    subtitle: 'Rafa contra Fanny · La silla azul con Paco y Fanny',
    youtubeId: 'DlzFNDQD7gU',
    youtubeUrl: 'https://www.youtube.com/watch?v=DlzFNDQD7gU',
    contestants: 'Rafa Castaño y Fanny (con Paco en La silla azul)',
    guests: 'Soraya, Leo Rivera, Raquel Tejedor y Patxi Salinas',
    jackpot: '276.000 €',
    dateLabel: '1 de mayo de 2017',
    esDescription:
      'Episodio completo con La silla azul (letras C y G), Letra a letra, La pista musical, Palabras cruzadas, ¿Dónde están? y un emocionante Rosco final entre Rafa y Fanny.',
    hyDescription:
      'Ամբողջական հաղորդում՝ «Կապույտ աթոռ» (C և G տառեր), «Տառ առ տառ», «Երաժշտական հուշում», «Խաչբառեր», «Որտե՞ղ են նրանք» և Ռաֆայի ու Ֆանիի լարված եզրափակիչ Ռոսկոն։'
  },
  {
    id: 'p2',
    title: 'Programa 2 — Pasapalabra (Bote de 1.194.000 €)',
    subtitle: 'Fran contra Javier · La silla azul con Javier y Lali',
    youtubeId: 'X0MZHNSvWWI',
    youtubeUrl: 'https://www.youtube.com/watch?v=X0MZHNSvWWI',
    contestants: 'Fran González y Javier (con Lali en La silla azul)',
    guests: 'Paula Prendes, Roi Méndez, Ana Guerra y Pelayo Díaz',
    jackpot: '1.194.000 €',
    dateLabel: 'Programa 110 de Fran',
    esDescription:
      'Episodio completo con La silla azul (letras D y N), Una de cuatro sobre presentadores de televisión, La pista musical, Sopa de letras, ¿Dónde están? y El Gran Rosco entre Fran y Javier.',
    hyDescription:
      'Ամբողջական հաղորդում՝ «Կապույտ աթոռ» (D և N տառեր), «Չորսից մեկը» հեռուստահաղորդավարների մասին, «Երաժշտական հուշում», «Տառերի ապուր», «Որտե՞ղ են նրանք» և Ֆրանի ու Խավիերի մեծ Ռոսկոն։'
  }
];

export const POSITIVE_MESSAGES = [
  { es: '¡Muy bien!', hy: 'Շատ լավ է՛։' },
  { es: '¡Excelente!', hy: 'Գերազա՛նց է։' },
  { es: '¡Respuesta correcta!', hy: 'Ճիշտ պատասխա՛ն է։' },
  { es: '¡Vamos a por la siguiente!', hy: 'Առա՛ջ դեպի հաջորդը։' }
];

export const ENCOURAGE_MESSAGES = [
  { es: '¡Sigue intentándolo!', hy: 'Շարունակի՛ր փորձել։' },
  { es: '¡Casi lo tienes!', hy: 'Գրեթե ստացվեց։' },
  { es: '¡Vamos a por la siguiente!', hy: 'Անցնենք հաջորդին, կարող ես։' }
];

/**
 * Fisher-Yates unbiased shuffle algorithm.
 * Returns a fresh shuffled shallow copy without mutating the input.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Normalize Spanish text for fair answer comparison (case-insensitive, trims spaces, tolerates missing accents while keeping ñ distinct from n when desired or lenient).
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/ñ/g, '__enie__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__enie__/g, 'ñ')
    .replace(/[¿?¡!.,;:"'«»()]/g, '')
    .replace(/\s+/g, ' ');
}

export function isAnswerMatch(userInput: string, correct: string, accepted?: string[]): boolean {
  const normUser = normalizeAnswer(userInput);
  if (!normUser) return false;
  const candidates = [correct, ...(accepted || [])].map(normalizeAnswer);
  return candidates.includes(normUser);
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function lookupWordArmenian(rawWord: string): { clean: string; hy: string } {
  const clean = rawWord.replace(/^[¿¡"'«(\[]+|[?!.,"'»):;\]]+$/g, '').trim();
  const lower = clean.toLowerCase();
  if (!lower) return { clean, hy: '' };
  if (DICTIONARY[lower]) return { clean, hy: DICTIONARY[lower] };
  if (lower.endsWith('s') && DICTIONARY[lower.slice(0, -1)]) {
    return { clean, hy: DICTIONARY[lower.slice(0, -1)] };
  }
  if (lower.endsWith('es') && DICTIONARY[lower.slice(0, -2)]) {
    return { clean, hy: DICTIONARY[lower.slice(0, -2)] };
  }
  if (lower.endsWith('a') && DICTIONARY[lower.slice(0, -1) + 'o']) {
    return { clean, hy: DICTIONARY[lower.slice(0, -1) + 'o'] };
  }
  if (lower.endsWith('as') && DICTIONARY[lower.slice(0, -2) + 'o']) {
    return { clean, hy: DICTIONARY[lower.slice(0, -2) + 'o'] };
  }
  if (lower.endsWith('os') && DICTIONARY[lower.slice(0, -2) + 'o']) {
    return { clean, hy: DICTIONARY[lower.slice(0, -2) + 'o'] };
  }
  // Remove accents fallback
  const noAcc = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (DICTIONARY[noAcc]) return { clean, hy: DICTIONARY[noAcc] };
  return {
    clean,
    hy: 'Տե՛ս ամբողջ նախադասության հայերեն թարգմանությունը համատեքստում։'
  };
}

// Synthesized TV studio audio chimes via Web Audio API
let audioCtx: AudioContext | null = null;
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playStudioSound(type: 'correct' | 'wrong' | 'pass' | 'win' | 'tick', enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, startOffset: number, duration: number, wave: OscillatorType = 'sine', vol = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(vol, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration);
  };

  if (type === 'correct') {
    playTone(587.33, 0, 0.14, 'triangle', 0.14);
    playTone(880, 0.09, 0.24, 'triangle', 0.14);
  } else if (type === 'wrong') {
    playTone(220, 0, 0.18, 'sawtooth', 0.08);
    playTone(175, 0.12, 0.26, 'sawtooth', 0.08);
  } else if (type === 'pass') {
    playTone(440, 0, 0.12, 'sine', 0.09);
    playTone(392, 0.08, 0.15, 'sine', 0.08);
  } else if (type === 'tick') {
    playTone(720, 0, 0.04, 'sine', 0.05);
  } else if (type === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => playTone(f, idx * 0.11, 0.35, 'triangle', 0.15));
  }
}

const STORAGE_KEY = 'pasapalabra_studio_progress_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  fontScale: 1,
  defaultTimer: 120,
  soundEnabled: true,
  pauseTimerOnTranslationInCompetitive: false,
  autoShowArmenianSubtitles: false
};

export const DEFAULT_PROGRESS: AppProgress = {
  totalPoints: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  totalCorrect: 0,
  totalWrong: 0,
  roscosCompleted: 0,
  learnedWords: [],
  practiceWords: [],
  favoriteSubtitles: [],
  favoriteVocab: [],
  favoriteExpressions: [],
  lastWatched: { p1: 0, p2: 0 },
  leaderboard: [],
  unlockedAchievements: [],
  customEpisodes: [],
  settings: DEFAULT_SETTINGS
};

export function loadProgress(): AppProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      lastWatched: { ...DEFAULT_PROGRESS.lastWatched, ...(parsed.lastWatched || {}) }
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: AppProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors safely
  }
}

export interface AchievementDef {
  id: string;
  title: string;
  hyTitle: string;
  description: string;
  hyDescription: string;
  tier: 'Bronce' | 'Plata' | 'Oro' | 'Platino';
  check: (p: AppProgress) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach-primer-paso',
    title: 'Primer acierto en plató',
    hyTitle: 'Առաջին ճիշտ պատասխանը ստուդիայում',
    description: 'Responde correctamente a tu primera pregunta.',
    hyDescription: 'Ճիշտ պատասխանիր քո առաջին հարցին։',
    tier: 'Bronce',
    check: (p) => p.totalCorrect >= 1
  },
  {
    id: 'ach-racha-5',
    title: 'Racha imparable (5 seguidas)',
    hyTitle: 'Անկասելի շարք (5 անընդմեջ)',
    description: 'Consigue una racha de 5 respuestas correctas consecutivas.',
    hyDescription: 'Հավաքիր 5 անընդմեջ ճիշտ պատասխան։',
    tier: 'Bronce',
    check: (p) => p.bestStreak >= 5
  },
  {
    id: 'ach-racha-10',
    title: 'Mente veloz (10 seguidas)',
    hyTitle: 'Արագ միտք (10 անընդմեջ)',
    description: 'Alcanza una racha de 10 aciertos consecutivos.',
    hyDescription: 'Հասիր 10 անընդմեջ ճիշտ պատասխանի։',
    tier: 'Plata',
    check: (p) => p.bestStreak >= 10
  },
  {
    id: 'ach-primer-rosco',
    title: 'Estrella de El Rosco',
    hyTitle: 'Ռոսկոյի աստղ',
    description: 'Completa una partida entera de El Gran Rosco.',
    hyDescription: 'Ավարտիր «El Gran Rosco»-ի մեկ ամբողջական խաղ։',
    tier: 'Plata',
    check: (p) => p.roscosCompleted >= 1
  },
  {
    id: 'ach-coleccionista',
    title: 'Coleccionista de palabras',
    hyTitle: 'Բառերի հավաքորդ',
    description: 'Marca 10 palabras como aprendidas en las tarjetas.',
    hyDescription: 'Քարտերում նշիր 10 բառ որպես սովորած։',
    tier: 'Bronce',
    check: (p) => p.learnedWords.length >= 10
  },
  {
    id: 'ach-favoritos',
    title: 'Cuaderno del estudiante',
    hyTitle: 'Ուսանողի նոթատետր',
    description: 'Guarda al menos 5 elementos en tus favoritos.',
    hyDescription: 'Պահպանիր առնվազն 5 տարր ընտրյալների մեջ։',
    tier: 'Bronce',
    check: (p) =>
      p.favoriteSubtitles.length + p.favoriteVocab.length + p.favoriteExpressions.length >= 5
  },
  {
    id: 'ach-500-puntos',
    title: 'Concursante veterano',
    hyTitle: 'Փորձառու մասնակից',
    description: 'Acumula 500 puntos totales en juegos y pruebas.',
    hyDescription: 'Կուտակիր 500 ընդհանուր միավոր խաղերում։',
    tier: 'Plata',
    check: (p) => p.totalPoints >= 500
  },
  {
    id: 'ach-2000-puntos',
    title: 'Campeón del bote',
    hyTitle: 'Գլխավոր մրցանակի չեմպիոն',
    description: 'Supera los 2.000 puntos acumulados en tu perfil.',
    hyDescription: 'Գերազանցիր 2.000 կուտակված միավորը։',
    tier: 'Oro',
    check: (p) => p.totalPoints >= 2000
  },
  {
    id: 'ach-5-juegos',
    title: 'Explorador de juegos',
    hyTitle: 'Խաղերի հետազոտող',
    description: 'Completa al menos 5 partidas en la sección Juegos.',
    hyDescription: 'Ավարտիր առնվազն 5 խաղ «Juegos» բաժնում։',
    tier: 'Plata',
    check: (p) => p.gamesPlayed >= 5
  },
  {
    id: 'ach-50-aciertos',
    title: 'Maestro del español',
    hyTitle: 'Իսպաներենի վարպետ',
    description: 'Alcanza 50 respuestas correctas en total.',
    hyDescription: 'Հասիր ընդհանուր 50 ճիշտ պատասխանի։',
    tier: 'Platino',
    check: (p) => p.totalCorrect >= 50
  }
];
