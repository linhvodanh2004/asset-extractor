import { AssetSource } from 'shared';
import { AssetType } from 'shared';
import { classifyAsset } from '../classifiers/asset-classifier.js';
import type { DiscoveredAsset } from '../types.js';

const absoluteUrl = /https?:\/\/[^\s"'`<>\\)]+/gi;
const quotedPath = /["'`](\/\/?[^"'`<>\s\\]+|\.\.?\/[^"'`<>\s\\]+|\/\/[^"'`<>\s\\]+)["'`]/g;
const cssUrl = /url\(\s*["']?([^\s"')]+)["']?\s*\)/gi;

function fromText(text: string, source: AssetSource): DiscoveredAsset[] {
  const found: DiscoveredAsset[] = [];
  const normalizedText = text.replaceAll('\\/', '/');
  if (source === AssetSource.EMBEDDED_JSON || source === AssetSource.INLINE_SCRIPT) {
    // Bare paths are ambiguous in scripts. Accept literal filenames with a known asset extension.
    const relativeFile = /(["'`])([\w%~-][^\s"'`<>:\\]*?)\1/g;
    for (const match of normalizedText.matchAll(relativeFile)) {
      const path = match[2];
      if (path && !path.includes('${') && classifyAsset(path).type !== AssetType.UNKNOWN) {
        found.push({ originalUrl: path, source });
      }
    }
  }
  for (const match of normalizedText.matchAll(absoluteUrl)) found.push({ originalUrl: match[0], source });
  for (const match of normalizedText.matchAll(quotedPath)) if (match[1]) found.push({ originalUrl: match[1], source });
  for (const match of normalizedText.matchAll(cssUrl)) if (match[1]) found.push({ originalUrl: match[1], source: AssetSource.CSS });
  return found;
}

export function extractRawSource(html: string, scriptBlocks: Array<{ content: string; source: AssetSource }>): DiscoveredAsset[] {
  return [
    ...fromText(html, AssetSource.RAW_SOURCE),
    ...scriptBlocks.flatMap(({ content, source }) => fromText(content, source)),
  ];
}
