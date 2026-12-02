export interface NormalizedUrl {
  url: string | null;
  warning?: string;
}

export function normalizeAssetUrl(value: string, baseUrl?: string): NormalizedUrl {
  const input = value.trim();
  if (!input || input.startsWith('#')) return { url: null };
  const url = URL.parse(input, baseUrl);
  if (!url) {
    const reason = baseUrl ? 'invalid URL' : 'relative or invalid URL without a base URL';
    return { url: null, warning: 'Skipped ' + reason + ': ' + input };
  }
  if (!['http:', 'https:'].includes(url.protocol)) return { url: null };
  url.hash = '';
  return { url: url.href };
}
