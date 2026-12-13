import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ListPlus, Plus, Trash2 } from 'lucide-react';
import { DrawingCategory, DrawingDefinition } from '../types/studio';
import { DrawingThumbnail } from './DrawingThumbnail';

interface DrawingsPanelProps {
  drawings: DrawingDefinition[];
  selectedDrawingId: string;
  playlistIds: string[];
  onSelectDrawing: (id: string) => void;
  onCreateNewDrawing: () => void;
  onAddToPlaylist: (id: string) => void;
  onRemoveFromPlaylist: (index: number) => void;
  onMovePlaylistItem: (index: number, dir: -1 | 1) => void;
  onClearPlaylist: () => void;
  onFillPlaylistTen: () => void;
}

const MAX_PLAYLIST = 10;

const CATEGORIES: Array<'Todos' | DrawingCategory> = [
  'Todos',
  'Animais',
  'Veículos',
  'Objetos & Doces',
  'Personalizado',
];

export const DrawingsPanel: React.FC<DrawingsPanelProps> = ({
  drawings,
  selectedDrawingId,
  playlistIds,
  onSelectDrawing,
  onCreateNewDrawing,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onMovePlaylistItem,
  onClearPlaylist,
  onFillPlaylistTen,
}) => {
  const [category, setCategory] = useState<'Todos' | DrawingCategory>('Todos');
  const isPlaylistFull = playlistIds.length >= MAX_PLAYLIST;

  const filtered =
    category === 'Todos'
      ? drawings
      : drawings.filter((d) => d.category === category);

  const playlistDrawings = playlistIds
    .map((id) => drawings.find((d) => d.id === id))
    .filter((d): d is DrawingDefinition => Boolean(d));

  return (
    <div className="flex flex-col gap-5">
      {/* Header & New Custom Drawing */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Coleção de Desenhos</h3>
          <p className="text-xs text-slate-500">Selecione um modelo ou crie o seu</p>
        </div>
        <button
          type="button"
          onClick={onCreateNewDrawing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo desenho</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          const count =
            cat === 'Todos'
              ? drawings.length
              : drawings.filter((d) => d.category === cat).length;
          if (cat === 'Personalizado' && count === 0) return null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Drawings Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {filtered.map((d) => {
          const active = d.id === selectedDrawingId;
          return (
            <div
              key={d.id}
              className={`group rounded-lg border transition-colors flex flex-col overflow-hidden ${
                active
                  ? 'border-[#E8705A] bg-[#E8705A]/6'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectDrawing(d.id)}
                className="p-2.5 text-left flex flex-col gap-1.5 cursor-pointer"
              >
                <div className="w-full py-1 rounded bg-slate-50/70">
                  <DrawingThumbnail drawing={d} width={116} height={74} />
                </div>
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {d.namePt}
                  </span>
                  <span className="text-[11px] text-slate-400 shrink-0 font-mono-tabular">
                    {d.parts.length}p
                  </span>
                </div>
              </button>
              <div className="border-t border-slate-100 px-2.5 py-1.5 flex items-center justify-between bg-slate-50/50">
                <span className="text-[11px] text-slate-500 truncate">{d.nameEn}</span>
                <button
                  type="button"
                  disabled={isPlaylistFull}
                  onClick={() => onAddToPlaylist(d.id)}
                  title={
                    isPlaylistFull
                      ? 'Limite de 10 desenhos na sequência atingido'
                      : 'Adicionar à sequência de vídeo'
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-[#E8705A] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Na fila</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-100" />

      {/* Playlist Sequence Builder */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Sequência do Episódio ({playlistDrawings.length}/{MAX_PLAYLIST})
            </h4>
            <p className="text-[11px] text-slate-500">
              Até 10 desenhos seguidos em um único vídeo 1080p
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {playlistDrawings.length < MAX_PLAYLIST && (
              <button
                type="button"
                onClick={onFillPlaylistTen}
                className="text-xs font-medium text-[#C24D38] hover:text-[#E8705A] transition-colors cursor-pointer whitespace-nowrap"
              >
                Completar 10
              </button>
            )}
            {playlistDrawings.length > 0 && (
              <button
                type="button"
                onClick={onClearPlaylist}
                className="text-xs text-slate-500 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {playlistDrawings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
            Clique em “Na fila” em qualquer desenho para criar uma compilação infantil.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {playlistDrawings.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono-tabular text-slate-400 w-5">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectDrawing(item.id)}
                    className="text-xs font-semibold text-slate-800 hover:text-[#E8705A] truncate cursor-pointer"
                  >
                    {item.namePt}
                  </button>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMovePlaylistItem(idx, -1)}
                    aria-label="Mover para cima"
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === playlistDrawings.length - 1}
                    onClick={() => onMovePlaylistItem(idx, 1)}
                    aria-label="Mover para baixo"
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveFromPlaylist(idx)}
                    aria-label="Remover da sequência"
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
