export type ShapeGeometry =
  | { type: 'circle'; r: number }
  | { type: 'ellipse'; rx: number; ry: number }
  | { type: 'halfTop'; r: number }
  | { type: 'halfBottom'; r: number }
  | { type: 'roundedRect'; w: number; h: number; rx?: number }
  | { type: 'triangle'; points: [number, number][] }
  | { type: 'star'; outerR: number; innerR: number; pointsCount: number }
  | { type: 'heart'; size: number };

export interface ShapePart {
  id: string;
  label: string;
  shape: ShapeGeometry;
  color: string;
  /** Target X in 800x450 logical canvas space */
  x: number;
  /** Target Y in 800x450 logical canvas space */
  y: number;
  /** Target rotation in degrees */
  rotation: number;
}

export type DrawingCategory =
  | 'Animais'
  | 'Veículos'
  | 'Objetos & Doces'
  | 'Personalizado';

export interface DrawingDefinition {
  id: string;
  namePt: string;
  nameEn: string;
  category: DrawingCategory;
  parts: ShapePart[];
}

export type SceneId =
  | 'wood-light'
  | 'wood-oak'
  | 'felt-mint'
  | 'chalkboard'
  | 'pastel-sky'
  | 'craft-grid'
  | 'starry-night'
  | 'sunny-meadow'
  | 'ocean-floor'
  | 'outer-space'
  | 'cork-board'
  | 'pastel-gingham'
  | 'notebook-page'
  | 'sunset-beach';

export interface ScenePreset {
  id: SceneId;
  name: string;
  subtitle: string;
  swatch: string;
  isDark: boolean;
}

export type PaperStyleId =
  | 'cardstock'
  | 'watercolor'
  | 'kraft'
  | 'corrugated'
  | 'origami'
  | 'glitter'
  | 'crumpled'
  | 'foil'
  | 'polka'
  | 'denim';

export interface PaperStylePreset {
  id: PaperStyleId;
  name: string;
  subtitle: string;
}

export type CardLanguage = 'pt' | 'en' | 'custom' | 'hidden';

export interface StudioConfig {
  sceneId: SceneId;
  paperStyleId: PaperStyleId;
  cardLanguage: CardLanguage;
  customWord: string;
  cardPosition: 'top-left' | 'top-right';
  stickerBorder: boolean;
  shadowDepth: number; // 0 to 1.5
  pieceDelayMs: number; // e.g., 480
  pieceDurationMs: number; // e.g., 850
  letterDelayMs: number; // e.g., 400
  holdEndMs: number; // e.g., 2200
  soundEffects: boolean;
  backgroundMusic: boolean;
  musicVolume: number; // 0 to 1
  showStageGuide: boolean;
}

export type ExportStatus =
  | { state: 'idle' }
  | { state: 'recording'; progress: number; currentDrawingIndex: number; totalDrawings: number; phaseLabel: string }
  | { state: 'ready'; blobUrl: string; filename: string; mimeType: string; sizeBytes: number }
  | { state: 'error'; message: string };
