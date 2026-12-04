import type { ExtractionRequest, ExtractionResponse } from 'shared';

export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
export async function requestExtraction(
  body: ExtractionRequest,
): Promise<ExtractionResponse> {
  const response = await fetch(API_URL + '/api/v1/extract', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Extraction failed.');
  return data;
}
