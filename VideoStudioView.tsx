import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Maximize2,
  Eye,
  EyeOff,
  Languages,
  Clock,
  Search,
  Star,
  ExternalLink,
  BookOpen,
  Rewind,
  FastForward,
  ArrowDownToLine,
  Tv,
  AlertTriangle,
  ListVideo
} from 'lucide-react';
import { EpisodeMeta, SubtitleLine } from './types';
import { formatTime } from './utils';
import { ClickableWordSentence, TranslatableText } from './ArmenianUI';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  cueVideoById: (options: { videoId: string; startSeconds?: number } | string, startSeconds?: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
  getIframe: () => HTMLIFrameElement;
}

let ytApiPromise: Promise<void> | null = null;

export function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (existingCallback) existingCallback();
      resolve();
    };
    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

interface VideoStudioViewProps {
  mode: 'videos' | 'subtitulos' | 'transcripcion';
  episodes: EpisodeMeta[];
  activeEpisodeId: string;
  onSelectEpisode: (episodeId: string) => void;
  subtitlesByEpisode: Record<string, SubtitleLine[]>;
  initialSeekSec?: number | null;
  onClearInitialSeek?: () => void;
  lastWatched: Record<string, number>;
  onSaveLastWatched: (episodeId: string, sec: number) => void;
  favoriteSubtitles: string[];
  onToggleFavoriteSubtitle: (id: string) => void;
  autoShowArmenian: boolean;
  onToggleAutoShowArmenian: () => void;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({
  mode,
  episodes,
  activeEpisodeId,
  onSelectEpisode,
  subtitlesByEpisode,
  initialSeekSec,
  onClearInitialSeek,
  lastWatched,
  onSaveLastWatched,
  favoriteSubtitles,
  onToggleFavoriteSubtitle,
  autoShowArmenian,
  onToggleAutoShowArmenian
}) => {
  const episode = useMemo(
    () => episodes.find((e) => e.id === activeEpisodeId) || episodes[0],
    [episodes, activeEpisodeId]
  );

  const lines = useMemo(
    () => subtitlesByEpisode[episode.id] || episode.customSubtitles || [],
    [subtitlesByEpisode, episode]
  );

  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const transcriptListRef = useRef<HTMLDivElement | null>(null);
  const activeTranscriptRowRef = useRef<HTMLDivElement | null>(null);
  const wasPlayingBeforeModalRef = useRef<boolean>(false);

  const [playerReady, setPlayerReady] = useState(false);
  const [embedError, setEmbedError] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [syncOffset, setSyncOffset] = useState<number>(0);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [inlineSubtitleOpen, setInlineSubtitleOpen] = useState<boolean>(false);
  const [clickedWord, setClickedWord] = useState<{ word: string; hy: string } | null>(null);

  // Transcript controls (independent from page scroll by default)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSegment, setSelectedSegment] = useState('Todos');
  const [autoScroll, setAutoScroll] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(120);
  const [expandedInlineHy, setExpandedInlineHy] = useState<Record<string, boolean>>({});

  // Reset segment and visible limit when episode changes
  useEffect(() => {
    setSelectedSegment('Todos');
    setSearchQuery('');
    setVisibleLimit(120);
    setClickedWord(null);
    setInlineSubtitleOpen(false);
    setEmbedError(false);
    setPlayerReady(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setSyncOffset(0);
  }, [episode.id]);

  // Initialize YouTube IFrame Player whenever episode changes (if not transcript-only, still mount mini player)
  useEffect(() => {
    let destroyed = false;
    setPlayerReady(false);
    setEmbedError(false);

    const initPlayer = async () => {
      await loadYouTubeIframeAPI();
      if (destroyed || !playerMountRef.current || !window.YT?.Player) return;

      // Clear previous iframe container cleanly
      playerMountRef.current.innerHTML = '';
      const innerDiv = document.createElement('div');
      playerMountRef.current.appendChild(innerDiv);

      try {
        const player = new window.YT.Player(innerDiv, {
          videoId: episode.youtubeId,
          playerVars: {
            autoplay: 0,
            start: 0,
            rel: 0,
            modestbranding: 1,
            cc_load_policy: 0,
            playsinline: 1,
            hl: 'es',
            origin: window.location.origin
          },
          events: {
            onReady: (ev) => {
              if (destroyed) return;
              playerRef.current = ev.target;
              setPlayerReady(true);
              setIsPlaying(false);
              if (initialSeekSec != null && initialSeekSec > 0) {
                try {
                  ev.target.cueVideoById({ videoId: episode.youtubeId, startSeconds: initialSeekSec });
                } catch {
                  // ignore
                }
                setCurrentTime(initialSeekSec);
              } else {
                setCurrentTime(0);
              }
              onClearInitialSeek?.();
            },
            onStateChange: (ev) => {
              if (destroyed) return;
              const playingState = window.YT?.PlayerState?.PLAYING ?? 1;
              setIsPlaying(ev.data === playingState);
            },
            onError: () => {
              if (destroyed) return;
              setEmbedError(true);
              setIsPlaying(false);
            }
          }
        });
        playerRef.current = player;
      } catch {
        setEmbedError(true);
      }
    };

    initPlayer();

    return () => {
      destroyed = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [episode.youtubeId]);

  // Handle incoming initialSeekSec from Vocabulario / Expresiones / Favoritos without autoplaying
  useEffect(() => {
    if (initialSeekSec != null && initialSeekSec >= 0) {
      setCurrentTime(initialSeekSec);
      setIsPlaying(false);
      if (playerRef.current && playerReady && !embedError) {
        try {
          playerRef.current.cueVideoById({
            videoId: episode.youtubeId,
            startSeconds: initialSeekSec
          });
        } catch {
          // ignore
        }
      }
      onClearInitialSeek?.();
    }
  }, [initialSeekSec, playerReady, embedError, episode.youtubeId, onClearInitialSeek]);

  // Sync current time at 100ms resolution for crisp subtitle alignment during playback, seeking, and speed changes
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!embedError && playerRef.current && playerReady) {
        try {
          const state = playerRef.current.getPlayerState?.();
          if (state !== undefined && state !== -1 && state !== 5) {
            const t = playerRef.current.getCurrentTime();
            if (typeof t === 'number' && !Number.isNaN(t)) {
              setCurrentTime(t);
            }
          }
        } catch {
          // ignore
        }
      } else if (embedError && isPlaying) {
        setCurrentTime((prev) => {
          const maxSec = lines.length > 0 ? lines[lines.length - 1].endSec : 3600;
          if (prev >= maxSec) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 0.1 * playbackRate;
        });
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [embedError, playerReady, isPlaying, playbackRate, lines]);

  // Persist last watched second every 5 seconds
  const lastSavedRef = useRef<number>(0);
  useEffect(() => {
    if (currentTime > 3 && Math.abs(currentTime - lastSavedRef.current) >= 5) {
      lastSavedRef.current = Math.floor(currentTime);
      onSaveLastWatched(episode.id, Math.floor(currentTime));
    }
  }, [currentTime, episode.id, onSaveLastWatched]);

  // Binary search active subtitle line accurately on the video timeline (returns -1 during intro before first line)
  const activeIndex = useMemo(() => {
    if (lines.length === 0) return -1;
    const effectiveTime = currentTime + syncOffset;
    if (effectiveTime + 0.15 < lines[0].startSec) return -1;
    let lo = 0;
    let hi = lines.length - 1;
    let found = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].startSec <= effectiveTime + 0.15) {
        found = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return found;
  }, [lines, currentTime, syncOffset]);

  const activeLine: SubtitleLine | null = activeIndex >= 0 ? lines[activeIndex] : null;

  // Close inline translation automatically when playback advances to a new subtitle line
  useEffect(() => {
    setInlineSubtitleOpen(false);
    setClickedWord(null);
  }, [activeLine?.id]);

  // Scroll ONLY inside the transcript list container (never moves window/page scroll!)
  const scrollTranscriptToActive = useCallback(() => {
    const container = transcriptListRef.current;
    const row = activeTranscriptRowRef.current;
    if (!container || !row) return;
    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const targetTop =
      container.scrollTop + (rowRect.top - containerRect.top) - container.clientHeight / 3;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, []);

  // Optional internal transcript auto-scroll (strictly inside transcript box, never hijacks window scroll)
  useEffect(() => {
    if (autoScroll && isPlaying && activeIndex >= 0) {
      scrollTranscriptToActive();
    }
  }, [activeIndex, autoScroll, isPlaying, scrollTranscriptToActive]);

  // Player controls
  const play = useCallback(() => {
    if (embedError) {
      setIsPlaying(true);
      return;
    }
    try {
      playerRef.current?.playVideo();
      setIsPlaying(true);
    } catch {
      setIsPlaying(true);
    }
  }, [embedError]);

  const pause = useCallback(() => {
    if (embedError) {
      setIsPlaying(false);
      return;
    }
    try {
      playerRef.current?.pauseVideo();
      setIsPlaying(false);
    } catch {
      setIsPlaying(false);
    }
  }, [embedError]);

  const seekTo = useCallback(
    (sec: number, autoPlay = false) => {
      const clamped = Math.max(0, sec);
      setCurrentTime(clamped);
      onSaveLastWatched(episode.id, Math.floor(clamped));
      if (!embedError && playerRef.current && playerReady) {
        try {
          if (autoPlay) {
            playerRef.current.seekTo(clamped, true);
            playerRef.current.playVideo();
            setIsPlaying(true);
          } else {
            const state = playerRef.current.getPlayerState?.();
            if (state === undefined || state === -1 || state === 5) {
              playerRef.current.cueVideoById({ videoId: episode.youtubeId, startSeconds: clamped });
            } else {
              playerRef.current.seekTo(clamped, true);
              playerRef.current.pauseVideo();
            }
            setIsPlaying(false);
          }
        } catch {
          // ignore
        }
      } else if (embedError) {
        setIsPlaying(autoPlay);
      }
    },
    [embedError, playerReady, episode.id, episode.youtubeId, onSaveLastWatched]
  );

  const changeSpeed = (rate: number) => {
    setPlaybackRate(rate);
    if (!embedError && playerRef.current && playerReady) {
      try {
        playerRef.current.setPlaybackRate(rate);
      } catch {
        // ignore
      }
    }
  };

  const handleFullscreen = () => {
    const target = playerContainerRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  };

  const handlePrevSubtitle = () => {
    if (lines.length === 0) return;
    const prevIdx = Math.max(0, activeIndex - 1);
    seekTo(lines[prevIdx].startSec, isPlaying);
  };

  const handleNextSubtitle = () => {
    if (lines.length === 0) return;
    const nextIdx = Math.min(lines.length - 1, activeIndex + 1);
    seekTo(lines[nextIdx].startSec, isPlaying);
  };

  const handleRepeatFragment = useCallback(
    (line?: SubtitleLine | null) => {
      const target = line || activeLine;
      if (!target) return;
      seekTo(Math.max(0, target.startSec - 0.3), true);
    },
    [activeLine, seekTo]
  );

  // Toggle Armenian translation directly underneath the active Spanish subtitle (pauses on open; never auto-starts if paused)
  const toggleInlineSubtitleTranslation = (resumeIfWasPlaying = false) => {
    if (!inlineSubtitleOpen) {
      wasPlayingBeforeModalRef.current = isPlaying;
      if (isPlaying) {
        pause();
      }
      setInlineSubtitleOpen(true);
    } else {
      setInlineSubtitleOpen(false);
      if (resumeIfWasPlaying && wasPlayingBeforeModalRef.current) {
        play();
      }
    }
  };

  // Toggle inline Armenian translation directly below a clicked transcript line
  const toggleTranscriptLineTranslation = (lineId: string) => {
    setExpandedInlineHy((prev) => ({ ...prev, [lineId]: !prev[lineId] }));
  };

  const savedMoment = lastWatched[episode.id] || 0;

  // Segments present in this episode
  const segments = useMemo(() => {
    const set = new Set<string>();
    lines.forEach((l) => set.add(l.segment));
    return ['Todos', ...Array.from(set)];
  }, [lines]);

  // Filtered transcript lines (across ALL 954 / 1,166 lines)
  const filteredLines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lines.filter((l) => {
      if (selectedSegment !== 'Todos' && l.segment !== selectedSegment) return false;
      if (!q) return true;
      return (
        l.es.toLowerCase().includes(q) ||
        l.hy.toLowerCase().includes(q) ||
        l.timecode.includes(q) ||
        l.segment.toLowerCase().includes(q)
      );
    });
  }, [lines, selectedSegment, searchQuery]);

  // Ensure active subtitle is within visible window when auto-scrolling without filters
  useEffect(() => {
    if (selectedSegment === 'Todos' && !searchQuery && activeIndex + 25 > visibleLimit) {
      setVisibleLimit((prev) => Math.max(prev, activeIndex + 60));
    }
  }, [activeIndex, selectedSegment, searchQuery, visibleLimit]);

  const displayedLines = filteredLines.slice(0, visibleLimit);

  return (
    <div className="space-y-6">
      {/* Header & Episode Switcher */}
      <div className="studio-panel rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 text-[#38BDF8] font-bold text-base mb-1">
              <Tv className="w-5 h-5" />
              <span>
                {mode === 'transcripcion'
                  ? 'Transcripción completa interactiva'
                  : mode === 'subtitulos'
                  ? 'Estudio de subtítulos interactivos'
                  : 'Reproductor de plató con subtítulos interactivos'}
              </span>
            </div>
            <h1 className="text-section font-extrabold text-white">{episode.title}</h1>
            <TranslatableText
              es={episode.subtitle}
              hy={episode.hyDescription}
              darkSurface
              className="text-body-lg text-[#DBF4FF] mt-1"
            />
          </div>

          {/* Episode Switcher Buttons */}
          <div className="flex flex-wrap gap-2.5">
            {episodes.map((ep) => {
              const isSelected = ep.id === episode.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onSelectEpisode(ep.id)}
                  className={`px-5 py-3 rounded-full font-extrabold text-base transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#38BDF8] text-[#082A68] shadow-lg ring-2 ring-white'
                      : 'bg-[#0B3F9E] text-white hover:bg-[#0758D6] border-2 border-[#38BDF8]/70'
                  }`}
                >
                  {ep.id === 'p1' ? 'Programa 1' : ep.id === 'p2' ? 'Programa 2' : ep.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Video Player + Large Interactive Subtitle Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Top Column: Video + Controls + Giant Interactive Subtitle */}
        <div className={mode === 'transcripcion' ? 'xl:col-span-5 space-y-5' : 'xl:col-span-7 space-y-5'}>
          {/* Video frame */}
          <div
            ref={playerContainerRef}
            className="rounded-3xl overflow-hidden bg-[#061E4D] border-2 border-[#38BDF8]/60 shadow-2xl"
          >
            <div className="relative aspect-video w-full bg-black">
              <div ref={playerMountRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />

              {embedError && (
                <div className="absolute inset-0 bg-gradient-to-br from-[#082A68] to-[#0758D6] p-6 flex flex-col items-center justify-center text-center">
                  <AlertTriangle className="w-12 h-12 text-amber-300 mb-3" />
                  <TranslatableText
                    es="YouTube ha restringido la reproducción integrada de este vídeo en este navegador."
                    hy="YouTube-ը սահմանափակել է այս տեսանյութի ներկառուցված նվագարկումը այս դիտարկիչում։"
                    darkSurface
                    className="text-option font-bold text-white text-center max-w-xl"
                  />
                  <p className="text-body-lg text-[#DBF4FF] mt-2 max-w-xl">
                    Puedes abrir el programa en YouTube o usar el modo de estudio sincronizado aquí abajo con los controles de reproducción y todos los subtítulos.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={`${episode.youtubeUrl}&t=${Math.floor(currentTime)}s`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#082A68] font-bold text-btn hover:bg-[#DBF4FF] transition-colors"
                    >
                      <ExternalLink className="w-5 h-5" />
                      <span>Abrir vídeo en YouTube</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#38BDF8] text-[#082A68] font-bold text-btn hover:bg-white transition-colors cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      <span>{isPlaying ? 'Pausar estudio sincronizado' : 'Iniciar estudio sincronizado'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* LARGE INTERACTIVE SUBTITLE BAR RIGHT BELOW VIDEO (INLINE ARMENIAN ON CLICK — NO POPUP) */}
            {showSubtitles && activeLine && (
              <div
                onClick={() => toggleInlineSubtitleTranslation(false)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleInlineSubtitleTranslation(false);
                  }
                }}
                className="p-5 sm:p-7 bg-gradient-to-r from-[#DBF4FF] via-white to-[#DBF4FF] text-[#082A68] border-t-4 border-[#38BDF8] cursor-pointer hover:from-[#CBEFFF] hover:to-[#CBEFFF] transition-colors"
                title="Pulsa esta frase para ver u ocultar la traducción al armenio justo debajo"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-lg bg-[#0758D6] text-white font-bold text-sm">
                      {activeLine.timecode}
                    </span>
                    <span className="text-sm font-bold text-[#0758D6]">{activeLine.segment}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0758D6]">
                    <Languages className="w-4 h-4" />
                    <span>
                      {inlineSubtitleOpen
                        ? 'Pulsa para ocultar la traducción y continuar'
                        : 'Pulsa la frase o cualquier palabra para ver el armenio debajo'}
                    </span>
                  </div>
                </div>

                {/* Clickable Spanish words inside huge subtitle */}
                <div className="text-subtitle-es font-extrabold text-[#082A68]">
                  <ClickableWordSentence
                    sentence={activeLine.es}
                    onWordClick={(word, hy) => {
                      if (isPlaying) pause();
                      setClickedWord({ word, hy });
                    }}
                  />
                </div>

                {/* Single clicked word instant bar directly underneath */}
                {clickedWord && (
                  <div
                    className="mt-4 p-4 rounded-2xl bg-[#0758D6] text-white flex flex-wrap items-center justify-between gap-3 animate-pop-success"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-5 h-5 text-[#38BDF8] shrink-0" />
                      <span className="text-option font-extrabold">{clickedWord.word}</span>
                      <span className="text-[#38BDF8]">→</span>
                      <span className="text-armenian font-bold">{clickedWord.hy}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setClickedWord(null)}
                      className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 font-bold text-sm cursor-pointer"
                    >
                      Ocultar palabra
                    </button>
                  </div>
                )}

                {/* Inline Armenian translation directly below the Spanish sentence (on click OR auto-show) */}
                {(inlineSubtitleOpen || autoShowArmenian) && (
                  <div
                    className="mt-4 space-y-3 animate-pop-success"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#082A68] text-white text-armenian font-semibold shadow-md">
                      {activeLine.hy}
                    </div>

                    {inlineSubtitleOpen && activeLine.notes && activeLine.notes.length > 0 && (
                      <div className="space-y-2">
                        {activeLine.notes.map((n, i) => (
                          <div key={i} className="p-3.5 rounded-2xl bg-white border border-[#0758D6]/25">
                            <div className="flex flex-wrap items-baseline gap-2.5">
                              <span className="font-extrabold text-[#0758D6] text-lg">{n.term}</span>
                              <span className="font-armenian font-bold text-[#082A68] text-lg">{n.hy}</span>
                            </div>
                            <p className="text-base text-[#082A68]/85 mt-0.5">{n.esNote}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {inlineSubtitleOpen && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setInlineSubtitleOpen(false);
                            handleRepeatFragment(activeLine);
                          }}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-sm cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Repetir fragmento</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteSubtitle(activeLine.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-bold text-sm cursor-pointer ${
                            favoriteSubtitles.includes(activeLine.id)
                              ? 'bg-amber-400 text-[#082A68]'
                              : 'bg-white border border-[#0758D6]/30 text-[#082A68] hover:bg-[#DBF4FF]'
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${favoriteSubtitles.includes(activeLine.id) ? 'fill-current' : ''}`}
                          />
                          <span>Favorito</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleInlineSubtitleTranslation(true)}
                          className="ml-auto inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border-2 border-[#0758D6] text-[#0758D6] hover:bg-[#DBF4FF] font-bold text-sm cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Ocultar y continuar</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {showSubtitles && !activeLine && lines.length > 0 && (
              <div className="p-5 sm:p-6 bg-gradient-to-r from-[#DBF4FF] via-white to-[#DBF4FF] text-[#082A68] border-t-4 border-[#38BDF8] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-lg bg-[#0758D6] text-white font-bold text-sm mb-1.5">
                    {formatTime(currentTime)} · Sintonía de inicio
                  </span>
                  <TranslatableText
                    es={`Introducción musical. Los subtítulos sincronizados comienzan en ${lines[0].timecode}.`}
                    hy={`Երաժշտական նախաբան։ Սինխրոնիզացված ենթագրերը սկսվում են ${lines[0].timecode}-ից։`}
                    className="text-option font-extrabold text-[#082A68]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => seekTo(lines[0].startSec, isPlaying)}
                  className="px-5 py-3 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-base cursor-pointer shadow"
                >
                  Ir al primer subtítulo ({lines[0].timecode})
                </button>
              </div>
            )}

            {!showSubtitles && (
              <div className="p-4 bg-[#082A68] text-center text-[#DBF4FF] text-body-lg">
                Subtítulos ocultos. Pulsa «Mostrar subtítulos» para activarlos de nuevo.
              </div>
            )}
          </div>

          {/* Full Studio Control Deck */}
          <div className="studio-panel rounded-3xl p-5 space-y-4">
            {/* Primary playback row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={isPlaying ? pause : play}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#38BDF8] hover:bg-white text-[#082A68] font-extrabold text-btn transition-colors cursor-pointer shadow-lg"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{isPlaying ? 'Pausar' : currentTime < 0.5 ? 'Iniciar' : 'Reproducir'}</span>
              </button>

              <button
                type="button"
                onClick={() => seekTo(currentTime - 5, isPlaying)}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 cursor-pointer"
                title="Retroceder 5 segundos"
              >
                <Rewind className="w-5 h-5" />
                <span>−5 s</span>
              </button>

              <button
                type="button"
                onClick={() => seekTo(currentTime + 5, isPlaying)}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 cursor-pointer"
                title="Avanzar 5 segundos"
              >
                <FastForward className="w-5 h-5" />
                <span>+5 s</span>
              </button>

              <button
                type="button"
                onClick={() => seekTo(0, isPlaying)}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 cursor-pointer"
                title="Volver al principio (0:00)"
              >
                <SkipBack className="w-4 h-4" />
                <span>Desde 0:00</span>
              </button>

              <button
                type="button"
                onClick={() => handleRepeatFragment(activeLine)}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#0758D6] hover:bg-[#38BDF8] hover:text-[#082A68] text-white font-bold text-base border border-[#38BDF8]/50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Repetir fragmento</span>
              </button>

              <span className="ml-auto font-display font-bold text-xl text-[#DBF4FF] tabular-nums">
                {formatTime(currentTime)}
              </span>
            </div>

            {/* Subtitle navigation + Fullscreen + Continue */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/15">
              <button
                type="button"
                onClick={handlePrevSubtitle}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-base cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
                <span>Subtítulo anterior</span>
              </button>

              <button
                type="button"
                onClick={handleNextSubtitle}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-base cursor-pointer"
              >
                <span>Subtítulo siguiente</span>
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-base cursor-pointer"
              >
                {showSubtitles ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showSubtitles ? 'Ocultar subtítulos' : 'Mostrar subtítulos'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleAutoShowArmenian}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold text-base transition-colors cursor-pointer ${
                  autoShowArmenian
                    ? 'bg-emerald-400 text-[#082A68]'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Languages className="w-4 h-4" />
                <span>Traducción automática visible</span>
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-base cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Pantalla completa</span>
              </button>
            </div>

            {/* Playback speed & Continue from last moment */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#DBF4FF]">Velocidad:</span>
                {SPEEDS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => changeSpeed(spd)}
                    className={`px-3.5 py-1.5 rounded-full font-bold text-sm cursor-pointer transition-colors ${
                      playbackRate === spd
                        ? 'bg-[#38BDF8] text-[#082A68]'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#DBF4FF]">Ajuste:</span>
                <button
                  type="button"
                  onClick={() => setSyncOffset((v) => Number((v - 0.5).toFixed(1)))}
                  className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
                  title="Adelantar subtítulos 0,5 s"
                >
                  −0,5 s
                </button>
                <button
                  type="button"
                  onClick={() => setSyncOffset(0)}
                  className="px-3 py-1.5 rounded-full bg-white/10 text-[#38BDF8] font-extrabold text-xs cursor-pointer"
                  title="Restablecer sincronización exacta"
                >
                  {syncOffset === 0 ? '0 s' : `${syncOffset > 0 ? '+' : ''}${syncOffset} s`}
                </button>
                <button
                  type="button"
                  onClick={() => setSyncOffset((v) => Number((v + 0.5).toFixed(1)))}
                  className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
                  title="Retrasar subtítulos 0,5 s"
                >
                  +0,5 s
                </button>
              </div>

              {savedMoment > 3 && (
                <button
                  type="button"
                  onClick={() => seekTo(savedMoment, isPlaying)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#082A68] font-extrabold text-sm cursor-pointer shadow"
                >
                  <Clock className="w-4 h-4" />
                  <span>Ir al último momento ({formatTime(savedMoment)})</span>
                </button>
              )}
            </div>
          </div>

          {/* Direct YouTube Link Note */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm text-[#DBF4FF]">
            <span>
              Total de líneas sincronizadas en este programa: <strong className="text-white">{lines.length}</strong>
            </span>
            <a
              href={`${episode.youtubeUrl}&t=${Math.floor(currentTime)}s`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-[#38BDF8] hover:text-white underline"
            >
              <span>Ver en YouTube</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Right Column: Complete Interactive Transcript (ALL 954 / 1,166 lines) */}
        <div className={mode === 'transcripcion' ? 'xl:col-span-7' : 'xl:col-span-5'}>
          <div className="studio-card-light rounded-3xl p-5 sm:p-6 flex flex-col max-h-[82vh]">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#0758D6]/15">
              <div className="flex items-center gap-2.5">
                <ListVideo className="w-6 h-6 text-[#0758D6]" />
                <h2 className="text-xl font-extrabold text-[#082A68]">
                  Transcripción completa ({filteredLines.length}/{lines.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeLine && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedSegment === 'Todos' && !searchQuery && activeIndex + 25 > visibleLimit) {
                        setVisibleLimit(activeIndex + 60);
                        window.setTimeout(() => scrollTranscriptToActive(), 50);
                      } else {
                        scrollTranscriptToActive();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-bold cursor-pointer bg-[#DBF4FF] text-[#082A68] hover:bg-[#38BDF8]/50 transition-colors"
                    title="Centrar la lista de subtítulos en la frase actual sin mover la página"
                  >
                    <Clock className="w-4 h-4 text-[#0758D6]" />
                    <span>Ir a la frase actual</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAutoScroll((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-bold cursor-pointer transition-colors ${
                    autoScroll
                      ? 'bg-[#0758D6] text-white'
                      : 'bg-[#DBF4FF] text-[#082A68] hover:bg-[#38BDF8]/40'
                  }`}
                  title="Mover solo la lista de subtítulos automáticamente sin desplazar la pantalla del vídeo"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>{autoScroll ? 'Seguir lista: activado' : 'Seguir lista: manual'}</span>
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="mt-4 relative">
              <Search className="w-5 h-5 text-[#0758D6] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(120);
                }}
                placeholder="Buscar palabra, frase o minuto en la transcripción..."
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#DBF4FF]/55 border-2 border-[#38BDF8]/40 focus:border-[#0758D6] focus:outline-none text-body-lg text-[#082A68] placeholder:text-[#082A68]/50 font-medium"
              />
            </div>

            {/* Segment Filters */}
            <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
              {segments.map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => {
                    setSelectedSegment(seg);
                    setVisibleLimit(150);
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-colors ${
                    selectedSegment === seg
                      ? 'bg-[#0758D6] text-white'
                      : 'bg-[#DBF4FF] text-[#082A68] hover:bg-[#38BDF8]/40'
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>

            {/* Independent Scrollable Transcript Lines */}
            <div
              ref={transcriptListRef}
              onWheel={() => {
                if (autoScroll) setAutoScroll(false);
              }}
              onTouchStart={() => {
                if (autoScroll) setAutoScroll(false);
              }}
              className="mt-3 flex-1 overflow-y-auto overscroll-contain space-y-2.5 pr-1"
            >
              {displayedLines.length === 0 ? (
                <div className="p-8 text-center text-[#082A68]/70 text-body-lg">
                  No se han encontrado líneas con ese filtro. Prueba con otra palabra.
                </div>
              ) : (
                displayedLines.map((line) => {
                  const isCurrent = activeLine?.id === line.id;
                  const isFav = favoriteSubtitles.includes(line.id);
                  const showInlineHy = autoShowArmenian || !!expandedInlineHy[line.id];

                  return (
                    <div
                      key={line.id}
                      ref={isCurrent ? activeTranscriptRowRef : undefined}
                      className={`p-4 rounded-2xl border-2 transition-all ${
                        isCurrent
                          ? 'bg-[#DBF4FF] border-[#0758D6] border-l-[6px] shadow-md ring-2 ring-[#38BDF8]/60'
                          : 'bg-white border-slate-200 hover:border-[#38BDF8]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => seekTo(line.startSec, isPlaying)}
                            className="px-2.5 py-1 rounded-lg bg-[#082A68] hover:bg-[#0758D6] text-white font-bold text-xs cursor-pointer tabular-nums"
                            title="Ir a este momento del vídeo"
                          >
                            {line.timecode}
                          </button>
                          {isCurrent && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0758D6] text-white font-extrabold text-xs">
                              <span
                                className={`w-2 h-2 rounded-full bg-[#38BDF8] ${
                                  isPlaying ? 'animate-pulse' : ''
                                }`}
                              />
                              <span>{isPlaying ? 'En reproducción' : 'Posición actual'}</span>
                            </span>
                          )}
                          <span className="text-xs font-bold text-[#0758D6]">{line.segment}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRepeatFragment(line)}
                            className="p-1.5 rounded-lg bg-[#DBF4FF] hover:bg-[#38BDF8] text-[#082A68] cursor-pointer"
                            title="Repetir este fragmento"
                            aria-label="Repetir este fragmento"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedInlineHy((prev) => ({ ...prev, [line.id]: !prev[line.id] }))
                            }
                            className="p-1.5 rounded-lg bg-[#DBF4FF] hover:bg-[#38BDF8] text-[#082A68] cursor-pointer"
                            title="Mostrar u ocultar traducción armenia aquí"
                            aria-label="Traducir al armenio"
                          >
                            <Languages className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteSubtitle(line.id)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              isFav
                                ? 'bg-amber-400 text-[#082A68]'
                                : 'bg-slate-100 text-slate-500 hover:bg-amber-100'
                            }`}
                            title="Guardar en favoritos"
                            aria-label="Guardar en favoritos"
                          >
                            <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleTranscriptLineTranslation(line.id)}
                        className="w-full text-left text-body-lg font-bold text-[#082A68] hover:text-[#0758D6] cursor-pointer transition-colors"
                      >
                        {line.es}
                      </button>

                      {showInlineHy && (
                        <div className="mt-2.5 space-y-2 animate-pop-success">
                          <div className="px-4 py-2.5 rounded-xl bg-[#082A68] text-white font-armenian text-base font-semibold">
                            {line.hy}
                          </div>
                          {line.notes && line.notes.length > 0 && (
                            <div className="space-y-1.5">
                              {line.notes.map((n, ni) => (
                                <div key={ni} className="px-3.5 py-2 rounded-xl bg-[#DBF4FF]/70 border border-[#38BDF8]/40 text-sm">
                                  <span className="font-extrabold text-[#0758D6]">{n.term}</span>
                                  <span className="mx-2 text-[#082A68]/60">→</span>
                                  <span className="font-armenian font-bold text-[#082A68]">{n.hy}</span>
                                  <span className="block text-[#082A68]/80 mt-0.5">{n.esNote}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Load more / Show all lines cleanly */}
              {visibleLimit < filteredLines.length && (
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((v) => v + 150)}
                    className="px-5 py-3 rounded-full bg-[#0758D6] hover:bg-[#082A68] text-white font-bold text-base cursor-pointer"
                  >
                    Cargar 150 líneas más ({filteredLines.length - visibleLimit} restantes)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleLimit(filteredLines.length)}
                    className="px-5 py-3 rounded-full bg-[#DBF4FF] hover:bg-[#38BDF8]/50 text-[#082A68] font-bold text-base cursor-pointer"
                  >
                    Mostrar todas ({filteredLines.length})
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
