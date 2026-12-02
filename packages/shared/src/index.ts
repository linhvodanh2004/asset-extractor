export enum AssetType {
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  IMAGE = 'IMAGE',
  DOCUMENT = 'DOCUMENT',
  ARCHIVE = 'ARCHIVE',
  FONT = 'FONT',
  SCRIPT = 'SCRIPT',
  STYLE = 'STYLE',
  DATA = 'DATA',
  LINK = 'LINK',
  UNKNOWN = 'UNKNOWN',
}

export enum AssetSource {
  HTML_ATTRIBUTE = 'HTML_ATTRIBUTE',
  INLINE_SCRIPT = 'INLINE_SCRIPT',
  EMBEDDED_JSON = 'EMBEDDED_JSON',
  CSS = 'CSS',
  RAW_SOURCE = 'RAW_SOURCE',
  NETWORK = 'NETWORK',
}

export interface Asset {
  id: string;
  url: string;
  originalUrl: string;
  name: string;
  type: AssetType;
  extension: string | null;
  mimeType: string | null;
  sources: AssetSource[];
}

export type ExtractionRequest =
  | { inputType: 'URL'; url: string }
  | { inputType: 'HTML'; html: string; baseUrl?: string };

export interface ExtractionResponse {
  assets: Asset[];
  metadata: {
    totalAssets: number;
    durationMs: number;
    sourceUrl: string | null;
    extractedAt: string;
  };
  warnings: string[];
}
