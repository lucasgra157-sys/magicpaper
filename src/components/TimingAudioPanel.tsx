import React from 'react';
import { CardLanguage, StudioConfig } from '../types/studio';

interface TimingAudioPanelProps {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
}

const LANGUAGES: Array<{ id: CardLanguage; label: string }> = [
  { id: 'pt', label: 'Português' },
  { id: 'en', label: 'Inglês' },
  { id: 'custom', label: 'Personalizado' },
  { id: 'hidden', label: 'Oculto' },
];

export const TimingAudioPanel: React.FC<TimingAudioPanelProps> = ({
  config,
  onChange,
}) => {
  return (
    <div className="flex flex-col gap-6">
      {/* Educational Flashcard */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-slate-900">Cartão Educativo</h3>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          {LANGUAGES.map((lang) => {
            const active = config.cardLanguage === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onChange({ cardLanguage: lang.id })}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>

        {config.cardLanguage === 'custom' && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-700">
              Palavra exibida no cartão
            </label>
            <input
              type="text"
              maxLength={14}
              value={config.customWord}
              onChange={(e) => onChange({ customWord: e.target.value })}
              placeholder="Ex: Corujinha"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
            />
          </div>
        )}

        {config.cardLanguage !== 'hidden' && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-medium text-slate-700">Posição do cartão</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChange({ cardPosition: 'top-left' })}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  config.cardPosition === 'top-left'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Esquerda
              </button>
              <button
                type="button"
                onClick={() => onChange({ cardPosition: 'top-right' })}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  config.cardPosition === 'top-right'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Direita
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100" />

      {/* Timing Sliders */}
      <div className="flex flex-col gap-3.5">
        <h3 className="text-sm font-semibold text-slate-900">Ritmo da Animação</h3>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Intervalo entre peças</span>
            <span className="font-mono-tabular text-slate-500">{config.pieceDelayMs} ms</span>
          </div>
          <input
            type="range"
            min={200}
            max={1500}
            step={20}
            value={config.pieceDelayMs}
            onChange={(e) => onChange({ pieceDelayMs: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Duração do voo da peça</span>
            <span className="font-mono-tabular text-slate-500">{config.pieceDurationMs} ms</span>
          </div>
          <input
            type="range"
            min={400}
            max={2200}
            step={50}
            value={config.pieceDurationMs}
            onChange={(e) => onChange({ pieceDurationMs: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Soletração das letras</span>
            <span className="font-mono-tabular text-slate-500">{config.letterDelayMs} ms</span>
          </div>
          <input
            type="range"
            min={180}
            max={1000}
            step={20}
            value={config.letterDelayMs}
            onChange={(e) => onChange({ letterDelayMs: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Pausa final (desenho pronto)</span>
            <span className="font-mono-tabular text-slate-500">{(config.holdEndMs / 1000).toFixed(1)} s</span>
          </div>
          <input
            type="range"
            min={800}
            max={6000}
            step={200}
            value={config.holdEndMs}
            onChange={(e) => onChange({ holdEndMs: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>
      </div>

      <div className="border-t border-slate-100" />

      {/* Audio */}
      <div className="flex flex-col gap-3.5">
        <h3 className="text-sm font-semibold text-slate-900">Trilha e Efeitos no Vídeo</h3>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-slate-800">Efeitos sonoros infantis</div>
            <div className="text-[11px] text-slate-500">Marimba ao encaixar peças e sinos nas letras</div>
          </div>
          <input
            type="checkbox"
            checked={config.soundEffects}
            onChange={(e) => onChange({ soundEffects: e.target.checked })}
            className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-slate-800">Melodia suave de fundo</div>
            <div className="text-[11px] text-slate-500">Caixinha de música gravada junto ao vídeo</div>
          </div>
          <input
            type="checkbox"
            checked={config.backgroundMusic}
            onChange={(e) => onChange({ backgroundMusic: e.target.checked })}
            className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
          />
        </label>

        {config.backgroundMusic && (
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Volume da melodia</span>
              <span className="font-mono-tabular text-slate-500">
                {Math.round(config.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={config.musicVolume}
              onChange={(e) => onChange({ musicVolume: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>
        )}
      </div>
    </div>
  );
};
