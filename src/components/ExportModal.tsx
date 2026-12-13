import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Film, Loader2, X } from 'lucide-react';
import { studioAudio } from '../engine/audio';
import { exportFullHdVideo } from '../engine/exporter';
import { getTimelineMarkers } from '../engine/renderer';
import { DrawingDefinition, ExportStatus, StudioConfig } from '../types/studio';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDrawing: DrawingDefinition;
  playlistDrawings: DrawingDefinition[];
  config: StudioConfig;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  currentDrawing,
  playlistDrawings,
  config,
}) => {
  const [scope, setScope] = useState<'single' | 'playlist'>(
    playlistDrawings.length > 0 ? 'playlist' : 'single'
  );
  const [fps, setFps] = useState<30 | 60>(30);
  const [status, setStatus] = useState<ExportStatus>({ state: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setScope(playlistDrawings.length > 1 ? 'playlist' : 'single');
    }
  }, [isOpen, playlistDrawings.length]);

  useEffect(() => {
    return () => {
      if (status.state === 'ready') {
        URL.revokeObjectURL(status.blobUrl);
      }
    };
  }, [status]);

  if (!isOpen) return null;

  const targetDrawings =
    scope === 'playlist' && playlistDrawings.length > 0
      ? playlistDrawings
      : [currentDrawing];

  const estimatedTotalMs = targetDrawings.reduce(
    (sum, d) => sum + getTimelineMarkers(d, config).totalDurationMs,
    0
  );

  const handleStartExport = async () => {
    if (status.state === 'ready') {
      URL.revokeObjectURL(status.blobUrl);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setStatus({
      state: 'recording',
      progress: 0,
      currentDrawingIndex: 0,
      totalDrawings: targetDrawings.length,
      phaseLabel: `Preparando ${targetDrawings[0].namePt}...`,
    });

    try {
      const result = await exportFullHdVideo({
        drawings: targetDrawings,
        config,
        fps,
        audioEngine: studioAudio,
        signal: controller.signal,
        onProgress: (progress, drawingIndex, phaseLabel) => {
          setStatus({
            state: 'recording',
            progress,
            currentDrawingIndex: drawingIndex,
            totalDrawings: targetDrawings.length,
            phaseLabel,
          });
        },
      });
      setStatus({
        state: 'ready',
        ...result,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro desconhecido ao exportar vídeo.';
      setStatus({ state: 'error', message: msg });
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setStatus({ state: 'idle' });
  };

  const handleCloseModal = () => {
    if (status.state === 'recording') {
      abortRef.current?.abort();
    }
    setStatus({ state: 'idle' });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-[#E8705A]" />
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Exportar Vídeo Full HD
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Fechar janela"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Resolution & Specs Summary */}
          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded-lg border border-slate-200/80">
            <div className="flex items-center gap-2 font-mono-tabular">
              <span className="font-semibold text-slate-900">1920 × 1080</span>
              <span aria-hidden="true">·</span>
              <span>16:9 YouTube Kids</span>
            </div>
            <span className="font-mono-tabular text-slate-700">
              Duração: {(estimatedTotalMs / 1000).toFixed(1)}s
            </span>
          </div>

          {status.state === 'idle' || status.state === 'error' ? (
            <>
              {status.state === 'error' && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {status.message}
                </div>
              )}

              {/* Scope */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-800">
                  O que gravar no vídeo
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScope('single')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      scope === 'single'
                        ? 'border-[#E8705A] bg-[#E8705A]/8'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">Desenho atual</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {currentDrawing.namePt}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={playlistDrawings.length === 0}
                    onClick={() => setScope('playlist')}
                    className={`p-3 rounded-lg border text-left transition-colors disabled:opacity-45 cursor-pointer ${
                      scope === 'playlist'
                        ? 'border-[#E8705A] bg-[#E8705A]/8'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">Sequência completa</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {playlistDrawings.length > 0
                        ? `${playlistDrawings.length} desenho(s) na fila`
                        : 'Fila vazia'}
                    </div>
                  </button>
                </div>
              </div>

              {/* FPS */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Taxa de quadros</div>
                  <div className="text-[11px] text-slate-500">
                    30 FPS recomendado para compatibilidade máxima
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFps(30)}
                    className={`px-3 py-1 rounded text-xs font-mono-tabular font-medium cursor-pointer ${
                      fps === 30 ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    30 FPS
                  </button>
                  <button
                    type="button"
                    onClick={() => setFps(60)}
                    className={`px-3 py-1 rounded text-xs font-mono-tabular font-medium cursor-pointer ${
                      fps === 60 ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    60 FPS
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleStartExport}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#E8705A] text-white text-sm font-semibold hover:bg-[#d85e48] transition-colors cursor-pointer"
                >
                  <Film className="w-4 h-4" />
                  <span>Gerar Vídeo 1920×1080</span>
                </button>
              </div>
            </>
          ) : status.state === 'recording' ? (
            <div className="flex flex-col gap-4 py-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                  <Loader2 className="w-4 h-4 text-[#E8705A] animate-spin" />
                  <span>{status.phaseLabel}</span>
                </span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {Math.round(status.progress * 100)}%
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E8705A] transition-all duration-150"
                  style={{ width: `${Math.round(status.progress * 100)}%` }}
                />
              </div>

              <p className="text-xs text-slate-500">
                Renderizando quadros 1920×1080 e áudio sincronizado em tempo real. Mantenha esta aba aberta até concluir.
              </p>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar gravação
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Vídeo 1920×1080 pronto</span>
                </span>
                <span className="font-mono-tabular">
                  {(status.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>

              <video
                src={status.blobUrl}
                controls
                className="w-full aspect-video rounded-lg border border-slate-200 bg-slate-900"
              />

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStatus({ state: 'idle' })}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Gravar outro
                </button>
                <a
                  href={status.blobUrl}
                  download={status.filename}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#E8705A] text-white text-sm font-semibold hover:bg-[#d85e48] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Vídeo</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
