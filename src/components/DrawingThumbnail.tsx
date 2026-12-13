import React, { useEffect, useRef } from 'react';
import { traceShapePath } from '../engine/renderer';
import { DrawingDefinition } from '../types/studio';

interface DrawingThumbnailProps {
  drawing: DrawingDefinition;
  width?: number;
  height?: number;
}

export const DrawingThumbnail: React.FC<DrawingThumbnailProps> = ({
  drawing,
  width = 120,
  height = 84,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    ctx.translate(width / 2, height / 2);
    const scale = Math.min(width / 340, height / 280);
    ctx.scale(scale, scale);

    for (const part of drawing.parts) {
      ctx.save();
      ctx.translate(part.x - 420, part.y - 225);
      ctx.rotate((part.rotation * Math.PI) / 180);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      traceShapePath(ctx, part.shape);
      ctx.fillStyle = part.color;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }, [drawing, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="block mx-auto"
      aria-hidden="true"
    />
  );
};
