import { PaperStyleId } from '../types/studio';

const patternCache = new Map<PaperStyleId, HTMLCanvasElement>();

// Deterministic pseudo-random generator for consistent procedural textures
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getPaperTextureCanvas(style: PaperStyleId): HTMLCanvasElement {
  const cached = patternCache.get(style);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(
    style.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );

  if (style === 'cardstock') {
    // Ultra-subtle fine matte paper tooth
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() - 0.5) * 18;
      d[i] = n > 0 ? 255 : 0;
      d[i + 1] = n > 0 ? 255 : 0;
      d[i + 2] = n > 0 ? 255 : 0;
      d[i + 3] = Math.abs(n) * 0.9;
    }
    ctx.putImageData(img, 0, 0);
  } else if (style === 'watercolor') {
    // Cold-press organic watercolor bumps and cotton fibers
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const wave =
          Math.sin(x * 0.14 + y * 0.08) * 10 +
          Math.cos(y * 0.16 - x * 0.07) * 10 +
          (rand() - 0.5) * 26;
        d[idx] = wave > 0 ? 255 : 20;
        d[idx + 1] = wave > 0 ? 252 : 15;
        d[idx + 2] = wave > 0 ? 245 : 10;
        d[idx + 3] = Math.min(34, Math.abs(wave) * 1.15);
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle cotton fibers
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const angle = rand() * Math.PI * 2;
      const len = 6 + rand() * 14;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  } else if (style === 'kraft') {
    // Warm recycled kraft tint + flecks + wood fibers
    ctx.fillStyle = 'rgba(130, 92, 48, 0.12)';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.5 + rand() * 1.6;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(65, 42, 18, 0.22)' : 'rgba(255, 244, 224, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineWidth = 0.9;
    for (let i = 0; i < 140; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const angle = rand() * Math.PI * 2;
      const len = 5 + rand() * 16;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(70, 44, 18, 0.14)' : 'rgba(255, 240, 210, 0.12)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  } else if (style === 'corrugated') {
    // Ribbed cardboard flutes (every 12px)
    const step = 12;
    for (let x = 0; x < size; x += step) {
      const grad = ctx.createLinearGradient(x, 0, x + step, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0.22)');
      grad.addColorStop(0.42, 'rgba(255,255,255,0.03)');
      grad.addColorStop(0.75, 'rgba(0,0,0,0.2)');
      grad.addColorStop(1, 'rgba(255,255,255,0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, step, size);
    }
    // Fine grain over flutes
    for (let i = 0; i < 250; i++) {
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  } else if (style === 'origami') {
    // Washi linen cross-hatch weave
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    for (let j = 0; j < size; j += 6) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(size, j);
      ctx.stroke();
    }
    // Subtle diagonal fold shimmer
    const diag = ctx.createLinearGradient(0, 0, size, size);
    diag.addColorStop(0, 'rgba(255,255,255,0.08)');
    diag.addColorStop(0.49, 'rgba(255,255,255,0.0)');
    diag.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    diag.addColorStop(0.51, 'rgba(255,255,255,0.12)');
    diag.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = diag;
    ctx.fillRect(0, 0, size, size);
  } else if (style === 'glitter') {
    // Sparkle craft paper flecks
    for (let i = 0; i < 520; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.8 + rand() * 1.9;
      const bright = rand();
      if (bright > 0.72) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.45 + rand() * 0.45})`;
      } else if (bright > 0.35) {
        ctx.fillStyle = `rgba(255, 245, 200, ${0.22 + rand() * 0.25})`;
      } else {
        ctx.fillStyle = `rgba(0, 0, 0, ${0.08 + rand() * 0.1})`;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'crumpled') {
    // Crinkled paper facets with crisp highlight & shadow crease lines
    const grid = 8;
    const cell = size / grid;
    const pts: Array<Array<{ x: number; y: number }>> = [];
    for (let gy = 0; gy <= grid; gy++) {
      pts[gy] = [];
      for (let gx = 0; gx <= grid; gx++) {
        // Wrap edge offsets so 256x256 tiles seamlessly
        const rx = gx === 0 || gx === grid ? 0 : (rand() - 0.5) * cell * 0.68;
        const ry = gy === 0 || gy === grid ? 0 : (rand() - 0.5) * cell * 0.68;
        pts[gy][gx] = { x: gx * cell + rx, y: gy * cell + ry };
      }
    }
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const p00 = pts[gy][gx];
        const p10 = pts[gy][gx + 1];
        const p01 = pts[gy + 1][gx];
        const p11 = pts[gy + 1][gx + 1];
        const shadeA = (rand() - 0.5) * 0.24;
        const shadeB = (rand() - 0.5) * 0.24;

        ctx.fillStyle = shadeA > 0 ? `rgba(255,255,255,${shadeA})` : `rgba(0,0,0,${-shadeA})`;
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = shadeB > 0 ? `rgba(255,255,255,${shadeB})` : `rgba(0,0,0,${-shadeB})`;
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.stroke();
      }
    }
  } else if (style === 'foil') {
    // Metallic foil sheen with glossy diagonal reflections and micro-brushed streaks
    const sheen = ctx.createLinearGradient(0, 0, size, size);
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.25, 'rgba(0,0,0,0.08)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.36)');
    sheen.addColorStop(0.75, 'rgba(0,0,0,0.12)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.24)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);

    ctx.lineWidth = 1;
    for (let i = 0; i < 180; i++) {
      const y = rand() * size;
      ctx.strokeStyle =
        rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.06)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y + (rand() - 0.5) * 4);
      ctx.stroke();
    }
  } else if (style === 'polka') {
    // Soft tone-on-tone craft polka dots
    const step = 32;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const offset = (y / step) % 2 === 0 ? 0 : step / 2;
        const cx = (x + offset) % size;
        const cy = y + step / 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        if (cx < 10) {
          ctx.beginPath();
          ctx.arc(cx + size, cy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Subtle paper grain
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  } else if (style === 'denim') {
    // Diagonal twill fabric weave
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.4;
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i + 3, 0);
      ctx.lineTo(i + 3 + size, size);
      ctx.stroke();
    }
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(rand() * size, rand() * size, 2, 1);
    }
  }

  patternCache.set(style, canvas);
  return canvas;
}
