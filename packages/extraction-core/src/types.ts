import type { AssetSource, AssetType } from 'shared';

export interface DiscoveredAsset {
  originalUrl: string;
  source: AssetSource;
  hint?: AssetType;
}

export interface ExtractionInput {
  html: string;
  baseUrl?: string;
}

export interface CoreExtractionResult {
  assets: import('shared').Asset[];
  warnings: string[];
}
