export type NavSection =
  | 'inicio'
  | 'programa1'
  | 'programa2'
  | 'videos'
  | 'subtitulos'
  | 'transcripcion'
  | 'rosco'
  | 'silla_azul'
  | 'juegos'
  | 'vocabulario'
  | 'expresiones'
  | 'gramatica'
  | 'comprension'
  | 'tarjetas'
  | 'favoritos'
  | 'clasificacion'
  | 'logros'
  | 'progreso'
  | 'configuracion';

export interface SubtitleNote {
  term: string;
  hy: string;
  esNote: string;
}

export interface SubtitleLine {
  id: string;
  index: number;
  timecode: string;
  startSec: number;
  endSec: number;
  es: string;
  hy: string;
  segment: string;
  unclear?: boolean;
  notes?: SubtitleNote[];
}

export interface EpisodeMeta {
  id: string;
  title: string;
  subtitle: string;
  youtubeId: string;
  youtubeUrl: string;
  contestants: string;
  guests: string;
  jackpot: string;
  dateLabel: string;
  hyDescription: string;
  esDescription: string;
  customSubtitles?: SubtitleLine[];
}

export interface RoscoItem {
  id: string;
  letter: string;
  mode: 'Empieza por' | 'Contiene la letra';
  definition: string;
  hyDefinition: string;
  answer: string;
  acceptedAnswers?: string[];
  hyAnswer: string;
  example: string;
  hyExample: string;
  explanation: string;
  hyExplanation: string;
  source: 'Programa 1' | 'Programa 2' | 'Entrenamiento';
}

export interface RoscoSet {
  id: string;
  title: string;
  hyTitle: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'Original';
  description: string;
  hyDescription: string;
  source: 'Programa 1' | 'Programa 2' | 'Entrenamiento';
  items: RoscoItem[];
}

export interface VocabItem {
  id: string;
  word: string;
  episode: 'p1' | 'p2';
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  category: string;
  hyCategory: string;
  definition: string;
  hy: string;
  hyDefinition: string;
  example: string;
  hyExample: string;
  synonyms: string[];
  antonyms: string[];
  timecode: string;
  startSec: number;
}

export interface QuizOption {
  id: string;
  text: string;
  hy: string;
  isCorrect: boolean;
  wrongReason?: string;
  hyWrongReason?: string;
}

export interface QuizQuestion {
  id: string;
  topic?: string;
  hyTopic?: string;
  prompt: string;
  hyPrompt: string;
  options: QuizOption[];
  explanation: string;
  hyExplanation: string;
  example: string;
  hyExample: string;
  difficulty?: string;
  episode?: 'p1' | 'p2';
  startSec?: number;
  endSec?: number;
  timecode?: string;
}

export interface ExpressionItem {
  id: string;
  expression: string;
  episode: 'p1' | 'p2';
  timecode: string;
  startSec: number;
  explanation: string;
  hy: string;
  hyExplanation: string;
  examples: { es: string; hy: string }[];
  exercise: QuizQuestion;
}

export interface GrammarTopic {
  id: string;
  title: string;
  hyTitle: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  formula: string;
  explanation: string;
  hyExplanation: string;
  examples: {
    es: string;
    hy: string;
    source: 'Programa 1' | 'Programa 2' | 'Ejemplo didáctico';
    timecode?: string;
  }[];
  exercises: QuizQuestion[];
}

export interface SopaPuzzle {
  id: string;
  title: string;
  hyTitle: string;
  words: { word: string; hy: string; clue: string; hyClue: string }[];
}

export interface PistaMusicalItem {
  id: string;
  episode: 'p1' | 'p2';
  youtubeId: string;
  startSec: number;
  endSec: number;
  timecode: string;
  year: string;
  clueEs: string;
  clueHy: string;
  options: QuizOption[];
  explanation: string;
  hyExplanation: string;
}

export interface TrueFalseItem {
  id: string;
  statement: string;
  hyStatement: string;
  isTrue: boolean;
  explanation: string;
  hyExplanation: string;
  example: string;
  hyExample: string;
}

export interface CategoryWord {
  id: string;
  word: string;
  hy: string;
  category: 'animales' | 'deportes' | 'profesiones' | 'alimentos' | 'transporte' | 'objetos' | 'emociones';
  example: string;
  hyExample: string;
}

export interface SillaAzulItem {
  id: string;
  letter: string;
  definition: string;
  hyDefinition: string;
  answer: string;
  acceptedAnswers?: string[];
  hyAnswer: string;
  example: string;
  hyExample: string;
  source: 'Programa 1' | 'Programa 2' | 'Entrenamiento';
}

export interface SillaAzulRound {
  id: string;
  title: string;
  hyTitle: string;
  letters: [string, string];
  source: 'Programa 1' | 'Programa 2' | 'Entrenamiento';
  itemsA: SillaAzulItem[];
  itemsB: SillaAzulItem[];
}

export interface ListeningTask {
  id: string;
  type:
    | 'Escucha y elige'
    | 'Escucha y completa'
    | 'Escucha y escribe'
    | '¿Qué palabra has escuchado?'
    | '¿Qué ha dicho el presentador?'
    | '¿Cuál es la respuesta correcta?'
    | '¿Qué participante ha acertado?';
  hyType: string;
  episode: 'p1' | 'p2';
  youtubeId: string;
  startSec: number;
  endSec: number;
  timecode: string;
  prompt: string;
  hyPrompt: string;
  sentenceWithBlank?: string;
  correctText?: string;
  acceptedTexts?: string[];
  options?: QuizOption[];
  explanation: string;
  hyExplanation: string;
  transcriptSnippet: string;
  hyTranscriptSnippet: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  gameName: string;
  score: number;
  correct: number;
  wrong: number;
  date: string;
}

export interface AppSettings {
  fontScale: number; // 0.85 to 1.35
  defaultTimer: number; // 30, 60, 90, 120, 180, 0 (sin límite)
  soundEnabled: boolean;
  pauseTimerOnTranslationInCompetitive: boolean;
  autoShowArmenianSubtitles: boolean;
}

export interface AppProgress {
  totalPoints: number;
  bestStreak: number;
  gamesPlayed: number;
  totalCorrect: number;
  totalWrong: number;
  roscosCompleted: number;
  learnedWords: string[];
  practiceWords: string[];
  favoriteSubtitles: string[];
  favoriteVocab: string[];
  favoriteExpressions: string[];
  lastWatched: Record<string, number>;
  leaderboard: LeaderboardEntry[];
  unlockedAchievements: string[];
  customEpisodes: EpisodeMeta[];
  settings: AppSettings;
}
