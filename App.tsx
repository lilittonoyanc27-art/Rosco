import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  Tv,
  PlayCircle,
  Subtitles,
  FileText,
  CircleDot,
  Armchair,
  Gamepad2,
  BookOpen,
  MessageCircle,
  GraduationCap,
  Headphones,
  Layers,
  Star,
  Trophy,
  Award,
  BarChart3,
  Settings,
  Menu,
  X,
  Volume2,
  VolumeX
} from 'lucide-react';
import subsP1Data from './data_subtitles_p1.json';
import subsP2Data from './data_subtitles_p2.json';
import { AppProgress, AppSettings, EpisodeMeta, NavSection, SubtitleLine } from './types';
import {
  ACHIEVEMENTS,
  BUILTIN_EPISODES,
  DEFAULT_PROGRESS,
  loadProgress,
  playStudioSound,
  saveProgress
} from './utils';
import { VideoStudioView } from './VideoStudioView';
import { RoscoView } from './RoscoView';
import { SillaAzulView } from './SillaAzulView';
import { GamesView } from './GamesView';
import {
  ExpressionsView,
  FlashcardsView,
  GrammarView,
  ListeningView,
  VocabView
} from './LearningViews';
import {
  ClasificacionView,
  ConfiguracionView,
  FavoritosView,
  InicioView,
  LogrosView,
  ProgramaHubView,
  ProgresoView
} from './DashboardViews';

const SUBS_P1 = subsP1Data as SubtitleLine[];
const SUBS_P2 = subsP2Data as SubtitleLine[];

const MENU_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'programa1', label: 'Programa 1', icon: Tv },
  { id: 'programa2', label: 'Programa 2', icon: Tv },
  { id: 'videos', label: 'Ver vídeos', icon: PlayCircle },
  { id: 'subtitulos', label: 'Subtítulos', icon: Subtitles },
  { id: 'transcripcion', label: 'Transcripción', icon: FileText },
  { id: 'rosco', label: 'El Rosco', icon: CircleDot },
  { id: 'silla_azul', label: 'La silla azul', icon: Armchair },
  { id: 'juegos', label: 'Juegos', icon: Gamepad2 },
  { id: 'vocabulario', label: 'Vocabulario', icon: BookOpen },
  { id: 'expresiones', label: 'Expresiones', icon: MessageCircle },
  { id: 'gramatica', label: 'Gramática', icon: GraduationCap },
  { id: 'comprension', label: 'Comprensión auditiva', icon: Headphones },
  { id: 'tarjetas', label: 'Tarjetas', icon: Layers },
  { id: 'favoritos', label: 'Favoritos', icon: Star },
  { id: 'clasificacion', label: 'Clasificación local', icon: Trophy },
  { id: 'logros', label: 'Mis logros', icon: Award },
  { id: 'progreso', label: 'Mi progreso', icon: BarChart3 },
  { id: 'configuracion', label: 'Configuración', icon: Settings }
];

