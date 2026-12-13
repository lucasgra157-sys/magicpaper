import React from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { CRAFT_PALETTE } from '../data/drawings';
import { DrawingDefinition, ShapeGeometry, ShapePart } from '../types/studio';

interface ShapeEditorPanelProps {
  drawing: DrawingDefinition;
  selectedPartId: string | null;
  showGuide: boolean;
  onToggleGuide: () => void;
  onSelectPart: (partId: string | null) => void;
  onUpdateDrawingMeta: (namePt: string, nameEn: string) => void;
  onAddPart: (shape: ShapeGeometry, label: string) => void;
  onUpdatePart: (partId: string, patch: Partial<ShapePart>) => void;
  onMoveLayer: (partId: string, dir: -1 | 1) => void;
  onDuplicatePart: (partId: string) => void;
  onDeletePart: (partId: string) => void;
}

const SWATCH_COLORS = [
  CRAFT_PALETTE.coral,
  CRAFT_PALETTE.purple,
  CRAFT_PALETTE.teal,
  CRAFT_PALETTE.yellow,
  CRAFT_PALETTE.skyBlue,
  CRAFT_PALETTE.mint,
  CRAFT_PALETTE.pink,
  CRAFT_PALETTE.orange,
  CRAFT_PALETTE.brown,
  CRAFT_PALETTE.crimson,
  CRAFT_PALETTE.cream,
  CRAFT_PALETTE.white,
  CRAFT_PALETTE.ink,
];

const QUICK_SHAPES: Array<{ label: string; shape: ShapeGeometry }> = [
  { label: 'Círculo', shape: { type: 'circle', r: 46 } },
  { label: 'Elipse', shape: { type: 'ellipse', rx: 58, ry: 34 } },
  { label: 'Semicírculo Sup.', shape: { type: 'halfTop', r: 52 } },
  { label: 'Semicírculo Inf.', shape: { type: 'halfBottom', r: 52 } },
  { label: 'Retângulo', shape: { type: 'roundedRect', w: 92, h: 46, rx: 14 } },
  { label: 'Triângulo', shape: { type: 'triangle', points: [[-46, 36], [46, 36], [0, -48]] } },
  { label: 'Estrela', shape: { type: 'star', outerR: 46, innerR: 21, pointsCount: 5 } },
  { label: 'Coração', shape: { type: 'heart', size: 42 } },
];

function scaleShapeGeometry(shape: ShapeGeometry, factor: number): ShapeGeometry {
  if (shape.type === 'circle') {
    return { type: 'circle', r: Math.max(6, Math.round(shape.r * factor)) };
  }
  if (shape.type === 'ellipse') {
    return {
      type: 'ellipse',
      rx: Math.max(6, Math.round(shape.rx * factor)),
      ry: Math.max(6, Math.round(shape.ry * factor)),
    };
  }
  if (shape.type === 'halfTop') {
    return { type: 'halfTop', r: Math.max(8, Math.round(shape.r * factor)) };
  }
  if (shape.type === 'halfBottom') {
    return { type: 'halfBottom', r: Math.max(8, Math.round(shape.r * factor)) };
  }
  if (shape.type === 'roundedRect') {
    return {
      type: 'roundedRect',
      w: Math.max(8, Math.round(shape.w * factor)),
      h: Math.max(8, Math.round(shape.h * factor)),
      rx: shape.rx !== undefined ? Math.round(shape.rx * factor) : undefined,
    };
  }
  if (shape.type === 'triangle') {
    return {
      type: 'triangle',
      points: shape.points.map(([px, py]) => [
        Math.round(px * factor),
        Math.round(py * factor),
      ]),
    };
  }
  if (shape.type === 'star') {
    return {
      type: 'star',
      outerR: Math.max(10, Math.round(shape.outerR * factor)),
      innerR: Math.max(4, Math.round(shape.innerR * factor)),
      pointsCount: shape.pointsCount,
    };
  }
  return { type: 'heart', size: Math.max(10, Math.round(shape.size * factor)) };
}

