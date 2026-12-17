import React, { useMemo, useState } from 'react';
import {
  Play,
  Tv,
  Gamepad2,
  BookOpen,
  GraduationCap,
  Headphones,
  Star,
  Trophy,
  Award,
  BarChart3,
  Settings,
  PlusCircle,
  Trash2,
  Clock,
  Sparkles,
  CheckCircle2,
  Lock,
  Volume2,
  VolumeX,
  FileText,
  Languages,
  Layers
} from 'lucide-react';
import {
  AppProgress,
  AppSettings,
  EpisodeMeta,
  NavSection,
  SubtitleLine
} from './types';
import { ACHIEVEMENTS, formatTime } from './utils';
import { TranslatableText } from './ArmenianUI';
import { ALL_EXPRESSIONS, ALL_VOCAB } from './LearningViews';

// ==========================================
// 1. INICIO (TV STUDIO HOME)
// ==========================================
export const InicioView: React.FC<{
  progress: AppProgress;
  onNavigate: (section: NavSection) => void;
  onOpenEpisode: (epId: string, sec?: number) => void;
}> = ({ progress, onNavigate, onOpenEpisode }) => {
  const letters = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');

  return (
    <div className="space-y-6">
      {/* Studio Hero Showcase */}
      <div className="studio-panel rounded-3xl p-6 sm:p-10 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-[#DBF4FF] font-bold text-sm">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Estudio interactivo de español con traducción al armenio al pulsar</span>
            </div>

            <h1 className="text-hero font-display font-black text-white tracking-tight">
              PASAPALABRA
              <span className="block text-[#38BDF8] text-section font-extrabold mt-1">
                Aprende, juega y mejora tu español
              </span>
            </h1>

            <TranslatableText
              es="Disfruta de dos programas completos con subtítulos sincronizados, traducción al armenio en cada frase y palabra, 10 roscos de 27 letras, 20 juegos, 200 palabras de vocabulario y 21 temas de gramática."
              hy="Վայելիր երկու ամբողջական հաղորդում՝ սինխրոնիզացված ենթագրերով, յուրաքանչյուր նախադասության և բառի հայերեն թարգմանությամբ, 27-տառանոց 10 Ռոսկոյով, 20 խաղով, 200 բառապաշարի բառով և քերականության 21 թեմայով։"
              darkSurface
              className="text-body-lg text-[#DBF4FF]"
            />

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('rosco')}
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-gradient-to-r from-[#38BDF8] to-white text-[#082A68] font-extrabold text-btn shadow-xl hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Jugar a El Gran Rosco</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('juegos')}
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white border-2 border-[#38BDF8] font-extrabold text-btn transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>Explorar 20 juegos</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenEpisode('p1')}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-btn cursor-pointer"
              >
                <Tv className="w-5 h-5" />
                <span>Ver programas</span>
              </button>
            </div>
          </div>

          {/* Decorative Interactive Rosco Emblem */}
          <div className="lg:col-span-5 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('rosco')}
              className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center group cursor-pointer"
              aria-label="Abrir El Gran Rosco"
            >
              <div className="absolute inset-4 rounded-full bg-[#061E4D]/60 border-2 border-[#38BDF8]/40 shadow-2xl group-hover:scale-105 transition-transform" />
              {letters.map((ch, idx) => {
                const angle = (idx / letters.length) * Math.PI * 2 - Math.PI / 2;
                const x = 50 + 44 * Math.cos(angle);
                const y = 50 + 44 * Math.sin(angle);
                const color =
                  idx < 7
                    ? 'bg-emerald-500 text-white'
                    : idx === 7
                    ? 'bg-[#082A68] text-white ring-2 ring-[#38BDF8] scale-125'
                    : idx === 11
                    ? 'bg-amber-400 text-[#082A68]'
                    : 'bg-[#38BDF8] text-[#082A68]';
                return (
                  <span
                    key={ch}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full font-display font-black text-xs flex items-center justify-center shadow ${color}`}
                  >
                    {ch}
                  </span>
                );
              })}
              <div className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-b from-[#0758D6] to-[#082A68] border-4 border-[#38BDF8] flex flex-col items-center justify-center text-center p-3 shadow-2xl">
                <span className="font-display font-black text-2xl sm:text-3xl text-white">EL ROSCO</span>
                <span className="text-xs sm:text-sm font-bold text-[#38BDF8] mt-1">27 letras · A–Z</span>
                <span className="mt-2 px-3 py-1 rounded-full bg-white text-[#082A68] font-extrabold text-xs">
                  Pulsa para jugar
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Live Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="studio-card-light rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0758D6] text-white flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#082A68]">{progress.totalPoints}</div>
            <div className="text-sm font-bold text-[#0758D6]">Puntos totales</div>
          </div>
        </div>
        <div className="studio-card-light rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#082A68]">{progress.totalCorrect}</div>
            <div className="text-sm font-bold text-emerald-700">Respuestas correctas</div>
          </div>
        </div>
        <div className="studio-card-light rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-400 text-[#082A68] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#082A68]">{progress.learnedWords.length} / 200</div>
            <div className="text-sm font-bold text-amber-800">Palabras aprendidas</div>
          </div>
        </div>
        <div className="studio-card-light rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#082A68] text-[#38BDF8] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#082A68]">
              {progress.unlockedAchievements.length} / {ACHIEVEMENTS.length}
            </div>
            <div className="text-sm font-bold text-[#0758D6]">Logros conseguidos</div>
          </div>
        </div>
      </div>

      {/* Two Featured Programs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="studio-card-light rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#0758D6] text-white font-extrabold text-sm">
              Programa 1 · 954 subtítulos
            </span>
            <span className="font-extrabold text-[#0758D6] text-base">Bote: 276.000 €</span>
          </div>
          <h2 className="text-section font-extrabold text-[#082A68]">Rafa contra Fanny (01/05/2017)</h2>
          <TranslatableText
            es="Incluye La silla azul (letras C y G), Letra a letra, La pista musical, Palabras cruzadas, ¿Dónde están? y El Rosco completo."
            hy="Ներառում է «Կապույտ աթոռ» (C և G տառեր), «Տառ առ տառ», «Երաժշտական հուշում», «Խաչբառեր», «Որտե՞ղ են նրանք» և ամբողջական Ռոսկոն։"
            className="text-body-lg text-[#082A68]/80"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onOpenEpisode('p1', 0)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0758D6] text-white font-bold text-base cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Ver Programa 1</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('programa1')}
              className="px-5 py-3 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-base cursor-pointer"
            >
              Abrir ficha del programa
            </button>
          </div>
        </div>

        <div className="studio-card-light rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#082A68] text-white font-extrabold text-sm">
              Programa 2 · 1.166 subtítulos
            </span>
            <span className="font-extrabold text-[#0758D6] text-base">Bote: 1.194.000 €</span>
          </div>
          <h2 className="text-section font-extrabold text-[#082A68]">Fran contra Javier (Programa 110)</h2>
          <TranslatableText
            es="Incluye La silla azul (letras D y N), Una de cuatro, La pista musical, Sopa de letras, ¿Dónde están? y un Rosco épico."
            hy="Ներառում է «Կապույտ աթոռ» (D և N տառեր), «Չորսից մեկը», «Երաժշտական հուշում», «Տառերի ապուր», «Որտե՞ղ են նրանք» և տպավորիչ Ռոսկո։"
            className="text-body-lg text-[#082A68]/80"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onOpenEpisode('p2', 0)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0758D6] text-white font-bold text-base cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Ver Programa 2</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('programa2')}
              className="px-5 py-3 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-base cursor-pointer"
            >
              Abrir ficha del programa
            </button>
          </div>
        </div>
      </div>

      {/* Quick Study Sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { sec: 'vocabulario' as NavSection, icon: BookOpen, title: 'Vocabulario', sub: '200 palabras A1–C1' },
          { sec: 'gramatica' as NavSection, icon: GraduationCap, title: 'Gramática', sub: '21 temas con ejercicios' },
          { sec: 'comprension' as NavSection, icon: Headphones, title: 'Comprensión auditiva', sub: '7 formatos con vídeo real' },
          { sec: 'tarjetas' as NavSection, icon: Layers, title: 'Tarjetas de memoria', sub: 'Repaso giratorio ES ↔ HY' }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.sec}
              type="button"
              onClick={() => onNavigate(item.sec)}
              className="studio-panel rounded-3xl p-5 text-left hover:border-[#38BDF8] hover:bg-white/15 transition-all cursor-pointer flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#38BDF8] text-[#082A68] flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div className="font-extrabold text-lg text-white">{item.title}</div>
                <div className="text-sm text-[#DBF4FF]">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 2. PROGRAMA 1 / PROGRAMA 2 HUB
// ==========================================
export const ProgramaHubView: React.FC<{
  episode: EpisodeMeta;
  lineCount: number;
  lastWatchedSec: number;
  onWatchVideo: (sec?: number) => void;
  onOpenTranscript: () => void;
  onOpenRosco: (roscoId: string) => void;
  onOpenSillaAzul: () => void;
  onOpenVocab: () => void;
}> = ({
  episode,
  lineCount,
  lastWatchedSec,
  onWatchVideo,
  onOpenTranscript,
  onOpenRosco,
  onOpenSillaAzul,
  onOpenVocab
}) => {
  const isP1 = episode.id === 'p1';

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-9 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-4 py-1.5 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-sm">
            {episode.dateLabel}
          </span>
          <span className="px-4 py-1.5 rounded-full bg-amber-400 text-[#082A68] font-extrabold text-sm">
            Bote: {episode.jackpot}
          </span>
          <span className="px-4 py-1.5 rounded-full bg-white/15 text-white font-bold text-sm">
            {lineCount} subtítulos completos
          </span>
        </div>

        <h1 className="text-hero font-extrabold text-white">{episode.title}</h1>
        <TranslatableText
          es={episode.esDescription}
          hy={episode.hyDescription}
          darkSurface
          className="text-body-lg text-[#DBF4FF] max-w-3xl"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
            <div className="text-xs font-extrabold text-[#38BDF8] mb-1">CONCURSANTES</div>
            <div className="text-option font-bold text-white">{episode.contestants}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
            <div className="text-xs font-extrabold text-[#38BDF8] mb-1">INVITADOS EN PLATÓ</div>
            <div className="text-option font-bold text-white">{episode.guests}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-3">
          <button
            type="button"
            onClick={() => onWatchVideo(0)}
            className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#38BDF8] hover:bg-white text-[#082A68] font-extrabold text-btn cursor-pointer shadow-xl"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Ver vídeo desde el principio</span>
          </button>
          {lastWatchedSec > 3 && (
            <button
              type="button"
              onClick={() => onWatchVideo(lastWatchedSec)}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-amber-400 hover:bg-amber-300 text-[#082A68] font-extrabold text-btn cursor-pointer shadow"
            >
              <Clock className="w-5 h-5" />
              <span>Continuar ({formatTime(lastWatchedSec)})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenTranscript}
            className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-btn cursor-pointer"
          >
            <FileText className="w-5 h-5" />
            <span>Leer transcripción completa</span>
          </button>
        </div>
      </div>

      {/* Direct Program Activities */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="studio-card-light rounded-3xl p-6 space-y-3">
          <h2 className="text-xl font-extrabold text-[#082A68]">El Rosco de este programa</h2>
          <p className="text-body-lg text-[#082A68]/80">
            Juega a los roscos originales basados en las definiciones reales de este episodio.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenRosco(isP1 ? 'rosco-p1-rafa' : 'rosco-p2-fran')}
              className="px-5 py-3 rounded-full bg-[#0758D6] text-white font-bold text-sm cursor-pointer"
            >
              {isP1 ? 'Rosco de Rafa' : 'Rosco de Fran'}
            </button>
            <button
              type="button"
              onClick={() => onOpenRosco(isP1 ? 'rosco-p1-fanny' : 'rosco-p2-javier')}
              className="px-5 py-3 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm cursor-pointer"
            >
              {isP1 ? 'Rosco de Fanny' : 'Rosco de Javier'}
            </button>
          </div>
        </div>

        <div className="studio-card-light rounded-3xl p-6 space-y-3">
          <h2 className="text-xl font-extrabold text-[#082A68]">La silla azul</h2>
          <p className="text-body-lg text-[#082A68]/80">
            {isP1
              ? 'Practica las letras C y G del enfrentamiento entre Paco y Fanny.'
              : 'Practica las letras N y D del duelo entre Javier y Lali.'}
          </p>
          <button
            type="button"
            onClick={onOpenSillaAzul}
            className="mt-2 px-6 py-3 rounded-full bg-[#0758D6] text-white font-bold text-base cursor-pointer"
          >
            Jugar a La silla azul
          </button>
        </div>

        <div className="studio-card-light rounded-3xl p-6 space-y-3">
          <h2 className="text-xl font-extrabold text-[#082A68]">100 palabras clave</h2>
          <p className="text-body-lg text-[#082A68]/80">
            Estudia el vocabulario real extraído de este programa con ejemplos y minuto exacto.
          </p>
          <button
            type="button"
            onClick={onOpenVocab}
            className="mt-2 px-6 py-3 rounded-full bg-[#0758D6] text-white font-bold text-base cursor-pointer"
          >
            Ver vocabulario del programa
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. FAVORITOS
// ==========================================
export const FavoritosView: React.FC<{
  progress: AppProgress;
  allSubtitles: SubtitleLine[];
  onToggleFavoriteSubtitle: (id: string) => void;
  onToggleFavoriteVocab: (id: string) => void;
  onToggleFavoriteExpression: (id: string) => void;
  onJumpToVideo: (episodeId: string, sec: number) => void;
}> = ({
  progress,
  allSubtitles,
  onToggleFavoriteSubtitle,
  onToggleFavoriteVocab,
  onToggleFavoriteExpression,
  onJumpToVideo
}) => {
  const [tab, setTab] = useState<'subtitulos' | 'vocabulario' | 'expresiones'>('vocabulario');

  const favSubs = useMemo(
    () => allSubtitles.filter((s) => progress.favoriteSubtitles.includes(s.id)),
    [allSubtitles, progress.favoriteSubtitles]
  );
  const favVocab = useMemo(
    () => ALL_VOCAB.filter((v) => progress.favoriteVocab.includes(v.id)),
    [progress.favoriteVocab]
  );
  const favExpr = useMemo(
    () => ALL_EXPRESSIONS.filter((e) => progress.favoriteExpressions.includes(e.id)),
    [progress.favoriteExpressions]
  );

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-base mb-1">
          <Star className="w-5 h-5 fill-current" />
          <span>Tu cuaderno personal de estudio</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Favoritos</h1>
        <TranslatableText
          es="Aquí se guardan todas las palabras, expresiones y frases de los vídeos que hayas marcado con estrella."
          hy="Այստեղ պահպանվում են բոլոր այն բառերը, արտահայտությունները և տեսանյութի նախադասությունները, որոնք նշել ես աստղիկով։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] mt-2"
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setTab('vocabulario')}
          className={`px-5 py-3 rounded-full font-bold text-base cursor-pointer ${
            tab === 'vocabulario' ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-white/15 text-white'
          }`}
        >
          Vocabulario ({favVocab.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('subtitulos')}
          className={`px-5 py-3 rounded-full font-bold text-base cursor-pointer ${
            tab === 'subtitulos' ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-white/15 text-white'
          }`}
        >
          Subtítulos ({favSubs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('expresiones')}
          className={`px-5 py-3 rounded-full font-bold text-base cursor-pointer ${
            tab === 'expresiones' ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-white/15 text-white'
          }`}
        >
          Expresiones ({favExpr.length})
        </button>
      </div>

      <div className="space-y-3">
        {tab === 'vocabulario' &&
          (favVocab.length === 0 ? (
            <div className="studio-card-light rounded-3xl p-8 text-center text-body-lg text-[#082A68]/75">
              Todavía no tienes palabras favoritas. Pulsa la estrella en Vocabulario o Tarjetas para añadirlas.
            </div>
          ) : (
            favVocab.map((v) => (
              <div key={v.id} className="studio-card-light rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1">
                  <TranslatableText es={v.word} hy={v.hy} className="text-xl font-extrabold text-[#082A68]" />
                  <TranslatableText es={v.definition} hy={v.hyDefinition} className="text-base text-[#082A68]/80 mt-1" />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToVideo(v.episode, v.startSec)}
                    className="px-4 py-2 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm cursor-pointer"
                  >
                    Ver en vídeo
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteVocab(v.id)}
                    className="px-4 py-2 rounded-full bg-rose-100 text-rose-700 font-bold text-sm cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))
          ))}

        {tab === 'subtitulos' &&
          (favSubs.length === 0 ? (
            <div className="studio-card-light rounded-3xl p-8 text-center text-body-lg text-[#082A68]/75">
              Aún no has guardado frases de subtítulos. Pulsa la estrella junto a cualquier línea de la transcripción.
            </div>
          ) : (
            favSubs.map((s) => {
              const epId = s.id.startsWith('p2-') ? 'p2' : 'p1';
              return (
                <div key={s.id} className="studio-card-light rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex-1">
                    <span className="text-xs font-extrabold text-[#0758D6]">
                      {epId === 'p1' ? 'Programa 1' : 'Programa 2'} · {s.timecode} · {s.segment}
                    </span>
                    <TranslatableText es={s.es} hy={s.hy} className="text-option font-bold text-[#082A68] mt-1" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToVideo(epId, s.startSec)}
                      className="px-4 py-2 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm cursor-pointer"
                    >
                      Ir al vídeo
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteSubtitle(s.id)}
                      className="px-4 py-2 rounded-full bg-rose-100 text-rose-700 font-bold text-sm cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              );
            })
          ))}

        {tab === 'expresiones' &&
          (favExpr.length === 0 ? (
            <div className="studio-card-light rounded-3xl p-8 text-center text-body-lg text-[#082A68]/75">
              Todavía no tienes expresiones favoritas. Explora la sección Expresiones y marca tus preferidas.
            </div>
          ) : (
            favExpr.map((e) => (
              <div key={e.id} className="studio-card-light rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1">
                  <TranslatableText es={e.expression} hy={e.hy} className="text-xl font-extrabold text-[#082A68]" />
                  <TranslatableText es={e.explanation} hy={e.hyExplanation} className="text-base text-[#082A68]/80 mt-1" />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToVideo(e.episode, e.startSec)}
                    className="px-4 py-2 rounded-full bg-[#DBF4FF] text-[#082A68] font-bold text-sm cursor-pointer"
                  >
                    Escuchar
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteExpression(e.id)}
                    className="px-4 py-2 rounded-full bg-rose-100 text-rose-700 font-bold text-sm cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))
          ))}
      </div>
    </div>
  );
};

// ==========================================
// 4. CLASIFICACIÓN LOCAL
// ==========================================
export const ClasificacionView: React.FC<{ progress: AppProgress }> = ({ progress }) => {
  const [gameFilter, setGameFilter] = useState('Todos');
  const games = useMemo(() => {
    const s = new Set(progress.leaderboard.map((l) => l.gameName));
    return ['Todos', ...Array.from(s)];
  }, [progress.leaderboard]);

  const rows = useMemo(() => {
    const filtered =
      gameFilter === 'Todos'
        ? progress.leaderboard
        : progress.leaderboard.filter((l) => l.gameName === gameFilter);
    return [...filtered].sort((a, b) => b.score - a.score);
  }, [progress.leaderboard, gameFilter]);

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-base mb-1">
          <Trophy className="w-5 h-5" />
          <span>Mejores puntuaciones en este dispositivo</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Clasificación local</h1>
        <TranslatableText
          es="Todas tus partidas en El Gran Rosco, La silla azul y los 20 juegos quedan registradas aquí automáticamente."
          hy="«El Gran Rosco»-ում, «Կապույտ աթոռում» և 20 խաղերում քո բոլոր արդյունքները ավտոմատ կերպով պահպանվում են այստեղ։"
          darkSurface
          className="text-body-lg text-[#DBF4FF] mt-2"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {games.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGameFilter(g)}
            className={`px-4 py-2 rounded-full font-bold text-sm cursor-pointer ${
              gameFilter === g ? 'bg-[#38BDF8] text-[#082A68]' : 'bg-white/15 text-white'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="studio-card-light rounded-3xl p-5 sm:p-6 overflow-x-auto">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-body-lg text-[#082A68]/75">
            Aún no hay partidas registradas. ¡Juega a El Rosco o a cualquiera de los 20 juegos para estrenar la tabla!
          </p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0758D6]/20 text-sm font-extrabold text-[#0758D6]">
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Participante</th>
                <th className="py-3 px-3">Juego</th>
                <th className="py-3 px-3">Aciertos / Fallos</th>
                <th className="py-3 px-3">Puntos</th>
                <th className="py-3 px-3">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="border-b border-slate-200 text-[#082A68] font-bold">
                  <td className="py-3.5 px-3 font-display font-black text-lg">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                  </td>
                  <td className="py-3.5 px-3 text-option">{r.playerName}</td>
                  <td className="py-3.5 px-3">{r.gameName}</td>
                  <td className="py-3.5 px-3">
                    <span className="text-emerald-700">{r.correct}</span> /{' '}
                    <span className="text-rose-600">{r.wrong}</span>
                  </td>
                  <td className="py-3.5 px-3 text-xl font-extrabold text-[#0758D6]">{r.score}</td>
                  <td className="py-3.5 px-3 text-sm text-[#082A68]/70">{r.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 5. MIS LOGROS
// ==========================================
export const LogrosView: React.FC<{ progress: AppProgress }> = ({ progress }) => {
  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-amber-300 font-bold text-base mb-1">
          <Award className="w-5 h-5" />
          <span>Trofeos y medallas del concursante</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">
          Mis logros ({progress.unlockedAchievements.length} / {ACHIEVEMENTS.length})
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ACHIEVEMENTS.map((a) => {
          const unlocked = progress.unlockedAchievements.includes(a.id);
          return (
            <div
              key={a.id}
              className={`rounded-3xl p-6 border-2 flex items-start gap-4 ${
                unlocked
                  ? 'bg-gradient-to-br from-white to-[#DBF4FF] border-[#38BDF8] text-[#082A68] shadow-lg'
                  : 'bg-white/10 border-white/15 text-[#DBF4FF]/70'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  unlocked ? 'bg-amber-400 text-[#082A68]' : 'bg-white/10 text-white/40'
                }`}
              >
                {unlocked ? <Trophy className="w-8 h-8" /> : <Lock className="w-7 h-7" />}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-3 py-0.5 rounded-full text-xs font-extrabold ${
                      unlocked ? 'bg-[#0758D6] text-white' : 'bg-white/15 text-white/70'
                    }`}
                  >
                    {a.tier}
                  </span>
                  <span className="text-xs font-bold">
                    {unlocked ? 'Desbloqueado' : 'Bloqueado'}
                  </span>
                </div>
                <TranslatableText
                  es={a.title}
                  hy={a.hyTitle}
                  darkSurface={!unlocked}
                  className={`text-xl font-extrabold ${unlocked ? 'text-[#082A68]' : 'text-white'}`}
                />
                <TranslatableText
                  es={a.description}
                  hy={a.hyDescription}
                  darkSurface={!unlocked}
                  className="text-base"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 6. MI PROGRESO
// ==========================================
export const ProgresoView: React.FC<{
  progress: AppProgress;
  onContinueVideo: (epId: string, sec: number) => void;
}> = ({ progress, onContinueVideo }) => {
  const totalAns = progress.totalCorrect + progress.totalWrong;
  const accuracy = totalAns > 0 ? Math.round((progress.totalCorrect / totalAns) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
          <BarChart3 className="w-5 h-5" />
          <span>Estadísticas personales guardadas en este navegador</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Mi progreso</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Puntos acumulados', val: progress.totalPoints },
          { label: 'Precisión media', val: `${accuracy} %` },
          { label: 'Mejor racha', val: `${progress.bestStreak} seguidas` },
          { label: 'Partidas completadas', val: progress.gamesPlayed },
          { label: 'Roscos terminados', val: progress.roscosCompleted },
          { label: 'Palabras dominadas', val: `${progress.learnedWords.length} / 200` }
        ].map((s) => (
          <div key={s.label} className="studio-card-light rounded-3xl p-6">
            <div className="text-sm font-bold text-[#0758D6]">{s.label}</div>
            <div className="text-4xl font-display font-black text-[#082A68] mt-1">{s.val}</div>
          </div>
        ))}
      </div>

      <div className="studio-card-light rounded-3xl p-6 space-y-4">
        <h2 className="text-section font-extrabold text-[#082A68]">Continuar viendo vídeos</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['p1', 'p2'] as const).map((ep) => {
            const sec = progress.lastWatched[ep] || 0;
            return (
              <div key={ep} className="p-5 rounded-2xl bg-[#DBF4FF]/60 border border-[#38BDF8] flex items-center justify-between gap-4">
                <div>
                  <div className="font-extrabold text-xl text-[#082A68]">
                    {ep === 'p1' ? 'Programa 1' : 'Programa 2'}
                  </div>
                  <div className="text-sm font-bold text-[#0758D6] flex items-center gap-1.5 mt-1">
                    <Clock className="w-4 h-4" />
                    <span>Último minuto guardado: {formatTime(sec)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onContinueVideo(ep, sec)}
                  className="px-5 py-3 rounded-full bg-[#0758D6] text-white font-bold text-sm cursor-pointer"
                >
                  Continuar
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 7. CONFIGURACIÓN + AÑADIR NUEVO PROGRAMA
// ==========================================
export const ConfiguracionView: React.FC<{
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddCustomEpisode: (ep: EpisodeMeta) => void;
  onResetProgress: () => void;
}> = ({ settings, onUpdateSettings, onAddCustomEpisode, onResetProgress }) => {
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newSubsText, setNewSubsText] = useState('');
  const [addMessage, setAddMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const extractYoutubeId = (urlOrId: string): string => {
    const trimmed = urlOrId.trim();
    const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    return '';
  };

  const handleAddEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    const ytId = extractYoutubeId(newUrl);
    if (!newTitle.trim() || !ytId) {
      setAddMessage('Introduce un título y un enlace válido de YouTube.');
      return;
    }

    const customLines: SubtitleLine[] = [];
    const rawLines = newSubsText.split(/\r?\n/).filter((l) => l.trim());
    rawLines.forEach((raw, idx) => {
      const m = raw.match(/^\[?(\d{1,2}):(\d{2})\]?\s*(.+)$/);
      const startSec = m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : idx * 4;
      const esText = m ? m[3].trim() : raw.trim();
      customLines.push({
        id: `custom-${Date.now()}-${idx}`,
        index: idx,
        timecode: formatTime(startSec),
        startSec,
        endSec: startSec + 4,
        es: esText,
        hy: 'Այս տողը ավելացվել է օգտատիրոջ կողմից։ Սեղմիր առանձին բառերի վրա՝ թարգմանությունը տեսնելու համար։',
        segment: 'Programa añadido'
      });
    });

    const newEp: EpisodeMeta = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: 'Programa añadido por el usuario',
      youtubeId: ytId,
      youtubeUrl: `https://www.youtube.com/watch?v=${ytId}`,
      contestants: 'Concursantes del programa añadido',
      guests: 'Invitados',
      jackpot: 'Especial',
      dateLabel: 'Añadido recientemente',
      esDescription: 'Episodio incorporado desde Configuración.',
      hyDescription: 'Հաղորդումն ավելացվել է կարգավորումներից։',
      customSubtitles: customLines
    };

    onAddCustomEpisode(newEp);
    setNewTitle('');
    setNewUrl('');
    setNewSubsText('');
    setAddMessage('¡Programa añadido con éxito! Ya puedes abrirlo en «Ver vídeos».');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#38BDF8] font-bold text-base mb-1">
          <Settings className="w-5 h-5" />
          <span>Personaliza tu experiencia de estudio</span>
        </div>
        <h1 className="text-hero font-extrabold text-white">Configuración</h1>
      </div>

      {/* Typography & Audio & Timer */}
      <div className="studio-card-light rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-extrabold text-[#082A68]">Tamaño del texto (A− / A+)</h2>
            <p className="text-base text-[#082A68]/75">
              Ajusta el tamaño de las letras en subtítulos, preguntas y menús ({Math.round(settings.fontScale * 100)} %).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontScale: Math.max(0.85, Number((settings.fontScale - 0.1).toFixed(2))) })}
              className="px-5 py-3 rounded-full bg-[#DBF4FF] hover:bg-[#38BDF8] text-[#082A68] font-extrabold text-lg cursor-pointer"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontScale: 1 })}
              className="px-5 py-3 rounded-full bg-slate-100 text-[#082A68] font-bold text-base cursor-pointer"
            >
              100 %
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ fontScale: Math.min(1.35, Number((settings.fontScale + 0.1).toFixed(2))) })}
              className="px-5 py-3 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-lg cursor-pointer"
            >
              A+
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-extrabold text-[#082A68]">Temporizador predeterminado de El Rosco</h2>
            <p className="text-base text-[#082A68]/75">Tiempo inicial recomendado al comenzar una partida.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[30, 60, 90, 120, 180, 0].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdateSettings({ defaultTimer: sec })}
                className={`px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer ${
                  settings.defaultTimer === sec
                    ? 'bg-[#0758D6] text-white'
                    : 'bg-[#DBF4FF] text-[#082A68]'
                }`}
              >
                {sec === 0 ? 'Sin límite' : `${sec} s`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 className="w-6 h-6 text-[#0758D6]" />
              ) : (
                <VolumeX className="w-6 h-6 text-slate-400" />
              )}
              <div>
                <div className="font-extrabold text-lg text-[#082A68]">Sonidos de plató</div>
                <div className="text-sm text-[#082A68]/75">Efectos suaves al acertar, fallar o ganar el rosco.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`px-5 py-2.5 rounded-full font-extrabold text-sm cursor-pointer ${
                settings.soundEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {settings.soundEnabled ? 'Activados' : 'Desactivados'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Languages className="w-6 h-6 text-[#0758D6]" />
              <div>
                <div className="font-extrabold text-lg text-[#082A68]">
                  Pausar el reloj al abrir traducción en modos competitivos
                </div>
                <div className="text-sm text-[#082A68]/75">
                  En Modo entrenamiento el reloj siempre se detiene automáticamente al abrir la traducción.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  pauseTimerOnTranslationInCompetitive: !settings.pauseTimerOnTranslationInCompetitive
                })
              }
              className={`px-5 py-2.5 rounded-full font-extrabold text-sm cursor-pointer ${
                settings.pauseTimerOnTranslationInCompetitive
                  ? 'bg-[#0758D6] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {settings.pauseTimerOnTranslationInCompetitive ? 'Sí' : 'No'}
            </button>
          </div>
        </div>
      </div>

      {/* Add New Episode Form (Scalability) */}
      <div className="studio-card-light rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 text-[#0758D6]">
          <PlusCircle className="w-6 h-6" />
          <h2 className="text-section font-extrabold text-[#082A68]">Añadir nuevo programa de YouTube</h2>
        </div>
        <p className="text-body-lg text-[#082A68]/80">
          La aplicación está preparada para crecer: añade nuevos episodios pegando el enlace de YouTube y sus subtítulos con formato <code>[MM:SS] Texto</code>.
        </p>

        <form onSubmit={handleAddEpisode} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título del programa (ej. Programa 3 — Especial)"
              className="px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 text-base font-bold text-[#082A68]"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Enlace o ID de YouTube (ej. https://www.youtube.com/watch?v=...)"
              className="px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 text-base font-bold text-[#082A68]"
            />
          </div>
          <textarea
            rows={4}
            value={newSubsText}
            onChange={(e) => setNewSubsText(e.target.value)}
            placeholder={'Subtítulos opcionales con tiempo:\n[00:05] ¡Buenas tardes y bienvenidos a Pasapalabra!\n[00:12] Hoy jugamos por un bote espectacular.'}
            className="w-full px-4 py-3 rounded-2xl bg-[#DBF4FF]/50 border-2 border-[#38BDF8]/50 text-base text-[#082A68]"
          />
          {addMessage && <p className="text-base font-extrabold text-[#0758D6]">{addMessage}</p>}
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-extrabold text-base cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Guardar nuevo programa</span>
          </button>
        </form>
      </div>

      {/* Reset Local Progress (2-step safe in-app confirmation, no window.confirm) */}
      <div className="studio-card-light rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 border-rose-200">
        <div>
          <h2 className="text-xl font-extrabold text-rose-700">Reiniciar progreso local</h2>
          <p className="text-base text-[#082A68]/75">
            Borra puntuaciones, logros, favoritos y clasificación guardados en este navegador.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 font-extrabold text-base cursor-pointer"
          >
            <Trash2 className="w-5 h-5" />
            <span>Reiniciar datos</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="px-5 py-3 rounded-full bg-rose-600 text-white font-extrabold text-sm cursor-pointer"
            >
              Sí, borrar todo
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-5 py-3 rounded-full bg-slate-200 text-[#082A68] font-bold text-sm cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
