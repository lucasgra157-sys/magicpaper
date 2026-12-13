import { DrawingDefinition, StudioConfig } from '../types/studio';
import { StudioAudioEngine } from './audio';
import {
  getTimelineMarkers,
  renderStudioFrame,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from './renderer';

export interface ExportRequest {
  drawings: DrawingDefinition[];
  config: StudioConfig;
  fps: 30 | 60;
  audioEngine: StudioAudioEngine;
  onProgress: (progress: number, drawingIndex: number, phaseLabel: string) => void;
  signal: AbortSignal;
}

export interface ExportResult {
  blobUrl: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

function pickSupportedMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function exportFullHdVideo(req: ExportRequest): Promise<ExportResult> {
  const { drawings, config, fps, audioEngine, onProgress, signal } = req;
  if (drawings.length === 0) {
    throw new Error('Selecione ao menos um desenho para exportar.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível neste navegador.');
  }

  const timelines = drawings.map((d) => getTimelineMarkers(d, config));
  const totalMs = timelines.reduce((acc, t) => acc + t.totalDurationMs, 0);

  const canvasStream = canvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  const hasAudio = config.soundEffects || config.backgroundMusic;
  let audioTrack: MediaStreamTrack | null = null;
  if (hasAudio) {
    // Mute live speakers during recording so user doesn't hear duplicate audio if preview is paused
    audioTrack = audioEngine.getExportAudioTrack(true);
    if (audioTrack) {
      tracks.push(audioTrack);
    }
  }

  const combinedStream = new MediaStream(tracks);
  const { mimeType, ext } = pickSupportedMimeType();

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 10_000_000, // 10 Mbps crisp 1080p
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('Falha ao codificar o vídeo 1920×1080.'));
    };
  });

  // Render first frame before starting recorder
  renderStudioFrame(ctx, {
    drawing: drawings[0],
    config,
    currentTimeMs: 0,
  });

  if (config.backgroundMusic) {
    audioEngine.startBackgroundMusic(config.musicVolume);
  }

  recorder.start(250);

  const triggeredStart = new Set<string>();
  const triggeredLand = new Set<string>();
  const triggeredLetter = new Set<string>();
  const triggeredDone = new Set<number>();

  const startWallMs = performance.now();

  try {
    await new Promise<void>((resolve, reject) => {
      const step = () => {
        if (signal.aborted) {
          reject(new Error('Exportação cancelada pelo usuário.'));
          return;
        }

        const elapsedTotal = performance.now() - startWallMs;
        if (elapsedTotal >= totalMs) {
          // Draw exact final frame
          const lastIdx = drawings.length - 1;
          renderStudioFrame(ctx, {
            drawing: drawings[lastIdx],
            config,
            currentTimeMs: timelines[lastIdx].totalDurationMs,
          });
          onProgress(1, lastIdx, 'Finalizando arquivo 1920×1080...');
          resolve();
          return;
        }

        // Determine which drawing in the sequence we're in
        let accum = 0;
        let activeIdx = 0;
        let localTimeMs = 0;
        for (let i = 0; i < drawings.length; i++) {
          const dur = timelines[i].totalDurationMs;
          if (elapsedTotal < accum + dur || i === drawings.length - 1) {
            activeIdx = i;
            localTimeMs = elapsedTotal - accum;
            break;
          }
          accum += dur;
        }

        const activeDrawing = drawings[activeIdx];
        const markers = timelines[activeIdx];

        // Trigger procedural audio events cleanly in sync
        if (config.soundEffects) {
          markers.pieceStarts.forEach((sMs, pIdx) => {
            const key = `${activeIdx}-${pIdx}`;
            if (localTimeMs >= sMs && !triggeredStart.has(key)) {
              triggeredStart.add(key);
              audioEngine.playPaperWhoosh(0);
            }
            const landMs = markers.pieceEnds[pIdx] - 90;
            if (localTimeMs >= landMs && !triggeredLand.has(key)) {
              triggeredLand.add(key);
              audioEngine.playPieceLandPop(pIdx, 0);
            }
          });

          markers.letterStarts.forEach((lMs, lIdx) => {
            const key = `${activeIdx}-${lIdx}`;
            if (localTimeMs >= lMs && !triggeredLetter.has(key)) {
              triggeredLetter.add(key);
              audioEngine.playLetterChime(lIdx, 0);
            }
          });

          if (localTimeMs >= markers.completeChimeMs && !triggeredDone.has(activeIdx)) {
            triggeredDone.add(activeIdx);
            audioEngine.playCompleteFanfare(0);
          }
        }

        renderStudioFrame(ctx, {
          drawing: activeDrawing,
          config,
          currentTimeMs: localTimeMs,
        });

        const phaseLabel =
          localTimeMs < markers.assemblyEndMs
            ? `Montando ${activeDrawing.namePt}...`
            : `Soletrando ${activeDrawing.namePt}...`;

        onProgress(Math.min(0.99, elapsedTotal / totalMs), activeIdx, phaseLabel);

        setTimeout(() => requestAnimationFrame(step), 1000 / fps);
      };

      requestAnimationFrame(step);
    });
  } finally {
    audioEngine.stopBackgroundMusic();
  }

  // Brief tail so final frame + fanfare settle cleanly
  await new Promise((r) => setTimeout(r, 250));

  if (recorder.state !== 'inactive') {
    recorder.stop();
  }

  const blob = await recordingDone;
  const blobUrl = URL.createObjectURL(blob);
  const slug =
    drawings.length === 1
      ? drawings[0].namePt.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      : `colecao-kids-${drawings.length}-desenhos`;

  return {
    blobUrl,
    filename: `papelmagico-${slug}-1920x1080.${ext}`,
    mimeType,
    sizeBytes: blob.size,
  };
}
