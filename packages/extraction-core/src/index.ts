import { extractDocument } from './extractors/html-extractor.js';
import { extractRawSource } from './extractors/raw-source-extractor.js';
import { deduplicateAssets } from './processors/deduplicator.js';
import type { CoreExtractionResult, ExtractionInput } from './types.js';

export * from './classifiers/asset-classifier.js';
export * from './utils/normalize-url.js';
export type { CoreExtractionResult, ExtractionInput } from './types.js';

export function extractAssets(input: ExtractionInput): CoreExtractionResult {
  const document = extractDocument(input.html, input.baseUrl);
  const discovered = [
    ...document.attributes,
    ...extractRawSource(document.rawSource, document.scripts),
  ];
  return deduplicateAssets(discovered, document.baseUrl);
}
