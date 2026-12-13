import React from 'react';
import { PAPER_STYLE_PRESETS, SCENE_PRESETS } from '../data/drawings';
import { PaperStyleId, SceneId, StudioConfig } from '../types/studio';

interface StylePanelProps {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
}

export const StylePanel: React.FC<StylePanelProps> = ({ config, onChange }) => {
  return (
    <div className="flex flex-col gap-6">
      {/* Scenarios */}
      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">Cenário de Fundo</h3>
          <span className="text-xs text-slate-500">{SCENE_PRESETS.length} cenários 1080p</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {SCENE_PRESETS.map((scene) => {
            const active = config.sceneId === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => onChange({ sceneId: scene.id as SceneId })}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E8705A] bg-[#E8705A]/8'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span
                  className="w-8 h-8 rounded-md border border-black/10 shrink-0"
                  style={{ backgroundColor: scene.swatch }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {scene.name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {scene.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Paper Styles */}
      <div>
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">Estilo e Textura de Papel</h3>
          <span className="text-xs text-slate-500">{PAPER_STYLE_PRESETS.length} materiais</span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {PAPER_STYLE_PRESETS.map((paper) => {
            const active = config.paperStyleId === paper.id;
            return (
              <button
                key={paper.id}
                type="button"
                onClick={() => onChange({ paperStyleId: paper.id as PaperStyleId })}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E8705A] bg-[#E8705A]/8'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">{paper.name}</div>
                  <div className="text-[11px] text-slate-500">{paper.subtitle}</div>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    active ? 'text-[#C24D38]' : 'text-slate-400'
                  }`}
                >
                  {active ? 'Selecionado' : 'Aplicar'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Cutout Finish */}
      <div className="flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-slate-900">Acabamento de Recorte</h3>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-slate-800">Borda branca de adesivo</div>
            <div className="text-[11px] text-slate-500">Contorno de recorte em volta das peças</div>
          </div>
          <input
            type="checkbox"
            checked={config.stickerBorder}
            onChange={(e) => onChange({ stickerBorder: e.target.checked })}
            className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">Intensidade da sombra</span>
            <span className="font-mono-tabular text-slate-500">
              {Math.round(config.shadowDepth * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={config.shadowDepth}
            onChange={(e) => onChange({ shadowDepth: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
      </div>
    </div>
  );
};
