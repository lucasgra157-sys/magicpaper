import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { CRAFT_PALETTE } from '../data/drawings';
import { generateYoutubeKidsSeo } from '../engine/seo';
import {
  renderThumbnail,
  THUMB_HEIGHT,
  THUMB_WIDTH,
  ThumbnailLayoutId,
  ThumbnailSettings,
} from '../engine/thumbnail';
import { DrawingDefinition, StudioConfig } from '../types/studio';

interface SeoThumbnailWorkspaceProps {
  currentDrawing: DrawingDefinition;
  playlistDrawings: DrawingDefinition[];
  config: StudioConfig;
}

const LAYOUT_OPTIONS: Array<{ id: ThumbnailLayoutId; label: string }> = [
  { id: 'hero-left', label: 'Destaque' },
  { id: 'before-after', label: 'Antes e Depois' },
  { id: 'collection-grid', label: 'Coleção' },
  { id: 'big-card', label: 'Cartão Grande' },
];

const TEXT_COLORS = [
  '#F2B33D',
  '#FFFFFF',
  '#E8705A',
  '#34D399',
  '#60A5FA',
  '#F472B6',
];

const BG_COLORS = [
  '#38BDF8',
  '#FDE047',
  '#FB7185',
  '#34D399',
  '#A78BFA',
  '#FB923C',
];

