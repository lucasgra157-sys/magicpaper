import { getDisplayWord, getTimelineMarkers } from './renderer';
import { DrawingDefinition, ShapeGeometry, StudioConfig } from '../types/studio';

function shapeNamePt(shape: ShapeGeometry): string {
  switch (shape.type) {
    case 'circle':
      return 'círculo';
    case 'ellipse':
      return 'oval';
    case 'halfTop':
    case 'halfBottom':
      return 'semicírculo';
    case 'roundedRect':
      return 'retângulo';
    case 'triangle':
      return 'triângulo';
    case 'star':
      return 'estrela';
    case 'heart':
      return 'coração';
  }
}

function formatChapterTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface GeneratedSeoData {
  titleSuggestions: string[];
  description: string;
  tags: string[];
  hashtags: string[];
  chaptersCount: number;
  totalDurationSec: number;
}

export function generateYoutubeKidsSeo(
  drawings: DrawingDefinition[],
  config: StudioConfig,
  lang: 'pt' | 'en' | 'bilingual'
): GeneratedSeoData {
  const list = drawings.length > 0 ? drawings : [];
  const isSequence = list.length > 1;
  const first = list[0];

  // Collect unique shapes used across included drawings
  const uniqueShapes = Array.from(
    new Set(list.flatMap((d) => d.parts.map((p) => shapeNamePt(p.shape))))
  );

  // Build chapter timestamps using exact renderer timings
  let accumMs = 0;
  const chapterLines: string[] = [];
  for (const d of list) {
    const word = getDisplayWord(d, config) || d.namePt;
    const label =
      lang === 'en'
        ? d.nameEn
        : lang === 'bilingual'
        ? `${d.namePt} (${d.nameEn})`
        : word;
    chapterLines.push(`${formatChapterTime(accumMs)} - ${label}`);
    accumMs += getTimelineMarkers(d, config).totalDurationMs;
  }

  const namesPt = list.map((d) => d.namePt);
  const namesEn = list.map((d) => d.nameEn);
  const previewNamesPt = namesPt.slice(0, 4).join(', ');
  const previewNamesEn = namesEn.slice(0, 4).join(', ');

  let titleSuggestions: string[] = [];
  if (isSequence) {
    if (lang === 'en') {
      titleSuggestions = [
        `${list.length} Paper Cutout Geometric Animals & Shapes for Kids (${previewNamesEn})`,
        `Learn Shapes & Words: ${list.length} Easy Paper Drawings for Toddlers`,
        `Kids Craft Animation: Build ${previewNamesEn} with Geometric Shapes`,
      ];
    } else if (lang === 'bilingual') {
      titleSuggestions = [
        `${list.length} Desenhos com Formas Geométricas | Inglês e Português (${previewNamesPt})`,
        `Aprenda Formas e Palavras: ${list.length} Desenhos de Papel para Crianças`,
        `${previewNamesPt}: Monte com Formas Geométricas | Vídeo Infantil Bilíngue`,
      ];
    } else {
      titleSuggestions = [
        `${list.length} Desenhos com Formas Geométricas de Papel para Crianças (${previewNamesPt})`,
        `Aprenda Formas e Cores: ${list.length} Montagens Infantis de Papel Passo a Passo`,
        `Vídeo Educativo Infantil: Monte ${previewNamesPt} e Mais com Formas!`,
      ];
    }
  } else if (first) {
    if (lang === 'en') {
      titleSuggestions = [
        `How to Make a Paper ${first.nameEn} with Geometric Shapes | Kids Learning`,
        `Learn Shapes & Spelling: ${first.nameEn} Paper Cutout Animation`,
        `Build a ${first.nameEn} from Circles & Triangles | Toddler Craft Video`,
      ];
    } else if (lang === 'bilingual') {
      titleSuggestions = [
        `Como Montar ${first.namePt} (${first.nameEn}) com Formas Geométricas de Papel`,
        `Desenho Infantil Bilíngue: ${first.namePt} / ${first.nameEn} Passo a Passo`,
        `Aprenda Formas e Inglês: Montando ${first.namePt} (${first.nameEn}) de Papel`,
      ];
    } else {
      titleSuggestions = [
        `Como Montar ${first.namePt} com Formas Geométricas de Papel | Vídeo Infantil`,
        `Aprenda Formas Geométricas Fazendo ${first.namePt} de Papel Passo a Passo`,
        `Desenho Educativo para Crianças: Monte ${first.namePt} e Soletrar a Palavra`,
      ];
    }
  }

  const shapesSummary = uniqueShapes.slice(0, 6).join(', ');

  let description = '';
  if (lang === 'en') {
    description = [
      isSequence
        ? `Watch ${list.length} colorful paper-cutout drawings come together piece by piece! Kids learn geometric shapes (${shapesSummary}), colors, and word spelling in a calm, playful pace.`
        : `Watch how a cute ${first?.nameEn ?? 'drawing'} comes together using colorful geometric paper cutouts (${shapesSummary}) and letter-by-letter spelling!`,
      '',
      'Chapters:',
      ...chapterLines,
      '',
      'Educational focus: visual recognition, basic geometry, colors, and early vocabulary.',
    ].join('\n');
  } else {
    description = [
      isSequence
        ? `Acompanhe ${list.length} desenhos infantis montados peça por peça com recortes de papel! Um vídeo educativo calmo para as crianças aprenderem formas geométricas (${shapesSummary}), cores e leitura das palavras.`
        : `Veja como montar ${first?.namePt ?? 'este desenho'} usando formas geométricas coloridas de papel (${shapesSummary}) e soletração letra por letra!`,
      '',
      'Capítulos do vídeo:',
      ...chapterLines,
      '',
      'Ideal para educação infantil, coordenação visual, reconhecimento de formas e vocabulário.',
    ].join('\n');
  }

  const baseTagsPt = [
    'desenho infantil',
    'formas geometricas',
    'video educativo infantil',
    'recorte de papel',
    'aprender formas',
    'aprender cores',
    'canal kids',
    'desenho para criancas',
    'educacao infantil',
    'atividades infantis',
  ];

  const baseTagsEn = [
    'kids learning',
    'geometric shapes',
    'paper cutout animation',
    'shapes for toddlers',
    'preschool learning',
    'learn colors and shapes',
  ];

  const dynamicNames = list.flatMap((d) =>
    lang === 'en'
      ? [d.nameEn.toLowerCase(), `paper ${d.nameEn.toLowerCase()}`]
      : lang === 'bilingual'
      ? [d.namePt.toLowerCase(), d.nameEn.toLowerCase()]
      : [d.namePt.toLowerCase(), `${d.namePt.toLowerCase()} de papel`]
  );

  const shapeTags = uniqueShapes.slice(0, 4);

  const pool =
    lang === 'en'
      ? [...dynamicNames, ...baseTagsEn, ...shapeTags]
      : lang === 'bilingual'
      ? [...dynamicNames, ...baseTagsPt.slice(0, 6), ...baseTagsEn.slice(0, 4)]
      : [...dynamicNames, ...baseTagsPt, ...shapeTags];

  // Deduplicate and enforce YouTube's 500-char tag budget cleanly
  const tags: string[] = [];
  let charBudget = 0;
  for (const raw of pool) {
    const clean = raw.trim();
    if (!clean || tags.includes(clean)) continue;
    const added = clean.length + (tags.length > 0 ? 2 : 0);
    if (charBudget + added > 485) break;
    tags.push(clean);
    charBudget += added;
  }

  const hashtags =
    lang === 'en'
      ? ['#KidsLearning', '#GeometricShapes', '#PaperCraft', '#Preschool']
      : ['#DesenhoInfantil', '#FormasGeometricas', '#EducacaoInfantil', '#CanalKids'];

  return {
    titleSuggestions,
    description,
    tags,
    hashtags,
    chaptersCount: list.length,
    totalDurationSec: Math.round(accumMs / 1000),
  };
}
