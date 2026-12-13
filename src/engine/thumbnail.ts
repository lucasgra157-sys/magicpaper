import { DrawingDefinition, PaperStyleId, ShapePart, StudioConfig } from '../types/studio';
import { traceShapePath } from './renderer';
import { getSceneCanvas } from './scenes';
import { getPaperTextureCanvas } from './textures';

export const THUMB_WIDTH = 1280;
export const THUMB_HEIGHT = 720;

export type ThumbnailLayoutId = 'hero-left' | 'before-after' | 'collection-grid' | 'big-card';

export interface ThumbnailSettings {
  layout: ThumbnailLayoutId;
  headline: string;
  subtitle: string;
  badgeText: string;
  headlineColor: string;
  accentColor: string;
  useStudioScene: boolean;
  customBgColor: string;
  showFloatingShapes: boolean;
  showArrow: boolean;
  frameBorder: boolean;
}

function drawTexturedPart(
  ctx: CanvasRenderingContext2D,
  part: ShapePart,
  x: number,
  y: number,
  rotationDeg: number,
  scale: number,
  paperStyle: PaperStyleId,
  stickerBorder: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.shadowColor = 'rgba(20, 14, 6, 0.34)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 7;
  traceShapePath(ctx, part.shape);
  if (stickerBorder) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.fillStyle = part.color;
  ctx.fill();
  ctx.restore();

  traceShapePath(ctx, part.shape);
  ctx.fillStyle = part.color;
  ctx.fill();

  ctx.save();
  traceShapePath(ctx, part.shape);
  ctx.clip();
  const tex = getPaperTextureCanvas(paperStyle);
  const pat = ctx.createPattern(tex, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(-260, -260, 520, 520);
  }
  ctx.restore();

  ctx.restore();
}

function drawAssembledDrawing(
  ctx: CanvasRenderingContext2D,
  drawing: DrawingDefinition,
  cx: number,
  cy: number,
  scale: number,
  paperStyle: PaperStyleId,
  stickerBorder: boolean
) {
  for (const p of drawing.parts) {
    drawTexturedPart(
      ctx,
      p,
      cx + (p.x - 420) * scale,
      cy + (p.y - 225) * scale,
      p.rotation,
      scale,
      paperStyle,
      stickerBorder
    );
  }
}

