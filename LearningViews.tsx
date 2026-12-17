import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Play,
  BookOpen,
  MessageCircle,
  GraduationCap,
  Headphones,
  Layers,
  RotateCcw,
  CheckCircle2,
  Eye,
  Send,
  ArrowRight,
  BookmarkCheck,
  RefreshCw
} from 'lucide-react';
import vocabData from './data_vocab.json';
import expressionsData from './data_expressions.json';
import grammarData from './data_grammar.json';
import gamesData from './data_games.json';
import {
  AppSettings,
  ExpressionItem,
  GrammarTopic,
  ListeningTask,
  QuizOption,
  VocabItem
} from './types';
import {
  ENCOURAGE_MESSAGES,
  POSITIVE_MESSAGES,
  isAnswerMatch,
  playStudioSound,
  shuffleArray
} from './utils';
import { RichFeedbackCard, TranslatableText } from './ArmenianUI';
import { ClipPlayerBox } from './GamesClassicEngines';

export const ALL_VOCAB = vocabData as VocabItem[];
export const ALL_EXPRESSIONS = expressionsData as ExpressionItem[];
export const ALL_GRAMMAR = grammarData as GrammarTopic[];
const LISTENING_TASKS = (gamesData as { comprensionAuditiva: ListeningTask[] }).comprensionAuditiva;

