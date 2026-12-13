import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import { DrawingsPanel } from './components/DrawingsPanel';
import { ExportModal } from './components/ExportModal';
import { SeoThumbnailWorkspace } from './components/SeoThumbnailWorkspace';
import { ShapeEditorPanel } from './components/ShapeEditorPanel';
import { StageViewport } from './components/StageViewport';
import { StylePanel } from './components/StylePanel';
import { TimingAudioPanel } from './components/TimingAudioPanel';
import { CRAFT_PALETTE, INITIAL_DRAWINGS, PAPER_STYLE_PRESETS, SCENE_PRESETS } from './data/drawings';
import { studioAudio } from './engine/audio';
import { getTimelineMarkers } from './engine/renderer';
import { DrawingDefinition, ShapeGeometry, ShapePart, StudioConfig } from './types/studio';

type StudioTab = 'drawings' | 'style' | 'timing' | 'editor' | 'seo';

const DEFAULT_CONFIG: StudioConfig = {
  sceneId: 'wood-light',
  paperStyleId: 'cardstock',
  cardLanguage: 'pt',
  customWord: '',
  cardPosition: 'top-left',
  stickerBorder: false,
  shadowDepth: 1.0,
  pieceDelayMs: 760,
  pieceDurationMs: 1250,
  letterDelayMs: 560,
  holdEndMs: 2800,
  soundEffects: true,
  backgroundMusic: false,
  musicVolume: 0.45,
  showStageGuide: false,
};

const MAX_PLAYLIST_DRAWINGS = 10;

