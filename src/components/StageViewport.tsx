import React, { useEffect, useRef } from 'react';
import { Pause, Play, Repeat, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  getTimelineMarkers,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  renderStudioFrame,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../engine/renderer';
import { DrawingDefinition, StudioConfig } from '../types/studio';

interface StageViewportProps {
  drawing: DrawingDefinition;
  config: StudioConfig;
  currentTimeMs: number;
  isPlaying: boolean;
  autoCycle: boolean;
  editorMode: boolean;
  selectedPartId: string | null;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleAuto: () => void;
  onSeek: (timeMs: number) => void;
  onToggleSound: () => void;
  onSelectPart: (partId: string | null) => void;
  onMovePart: (partId: string, x: number, y: number) => void;
}

function formatSec(ms: number): string {
  const sec = Math.max(0, ms / 1000);
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${rem}`;
}

export const StageViewport: React.FC<StageViewportProps> = ({
  drawing,
  config,
  currentTimeMs,
  isPlaying,
  autoCycle,
  editorMode,
  selectedPartId,
  onTogglePlay,
  onRestart,
  onToggleAuto,
  onSeek,
  onToggleSound,
  onSelectPart,
  onMovePart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{
    partId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const markers = getTimelineMarkers(drawing, config);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderStudioFrame(ctx, {
      drawing,
      config,
      currentTimeMs,
      selectedPartId: editorMode ? selectedPartId : null,
      assembledOverride: editorMode,
    });
  }, [drawing, config, currentTimeMs, editorMode, selectedPartId]);

  const toLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editorMode) return;
    const { x, y } = toLogicalCoords(e);

    // Hit-test parts from top layer down
    let hitPart = null;
    for (let i = drawing.parts.length - 1; i >= 0; i--) {
      const p = drawing.parts[i];
      const dx = x - p.x;
      const dy = y - p.y;
      let hitRadius = 40;
      if (p.shape.type === 'circle' || p.shape.type === 'halfTop' || p.shape.type === 'halfBottom') {
        hitRadius = Math.max(24, p.shape.r);
      } else if (p.shape.type === 'ellipse') {
        hitRadius = Math.max(p.shape.rx, p.shape.ry);
      } else if (p.shape.type === 'roundedRect') {
        hitRadius = Math.max(p.shape.w, p.shape.h) * 0.55;
      } else if (p.shape.type === 'star') {
        hitRadius = p.shape.outerR;
      } else if (p.shape.type === 'heart') {
        hitRadius = p.shape.size * 1.1;
      }
      if (Math.hypot(dx, dy) <= hitRadius) {
        hitPart = p;
        break;
      }
    }

    if (hitPart) {
      onSelectPart(hitPart.id);
      dragStateRef.current = {
        partId: hitPart.id,
        offsetX: x - hitPart.x,
        offsetY: y - hitPart.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      onSelectPart(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editorMode || !dragStateRef.current) return;
    const { x, y } = toLogicalCoords(e);
    const nextX = Math.round(Math.max(40, Math.min(LOGICAL_WIDTH - 40, x - dragStateRef.current.offsetX)));
    const nextY = Math.round(Math.max(40, Math.min(LOGICAL_HEIGHT - 40, y - dragStateRef.current.offsetY)));
    onMovePart(dragStateRef.current.partId, nextX, nextY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
        <canvas
          ref={canvasRef}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`w-full h-full block ${editorMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
          aria-label={`Prévia 1920 por 1080 do desenho ${drawing.namePt}`}
        />

        {editorMode && (
          <div className="absolute bottom-3 left-3 bg-slate-900/80 text-white text-xs px-3 py-1.5 rounded-md pointer-events-none">
            Modo Editor ativo — clique e arraste qualquer peça para reposicionar
          </div>
        )}
      </div>

      {/* Transport & Timeline Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={editorMode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E8705A] text-white text-sm font-semibold hover:bg-[#d85e48] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying && !editorMode ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Reproduzir</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Montar de novo</span>
            </button>

            <button
              type="button"
              onClick={onToggleAuto}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoCycle
                  ? 'border-[#E8705A] bg-[#E8705A]/10 text-[#C24D38]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Repeat className="w-4 h-4" />
              <span>{autoCycle ? 'Auto: ligado' : 'Auto: desligado'}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-mono-tabular">
              <span>1920×1080</span>
              <span aria-hidden="true">·</span>
              <span>16:9</span>
              <span aria-hidden="true">·</span>
              <span>{drawing.parts.length} peças</span>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              title={config.soundEffects ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {config.soundEffects ? (
                <Volume2 className="w-4 h-4 text-[#E8705A]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{config.soundEffects ? 'Som ligado' : 'Mudo'}</span>
            </button>
          </div>
        </div>

        {/* Scrubbable Timeline */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono-tabular text-slate-500 w-12 shrink-0">
            {formatSec(currentTimeMs)}
          </span>
          <input
            type="range"
            min={0}
            max={markers.totalDurationMs}
            step={20}
            value={Math.min(currentTimeMs, markers.totalDurationMs)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Linha do tempo da animação"
            className="studio-slider flex-1"
          />
          <span className="text-xs font-mono-tabular text-slate-500 w-12 text-right shrink-0">
            {formatSec(markers.totalDurationMs)}
          </span>
        </div>
      </div>
    </div>
  );
};