export const ShapeEditorPanel: React.FC<ShapeEditorPanelProps> = ({
  drawing,
  selectedPartId,
  showGuide,
  onToggleGuide,
  onSelectPart,
  onUpdateDrawingMeta,
  onAddPart,
  onUpdatePart,
  onMoveLayer,
  onDuplicatePart,
  onDeletePart,
}) => {
  const selectedPart =
    drawing.parts.find((p) => p.id === selectedPartId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      {/* Drawing Title & Guide */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Dados do Desenho</h3>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showGuide}
              onChange={onToggleGuide}
              className="w-3.5 h-3.5 accent-[#E8705A] rounded"
            />
            <span>Grade central</span>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500">Nome (PT)</label>
            <input
              type="text"
              value={drawing.namePt}
              maxLength={18}
              onChange={(e) => onUpdateDrawingMeta(e.target.value, drawing.nameEn)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium text-slate-500">Nome (EN)</label>
            <input
              type="text"
              value={drawing.nameEn}
              maxLength={18}
              onChange={(e) => onUpdateDrawingMeta(drawing.namePt, e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Add Geometric Shape */}
      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-slate-900">Adicionar Forma Geométrica</h4>
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_SHAPES.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onAddPart(item.shape, item.label)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-[#E8705A] hover:text-[#C24D38] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Part Inspector */}
      {selectedPart && (
        <>
          <div className="border-t border-slate-100" />
          <div className="flex flex-col gap-3 bg-slate-50 rounded-lg p-3 border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={selectedPart.label}
                onChange={(e) =>
                  onUpdatePart(selectedPart.id, { label: e.target.value })
                }
                className="text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded px-2 py-1 flex-1 min-w-0 focus:outline-none focus:border-[#E8705A]"
              />
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDuplicatePart(selectedPart.id)}
                  title="Duplicar peça"
                  className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePart(selectedPart.id)}
                  title="Excluir peça"
                  className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Color Swatches */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-slate-600">Cor do papel</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SWATCH_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdatePart(selectedPart.id, { color: hex })}
                    style={{ backgroundColor: hex }}
                    aria-label={`Cor ${hex}`}
                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                      selectedPart.color.toUpperCase() === hex.toUpperCase()
                        ? 'border-slate-900 scale-115 ring-2 ring-[#E8705A]/40'
                        : 'border-black/15 hover:scale-110'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={selectedPart.color}
                  onChange={(e) =>
                    onUpdatePart(selectedPart.id, { color: e.target.value })
                  }
                  aria-label="Cor personalizada"
                  className="w-6 h-5 rounded border border-slate-200 cursor-pointer p-0 bg-white"
                />
              </div>
            </div>

            {/* Rotation & Size */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-600">Rotação</span>
                <span className="font-mono-tabular text-slate-500">
                  {selectedPart.rotation}°
                </span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={selectedPart.rotation}
                onChange={(e) =>
                  onUpdatePart(selectedPart.id, { rotation: Number(e.target.value) })
                }
                className="studio-slider"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600">Tamanho</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePart(selectedPart.id, {
                      shape: scaleShapeGeometry(selectedPart.shape, 0.85),
                    })
                  }
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  -15%
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePart(selectedPart.id, {
                      shape: scaleShapeGeometry(selectedPart.shape, 1.15),
                    })
                  }
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  +15%
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="border-t border-slate-100" />

      {/* Layers List */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-900">
            Camadas e Ordem de Montagem ({drawing.parts.length})
          </h4>
        </div>
        <div className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
          {drawing.parts.map((p, idx) => {
            const active = p.id === selectedPartId;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                  active
                    ? 'border-[#E8705A] bg-[#E8705A]/8'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPart(p.id)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="font-mono-tabular text-[11px] text-slate-400 w-4">
                    {idx + 1}.
                  </span>
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-medium text-slate-800 truncate">{p.label}</span>
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveLayer(p.id, -1)}
                    aria-label="Subir ordem"
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === drawing.parts.length - 1}
                    onClick={() => onMoveLayer(p.id, 1)}
                    aria-label="Descer ordem"
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