export const SeoThumbnailWorkspace: React.FC<SeoThumbnailWorkspaceProps> = ({
  currentDrawing,
  playlistDrawings,
  config,
}) => {
  const [rightTab, setRightTab] = useState<'thumbnail' | 'seo'>('thumbnail');
  const [seoTarget, setSeoTarget] = useState<'playlist' | 'single'>(
    playlistDrawings.length > 1 ? 'playlist' : 'single'
  );
  const [seoLang, setSeoLang] = useState<'pt' | 'en' | 'bilingual'>('pt');

  const targetList = useMemo(
    () =>
      seoTarget === 'playlist' && playlistDrawings.length > 0
        ? playlistDrawings
        : [currentDrawing],
    [seoTarget, playlistDrawings, currentDrawing]
  );

  // Thumbnail settings
  const [thumb, setThumb] = useState<ThumbnailSettings>(() => ({
    layout: playlistDrawings.length > 1 ? 'collection-grid' : 'hero-left',
    headline:
      playlistDrawings.length > 1
        ? `${playlistDrawings.length} DESENHOS!`
        : `${currentDrawing.namePt.toUpperCase()} DE PAPEL!`,
    subtitle: 'Formas Geométricas',
    badgeText: playlistDrawings.length > 1 ? `${playlistDrawings.length} EM 1` : 'PASSO A PASSO',
    headlineColor: '#F2B33D',
    accentColor: CRAFT_PALETTE.coral,
    useStudioScene: false,
    customBgColor: '#38BDF8',
    showFloatingShapes: true,
    showArrow: true,
    frameBorder: true,
  }));

  // SEO state
  const generatedSeo = useMemo(
    () => generateYoutubeKidsSeo(targetList, config, seoLang),
    [targetList, config, seoLang]
  );

  const [title, setTitle] = useState<string>(generatedSeo.titleSuggestions[0] ?? '');
  const [description, setDescription] = useState<string>(generatedSeo.description);
  const [tags, setTags] = useState<string[]>(generatedSeo.tags);
  const [hashtags, setHashtags] = useState<string[]>(generatedSeo.hashtags);
  const [newTagInput, setNewTagInput] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Refresh SEO fields automatically when targetList or language changes
  useEffect(() => {
    setTitle(generatedSeo.titleSuggestions[0] ?? '');
    setDescription(generatedSeo.description);
    setTags(generatedSeo.tags);
    setHashtags(generatedSeo.hashtags);
  }, [generatedSeo]);

  // Render live 1280x720 thumbnail canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderThumbnail(ctx, currentDrawing, targetList, config, thumb);
  }, [currentDrawing, targetList, config, thumb]);

  const handleApplyTargetPreset = (nextTarget: 'playlist' | 'single') => {
    setSeoTarget(nextTarget);
    if (nextTarget === 'playlist' && playlistDrawings.length > 1) {
      setThumb((prev) => ({
        ...prev,
        layout: 'collection-grid',
        headline: `${playlistDrawings.length} DESENHOS!`,
        badgeText: `${playlistDrawings.length} EM 1`,
      }));
    } else {
      setThumb((prev) => ({
        ...prev,
        layout: 'hero-left',
        headline: `${currentDrawing.namePt.toUpperCase()} DE PAPEL!`,
        badgeText: 'PASSO A PASSO',
      }));
    }
  };

  const handleDownloadThumbnail = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mime, 0.94);
    const link = document.createElement('a');
    const slug =
      seoTarget === 'playlist' && playlistDrawings.length > 1
        ? `episodio-${playlistDrawings.length}-desenhos`
        : currentDrawing.namePt.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `thumbnail-${slug}-1280x720.${format === 'png' ? 'png' : 'jpg'}`;
    link.href = dataUrl;
    link.click();
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => {
        setCopiedField((cur) => (cur === key ? null : cur));
      }, 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const tagsCharCount = tags.join(', ').length;

  const handleAddTag = () => {
    const clean = newTagInput.trim().toLowerCase();
    if (!clean || tags.includes(clean)) {
      setNewTagInput('');
      return;
    }
    if (tagsCharCount + clean.length + 2 > 500) return;
    setTags((prev) => [...prev, clean]);
    setNewTagInput('');
  };

  const seoChecks = [
    {
      label: 'Título claro e ideal para busca (30–75 caracteres)',
      ok: title.trim().length >= 25 && title.trim().length <= 80,
    },
    {
      label: `Capítulos automáticos incluídos (${generatedSeo.chaptersCount})`,
      ok: description.includes('00:00'),
    },
    {
      label: `Tags dentro do limite do YouTube (${tagsCharCount}/500)`,
      ok: tags.length >= 5 && tagsCharCount <= 500,
    },
    {
      label: 'Thumbnail 1280×720 com chamada principal preenchida',
      ok: thumb.headline.trim().length > 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_430px] gap-6 items-start">
      {/* Left Zone: Live 1280x720 Thumbnail Stage + Export + SEO Readiness */}
      <div className="flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Estúdio de SEO e Thumbnail
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tabular">
            <span>1280×720</span>
            <span aria-hidden="true">·</span>
            <span>YouTube Kids 16:9</span>
            <span aria-hidden="true">·</span>
            <span>{targetList.length} desenho(s)</span>
          </div>
        </div>

        <div className="w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm">
          <canvas
            ref={canvasRef}
            width={THUMB_WIDTH}
            height={THUMB_HEIGHT}
            className="w-full h-full block"
            aria-label="Prévia da thumbnail 1280 por 720"
          />
        </div>

        {/* Thumbnail Actions & Layout Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {LAYOUT_OPTIONS.map((opt) => {
              const active = thumb.layout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThumb((prev) => ({ ...prev, layout: opt.id }))}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadThumbnail('jpeg')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar JPG</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadThumbnail('png')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E8705A] text-white text-xs font-semibold hover:bg-[#d85e48] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar PNG 1280×720</span>
            </button>
          </div>
        </div>

        {/* SEO Verification Checklist */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Prontidão para Publicação
            </h2>
            <span className="text-xs font-mono-tabular text-slate-500">
              Duração estimada: {generatedSeo.totalDurationSec}s
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {seoChecks.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-2 text-xs text-slate-700"
              >
                {item.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Zone: Thumbnail & SEO Controls */}
      <aside className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1 gap-1">
          <button
            type="button"
            onClick={() => setRightTab('thumbnail')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              rightTab === 'thumbnail'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Personalizar Thumbnail
          </button>
          <button
            type="button"
            onClick={() => setRightTab('seo')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              rightTab === 'seo'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            SEO YouTube Kids
          </button>
        </div>

        <div className="p-4 sm:p-5 max-h-[calc(100vh-200px)] overflow-y-auto">
          {rightTab === 'thumbnail' ? (
            <div className="flex flex-col gap-5">
              {/* Target Scope */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-slate-900">
                  Base do Conteúdo
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    disabled={playlistDrawings.length === 0}
                    onClick={() => handleApplyTargetPreset('playlist')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors disabled:opacity-45 cursor-pointer ${
                      seoTarget === 'playlist'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Sequência ({playlistDrawings.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyTargetPreset('single')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      seoTarget === 'single'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Desenho ({currentDrawing.namePt})
                  </button>
                </div>
              </div>

              {/* Texts */}
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-800">
                    Título na Thumbnail
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={thumb.headline}
                    onChange={(e) =>
                      setThumb((prev) => ({ ...prev, headline: e.target.value }))
                    }
                    placeholder="Ex: 10 DESENHOS DE PAPEL!"
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-800">
                    Subtítulo / Faixa
                  </label>
                  <input
                    type="text"
                    maxLength={36}
                    value={thumb.subtitle}
                    onChange={(e) =>
                      setThumb((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder="Ex: Formas Geométricas"
                    className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-800">
                    Selo de Destaque (canto)
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={thumb.badgeText}
                    onChange={(e) =>
                      setThumb((prev) => ({ ...prev, badgeText: e.target.value }))
                    }
                    placeholder="Deixe vazio para ocultar"
                    className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['10 EM 1', 'PASSO A PASSO', 'NOVO', ''].map((preset) => (
                      <button
                        key={preset || 'none'}
                        type="button"
                        onClick={() =>
                          setThumb((prev) => ({ ...prev, badgeText: preset }))
                        }
                        className="px-2 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-600 hover:border-slate-300 cursor-pointer"
                      >
                        {preset || 'Sem selo'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* Background & Colors */}
              <div className="flex flex-col gap-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Usar cenário atual do estúdio
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Desligado usa fundo vibrante com raios
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={thumb.useStudioScene}
                    onChange={(e) =>
                      setThumb((prev) => ({
                        ...prev,
                        useStudioScene: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
                  />
                </label>

                {!thumb.useStudioScene && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-slate-700">
                      Cor do fundo vibrante
                    </span>
                    <div className="flex items-center gap-2">
                      {BG_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            setThumb((prev) => ({ ...prev, customBgColor: hex }))
                          }
                          style={{ backgroundColor: hex }}
                          aria-label={`Fundo ${hex}`}
                          className={`w-6 h-6 rounded-full border cursor-pointer ${
                            thumb.customBgColor === hex
                              ? 'border-slate-900 ring-2 ring-[#E8705A]/40'
                              : 'border-black/15'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-slate-700">
                    Cor do título principal
                  </span>
                  <div className="flex items-center gap-2">
                    {TEXT_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setThumb((prev) => ({ ...prev, headlineColor: hex }))
                        }
                        style={{ backgroundColor: hex }}
                        aria-label={`Cor do texto ${hex}`}
                        className={`w-6 h-6 rounded-full border cursor-pointer ${
                          thumb.headlineColor === hex
                            ? 'border-slate-900 ring-2 ring-[#E8705A]/40'
                            : 'border-black/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* Visual Extras */}
              <div className="flex flex-col gap-3">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Formas geométricas decorativas</span>
                  <input
                    type="checkbox"
                    checked={thumb.showFloatingShapes}
                    onChange={(e) =>
                      setThumb((prev) => ({
                        ...prev,
                        showFloatingShapes: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                  <span>Moldura infantil colorida</span>
                  <input
                    type="checkbox"
                    checked={thumb.frameBorder}
                    onChange={(e) =>
                      setThumb((prev) => ({
                        ...prev,
                        frameBorder: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
                  />
                </label>

                {thumb.layout === 'before-after' && (
                  <label className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                    <span>Seta de transformação</span>
                    <input
                      type="checkbox"
                      checked={thumb.showArrow}
                      onChange={(e) =>
                        setThumb((prev) => ({
                          ...prev,
                          showArrow: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#E8705A] rounded cursor-pointer"
                    />
                  </label>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* SEO Language & Regenerate */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'pt', label: 'PT-BR' },
                      { id: 'en', label: 'EN' },
                      { id: 'bilingual', label: 'Bilíngue' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSeoLang(item.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        seoLang === item.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTitle(generatedSeo.titleSuggestions[0] ?? '');
                    setDescription(generatedSeo.description);
                    setTags(generatedSeo.tags);
                    setHashtags(generatedSeo.hashtags);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#E8705A] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resetar</span>
                </button>
              </div>

              {/* Title Suggestions & Editor */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-900">
                    Título do Vídeo
                  </label>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {title.length}/100
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy('title', title)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                  >
                    {copiedField === 'title' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'title' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <div className="flex flex-col gap-1 pt-1">
                  <span className="text-[11px] text-slate-500">Sugestões otimizadas:</span>
                  {generatedSeo.titleSuggestions.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTitle(s)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50/70 text-slate-700 hover:border-[#E8705A] hover:bg-white transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* Description with Auto Chapters */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-900">
                    Descrição com Capítulos Automáticos
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'desc',
                        `${description}\n\n${hashtags.join(' ')}`
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C24D38] hover:text-[#E8705A] cursor-pointer"
                  >
                    {copiedField === 'desc' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedField === 'desc' ? 'Copiado' : 'Copiar tudo'}</span>
                  </button>
                </div>

                <textarea
                  rows={7}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs leading-relaxed rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A] font-sans"
                />
                <div className="text-[11px] text-slate-500">
                  Hashtags incluídas ao copiar: {hashtags.join(' ')}
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* Tags Builder */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-900">
                    Tags do YouTube
                  </label>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono-tabular text-slate-500">
                      {tagsCharCount}/500
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('tags', tags.join(', '))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#C24D38] hover:text-[#E8705A] cursor-pointer"
                    >
                      {copiedField === 'tags' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedField === 'tags' ? 'Copiado' : 'Copiar tags'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Adicionar palavra-chave..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#E8705A]"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Incluir</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setTags((prev) => prev.filter((t) => t !== tag))
                      }
                      title="Clique para remover tag"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-[11px] text-slate-700 hover:border-red-300 hover:text-red-700 transition-colors cursor-pointer"
                    >
                      <span>{tag}</span>
                      <X className="w-3 h-3 opacity-60" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