export default function App() {
  const [section, setSection] = useState<NavSection>('inicio');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [progress, setProgress] = useState<AppProgress>(() => loadProgress());
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>('p1');
  const [pendingSeekSec, setPendingSeekSec] = useState<number | null>(null);
  const [initialRoscoId, setInitialRoscoId] = useState<string | undefined>(undefined);
  const [vocabEpisodeFilter, setVocabEpisodeFilter] = useState<'all' | 'p1' | 'p2'>('all');
  const [achievementToast, setAchievementToast] = useState<string | null>(null);

  // Sync font scale CSS variable
  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(progress.settings.fontScale));
  }, [progress.settings.fontScale]);

  // Persist progress & unlock achievements automatically
  useEffect(() => {
    const newlyUnlocked: string[] = [];
    ACHIEVEMENTS.forEach((a) => {
      if (!progress.unlockedAchievements.includes(a.id) && a.check(progress)) {
        newlyUnlocked.push(a.id);
      }
    });

    if (newlyUnlocked.length > 0) {
      const firstDef = ACHIEVEMENTS.find((a) => a.id === newlyUnlocked[0]);
      if (firstDef) {
        setAchievementToast(`¡Nuevo logro desbloqueado: ${firstDef.title}!`);
        playStudioSound('win', progress.settings.soundEnabled);
        window.setTimeout(() => setAchievementToast(null), 5000);
      }
      setProgress((prev) => ({
        ...prev,
        unlockedAchievements: Array.from(new Set([...prev.unlockedAchievements, ...newlyUnlocked]))
      }));
    } else {
      saveProgress(progress);
    }
  }, [progress]);

  const allEpisodes = useMemo<EpisodeMeta[]>(
    () => [...BUILTIN_EPISODES, ...(progress.customEpisodes || [])],
    [progress.customEpisodes]
  );

  const subtitlesByEpisode = useMemo<Record<string, SubtitleLine[]>>(() => {
    const map: Record<string, SubtitleLine[]> = {
      p1: SUBS_P1,
      p2: SUBS_P2
    };
    (progress.customEpisodes || []).forEach((ep) => {
      map[ep.id] = ep.customSubtitles || [];
    });
    return map;
  }, [progress.customEpisodes]);

  const allSubtitlesFlat = useMemo(() => [...SUBS_P1, ...SUBS_P2], []);

  const navigate = (next: NavSection) => {
    setSection(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToVideo = useCallback((episodeId: string, sec?: number) => {
    setActiveEpisodeId(episodeId);
    if (sec != null) setPendingSeekSec(sec);
    setSection('videos');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch }
    }));
  };

  const handleSaveLastWatched = useCallback((episodeId: string, sec: number) => {
    setProgress((prev) => ({
      ...prev,
      lastWatched: { ...prev.lastWatched, [episodeId]: sec }
    }));
  }, []);

  const toggleItemInList = (
    key: 'favoriteSubtitles' | 'favoriteVocab' | 'favoriteExpressions',
    id: string
  ) => {
    setProgress((prev) => {
      const list = prev[key];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...prev, [key]: next };
    });
  };

  const handleRecordGameResult = useCallback(
    (payload: {
      gameName: string;
      playerName: string;
      score: number;
      correct: number;
      wrong: number;
      streak: number;
      isRoscoComplete?: boolean;
    }) => {
      const dateStr = new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      setProgress((prev) => ({
        ...prev,
        totalPoints: prev.totalPoints + payload.score,
        totalCorrect: prev.totalCorrect + payload.correct,
        totalWrong: prev.totalWrong + payload.wrong,
        bestStreak: Math.max(prev.bestStreak, payload.streak),
        gamesPlayed: prev.gamesPlayed + 1,
        roscosCompleted: prev.roscosCompleted + (payload.isRoscoComplete ? 1 : 0),
        leaderboard: [
          {
            id: `lb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            playerName: payload.playerName,
            gameName: payload.gameName,
            score: payload.score,
            correct: payload.correct,
            wrong: payload.wrong,
            date: dateStr
          },
          ...prev.leaderboard
        ].slice(0, 60)
      }));
    },
    []
  );

  const handleRecordPractice = useCallback((correct: boolean) => {
    setProgress((prev) => ({
      ...prev,
      totalPoints: prev.totalPoints + (correct ? 15 : 0),
      totalCorrect: prev.totalCorrect + (correct ? 1 : 0),
      totalWrong: prev.totalWrong + (correct ? 0 : 1)
    }));
  }, []);

  const handleMarkLearned = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      learnedWords: Array.from(new Set([...prev.learnedWords, id])),
      practiceWords: prev.practiceWords.filter((w) => w !== id),
      totalPoints: prev.totalPoints + 10
    }));
  };

  const handleMarkPractice = (id: string) => {
    setProgress((prev) => ({
      ...prev,
      practiceWords: Array.from(new Set([...prev.practiceWords, id]))
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top TV Studio Header */}
      <header className="sticky top-0 z-40 bg-[#082A68]/95 backdrop-blur-md border-b-2 border-[#38BDF8]/40 shadow-xl">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className="lg:hidden p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Abrir menú de navegación"
            >
              {drawerOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('inicio')}
              className="flex items-center gap-3 cursor-pointer text-left"
            >
              <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0758D6] border-2 border-white flex items-center justify-center font-display font-black text-white text-xl shadow">
                P
              </span>
              <div>
                <div className="font-display font-black text-xl sm:text-2xl text-white leading-none tracking-tight">
                  PASAPALABRA
                </div>
                <div className="text-xs font-bold text-[#38BDF8] hidden sm:block">
                  Aprende, juega y mejora tu español
                </div>
              </div>
            </button>
          </div>

          {/* Quick Font Scale A− / A+, Sound Toggle, Points */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center rounded-full bg-white/10 border border-white/20 p-1">
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    fontScale: Math.max(0.85, Number((progress.settings.fontScale - 0.1).toFixed(2)))
                  })
                }
                className="px-2.5 py-1 rounded-full hover:bg-white/20 text-white font-extrabold text-sm cursor-pointer"
                title="Reducir tamaño del texto"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    fontScale: Math.min(1.35, Number((progress.settings.fontScale + 0.1).toFixed(2)))
                  })
                }
                className="px-2.5 py-1 rounded-full hover:bg-white/20 text-white font-extrabold text-sm cursor-pointer"
                title="Aumentar tamaño del texto"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !progress.settings.soundEnabled })}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#38BDF8] cursor-pointer"
              title={progress.settings.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
              aria-label="Cambiar sonido"
            >
              {progress.settings.soundEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5 text-white/50" />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('progreso')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#38BDF8] text-[#082A68] font-extrabold text-sm cursor-pointer shadow"
            >
              <Trophy className="w-4 h-4" />
              <span>{progress.totalPoints} pts</span>
            </button>
          </div>
        </div>
      </header>

      {/* Achievement Unlock Toast */}
      {achievementToast && (
        <div className="fixed bottom-5 right-5 z-50 px-6 py-4 rounded-2xl bg-amber-400 text-[#082A68] font-extrabold text-base shadow-2xl border-2 border-white flex items-center gap-3 animate-pop-success">
          <Award className="w-6 h-6 shrink-0" />
          <span>{achievementToast}</span>
        </div>
      )}

      {/* Main Studio Shell: Left 19-Item Menu + Active Stage */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex relative">
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-30 bg-[#061E4D]/70 lg:hidden"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* 19-Section Studio Sidebar */}
        <aside
          className={`fixed lg:sticky top-18 left-0 z-30 h-[calc(100vh-4.5rem)] w-72 shrink-0 bg-[#082A68]/95 lg:bg-[#082A68]/55 backdrop-blur-md border-r border-white/15 overflow-y-auto p-3.5 transition-transform duration-200 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <nav aria-label="Menú principal" className="space-y-1">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'vocabulario') setVocabEpisodeFilter('all');
                    navigate(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl font-bold text-base transition-all cursor-pointer text-left ${
                    active
                      ? 'bg-[#38BDF8] text-[#082A68] shadow-md'
                      : 'text-[#DBF4FF] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {section === 'inicio' && (
            <InicioView
              progress={progress}
              onNavigate={navigate}
              onOpenEpisode={(epId, sec) => jumpToVideo(epId, sec)}
            />
          )}

          {section === 'programa1' && (
            <ProgramaHubView
              episode={BUILTIN_EPISODES[0]}
              lineCount={SUBS_P1.length}
              lastWatchedSec={progress.lastWatched.p1 || 0}
              onWatchVideo={(sec) => jumpToVideo('p1', sec)}
              onOpenTranscript={() => {
                setActiveEpisodeId('p1');
                navigate('transcripcion');
              }}
              onOpenRosco={(rid) => {
                setInitialRoscoId(rid);
                navigate('rosco');
              }}
              onOpenSillaAzul={() => navigate('silla_azul')}
              onOpenVocab={() => {
                setVocabEpisodeFilter('p1');
                navigate('vocabulario');
              }}
            />
          )}

          {section === 'programa2' && (
            <ProgramaHubView
              episode={BUILTIN_EPISODES[1]}
              lineCount={SUBS_P2.length}
              lastWatchedSec={progress.lastWatched.p2 || 0}
              onWatchVideo={(sec) => jumpToVideo('p2', sec)}
              onOpenTranscript={() => {
                setActiveEpisodeId('p2');
                navigate('transcripcion');
              }}
              onOpenRosco={(rid) => {
                setInitialRoscoId(rid);
                navigate('rosco');
              }}
              onOpenSillaAzul={() => navigate('silla_azul')}
              onOpenVocab={() => {
                setVocabEpisodeFilter('p2');
                navigate('vocabulario');
              }}
            />
          )}

          {(section === 'videos' || section === 'subtitulos' || section === 'transcripcion') && (
            <VideoStudioView
              mode={section}
              episodes={allEpisodes}
              activeEpisodeId={activeEpisodeId}
              onSelectEpisode={setActiveEpisodeId}
              subtitlesByEpisode={subtitlesByEpisode}
              initialSeekSec={pendingSeekSec}
              onClearInitialSeek={() => setPendingSeekSec(null)}
              lastWatched={progress.lastWatched}
              onSaveLastWatched={handleSaveLastWatched}
              favoriteSubtitles={progress.favoriteSubtitles}
              onToggleFavoriteSubtitle={(id) => toggleItemInList('favoriteSubtitles', id)}
              autoShowArmenian={progress.settings.autoShowArmenianSubtitles}
              onToggleAutoShowArmenian={() =>
                updateSettings({
                  autoShowArmenianSubtitles: !progress.settings.autoShowArmenianSubtitles
                })
              }
            />
          )}

          {section === 'rosco' && (
            <RoscoView
              settings={progress.settings}
              initialRoscoId={initialRoscoId}
              onRecordResult={handleRecordGameResult}
            />
          )}

          {section === 'silla_azul' && (
            <SillaAzulView
              settings={progress.settings}
              onRecordResult={handleRecordGameResult}
            />
          )}

          {section === 'juegos' && (
            <GamesView
              settings={progress.settings}
              onNavigateToRosco={() => navigate('rosco')}
              onNavigateToSillaAzul={() => navigate('silla_azul')}
              onRecordResult={handleRecordGameResult}
            />
          )}

          {section === 'vocabulario' && (
            <VocabView
              key={vocabEpisodeFilter}
              initialEpisodeFilter={vocabEpisodeFilter}
              favoriteVocab={progress.favoriteVocab}
              onToggleFavorite={(id) => toggleItemInList('favoriteVocab', id)}
              onJumpToVideo={(ep, sec) => jumpToVideo(ep, sec)}
            />
          )}

          {section === 'expresiones' && (
            <ExpressionsView
              favoriteExpressions={progress.favoriteExpressions}
              onToggleFavorite={(id) => toggleItemInList('favoriteExpressions', id)}
              onJumpToVideo={(ep, sec) => jumpToVideo(ep, sec)}
              settings={progress.settings}
              onRecordPractice={handleRecordPractice}
            />
          )}

          {section === 'gramatica' && (
            <GrammarView
              settings={progress.settings}
              onRecordPractice={handleRecordPractice}
            />
          )}

          {section === 'comprension' && (
            <ListeningView
              settings={progress.settings}
              onRecordPractice={handleRecordPractice}
            />
          )}

          {section === 'tarjetas' && (
            <FlashcardsView
              learnedWords={progress.learnedWords}
              practiceWords={progress.practiceWords}
              favoriteVocab={progress.favoriteVocab}
              onMarkLearned={handleMarkLearned}
              onMarkPractice={handleMarkPractice}
              onToggleFavorite={(id) => toggleItemInList('favoriteVocab', id)}
              settings={progress.settings}
            />
          )}

          {section === 'favoritos' && (
            <FavoritosView
              progress={progress}
              allSubtitles={allSubtitlesFlat}
              onToggleFavoriteSubtitle={(id) => toggleItemInList('favoriteSubtitles', id)}
              onToggleFavoriteVocab={(id) => toggleItemInList('favoriteVocab', id)}
              onToggleFavoriteExpression={(id) => toggleItemInList('favoriteExpressions', id)}
              onJumpToVideo={(ep, sec) => jumpToVideo(ep, sec)}
            />
          )}

          {section === 'clasificacion' && <ClasificacionView progress={progress} />}

          {section === 'logros' && <LogrosView progress={progress} />}

          {section === 'progreso' && (
            <ProgresoView
              progress={progress}
              onContinueVideo={(ep, sec) => jumpToVideo(ep, sec)}
            />
          )}

          {section === 'configuracion' && (
            <ConfiguracionView
              settings={progress.settings}
              onUpdateSettings={updateSettings}
              onAddCustomEpisode={(ep) =>
                setProgress((prev) => ({
                  ...prev,
                  customEpisodes: [...(prev.customEpisodes || []), ep]
                }))
              }
              onResetProgress={() => {
                setProgress(DEFAULT_PROGRESS);
                saveProgress(DEFAULT_PROGRESS);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
