import {
  DrawingDefinition,
  PaperStyleId,
  ShapeGeometry,
  ShapePart,
  StudioConfig,
} from '../types/studio';
import { getSceneCanvas } from './scenes';
import { getPaperTextureCanvas } from './textures';

export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;
export const LOGICAL_WIDTH = 800;
export const LOGICAL_HEIGHT = 450;
export const LOGICAL_SCALE = STAGE_WIDTH / LOGICAL_WIDTH; // 2.4

const INITIAL_WAIT_MS = 950;
const POST_ASSEMBLY_PAUSE_MS = 650;

export function getDisplayWord(drawing: DrawingDefinition, config: StudioConfig): string {
  if (config.cardLanguage === 'hidden') return '';
  if (config.cardLanguage === 'pt') return drawing.namePt;
  if (config.cardLanguage === 'en') return drawing.nameEn;
  return config.customWord.trim() || drawing.namePt;
}

export interface TimelineMarkers {
  initialWaitMs: number;
  pieceStarts: number[];
  pieceEnds: number[];
  assemblyEndMs: number;
  letterStarts: number[];
  completeChimeMs: number;
  totalDurationMs: number;
}

export function getTimelineMarkers(
  drawing: DrawingDefinition,
  config: StudioConfig
): TimelineMarkers {
  const count = drawing.parts.length;
  const pieceStarts: number[] = [];
  const pieceEnds: number[] = [];

  for (let i = 0; i < count; i++) {
    const start = INITIAL_WAIT_MS + i * config.pieceDelayMs;
    pieceStarts.push(start);
    pieceEnds.push(start + config.pieceDurationMs);
  }

  const assemblyEndMs =
    count > 0
      ? pieceEnds[count - 1] + POST_ASSEMBLY_PAUSE_MS
      : INITIAL_WAIT_MS + POST_ASSEMBLY_PAUSE_MS;

  const word = getDisplayWord(drawing, config);
  const chars = [...word];
  const letterStarts = chars.map(
    (_, idx) => assemblyEndMs + idx * config.letterDelayMs
  );

  const lettersFinishMs =
    letterStarts.length > 0
      ? letterStarts[letterStarts.length - 1] + 350
      : assemblyEndMs;

  const completeChimeMs = lettersFinishMs + 120;
  const totalDurationMs = lettersFinishMs + config.holdEndMs;

  return {
    initialWaitMs: INITIAL_WAIT_MS,
    pieceStarts,
    pieceEnds,
    assemblyEndMs,
    letterStarts,
    completeChimeMs,
    totalDurationMs,
  };
}

// Cubic bezier solver matching cubic-bezier(0.3, 1.25, 0.5, 1) from reference
function sampleCubicBezier(p1x: number, p1y: number, p2x: number, p2y: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const bezX = (t: number) =>
    3 * (1 - t) * (1 - t) * t * p1x + 3 * (1 - t) * t * t * p2x + t * t * t;
  const bezY = (t: number) =>
    3 * (1 - t) * (1 - t) * t * p1y + 3 * (1 - t) * t * t * p2y + t * t * t;

  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 12; i++) {
    const curX = bezX(t);
    if (Math.abs(curX - x) < 1e-4) break;
    if (curX < x) lo = t;
    else hi = t;
    t = (lo + hi) * 0.5;
  }
  return bezY(t);
}

export function easePaperBounce(t: number): number {
  return sampleCubicBezier(0.3, 1.25, 0.5, 1, Math.max(0, Math.min(1, t)));
}

export function getScatterPosition(
  index: number,
  cardPosition: 'top-left' | 'top-right'
): { x: number; y: number; rotation: number } {
  const left = index % 2 === 0;
  const x = left
    ? 68 + ((index * 47) % 125)
    : 618 + ((index * 53) % 115);

  // Keep scattered pieces clear of the flashcard area
  let y = 68 + ((index * 97) % 315);
  if ((left && cardPosition === 'top-left') || (!left && cardPosition === 'top-right')) {
    y = 242 + ((index * 67) % 155);
  }

  const rotation = ((index * 67) % 360) - 180;
  return { x, y, rotation };
}