export function App() {
  const [drawings, setDrawings] = useState<DrawingDefinition[]>(INITIAL_DRAWINGS);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string>(INITIAL_DRAWINGS[0].id);
  const [playlistIds, setPlaylistIds] = useState<string[]>(() =>
    INITIAL_DRAWINGS.slice(0, MAX_PLAYLIST_DRAWINGS).map((d) => d.id)
  );
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_CONFIG);
  const [activeTab, setActiveTab] = useState<StudioTab>('style');

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [currentTimeMs, setCurrentTimeMs] = useState<number>(0);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  const currentDrawing = useMemo(
    () => drawings.find((d) => d.id === selectedDrawingId) ?? drawings[0],
    [drawings, selectedDrawingId]
  );

  const playlistDrawings = useMemo(
    () =>
      playlistIds
        .map((id) => drawings.find((d) => d.id === id))
        .filter((d): d is DrawingDefinition => Boolean(d)),
    [playlistIds, drawings]
  );

  const editorMode = activeTab === 'editor';
  const stagePaused = editorMode || activeTab === 'seo' || isExportOpen;
  const markers = useMemo(
    () => getTimelineMarkers(currentDrawing, config),
    [currentDrawing, config]
  );

  // Refs for accurate animation loop & audio event triggering
  const lastFrameRef = useRef<number | null>(null);
  const timeRef = useRef<number>(0);
  const triggeredRef = useRef<{
    drawingId: string;
    starts: Set<number>;
    lands: Set<number>;
    letters: Set<number>;
    done: boolean;
  }>({
    drawingId: currentDrawing.id,
    starts: new Set(),
    lands: new Set(),
    letters: new Set(),
    done: false,
  });

  const resetAudioTriggers = useCallback((drawingId: string) => {
    triggeredRef.current = {
      drawingId,
      starts: new Set(),
      lands: new Set(),
      letters: new Set(),
      done: false,
    };
  }, []);

  const handleSelectDrawing = useCallback(
    (id: string) => {
      setSelectedDrawingId(id);
      setSelectedPartId(null);
      timeRef.current = 0;
      setCurrentTimeMs(0);
      resetAudioTriggers(id);
      if (activeTab !== 'editor') {
        setIsPlaying(true);
      }
    },
    [activeTab, resetAudioTriggers]
  );

  const handleRestart = useCallback(() => {
    timeRef.current = 0;
    setCurrentTimeMs(0);
    resetAudioTriggers(currentDrawing.id);
    if (activeTab === 'editor') {
      setActiveTab('drawings');
    }
    setIsPlaying(true);
  }, [activeTab, currentDrawing.id, resetAudioTriggers]);

  const handleTogglePlay = useCallback(() => {
    studioAudio.ensureContext();
    setIsPlaying((prev) => {
      const next = !prev;
      if (next && timeRef.current >= markers.totalDurationMs - 40) {
        timeRef.current = 0;
        setCurrentTimeMs(0);
        resetAudioTriggers(currentDrawing.id);
      }
      return next;
    });
  }, [currentDrawing.id, markers.totalDurationMs, resetAudioTriggers]);

  const handleSeek = useCallback(
    (ms: number) => {
      timeRef.current = ms;
      setCurrentTimeMs(ms);
      // Mark past audio triggers so scrubbing doesn't fire everything at once
      const trig = {
        drawingId: currentDrawing.id,
        starts: new Set<number>(),
        lands: new Set<number>(),
        letters: new Set<number>(),
        done: ms >= markers.completeChimeMs,
      };
      markers.pieceStarts.forEach((s, i) => {
        if (ms >= s) trig.starts.add(i);
        if (ms >= markers.pieceEnds[i] - 90) trig.lands.add(i);
      });
      markers.letterStarts.forEach((l, i) => {
        if (ms >= l) trig.letters.add(i);
      });
      triggeredRef.current = trig;
    },
    [currentDrawing.id, markers]
  );

  // Background music lifecycle for live preview
  useEffect(() => {
    if (isPlaying && !stagePaused && config.backgroundMusic) {
      studioAudio.startBackgroundMusic(config.musicVolume);
    } else {
      studioAudio.stopBackgroundMusic();
    }
    return () => {
      studioAudio.stopBackgroundMusic();
    };
  }, [isPlaying, stagePaused, config.backgroundMusic, config.musicVolume]);

  // Playback RAF loop
  useEffect(() => {
    if (!isPlaying || stagePaused) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(80, now - lastFrameRef.current);
      lastFrameRef.current = now;

      const nextTime = timeRef.current + dt;
      timeRef.current = nextTime;

      if (triggeredRef.current.drawingId !== currentDrawing.id) {
        resetAudioTriggers(currentDrawing.id);
      }

      // Procedural SFX sync (only plays if AudioContext unlocked by user interaction)
      if (config.soundEffects) {
        const trig = triggeredRef.current;
        markers.pieceStarts.forEach((startMs, idx) => {
          if (nextTime >= startMs && !trig.starts.has(idx)) {
            trig.starts.add(idx);
            studioAudio.playPaperWhoosh(0);
          }
          const landMs = markers.pieceEnds[idx] - 90;
          if (nextTime >= landMs && !trig.lands.has(idx)) {
            trig.lands.add(idx);
            studioAudio.playPieceLandPop(idx, 0);
          }
        });

        markers.letterStarts.forEach((lMs, idx) => {
          if (nextTime >= lMs && !trig.letters.has(idx)) {
            trig.letters.add(idx);
            studioAudio.playLetterChime(idx, 0);
          }
        });

        if (nextTime >= markers.completeChimeMs && !trig.done) {
          trig.done = true;
          studioAudio.playCompleteFanfare(0);
        }
      }

      if (nextTime >= markers.totalDurationMs) {
        if (autoCycle) {
          const cycleList =
            playlistDrawings.length > 1 ? playlistDrawings : drawings;
          const idx = cycleList.findIndex((d) => d.id === currentDrawing.id);
          const nextDrawing = cycleList[(idx + 1) % cycleList.length];
          timeRef.current = 0;
          setCurrentTimeMs(0);
          resetAudioTriggers(nextDrawing.id);
          setSelectedDrawingId(nextDrawing.id);
        } else {
          timeRef.current = markers.totalDurationMs;
          setCurrentTimeMs(markers.totalDurationMs);
          setIsPlaying(false);
        }
        return;
      }

      setCurrentTimeMs(nextTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    stagePaused,
    autoCycle,
    config.soundEffects,
    currentDrawing.id,
    drawings,
    playlistDrawings,
    markers,
    resetAudioTriggers,
  ]);

  // Config updater
  const updateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  // Drawing editor handlers
  const handleCreateNewDrawing = () => {
    const customCount =
      drawings.filter((d) => d.category === 'Personalizado').length + 1;
    const newId = `custom-${Date.now()}`;
    const newDrawing: DrawingDefinition = {
      id: newId,
      namePt: `Desenho ${customCount}`,
      nameEn: `Shape ${customCount}`,
      category: 'Personalizado',
      parts: [
        {
          id: `${newId}-p1`,
          label: 'Círculo Central',
          shape: { type: 'circle', r: 75 },
          color: CRAFT_PALETTE.coral,
          x: 420,
          y: 225,
          rotation: 0,
        },
        {
          id: `${newId}-p2`,
          label: 'Estrela',
          shape: { type: 'star', outerR: 38, innerR: 18, pointsCount: 5 },
          color: CRAFT_PALETTE.yellow,
          x: 420,
          y: 225,
          rotation: 0,
        },
      ],
    };
    setDrawings((prev) => [newDrawing, ...prev]);
    setSelectedDrawingId(newId);
    setSelectedPartId(newDrawing.parts[0].id);
    setActiveTab('editor');
  };

  const updateCurrentDrawing = useCallback(
    (updater: (d: DrawingDefinition) => DrawingDefinition) => {
      setDrawings((prev) =>
        prev.map((d) => (d.id === currentDrawing.id ? updater(d) : d))
      );
    },
    [currentDrawing.id]
  );

  const handleMovePart = useCallback(
    (partId: string, x: number, y: number) => {
      updateCurrentDrawing((d) => ({
        ...d,
        parts: d.parts.map((p) => (p.id === partId ? { ...p, x, y } : p)),
      }));
    },
    [updateCurrentDrawing]
  );

  const handleUpdatePart = useCallback(
    (partId: string, patch: Partial<ShapePart>) => {
      updateCurrentDrawing((d) => ({
        ...d,
        parts: d.parts.map((p) => (p.id === partId ? { ...p, ...patch } : p)),
      }));
    },
    [updateCurrentDrawing]
  );

  const handleAddPart = useCallback(
    (shape: ShapeGeometry, label: string) => {
      const paletteCycle = [
        CRAFT_PALETTE.coral,
        CRAFT_PALETTE.teal,
        CRAFT_PALETTE.yellow,
        CRAFT_PALETTE.purple,
        CRAFT_PALETTE.skyBlue,
      ];
      const newPart: ShapePart = {
        id: `part-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label,
        shape,
        color: paletteCycle[currentDrawing.parts.length % paletteCycle.length],
        x: 420,
        y: 225,
        rotation: 0,
      };
      updateCurrentDrawing((d) => ({
        ...d,
        parts: [...d.parts, newPart],
      }));
      setSelectedPartId(newPart.id);
    },
    [currentDrawing.parts.length, updateCurrentDrawing]
  );

  const handleMoveLayer = useCallback(
    (partId: string, dir: -1 | 1) => {
      updateCurrentDrawing((d) => {
        const idx = d.parts.findIndex((p) => p.id === partId);
        if (idx < 0) return d;
        const target = idx + dir;
        if (target < 0 || target >= d.parts.length) return d;
        const next = [...d.parts];
        const [item] = next.splice(idx, 1);
        next.splice(target, 0, item);
        return { ...d, parts: next };
      });
    },
    [updateCurrentDrawing]
  );

  const handleDuplicatePart = useCallback(
    (partId: string) => {
      const src = currentDrawing.parts.find((p) => p.id === partId);
      if (!src) return;
      const copy: ShapePart = {
        ...src,
        id: `part-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: `${src.label} (cópia)`,
        x: Math.min(740, src.x + 24),
        y: Math.min(400, src.y + 24),
      };
      updateCurrentDrawing((d) => ({
        ...d,
        parts: [...d.parts, copy],
      }));
      setSelectedPartId(copy.id);
    },
    [currentDrawing.parts, updateCurrentDrawing]
  );

  const handleDeletePart = useCallback(
    (partId: string) => {
      updateCurrentDrawing((d) => ({
        ...d,
        parts: d.parts.filter((p) => p.id !== partId),
      }));
      if (selectedPartId === partId) {
        setSelectedPartId(null);
      }
    },
    [selectedPartId, updateCurrentDrawing]
  );

  const activeSceneName =
    SCENE_PRESETS.find((s) => s.id === config.sceneId)?.name ?? '';
  const activePaperName =
    PAPER_STYLE_PRESETS.find((p) => p.id === config.paperStyleId)?.name ?? '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: Brand wordmark — 4 concise single-line links — 1 primary CTA */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('drawings');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            PapelMágico Studio
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('drawings')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === 'drawings'
                  ? 'border-[#E8705A] text-slate-900'
                  : 'border-transparent'
              }`}
            >
              Desenhos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('style')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === 'style'
                  ? 'border-[#E8705A] text-slate-900'
                  : 'border-transparent'
              }`}
            >
              Cenário e Papel
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timing')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === 'timing'
                  ? 'border-[#E8705A] text-slate-900'
                  : 'border-transparent'
              }`}
            >
              Cartão e Som
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === 'editor'
                  ? 'border-[#E8705A] text-slate-900'
                  : 'border-transparent'
              }`}
            >
              Editor de Formas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('seo')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                activeTab === 'seo'
                  ? 'border-[#E8705A] text-slate-900'
                  : 'border-transparent'
              }`}
            >
              SEO e Thumbnail
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                studioAudio.ensureContext();
                setIsPlaying(false);
                setIsExportOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E8705A] text-white text-xs sm:text-sm font-semibold hover:bg-[#d85e48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="w-4 h-4" />
              <span>Exportar 1920×1080</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Workspace Switcher */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'drawings', label: 'Desenhos' },
            { id: 'style', label: 'Cenário' },
            { id: 'timing', label: 'Cartão' },
            { id: 'editor', label: 'Editor' },
            { id: 'seo', label: 'SEO e Thumb' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#E8705A] text-white'
                : 'text-slate-600 bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Two-Zone Sandbox Layout */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
        {activeTab === 'seo' ? (
          <SeoThumbnailWorkspace
            currentDrawing={currentDrawing}
            playlistDrawings={playlistDrawings}
            config={config}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_420px] gap-6 items-start">
          {/* Left Zone: Interactive 1920x1080 Stage + Quick Drawing Switcher */}
          <div className="flex flex-col gap-4 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {currentDrawing.namePt}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{activeSceneName}</span>
                <span aria-hidden="true">·</span>
                <span>{activePaperName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">1920×1080</span>
              </div>
            </div>

            <StageViewport
              drawing={currentDrawing}
              config={config}
              currentTimeMs={currentTimeMs}
              isPlaying={isPlaying}
              autoCycle={autoCycle}
              editorMode={editorMode}
              selectedPartId={selectedPartId}
              onTogglePlay={handleTogglePlay}
              onRestart={handleRestart}
              onToggleAuto={() => setAutoCycle((a) => !a)}
              onSeek={handleSeek}
              onToggleSound={() => {
                studioAudio.ensureContext();
                updateConfig({ soundEffects: !config.soundEffects });
              }}
              onSelectPart={setSelectedPartId}
              onMovePart={handleMovePart}
            />

            {/* Quick Bar matching the reference attachment */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {drawings.map((d) => {
                const active = d.id === currentDrawing.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDrawing(d.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#E8705A] border-[#E8705A] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {d.namePt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Zone: Studio Control Deck */}
          <aside className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {/* Compact Tab Bar */}
            <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 p-1 gap-1">
              {(
                [
                  { id: 'drawings', label: 'Desenhos' },
                  { id: 'style', label: 'Cenário' },
                  { id: 'timing', label: 'Cartão' },
                  { id: 'editor', label: 'Editor' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-4 sm:p-5 max-h-[calc(100vh-200px)] overflow-y-auto">
              {activeTab === 'drawings' && (
                <DrawingsPanel
                  drawings={drawings}
                  selectedDrawingId={currentDrawing.id}
                  playlistIds={playlistIds}
                  onSelectDrawing={handleSelectDrawing}
                  onCreateNewDrawing={handleCreateNewDrawing}
                  onAddToPlaylist={(id) =>
                    setPlaylistIds((prev) =>
                      prev.length >= MAX_PLAYLIST_DRAWINGS ? prev : [...prev, id]
                    )
                  }
                  onRemoveFromPlaylist={(idx) =>
                    setPlaylistIds((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onMovePlaylistItem={(idx, dir) =>
                    setPlaylistIds((prev) => {
                      const target = idx + dir;
                      if (target < 0 || target >= prev.length) return prev;
                      const copy = [...prev];
                      const [item] = copy.splice(idx, 1);
                      copy.splice(target, 0, item);
                      return copy;
                    })
                  }
                  onClearPlaylist={() => setPlaylistIds([])}
                  onFillPlaylistTen={() =>
                    setPlaylistIds((prev) => {
                      const remaining = drawings
                        .map((d) => d.id)
                        .filter((id) => !prev.includes(id));
                      return [...prev, ...remaining].slice(0, MAX_PLAYLIST_DRAWINGS);
                    })
                  }
                />
              )}

              {activeTab === 'style' && (
                <StylePanel config={config} onChange={updateConfig} />
              )}

              {activeTab === 'timing' && (
                <TimingAudioPanel config={config} onChange={updateConfig} />
              )}

              {activeTab === 'editor' && (
                <ShapeEditorPanel
                  drawing={currentDrawing}
                  selectedPartId={selectedPartId}
                  showGuide={config.showStageGuide}
                  onToggleGuide={() =>
                    updateConfig({ showStageGuide: !config.showStageGuide })
                  }
                  onSelectPart={setSelectedPartId}
                  onUpdateDrawingMeta={(namePt, nameEn) =>
                    updateCurrentDrawing((d) => ({ ...d, namePt, nameEn }))
                  }
                  onAddPart={handleAddPart}
                  onUpdatePart={handleUpdatePart}
                  onMoveLayer={handleMoveLayer}
                  onDuplicatePart={handleDuplicatePart}
                  onDeletePart={handleDeletePart}
                />
              )}
            </div>
          </aside>
        </div>
        )}
      </main>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        currentDrawing={currentDrawing}
        playlistDrawings={playlistDrawings}
        config={config}
      />
    </div>
  );
}

export default App;
