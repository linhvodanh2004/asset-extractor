import { extractAssets } from 'extraction-core';
import type { ExtractionResponse } from 'shared';
import type { ValidatedExtractionRequest } from '../schemas/extraction-schema.js';
import { fetchHtml } from './url-fetcher.js';

export async function runExtraction(request: ValidatedExtractionRequest): Promise<ExtractionResponse> {
  const startedAt = performance.now();
  let html: string;
  let sourceUrl: string | null = null;
  let baseUrl: string | undefined;

  if (request.inputType === 'URL') {
    const fetched = await fetchHtml(request.url);
    html = fetched.html;
    sourceUrl = fetched.finalUrl;
    baseUrl = fetched.finalUrl;
  } else {
    html = request.html;
    baseUrl = request.baseUrl;
    sourceUrl = request.baseUrl ?? null;
  }

  const result = extractAssets({ html, ...(baseUrl ? { baseUrl } : {}) });
  return {
    assets: result.assets,
    metadata: {
      totalAssets: result.assets.length,
      durationMs: Math.round(performance.now() - startedAt),
      sourceUrl,
      extractedAt: new Date().toISOString(),
    },
    warnings: result.warnings,
  };
}