export function traceShapePath(ctx: CanvasRenderingContext2D, shape: ShapeGeometry): void {
  ctx.beginPath();
  if (shape.type === 'circle') {
    ctx.arc(0, 0, shape.r, 0, Math.PI * 2);
  } else if (shape.type === 'ellipse') {
    ctx.ellipse(0, 0, shape.rx, shape.ry, 0, 0, Math.PI * 2);
  } else if (shape.type === 'halfTop') {
    ctx.arc(0, 0, shape.r, Math.PI, 0, false);
    ctx.closePath();
  } else if (shape.type === 'halfBottom') {
    ctx.arc(0, 0, shape.r, 0, Math.PI, false);
    ctx.closePath();
  } else if (shape.type === 'roundedRect') {
    const x = -shape.w / 2;
    const y = -shape.h / 2;
    const r = Math.min(shape.rx ?? shape.h / 2, shape.w / 2, shape.h / 2);
    ctx.roundRect(x, y, shape.w, shape.h, r);
  } else if (shape.type === 'triangle') {
    shape.points.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  } else if (shape.type === 'star') {
    const total = shape.pointsCount * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? shape.outerR : shape.innerR;
      const ang = (i * Math.PI) / shape.pointsCount - Math.PI / 2;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape.type === 'heart') {
    const s = shape.size;
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.1, -s * 0.35, -s, -s * 0.25, -s, s * 0.2);
    ctx.bezierCurveTo(-s, s * 0.65, -s * 0.3, s * 0.9, 0, s * 1.15);
    ctx.bezierCurveTo(s * 0.3, s * 0.9, s, s * 0.65, s, s * 0.2);
    ctx.bezierCurveTo(s, -s * 0.25, s * 0.1, -s * 0.35, 0, s * 0.35);
    ctx.closePath();
  }
}