function drawBoldKidsText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  fill: string,
  align: CanvasTextAlign = 'left'
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = `700 ${fontSize}px "Fredoka", "Outfit", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Heavy dark outline + drop shadow for instant mobile readability on YouTube
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 6;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.16));
  ctx.strokeText(text, x, y, maxWidth);
  ctx.restore();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.08));
  ctx.strokeText(text, x, y, maxWidth);

  ctx.fillStyle = fill;
  ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

function wrapHeadlineLines(text: string, maxCharsPerLine = 13): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length > maxCharsPerLine && current) {
      lines.push(current);
      current = w;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawCurvedArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  const midX = (x1 + x2) / 2;
  const ctrlY = Math.min(y1, y2) - 56;

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, ctrlY, x2 - 14, y2);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, ctrlY, x2 - 14, y2);
  ctx.stroke();

  // Arrowhead
  const angle = Math.atan2(y2 - ctrlY, x2 - midX);
  ctx.translate(x2, y2);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-20, -18);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-20, 18);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

export function renderThumbnail(
  ctx: CanvasRenderingContext2D,
  primaryDrawing: DrawingDefinition,
  collectionDrawings: DrawingDefinition[],
  config: StudioConfig,
  settings: ThumbnailSettings
): void {
  // 1. Background
  if (settings.useStudioScene) {
    const sceneCanvas = getSceneCanvas(config.sceneId);
    ctx.drawImage(sceneCanvas, 0, 0, THUMB_WIDTH, THUMB_HEIGHT);
  } else {
    const grad = ctx.createLinearGradient(0, 0, THUMB_WIDTH, THUMB_HEIGHT);
    grad.addColorStop(0, settings.customBgColor);
    grad.addColorStop(1, '#FFFDF6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, THUMB_WIDTH, THUMB_HEIGHT);

    // Subtle starburst rays for YouTube kids pop
    ctx.save();
    ctx.translate(THUMB_WIDTH * 0.65, THUMB_HEIGHT * 0.52);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    const rays = 16;
    for (let i = 0; i < rays; i += 2) {
      const a1 = (i * Math.PI * 2) / rays;
      const a2 = ((i + 1) * Math.PI * 2) / rays;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a1) * 1400, Math.sin(a1) * 1400);
      ctx.lineTo(Math.cos(a2) * 1400, Math.sin(a2) * 1400);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Optional floating decorative paper shapes in corners
  if (settings.showFloatingShapes) {
    const decoParts: Array<{ part: ShapePart; x: number; y: number; rot: number; sc: number }> = [
      {
        part: {
          id: 'd1',
          label: '',
          shape: { type: 'star', outerR: 28, innerR: 13, pointsCount: 5 },
          color: '#F2B33D',
          x: 0,
          y: 0,
          rotation: 0,
        },
        x: 74,
        y: 636,
        rot: -14,
        sc: 1.1,
      },
      {
        part: {
          id: 'd2',
          label: '',
          shape: { type: 'triangle', points: [[-22, 18], [22, 18], [0, -24]] },
          color: '#1FA593',
          x: 0,
          y: 0,
          rotation: 0,
        },
        x: 1205,
        y: 92,
        rot: 24,
        sc: 1.15,
      },
      {
        part: {
          id: 'd3',
          label: '',
          shape: { type: 'circle', r: 22 },
          color: '#8A1FA8',
          x: 0,
          y: 0,
          rotation: 0,
        },
        x: 1210,
        y: 642,
        rot: 0,
        sc: 1.0,
      },
    ];
    for (const d of decoParts) {
      drawTexturedPart(
        ctx,
        d.part,
        d.x,
        d.y,
        d.rot,
        d.sc,
        config.paperStyleId,
        true
      );
    }
  }

  // 3. Layout composition
  if (settings.layout === 'hero-left') {
    // Character big on the right, punchy text on the left
    drawAssembledDrawing(
      ctx,
      primaryDrawing,
      910,
      375,
      2.15,
      config.paperStyleId,
      true
    );

    const lines = wrapHeadlineLines(settings.headline, 12);
    const lineHeight = 96;
    const startY = 300 - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      drawBoldKidsText(
        ctx,
        line,
        82,
        startY + idx * lineHeight,
        560,
        88,
        idx === 0 ? settings.headlineColor : '#FFFFFF',
        'left'
      );
    });

    if (settings.subtitle.trim()) {
      // Subtitle banner ribbon
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = settings.accentColor;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(82, startY + lines.length * lineHeight - 16, 480, 66, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.font = '700 32px "Fredoka", "Outfit", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        settings.subtitle,
        322,
        startY + lines.length * lineHeight + 17,
        450
      );
      ctx.restore();
    }
  } else if (settings.layout === 'before-after') {
    // Left: scattered pieces -> Arrow -> Right: assembled drawing; top banner text
    const scatterOffsets = [
      [-95, -55, -24],
      [65, -70, 32],
      [-70, 65, 18],
      [78, 55, -35],
      [0, 5, 45],
      [-140, 12, -12],
    ];
    primaryDrawing.parts.slice(0, 6).forEach((p, idx) => {
      const [ox, oy, rot] = scatterOffsets[idx % scatterOffsets.length];
      drawTexturedPart(
        ctx,
        p,
        295 + ox,
        445 + oy,
        p.rotation + rot,
        1.15,
        config.paperStyleId,
        true
      );
    });

    if (settings.showArrow) {
      drawCurvedArrow(ctx, 470, 410, 675, 410, settings.accentColor);
    }

    drawAssembledDrawing(
      ctx,
      primaryDrawing,
      945,
      435,
      1.85,
      config.paperStyleId,
      true
    );

    drawBoldKidsText(
      ctx,
      settings.headline,
      THUMB_WIDTH / 2,
      110,
      1120,
      86,
      settings.headlineColor,
      'center'
    );

    if (settings.subtitle.trim()) {
      drawBoldKidsText(
        ctx,
        settings.subtitle,
        THUMB_WIDTH / 2,
        192,
        960,
        40,
        '#FFFFFF',
        'center'
      );
    }
  } else if (settings.layout === 'collection-grid') {
    // Show up to 4 drawings from sequence + central big headline
    const showcase =
      collectionDrawings.length > 0
        ? collectionDrawings.slice(0, 4)
        : [primaryDrawing];

    const positions = [
      { x: 250, y: 470, sc: 1.15 },
      { x: 580, y: 495, sc: 1.15 },
      { x: 910, y: 470, sc: 1.15 },
      { x: 1120, y: 245, sc: 0.95 },
    ];

    showcase.forEach((d, i) => {
      const pos = positions[i];
      if (!pos) return;
      drawAssembledDrawing(
        ctx,
        d,
        pos.x,
        pos.y,
        pos.sc,
        config.paperStyleId,
        true
      );
    });

    drawBoldKidsText(
      ctx,
      settings.headline,
      78,
      128,
      880,
      92,
      settings.headlineColor,
      'left'
    );

    if (settings.subtitle.trim()) {
      drawBoldKidsText(
        ctx,
        settings.subtitle,
        82,
        222,
        840,
        44,
        '#FFFFFF',
        'left'
      );
    }
  } else {
    // 'big-card': Classic card on left + giant drawing on right
    ctx.save();
    ctx.translate(310, 360);
    ctx.rotate(-0.06);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = '#D9A52B';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-210, -250, 420, 500, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Mini character inside card
    drawAssembledDrawing(
      ctx,
      primaryDrawing,
      305,
      305,
      0.95,
      'cardstock',
      false
    );

    // Word on card
    ctx.save();
    ctx.translate(310, 520);
    ctx.rotate(-0.06);
    ctx.font = '700 54px "Fredoka", "Outfit", sans-serif';
    ctx.fillStyle = '#332A22';
    ctx.textAlign = 'center';
    ctx.fillText(primaryDrawing.namePt, 0, 0, 360);
    ctx.restore();

    drawAssembledDrawing(
      ctx,
      primaryDrawing,
      900,
      410,
      2.0,
      config.paperStyleId,
      true
    );

    drawBoldKidsText(
      ctx,
      settings.headline,
      880,
      108,
      680,
      72,
      settings.headlineColor,
      'center'
    );
  }

  // 4. Optional Corner Badge Sticker
  if (settings.badgeText.trim()) {
    ctx.save();
    ctx.translate(158, 72);
    ctx.rotate(-0.05);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = settings.accentColor;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-104, -30, 208, 60, 14);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.font = '700 28px "Fredoka", "Outfit", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(settings.badgeText.trim(), 0, 2, 184);
    ctx.restore();
  }

  // 5. Optional outer kids-channel frame border
  if (settings.frameBorder) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, THUMB_WIDTH - 22, THUMB_HEIGHT - 22);
    ctx.strokeStyle = settings.accentColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, THUMB_WIDTH - 40, THUMB_HEIGHT - 40);
    ctx.restore();
  }
}
