import { SceneId } from '../types/studio';

const sceneCache = new Map<SceneId, HTMLCanvasElement>();

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawPaperCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color = '#FFFFFF'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(30, 58, 138, 0.12)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-52, 12, 34, 0, Math.PI * 2);
  ctx.arc(-14, -8, 46, 0, Math.PI * 2);
  ctx.arc(34, -2, 38, 0, Math.PI * 2);
  ctx.arc(64, 16, 26, 0, Math.PI * 2);
  ctx.rect(-54, 10, 120, 36);
  ctx.fill();
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function getSceneCanvas(sceneId: SceneId): HTMLCanvasElement {
  const cached = sceneCache.get(sceneId);
  if (cached) return cached;

  const W = 1920;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(
    sceneId.split('').reduce((acc, ch) => acc * 33 + ch.charCodeAt(0), 13)
  );

  if (sceneId === 'wood-light') {
    const bg = ctx.createLinearGradient(0, 0, W * 0.2, H);
    bg.addColorStop(0, '#F3DDB5');
    bg.addColorStop(0.55, '#E8C991');
    bg.addColorStop(1, '#F0D5A3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Attachment-inspired warm vertical wood grain stripes
    for (let x = 0; x < W; x += 26) {
      ctx.fillStyle =
        x % 52 === 0 ? 'rgba(120, 80, 30, 0.045)' : 'rgba(255, 245, 220, 0.04)';
      ctx.fillRect(x, 0, 8, H);
    }

    // Horizontal plank seams
    const planks = [270, 540, 810];
    for (const py of planks) {
      ctx.fillStyle = 'rgba(110, 70, 25, 0.10)';
      ctx.fillRect(0, py, W, 3);
      ctx.fillStyle = 'rgba(255, 250, 235, 0.25)';
      ctx.fillRect(0, py + 3, W, 2);
    }

    // Subtle organic wood waves
    ctx.strokeStyle = 'rgba(120, 75, 28, 0.055)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 45; i++) {
      const y = rand() * H;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.33, y + (rand() - 0.5) * 35, W * 0.66, y + (rand() - 0.5) * 35, W, y);
      ctx.stroke();
    }
  } else if (sceneId === 'wood-oak') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#A9774A');
    bg.addColorStop(0.5, '#96643A');
    bg.addColorStop(1, '#84552F');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Plank seams
    for (const py of [216, 432, 648, 864]) {
      ctx.fillStyle = 'rgba(42, 22, 8, 0.32)';
      ctx.fillRect(0, py, W, 4);
      ctx.fillStyle = 'rgba(255, 218, 175, 0.14)';
      ctx.fillRect(0, py + 4, W, 2);
    }

    // Wood grain streaks
    for (let i = 0; i < 95; i++) {
      const y = rand() * H;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(55, 28, 10, 0.12)' : 'rgba(255, 220, 180, 0.06)';
      ctx.lineWidth = 1.5 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y + (rand() - 0.5) * 28, W * 0.7, y + (rand() - 0.5) * 28, W, y);
      ctx.stroke();
    }

    // Warm studio overhead spotlight
    const spot = ctx.createRadialGradient(W * 0.52, H * 0.48, 100, W * 0.52, H * 0.48, 1100);
    spot.addColorStop(0, 'rgba(255, 238, 205, 0.16)');
    spot.addColorStop(1, 'rgba(20, 10, 4, 0.32)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
  } else if (sceneId === 'felt-mint') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#D7EFE5');
    bg.addColorStop(1, '#C3E4D7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Wool felt fibers
    for (let i = 0; i < 3200; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const a = rand() * Math.PI * 2;
      const len = 4 + rand() * 10;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(255, 255, 255, 0.25)' : 'rgba(31, 115, 88, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }

    // Craft stitch border around the studio frame
    ctx.save();
    ctx.strokeStyle = 'rgba(31, 135, 105, 0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 14]);
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.restore();
  } else if (sceneId === 'pastel-sky') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#B9E5FF');
    bg.addColorStop(0.65, '#DFF3FF');
    bg.addColorStop(1, '#F3FAFF');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Paper sun in top-right corner
    ctx.save();
    ctx.shadowColor = 'rgba(245, 158, 11, 0.25)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.arc(1740, 165, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(1740, 165, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft paper clouds at corners/margins
    drawPaperCloud(ctx, 210, 910, 2.2);
    drawPaperCloud(ctx, 1680, 900, 2.4);
    drawPaperCloud(ctx, 1490, 200, 1.35, 'rgba(255,255,255,0.9)');
    drawPaperCloud(ctx, 150, 180, 1.15, 'rgba(255,255,255,0.75)');
  } else if (sceneId === 'craft-grid') {
    ctx.fillStyle = '#DCF3ED';
    ctx.fillRect(0, 0, W, H);

    // Minor 30px grid
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Major 120px grid
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.18)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Cutting mat outer border & bottom ruler ticks
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    for (let x = 60; x <= W - 60; x += 30) {
      const tall = x % 120 === 0 ? 18 : 9;
      ctx.beginPath();
      ctx.moveTo(x, H - 36);
      ctx.lineTo(x, H - 36 - tall);
      ctx.stroke();
    }
  } else if (sceneId === 'sunny-meadow') {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#BFE6FF');
    sky.addColorStop(0.72, '#E6F6FF');
    sky.addColorStop(1, '#F5FBFF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Paper sun
    ctx.save();
    ctx.shadowColor = 'rgba(217, 119, 6, 0.2)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(1720, 160, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPaperCloud(ctx, 1440, 175, 1.3);

    // Back green paper hill
    ctx.save();
    ctx.shadowColor = 'rgba(20, 83, 45, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = -4;
    ctx.fillStyle = '#9FE082';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 870);
    ctx.quadraticCurveTo(540, 760, 1100, 875);
    ctx.quadraticCurveTo(1540, 960, W, 825);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Front green paper hill
    ctx.fillStyle = '#79C95B';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 945);
    ctx.quadraticCurveTo(440, 875, 960, 940);
    ctx.quadraticCurveTo(1480, 1005, W, 910);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Small decorative paper flowers at bottom corners
    const flowers = [
      { x: 110, y: 970, c: '#F472B6' },
      { x: 185, y: 1005, c: '#FBBF24' },
      { x: 1730, y: 980, c: '#F472B6' },
      { x: 1815, y: 955, c: '#FFFFFF' },
    ];
    for (const fl of flowers) {
      ctx.fillStyle = '#3F8E2C';
      ctx.fillRect(fl.x - 3, fl.y, 6, 65);
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5;
        ctx.fillStyle = fl.c;
        ctx.beginPath();
        ctx.arc(fl.x + Math.cos(ang) * 14, fl.y + Math.sin(ang) * 14, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sceneId === 'chalkboard') {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 180, W * 0.5, H * 0.5, 1200);
    bg.addColorStop(0, '#25523D');
    bg.addColorStop(1, '#173828');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Chalk dust clouds
    for (let i = 0; i < 48; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 60 + rand() * 160;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.032)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Wooden chalkboard frame
    ctx.strokeStyle = '#8C5A32';
    ctx.lineWidth = 36;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = '#6B4221';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);
  } else if (sceneId === 'starry-night') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#121936');
    bg.addColorStop(0.65, '#1D2955');
    bg.addColorStop(1, '#26366B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Paper stars scattered gently
    for (let i = 0; i < 42; i++) {
      const x = 60 + rand() * (W - 120);
      const y = 50 + rand() * (H - 220);
      const size = 5 + rand() * 13;
      const alpha = 0.45 + rand() * 0.5;
      drawStar(ctx, x, y, size, size * 0.45, 5, `rgba(253, 224, 71, ${alpha})`);
    }

    // Golden paper crescent moon in top-right
    ctx.save();
    ctx.shadowColor = 'rgba(253, 224, 71, 0.35)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(1720, 175, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#151E3F';
    ctx.beginPath();
    ctx.arc(1752, 155, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle dark-blue paper hills at bottom
    ctx.fillStyle = '#151E3D';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 950);
    ctx.quadraticCurveTo(480, 880, 980, 955);
    ctx.quadraticCurveTo(1480, 1020, W, 930);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  } else if (sceneId === 'ocean-floor') {
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#5EEAD4');
    sea.addColorStop(0.5, '#0EA5E9');
    sea.addColorStop(1, '#0369A1');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);

    // Sun rays filtering through water
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const rayGrad = ctx.createLinearGradient(300 + i * 320, 0, 150 + i * 340, H * 0.8);
      rayGrad.addColorStop(0, 'rgba(255,255,255,0.14)');
      rayGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(260 + i * 320, 0);
      ctx.lineTo(420 + i * 320, 0);
      ctx.lineTo(260 + i * 350, H);
      ctx.lineTo(40 + i * 350, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sandy paper seabed at bottom
    ctx.save();
    ctx.shadowColor = 'rgba(2, 44, 67, 0.25)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = -4;
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, 930);
    ctx.quadraticCurveTo(480, 875, 960, 945);
    ctx.quadraticCurveTo(1440, 1010, W, 915);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Paper coral/seaweed at far edges
    const weeds = [90, 145, 1780, 1840];
    weeds.forEach((wx, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#10B981' : '#F472B6';
      ctx.beginPath();
      ctx.roundRect(wx - 14, 830, 28, 160, 14);
      ctx.fill();
    });

    // Translucent paper bubbles
    for (let i = 0; i < 22; i++) {
      const bx = 70 + rand() * (W - 140);
      const by = 80 + rand() * (H - 220);
      const br = 8 + rand() * 20;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (sceneId === 'outer-space') {
    const space = ctx.createRadialGradient(W * 0.5, H * 0.45, 100, W * 0.5, H * 0.45, 1250);
    space.addColorStop(0, '#2E1065');
    space.addColorStop(0.55, '#1E1B4B');
    space.addColorStop(1, '#0F172A');
    ctx.fillStyle = space;
    ctx.fillRect(0, 0, W, H);

    // Soft nebula clouds
    for (let i = 0; i < 6; i++) {
      const nx = rand() * W;
      const ny = rand() * H;
      const nr = 220 + rand() * 260;
      const neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      neb.addColorStop(0, i % 2 === 0 ? 'rgba(236, 72, 153, 0.12)' : 'rgba(56, 189, 248, 0.12)');
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }

    // Distant stars
    for (let i = 0; i < 70; i++) {
      const sx = 40 + rand() * (W - 80);
      const sy = 40 + rand() * (H - 80);
      const sr = 2 + rand() * 4;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Paper Saturn in top-right corner
    ctx.save();
    ctx.translate(1700, 190);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(0, 0, 140, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (sceneId === 'cork-board') {
    const cork = ctx.createLinearGradient(0, 0, W, H);
    cork.addColorStop(0, '#D4A373');
    cork.addColorStop(1, '#BC8A5F');
    ctx.fillStyle = cork;
    ctx.fillRect(0, 0, W, H);

    // Organic cork speckles
    for (let i = 0; i < 4500; i++) {
      const cx = rand() * W;
      const cy = rand() * H;
      const cw = 2 + rand() * 6;
      const ch = 2 + rand() * 4;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(92, 58, 33, 0.22)' : 'rgba(255, 232, 200, 0.18)';
      ctx.fillRect(cx, cy, cw, ch);
    }

    // Wooden pinboard frame
    ctx.strokeStyle = '#7F5539';
    ctx.lineWidth = 40;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.strokeStyle = '#582F0E';
    ctx.lineWidth = 5;
    ctx.strokeRect(40, 40, W - 80, H - 80);
  } else if (sceneId === 'pastel-gingham') {
    ctx.fillStyle = '#FFF9F2';
    ctx.fillRect(0, 0, W, H);

    const cell = 96;
    ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
    for (let x = 0; x < W; x += cell * 2) {
      ctx.fillRect(x, 0, cell, H);
    }
    for (let y = 0; y < H; y += cell * 2) {
      ctx.fillRect(0, y, W, cell);
    }
    // Thin white craft cross-threads
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
  } else if (sceneId === 'notebook-page') {
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, W, H);

    // Horizontal blue notebook lines
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 120; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Vertical coral margin line
    ctx.strokeStyle = 'rgba(232, 112, 90, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(210, 0);
    ctx.lineTo(210, H);
    ctx.stroke();

    // Binder punch holes along left edge
    for (let y = 120; y < H; y += 180) {
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(72, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (sceneId === 'sunset-beach') {
    const sky = ctx.createLinearGradient(0, 0, 0, 760);
    sky.addColorStop(0, '#FB7185');
    sky.addColorStop(0.55, '#FDBA74');
    sky.addColorStop(1, '#FEF08A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 760);

    // Glowing setting paper sun
    ctx.save();
    ctx.shadowColor = 'rgba(249, 115, 22, 0.35)';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(1520, 610, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ocean band
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, 720, W, 170);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(0, 880, W, 12);

    // Golden beach sand foreground
    const sand = ctx.createLinearGradient(0, 885, 0, H);
    sand.addColorStop(0, '#FDE68A');
    sand.addColorStop(1, '#F59E0B');
    ctx.fillStyle = sand;
    ctx.fillRect(0, 885, W, H - 885);
  }

  // Soft studio vignette for depth
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  sceneCache.set(sceneId, canvas);
  return canvas;
}
