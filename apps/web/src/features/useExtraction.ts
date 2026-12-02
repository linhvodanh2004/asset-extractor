import { useState } from 'react';
import type { ExtractionRequest, ExtractionResponse } from 'shared';
import { requestExtraction } from '../services/extraction';

export function useExtraction() {
  const [response, setResponse] = useState<ExtractionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function extract(input: ExtractionRequest) {
    setLoading(true);
    setError('');
    try {
      setResponse(await requestExtraction(input));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Extraction failed.');
    } finally {
      setLoading(false);
    }
  }
  return { extract, response, loading, error };
}
