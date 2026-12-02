import { createHash } from 'node:crypto';
import { AssetSource, type Asset } from 'shared';
import { assetName, classifyAsset } from '../classifiers/asset-classifier.js';
import type { DiscoveredAsset } from '../types.js';
import { normalizeAssetUrl } from '../utils/normalize-url.js';

export function deduplicateAssets(discovered: DiscoveredAsset[], baseUrl?: string): { assets: Asset[]; warnings: string[] } {
  const byUrl = new Map<string, Asset>();
  const warnings = new Set<string>();

  for (const item of discovered) {
    const normalized = normalizeAssetUrl(item.originalUrl, baseUrl);
    if (normalized.warning) warnings.add(normalized.warning);
    if (!normalized.url) continue;

    const classification = classifyAsset(normalized.url, item.hint);
    const existing = byUrl.get(normalized.url);
    if (existing) {
      if (!existing.sources.includes(item.source)) existing.sources.push(item.source);
      continue;
    }

    const id = `asset_${createHash('sha1').update(normalized.url).digest('hex').slice(0, 12)}`;
    byUrl.set(normalized.url, {
      id,
      url: normalized.url,
      originalUrl: item.originalUrl,
      name: assetName(normalized.url),
      type: classification.type,
      extension: classification.extension,
      mimeType: classification.mimeType,
      sources: [item.source ?? AssetSource.RAW_SOURCE],
    });
  }

  return { assets: [...byUrl.values()], warnings: [...warnings] };
}
