
export enum Language {
  AUTO = 'Auto-detect',
  VIETNAMESE = 'Vietnamese',
  ENGLISH = 'English',
  FRENCH = 'French',
  GERMAN = 'German',
  CHINESE = 'Chinese',
  JAPANESE = 'Japanese',
  KOREAN = 'Korean',
  SPANISH = 'Spanish',
}

export enum EditMode {
  NORMAL = 'Normal',
  PROFESSIONAL = 'Professional',
  ACADEMIC = 'Academic',
  CREATIVE = 'Creative',
  CONCISE = 'Concise',
  FRIENDLY = 'Friendly',
}

export enum InputMode {
  TEXT = 'TEXT',
  URL = 'URL'
}

export interface GroundingSource {
  title?: string;
  uri?: string;
}

export interface TranslationResult {
  translatedText: string;
  detectedLanguage?: string;
  originalText: string;
  timestamp: number;
  sources?: GroundingSource[];
}

export interface HistoryItem extends TranslationResult {
  id: string;
}