function drawPaperPiece(
  ctx: CanvasRenderingContext2D,
  part: ShapePart,
  x: number,
  y: number,
  rotationDeg: number,
  liftFactor: number,
  paperStyle: PaperStyleId,
  stickerBorder: boolean,
  shadowDepth: number,
  isSelected = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  const scaleBoost = 1 + 0.08 * liftFactor;
  ctx.scale(scaleBoost, scaleBoost);

  // Drop shadow on tabletop
  if (shadowDepth > 0.01) {
    ctx.save();
    ctx.shadowColor = `rgba(38, 22, 8, ${0.32 * Math.min(1.2, shadowDepth)})`;
    ctx.shadowBlur = (5 + liftFactor * 14) * shadowDepth;
    ctx.shadowOffsetX = (2 + liftFactor * 5) * shadowDepth;
    ctx.shadowOffsetY = (4 + liftFactor * 14) * shadowDepth;

    traceShapePath(ctx, part.shape);
    if (stickerBorder) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = part.color;
    ctx.fill();
    ctx.restore();
  } else if (stickerBorder) {
    traceShapePath(ctx, part.shape);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Main shape fill
  traceShapePath(ctx, part.shape);
  ctx.fillStyle = part.color;
  ctx.fill();

  // Clip and apply realistic paper texture + inner edge highlight
  ctx.save();
  traceShapePath(ctx, part.shape);
  ctx.clip();

  const texCanvas = getPaperTextureCanvas(paperStyle);
  const pattern = ctx.createPattern(texCanvas, 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    // Cover generous bounding box around local origin
    ctx.fillRect(-260, -260, 520, 520);
  }

  // Corrugated paper thicker cut edge illusion
  if (paperStyle === 'corrugated') {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = 2.5;
    traceShapePath(ctx, part.shape);
    ctx.stroke();
  }

  // Subtle top-left paper die-cut bevel highlight
  ctx.translate(-1.2, -1.2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 1.6;
  traceShapePath(ctx, part.shape);
  ctx.stroke();
  ctx.restore();

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    traceShapePath(ctx, part.shape);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.lineDashOffset = 5;
    traceShapePath(ctx, part.shape);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawFlashcard(
  ctx: CanvasRenderingContext2D,
  drawing: DrawingDefinition,
  config: StudioConfig,
  currentTimeMs: number,
  markers: TimelineMarkers
) {
  const word = getDisplayWord(drawing, config);
  if (config.cardLanguage === 'hidden') return;

  const isLeft = config.cardPosition === 'top-left';
  const cardX = isLeft ? 48 : LOGICAL_WIDTH - 48 - 154;
  const cardY = 34;
  const cardRot = isLeft ? -3 : 3;

  ctx.save();
  ctx.translate(cardX + 77, cardY + 95);
  ctx.rotate((cardRot * Math.PI) / 180);
  ctx.translate(-77, -95);

  // Card drop shadow
  ctx.save();
  ctx.shadowColor = `rgba(38, 22, 8, ${0.32 * Math.max(0.4, config.shadowDepth)})`;
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath();
  ctx.roundRect(0, 0, 154, 194, 8);
  ctx.fill();
  ctx.restore();

  // Card paper texture
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 154, 194, 8);
  ctx.clip();
  const cardTex = getPaperTextureCanvas(
    config.paperStyleId === 'corrugated' ? 'cardstock' : config.paperStyleId
  );
  const pat = ctx.createPattern(cardTex, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, 154, 194);
  }
  ctx.restore();

  // Golden border
  ctx.strokeStyle = '#D9A52B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(0, 0, 154, 194, 8);
  ctx.stroke();

  // Miniature assembled drawing inside card
  ctx.save();
  ctx.translate(77, 74);
  ctx.scale(0.25, 0.25);
  for (const p of drawing.parts) {
    drawPaperPiece(
      ctx,
      p,
      p.x - 420,
      p.y - 225,
      p.rotation,
      0,
      'cardstock',
      false,
      0.2
    );
  }
  ctx.restore();

  // Dashed handwriting baseline
  ctx.save();
  ctx.strokeStyle = '#B5ADA0';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(14, 166);
  ctx.lineTo(140, 166);
  ctx.stroke();
  ctx.restore();

  // Letter-by-letter educational spelling
  const chars = [...word];
  if (chars.length > 0) {
    const fontSize = chars.length > 8 ? 22 : chars.length > 6 ? 26 : 31;
    ctx.font = `600 ${fontSize}px "Fredoka", "Outfit", Georgia, serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    const widths = chars.map((ch) => ctx.measureText(ch).width + 1.5);
    const totalW = widths.reduce((a, b) => a + b, 0);
    let cursorX = 77 - totalW / 2;

    chars.forEach((ch, idx) => {
      const startMs = markers.letterStarts[idx] ?? markers.assemblyEndMs;
      const elapsed = currentTimeMs - startMs;
      if (elapsed > 0) {
        const pop = Math.min(1, elapsed / 260);
        const scale = 0.7 + 0.3 * easePaperBounce(pop);
        const cx = cursorX + widths[idx] * 0.45;
        const cy = 158;

        ctx.save();
        ctx.globalAlpha = Math.min(1, elapsed / 180);
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cy);

        // Soft fill + crisp educational dashed outline like reference
        ctx.fillStyle = 'rgba(232, 112, 90, 0.14)';
        ctx.fillText(ch, cursorX, 161);
        ctx.strokeStyle = '#332A22';
        ctx.lineWidth = 1.35;
        ctx.setLineDash([3, 2]);
        ctx.strokeText(ch, cursorX, 161);
        ctx.restore();
      }
      cursorX += widths[idx];
    });
  }

  ctx.restore();
}

export interface RenderFrameOptions {
  drawing: DrawingDefinition;
  config: StudioConfig;
  currentTimeMs: number;
  selectedPartId?: string | null;
  assembledOverride?: boolean;
}

export function renderStudioFrame(
  ctx: CanvasRenderingContext2D,
  options: RenderFrameOptions
): void {
  const { drawing, config, currentTimeMs, selectedPartId, assembledOverride } = options;

  // 1. Draw 1920x1080 pre-rendered scene background
  const sceneCanvas = getSceneCanvas(config.sceneId);
  ctx.drawImage(sceneCanvas, 0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // Scale into 800x450 logical coordinate system (2.4x = 1920x1080)
  ctx.save();
  ctx.scale(LOGICAL_SCALE, LOGICAL_SCALE);

  // Optional subtle center assembly guide in editor/preview
  if (config.showStageGuide) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(230, 50, 380, 350);
    ctx.beginPath();
    ctx.moveTo(420, 40);
    ctx.lineTo(420, 410);
    ctx.moveTo(220, 225);
    ctx.lineTo(620, 225);
    ctx.stroke();
    ctx.restore();
  }

  const markers = getTimelineMarkers(drawing, config);

  // 2. Draw Flashcard
  drawFlashcard(
    ctx,
    drawing,
    config,
    assembledOverride ? markers.totalDurationMs : currentTimeMs,
    markers
  );

  // 3. Draw Geometric Paper Pieces
  drawing.parts.forEach((part, i) => {
    if (assembledOverride) {
      drawPaperPiece(
        ctx,
        part,
        part.x,
        part.y,
        part.rotation,
        0,
        config.paperStyleId,
        config.stickerBorder,
        config.shadowDepth,
        selectedPartId === part.id
      );
      return;
    }

    const scatter = getScatterPosition(i, config.cardPosition);
    const start = markers.pieceStarts[i];
    const duration = config.pieceDurationMs;

    let rawT = 0;
    if (currentTimeMs > start) {
      rawT = Math.min(1, (currentTimeMs - start) / Math.max(1, duration));
    }

    const eased = easePaperBounce(rawT);
    const x = scatter.x + (part.x - scatter.x) * eased;
    const y = scatter.y + (part.y - scatter.y) * eased;
    const rot = scatter.rotation + (part.rotation - scatter.rotation) * eased;
    const lift = rawT > 0 && rawT < 1 ? Math.sin(rawT * Math.PI) : 0;

    drawPaperPiece(
      ctx,
      part,
      x,
      y,
      rot,
      lift,
      config.paperStyleId,
      config.stickerBorder,
      config.shadowDepth,
      selectedPartId === part.id
    );
  });

  ctx.restore();
}