// ==========================================
// 1. VOCABULARIO (200 words: 100 P1 + 100 P2)
// ==========================================
export const VocabView: React.FC<{
  favoriteVocab: string[];
  onToggleFavorite: (id: string) => void;
  onJumpToVideo: (episodeId: 'p1' | 'p2', startSec: number) => void;
  initialEpisodeFilter?: 'all' | 'p1' | 'p2';
}> = ({ favoriteVocab, onToggleFavorite, onJumpToVideo, initialEpisodeFilter = 'all' }) => {
  const [search, setSearch] = useState('');
  const [epFilter, setEpFilter] = useState<'all' | 'p1' | 'p2'>(initialEpisodeFilter);
  const [levelFilter, setLevelFilter] = useState<'Todos' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('Todos');
  const [limit, setLimit] = useState(40);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_VOCAB.filter((v) => {
      if (epFilter !== 'all' && v.episode !== epFilter) return false;
      if (levelFilter !== 'Todos' && v.level !== levelFilter) return false;
      if (!q) return true;
      return (
        v.word.toLowerCase().includes(q) ||
        v.definition.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.hy.toLowerCase().includes(q)
      );
    });
  }, [search, epFilter, levelFilter]);

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
            <BookOpen className="w-5 h-5" />
            <span>Diccionario de los dos programas</span>
          </div>
          <h1 className="text-hero font-extrabold text-white">Vocabulario ({filtered.length} palabras)</h1>
          <TranslatableText
            es="200 palabras reales extraídas del Programa 1 y del Programa 2, clasificadas de A1 a C1. Pulsa cualquier palabra, definición o ejemplo para ver el armenio."
            hy="200 իրական բառ 1-ին և 2-րդ հաղորդումներից՝ դասակարգված A1-ից C1։ Սեղմիր ցանկացած բառ, սահմանում կամ օրինակ՝ հայերենը տեսնելու համար։"
            darkSurface
            className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="studio-card-light rounded-3xl p-5 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-[#0758D6] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(40);
            }}
            placeholder="Buscar palabra, definición o categoría..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8]/50 focus:border-[#0758D6] focus:outline-none text-option text-[#082A68] font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'Todos los programas (200)' },
                { id: 'p1', label: 'Programa 1 (100)' },
                { id: 'p2', label: 'Programa 2 (100)' }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setEpFilter(f.id)}
                className={`px-4 py-2 rounded-full font-bold text-sm cursor-pointer ${
                  epFilter === f.id
                    ? 'bg-[#0758D6] text-white'
                    : 'bg-[#DBF4FF] text-[#082A68] hover:bg-[#38BDF8]/40'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['Todos', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3.5 py-1.5 rounded-full font-extrabold text-sm cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-[#082A68] text-white'
                    : 'bg-slate-100 text-[#082A68] hover:bg-[#DBF4FF]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.slice(0, limit).map((v) => {
          const isFav = favoriteVocab.includes(v.id);
          return (
            <div key={v.id} className="studio-card-light rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#0758D6] text-white font-extrabold text-xs">
                      {v.level}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#DBF4FF] text-[#082A68] font-bold text-xs">
                      {v.episode === 'p1' ? 'Programa 1' : 'Programa 2'} · {v.timecode}
                    </span>
                    <span className="text-xs font-bold text-[#0758D6]">{v.category}</span>
                  </div>
                  <TranslatableText
                    es={v.word}
                    hy={v.hy}
                    className="text-section font-extrabold text-[#082A68]"
                  />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onJumpToVideo(v.episode, v.startSec)}
                    className="p-2.5 rounded-full bg-[#DBF4FF] hover:bg-[#38BDF8] text-[#082A68] cursor-pointer"
                    title="Ver momento exacto en el vídeo"
                    aria-label="Ver momento exacto en el vídeo"
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(v.id)}
                    className={`p-2.5 rounded-full cursor-pointer ${
                      isFav ? 'bg-amber-400 text-[#082A68]' : 'bg-slate-100 text-slate-500 hover:bg-amber-100'
                    }`}
                    title="Guardar en favoritos"
                    aria-label="Guardar en favoritos"
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <TranslatableText
                es={v.definition}
                hy={v.hyDefinition}
                className="text-body-lg font-medium text-[#082A68]"
              />

              <div className="p-3.5 rounded-2xl bg-[#DBF4FF]/45 border border-[#38BDF8]/40">
                <p className="text-xs font-bold text-[#0758D6] mb-1">Ejemplo en contexto:</p>
                <TranslatableText
                  es={v.example}
                  hy={v.hyExample}
                  className="text-base italic font-medium text-[#082A68]"
                />
              </div>

              {(v.synonyms.length > 0 || v.antonyms.length > 0) && (
                <div className="flex flex-wrap gap-3 pt-1 text-sm font-semibold text-[#082A68]/85">
                  {v.synonyms.length > 0 && (
                    <span>
                      <strong className="text-emerald-700">Sinónimos:</strong> {v.synonyms.join(', ')}
                    </span>
                  )}
                  {v.antonyms.length > 0 && (
                    <span>
                      <strong className="text-rose-700">Antónimos:</strong> {v.antonyms.join(', ')}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {limit < filtered.length && (
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setLimit((l) => l + 50)}
            className="px-7 py-3.5 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-btn cursor-pointer shadow-lg"
          >
            Mostrar más palabras ({filtered.length - limit} restantes)
          </button>
          <button
            type="button"
            onClick={() => setLimit(filtered.length)}
            className="px-7 py-3.5 rounded-full bg-white/15 text-white font-bold text-btn border border-white/30 cursor-pointer"
          >
            Mostrar todas ({filtered.length})
          </button>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. EXPRESIONES COLOQUIALES (16 + ejercicios)
// ==========================================
export const ExpressionsView: React.FC<{
  favoriteExpressions: string[];
  onToggleFavorite: (id: string) => void;
  onJumpToVideo: (episodeId: 'p1' | 'p2', startSec: number) => void;
  settings: AppSettings;
  onRecordPractice: (correct: boolean) => void;
}> = ({ favoriteExpressions, onToggleFavorite, onJumpToVideo, settings, onRecordPractice }) => {
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [shuffledOpts, setShuffledOpts] = useState<QuizOption[]>([]);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);

  const openQuiz = (expr: ExpressionItem) => {
    if (activeQuizId === expr.id) {
      setActiveQuizId(null);
      return;
    }
    setActiveQuizId(expr.id);
    setShuffledOpts(shuffleArray(expr.exercise.options));
    setSelectedOptId(null);
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
          <MessageCircle className="w-5 h-5" />
          <span>Español vivo y coloquial de España</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Expresiones reales ({ALL_EXPRESSIONS.length})</h1>
        <TranslatableText
          es="Aprende las frases coloquiales que dicen Christian Gálvez y los concursantes en Pasapalabra. Pulsa cualquier frase para descubrir su sentido en armenio."
          hy="Սովորիր այն խոսակցական արտահայտությունները, որոնք ասում են Քրիստիան Գալվեսը և մասնակիցները «Pasapalabra»-ում։ Սեղմիր ցանկացած արտահայտություն՝ հայերեն իմաստը տեսնելու համար։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {ALL_EXPRESSIONS.map((expr) => {
          const isFav = favoriteExpressions.includes(expr.id);
          const isQuizzing = activeQuizId === expr.id;
          const chosen = isQuizzing ? shuffledOpts.find((o) => o.id === selectedOptId) : null;
          const correctOpt = isQuizzing ? shuffledOpts.find((o) => o.isCorrect) : null;

          return (
            <div key={expr.id} className="studio-card-light rounded-3xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#DBF4FF] text-[#0758D6] font-extrabold text-xs mb-2">
                    {expr.episode === 'p1' ? 'Programa 1' : 'Programa 2'} · {expr.timecode}
                  </span>
                  <TranslatableText
                    es={expr.expression}
                    hy={expr.hy}
                    className="text-section font-extrabold text-[#082A68]"
                  />
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onJumpToVideo(expr.episode, expr.startSec)}
                    className="p-2.5 rounded-full bg-[#DBF4FF] hover:bg-[#38BDF8] text-[#082A68] cursor-pointer"
                    title="Escuchar en el vídeo"
                  >
                    <Play className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(expr.id)}
                    className={`p-2.5 rounded-full cursor-pointer ${
                      isFav ? 'bg-amber-400 text-[#082A68]' : 'bg-slate-100 text-slate-500'
                    }`}
                    title="Añadir a favoritos"
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <TranslatableText
                es={expr.explanation}
                hy={expr.hyExplanation}
                className="text-body-lg text-[#082A68]/90 font-medium"
              />

              <div className="space-y-2">
                {expr.examples.map((ex, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-[#DBF4FF]/45 border border-[#38BDF8]/40">
                    <TranslatableText es={ex.es} hy={ex.hy} className="text-base italic font-medium text-[#082A68]" />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openQuiz(expr)}
                className="px-5 py-3 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-base cursor-pointer"
              >
                {isQuizzing ? 'Ocultar ejercicio' : 'Practicar esta expresión'}
              </button>

              {isQuizzing && (
                <div className="pt-4 border-t border-[#0758D6]/15 space-y-3">
                  <TranslatableText
                    es={expr.exercise.prompt}
                    hy={expr.exercise.hyPrompt}
                    className="text-option font-extrabold text-[#082A68]"
                  />
                  <div className="space-y-2">
                    {shuffledOpts.map((opt) => (
                      <div
                        key={opt.id}
                        onClick={() => {
                          if (selectedOptId) return;
                          setSelectedOptId(opt.id);
                          playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                          onRecordPractice(opt.isCorrect);
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !selectedOptId) {
                            e.preventDefault();
                            setSelectedOptId(opt.id);
                            playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                            onRecordPractice(opt.isCorrect);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border-2 cursor-pointer font-bold ${
                          selectedOptId
                            ? opt.isCorrect
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : selectedOptId === opt.id
                              ? 'bg-rose-50 border-rose-500 text-rose-950'
                              : 'bg-slate-50 border-slate-200 opacity-70'
                            : 'bg-white border-slate-200 hover:border-[#0758D6] text-[#082A68]'
                        }`}
                      >
                        <TranslatableText es={opt.text} hy={opt.hy} className="text-base font-bold" />
                      </div>
                    ))}
                  </div>

                  {chosen && correctOpt && (
                    <RichFeedbackCard
                      isCorrect={chosen.isCorrect}
                      headlineEs={chosen.isCorrect ? POSITIVE_MESSAGES[0].es : ENCOURAGE_MESSAGES[0].es}
                      headlineHy={chosen.isCorrect ? POSITIVE_MESSAGES[0].hy : ENCOURAGE_MESSAGES[0].hy}
                      correctAnswerEs={correctOpt.text}
                      correctAnswerHy={correctOpt.hy}
                      wrongReasonEs={!chosen.isCorrect ? chosen.wrongReason : undefined}
                      wrongReasonHy={!chosen.isCorrect ? chosen.hyWrongReason : undefined}
                      explanationEs={expr.exercise.explanation}
                      explanationHy={expr.exercise.hyExplanation}
                      exampleEs={expr.exercise.example}
                      exampleHy={expr.exercise.hyExample}
                      onRetry={!chosen.isCorrect ? () => setSelectedOptId(null) : undefined}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 3. GRAMÁTICA (ALL 21 REQUIRED TOPICS)
// ==========================================
export const GrammarView: React.FC<{
  settings: AppSettings;
  onRecordPractice: (correct: boolean) => void;
}> = ({ settings, onRecordPractice }) => {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(ALL_GRAMMAR[0].id);
  const [exerciseIdx, setExerciseIdx] = useState<number>(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);

  const topic = ALL_GRAMMAR.find((t) => t.id === selectedTopicId) || ALL_GRAMMAR[0];
  const currentExercise = topic.exercises[exerciseIdx % topic.exercises.length];

  const shuffledOptions = useMemo(
    () => (currentExercise ? shuffleArray(currentExercise.options) : []),
    [topic.id, exerciseIdx]
  );

  const selectTopic = (id: string) => {
    setSelectedTopicId(id);
    setExerciseIdx(0);
    setSelectedOptId(null);
  };

  const chosen = shuffledOptions.find((o) => o.id === selectedOptId);
  const correctOpt = shuffledOptions.find((o) => o.isCorrect);

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
          <GraduationCap className="w-5 h-5" />
          <span>Gramática aplicada a Pasapalabra</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Gramática española ({ALL_GRAMMAR.length} temas)</h1>
        <TranslatableText
          es="Domina los 21 temas fundamentales con fórmulas claras, citas reales de los programas y ejercicios interactivos. Pulsa cualquier texto para ver la explicación en armenio."
          hy="Տիրապետիր 21 հիմնական թեմաներին՝ հստակ բանաձևերով, հաղորդումների իրական մեջբերումներով և ինտերակտիվ վարժություններով։ Սեղմիր ցանկացած տեքստ՝ հայերեն բացատրությունը տեսնելու համար։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Topic Selector List */}
        <div className="lg:col-span-4 studio-card-light rounded-3xl p-4 max-h-[78vh] overflow-y-auto space-y-1.5">
          {ALL_GRAMMAR.map((g, idx) => {
            const active = g.id === topic.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => selectTopic(g.id)}
                className={`w-full text-left px-4 py-3 rounded-2xl transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#0758D6] text-white shadow'
                    : 'bg-white hover:bg-[#DBF4FF] text-[#082A68]'
                }`}
              >
                <span className="font-bold text-base">
                  {idx + 1}. {g.title}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-extrabold shrink-0 ${
                    active ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-[#DBF4FF] text-[#0758D6]'
                  }`}
                >
                  {g.level}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Grammar Lesson + Practice */}
        <div className="lg:col-span-8 space-y-5">
          <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-4 py-1.5 rounded-full bg-[#0758D6] text-white font-extrabold text-sm">
                Nivel {topic.level}
              </span>
            </div>

            <TranslatableText
              es={topic.title}
              hy={topic.hyTitle}
              className="text-hero font-extrabold text-[#082A68]"
            />

            {/* Formula Box */}
            <div className="p-5 rounded-2xl bg-[#082A68] text-white border-2 border-[#38BDF8]">
              <div className="text-xs font-extrabold text-[#38BDF8] mb-1">FÓRMULA Y ESTRUCTURA</div>
              <div className="text-option font-extrabold">{topic.formula}</div>
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-[#0758D6] mb-1">Explicación en español:</h3>
              <TranslatableText
                es={topic.explanation}
                hy={topic.hyExplanation}
                className="text-body-lg font-medium text-[#082A68]"
              />
            </div>

            {/* Examples */}
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-[#0758D6]">Ejemplos reales y didácticos:</h3>
              {topic.examples.map((ex, i) => (
                <div key={i} className="p-4 rounded-2xl bg-[#DBF4FF]/55 border border-[#38BDF8]/50">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-extrabold ${
                        ex.source === 'Ejemplo didáctico'
                          ? 'bg-amber-200 text-[#082A68]'
                          : 'bg-[#0758D6] text-white'
                      }`}
                    >
                      {ex.source}
                      {ex.timecode ? ` · ${ex.timecode}` : ''}
                    </span>
                  </div>
                  <TranslatableText es={ex.es} hy={ex.hy} className="text-option font-bold text-[#082A68]" />
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Exercise Box */}
          {currentExercise && (
            <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-section font-extrabold text-[#082A68]">
                  Ejercicio interactivo ({(exerciseIdx % topic.exercises.length) + 1}/{topic.exercises.length})
                </h3>
                {topic.exercises.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseIdx((i) => (i + 1) % topic.exercises.length);
                      setSelectedOptId(null);
                    }}
                    className="px-4 py-2 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm cursor-pointer"
                  >
                    Otro ejercicio
                  </button>
                )}
              </div>

              <TranslatableText
                es={currentExercise.prompt}
                hy={currentExercise.hyPrompt}
                className="text-question font-extrabold text-[#082A68]"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {shuffledOptions.map((opt, idx) => (
                  <div
                    key={opt.id}
                    onClick={() => {
                      if (selectedOptId) return;
                      setSelectedOptId(opt.id);
                      playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                      onRecordPractice(opt.isCorrect);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !selectedOptId) {
                        e.preventDefault();
                        setSelectedOptId(opt.id);
                        playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                        onRecordPractice(opt.isCorrect);
                      }
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
                      selectedOptId
                        ? opt.isCorrect
                          ? 'bg-emerald-50 border-emerald-500'
                          : selectedOptId === opt.id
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
                  headlineEs={chosen.isCorrect ? POSITIVE_MESSAGES[exerciseIdx % POSITIVE_MESSAGES.length].es : ENCOURAGE_MESSAGES[exerciseIdx % ENCOURAGE_MESSAGES.length].es}
                  headlineHy={chosen.isCorrect ? POSITIVE_MESSAGES[exerciseIdx % POSITIVE_MESSAGES.length].hy : ENCOURAGE_MESSAGES[exerciseIdx % ENCOURAGE_MESSAGES.length].hy}
                  correctAnswerEs={correctOpt.text}
                  correctAnswerHy={correctOpt.hy}
                  wrongReasonEs={!chosen.isCorrect ? chosen.wrongReason : undefined}
                  wrongReasonHy={!chosen.isCorrect ? chosen.hyWrongReason : undefined}
                  explanationEs={currentExercise.explanation}
                  explanationHy={currentExercise.hyExplanation}
                  exampleEs={currentExercise.example}
                  exampleHy={currentExercise.hyExample}
                  onRetry={!chosen.isCorrect ? () => setSelectedOptId(null) : undefined}
                  onNext={
                    topic.exercises.length > 1
                      ? () => {
                          setExerciseIdx((i) => (i + 1) % topic.exercises.length);
                          setSelectedOptId(null);
                        }
                      : undefined
                  }
                  nextLabel="Siguiente ejercicio del tema"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 4. COMPRENSIÓN AUDITIVA (7 formatos)
// ==========================================
export const ListeningView: React.FC<{
  settings: AppSettings;
  onRecordPractice: (correct: boolean) => void;
}> = ({ settings, onRecordPractice }) => {
  const [taskIdx, setTaskIdx] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [submittedText, setSubmittedText] = useState<{ correct: boolean; userAns: string } | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState(false);

  const task = LISTENING_TASKS[taskIdx];
  const shuffledOpts = useMemo(
    () => (task.options ? shuffleArray(task.options) : []),
    [task.id]
  );

  const selectTask = (idx: number) => {
    setTaskIdx(idx);
    setTextInput('');
    setSelectedOptId(null);
    setSubmittedText(null);
    setRevealedAnswer(false);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || !task.correctText) return;
    const ok = isAnswerMatch(textInput, task.correctText, task.acceptedTexts);
    playStudioSound(ok ? 'correct' : 'wrong', settings.soundEnabled);
    onRecordPractice(ok);
    setSubmittedText({ correct: ok, userAns: textInput.trim() });
    setRevealedAnswer(true);
  };

  const chosenOpt = shuffledOpts.find((o) => o.id === selectedOptId);
  const correctOpt = shuffledOpts.find((o) => o.isCorrect);

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
          <Headphones className="w-5 h-5" />
          <span>Entrenamiento real con audio original de televisión</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Comprensión auditiva</h1>
        <TranslatableText
          es="Escucha fragmentos reales de ambos programas todas las veces que necesites. La respuesta permanece oculta hasta que respondas o pulses «Ver respuesta»."
          hy="Լսիր երկու հաղորդումների իրական հատվածները որքան անհրաժեշտ է։ Պատասխանը մնում է թաքնված մինչև պատասխանելը կամ «Ver respuesta» սեղմելը։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] mt-2 max-w-3xl"
        />
      </div>

      {/* Format Tabs */}
      <div className="flex flex-wrap gap-2">
        {LISTENING_TASKS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTask(i)}
            className={`px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer transition-colors ${
              i === taskIdx
                ? 'bg-[#38BDF8] text-[#082A68] shadow'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {i + 1}. {t.type}
          </button>
        ))}
      </div>

      <div className="studio-card-light rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TranslatableText
            es={task.type}
            hy={task.hyType}
            className="text-xl font-extrabold text-[#0758D6]"
          />
          <span className="px-3.5 py-1 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm">
            {task.episode === 'p1' ? 'Programa 1' : 'Programa 2'} · {task.timecode}
          </span>
        </div>

        <ClipPlayerBox
          youtubeId={task.youtubeId}
          startSec={task.startSec}
          endSec={task.endSec}
          timecode={task.timecode}
          label="Escucha este fragmento (puedes repetirlo sin límite)"
        />

        <TranslatableText
          es={task.prompt}
          hy={task.hyPrompt}
          className="text-question font-extrabold text-[#082A68]"
        />

        {task.sentenceWithBlank && (
          <div className="p-4 rounded-2xl bg-[#DBF4FF] text-[#082A68] text-option font-extrabold border-2 border-[#38BDF8]">
            {task.sentenceWithBlank}
          </div>
        )}

        {/* Options OR Text Input */}
        {shuffledOpts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {shuffledOpts.map((opt, idx) => (
              <div
                key={opt.id}
                onClick={() => {
                  if (selectedOptId) return;
                  setSelectedOptId(opt.id);
                  setRevealedAnswer(true);
                  playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                  onRecordPractice(opt.isCorrect);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !selectedOptId) {
                    e.preventDefault();
                    setSelectedOptId(opt.id);
                    setRevealedAnswer(true);
                    playStudioSound(opt.isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
                    onRecordPractice(opt.isCorrect);
                  }
                }}
                className={`p-4 rounded-2xl border-2 cursor-pointer flex items-start gap-3 ${
                  selectedOptId
                    ? opt.isCorrect
                      ? 'bg-emerald-50 border-emerald-500'
                      : selectedOptId === opt.id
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
        ) : (
          !submittedText && (
            <form onSubmit={handleTextSubmit} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Escribe lo que has escuchado..."
                className="flex-1 px-5 py-4 rounded-2xl bg-[#DBF4FF]/60 border-2 border-[#38BDF8] text-option font-extrabold text-[#082A68]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#0758D6] text-white font-extrabold text-btn cursor-pointer"
              >
                <Send className="w-5 h-5" />
                <span>Comprobar</span>
              </button>
            </form>
          )
        )}

        {/* Explicit "Ver respuesta" button when unanswered */}
        {!revealedAnswer && (
          <button
            type="button"
            onClick={() => setRevealedAnswer(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-slate-100 hover:bg-[#DBF4FF] text-[#082A68] font-bold text-base cursor-pointer"
          >
            <Eye className="w-5 h-5" />
            <span>Ver respuesta</span>
          </button>
        )}

        {/* Revealed feedback or answer */}
        {chosenOpt && correctOpt && (
          <RichFeedbackCard
            isCorrect={chosenOpt.isCorrect}
            headlineEs={chosenOpt.isCorrect ? POSITIVE_MESSAGES[taskIdx % POSITIVE_MESSAGES.length].es : ENCOURAGE_MESSAGES[taskIdx % ENCOURAGE_MESSAGES.length].es}
            headlineHy={chosenOpt.isCorrect ? POSITIVE_MESSAGES[taskIdx % POSITIVE_MESSAGES.length].hy : ENCOURAGE_MESSAGES[taskIdx % ENCOURAGE_MESSAGES.length].hy}
            correctAnswerEs={correctOpt.text}
            correctAnswerHy={correctOpt.hy}
            wrongReasonEs={!chosenOpt.isCorrect ? chosenOpt.wrongReason : undefined}
            wrongReasonHy={!chosenOpt.isCorrect ? chosenOpt.hyWrongReason : undefined}
            explanationEs={task.explanation}
            explanationHy={task.hyExplanation}
            exampleEs={`Transcripción real: «${task.transcriptSnippet}»`}
            exampleHy={task.hyTranscriptSnippet}
            onRetry={!chosenOpt.isCorrect ? () => { setSelectedOptId(null); setRevealedAnswer(false); } : undefined}
            onNext={() => selectTask((taskIdx + 1) % LISTENING_TASKS.length)}
            nextLabel="Siguiente ejercicio auditivo"
          />
        )}

        {submittedText && task.correctText && (
          <RichFeedbackCard
            isCorrect={submittedText.correct}
            headlineEs={submittedText.correct ? POSITIVE_MESSAGES[0].es : ENCOURAGE_MESSAGES[0].es}
            headlineHy={submittedText.correct ? POSITIVE_MESSAGES[0].hy : ENCOURAGE_MESSAGES[0].hy}
            correctAnswerEs={task.correctText}
            correctAnswerHy={task.hyTranscriptSnippet}
            wrongReasonEs={!submittedText.correct ? `Escribiste «${submittedText.userAns}», pero la respuesta exacta es «${task.correctText}».` : undefined}
            explanationEs={task.explanation}
            explanationHy={task.hyExplanation}
            exampleEs={`Transcripción real: «${task.transcriptSnippet}»`}
            exampleHy={task.hyTranscriptSnippet}
            onRetry={!submittedText.correct ? () => { setSubmittedText(null); setTextInput(''); setRevealedAnswer(false); } : undefined}
            onNext={() => selectTask((taskIdx + 1) % LISTENING_TASKS.length)}
            nextLabel="Siguiente ejercicio auditivo"
          />
        )}

        {revealedAnswer && !chosenOpt && !submittedText && (
          <div className="p-5 rounded-2xl bg-[#DBF4FF] border-2 border-[#0758D6] space-y-2">
            <p className="text-sm font-extrabold text-[#0758D6]">Respuesta correcta revelada:</p>
            <p className="text-option font-extrabold text-[#082A68]">
              {task.correctText || correctOpt?.text}
            </p>
            <TranslatableText es={task.transcriptSnippet} hy={task.hyTranscriptSnippet} className="text-body-lg italic text-[#082A68]" />
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 5. TARJETAS DE MEMORIA (3D FLIP FLASHCARDS)
// ==========================================
export const FlashcardsView: React.FC<{
  learnedWords: string[];
  practiceWords: string[];
  favoriteVocab: string[];
  onMarkLearned: (id: string) => void;
  onMarkPractice: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  settings: AppSettings;
}> = ({
  learnedWords,
  practiceWords,
  favoriteVocab,
  onMarkLearned,
  onMarkPractice,
  onToggleFavorite,
  settings
}) => {
  const [filter, setFilter] = useState<'all' | 'p1' | 'p2' | 'practice' | 'favorites'>('all');
  const [deck, setDeck] = useState<VocabItem[]>(() => shuffleArray(ALL_VOCAB));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const rebuildDeck = (nextFilter: typeof filter) => {
    setFilter(nextFilter);
    let pool = ALL_VOCAB;
    if (nextFilter === 'p1') pool = ALL_VOCAB.filter((v) => v.episode === 'p1');
    else if (nextFilter === 'p2') pool = ALL_VOCAB.filter((v) => v.episode === 'p2');
    else if (nextFilter === 'practice') pool = ALL_VOCAB.filter((v) => practiceWords.includes(v.id));
    else if (nextFilter === 'favorites') pool = ALL_VOCAB.filter((v) => favoriteVocab.includes(v.id));

    setDeck(shuffleArray(pool.length > 0 ? pool : ALL_VOCAB));
    setIdx(0);
    setFlipped(false);
  };

  const current = deck[idx % deck.length];
  const isFav = current ? favoriteVocab.includes(current.id) : false;
  const isLearned = current ? learnedWords.includes(current.id) : false;

  const goNext = () => {
    setFlipped(false);
    setIdx((i) => (i + 1) % deck.length);
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
            <Layers className="w-5 h-5" />
            <span>Tarjetas de memoria interactivas</span>
          </div>
          <h1 className="text-hero font-extrabold text-white">Tarjetas de vocabulario</h1>
          <TranslatableText
            es="Pulsa la tarjeta grande para girarla y comprobar la traducción al armenio, el ejemplo y los sinónimos."
            hy="Սեղմիր մեծ քարտը՝ այն շրջելու և հայերեն թարգմանությունը, օրինակն ու հոմանիշները տեսնելու համար։"
            darkSurface
            className="text-body-lg text-[#DBF4FF] mt-2 max-w-2xl"
          />
        </div>
        <div className="flex gap-3 font-extrabold text-base">
          <span className="px-4 py-2 rounded-2xl bg-emerald-500 text-white">
            Aprendidas: {learnedWords.length}
          </span>
          <span className="px-4 py-2 rounded-2xl bg-amber-400 text-[#082A68]">
            Por repasar: {practiceWords.length}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'Todas (200)' },
            { id: 'p1', label: 'Programa 1' },
            { id: 'p2', label: 'Programa 2' },
            { id: 'practice', label: `Necesito practicar (${practiceWords.length})` },
            { id: 'favorites', label: `Favoritas (${favoriteVocab.length})` }
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => rebuildDeck(f.id)}
            className={`px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer ${
              filter === f.id
                ? 'bg-[#38BDF8] text-[#082A68] shadow'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {current && (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* 3D Flip Card */}
          <div
            className="perspective-1000 cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
          >
            <div
              className={`relative min-h-[340px] w-full transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT — SPANISH */}
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-white to-[#DBF4FF] border-4 border-[#38BDF8] shadow-2xl p-8 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-3.5 py-1 rounded-full bg-[#0758D6] text-white font-extrabold text-sm">
                    Nivel {current.level}
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-[#082A68]/10 text-[#082A68] font-bold text-sm">
                    Tarjeta {(idx % deck.length) + 1} / {deck.length}
                  </span>
                  {isLearned && (
                    <span className="px-3 py-1 rounded-full bg-emerald-500 text-white font-bold text-xs">
                      Aprendida
                    </span>
                  )}
                </div>
                <div className="text-hero font-extrabold text-[#082A68] mb-3">{current.word}</div>
                <p className="text-body-lg text-[#082A68]/85 max-w-xl font-medium">{current.definition}</p>
                <span className="mt-6 text-sm font-extrabold text-[#0758D6]">
                  Pulsa la tarjeta para girar y ver la traducción al armenio
                </span>
              </div>

              {/* BACK — ARMENIAN + EXAMPLE */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-[#082A68] to-[#0758D6] border-4 border-[#38BDF8] shadow-2xl p-8 flex flex-col items-center justify-center text-center text-white">
                <div className="text-sm font-bold text-[#38BDF8] mb-2">Traducción al armenio (Հայերեն)</div>
                <div className="font-armenian text-3xl sm:text-4xl font-extrabold text-white mb-4">
                  {current.hy}
                </div>
                <div className="p-4 rounded-2xl bg-white/10 border border-white/20 max-w-xl space-y-1.5">
                  <p className="text-body-lg italic text-white">{current.example}</p>
                  <p className="font-armenian text-base text-[#DBF4FF]">{current.hyExample}</p>
                </div>
                {current.synonyms.length > 0 && (
                  <p className="mt-4 text-sm text-[#38BDF8] font-bold">
                    Sinónimos: {current.synonyms.join(', ')}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* All 5 Required Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                playStudioSound('correct', settings.soundEnabled);
                onMarkLearned(current.id);
                goNext();
              }}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-btn cursor-pointer shadow-lg"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Lo sé</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playStudioSound('pass', settings.soundEnabled);
                onMarkPractice(current.id);
                goNext();
              }}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-[#082A68] font-extrabold text-btn cursor-pointer shadow-lg"
            >
              <RefreshCw className="w-5 h-5" />
              <span>Necesito practicar</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(current.id)}
              className={`inline-flex items-center gap-2 px-5 py-4 rounded-full font-extrabold text-btn cursor-pointer ${
                isFav
                  ? 'bg-amber-300 text-[#082A68]'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/30'
              }`}
            >
              <Star className={`w-5 h-5 ${isFav ? 'fill-current' : ''}`} />
              <span>Añadir a favoritos</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[#38BDF8] hover:bg-white text-[#082A68] font-extrabold text-btn cursor-pointer shadow-lg"
            >
              <span>Siguiente tarjeta</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                rebuildDeck(filter);
              }}
              className="inline-flex items-center gap-2 px-5 py-4 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-btn border border-white/30 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Repetir</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
