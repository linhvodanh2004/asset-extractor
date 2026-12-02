import { UrlFetchError } from './fetch-error.js';

export const MAX_HTML_BYTES = 5 * 1024 * 1024;

export async function readHtml(
  response: Response,
  limit = MAX_HTML_BYTES,
): Promise<string> {
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new UrlFetchError('Remote HTML is too large.', 413);
  }
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parts: string[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new UrlFetchError('Remote HTML is too large.', 413);
      }
      parts.push(decoder.decode(chunk.value, { stream: true }));
    }
    parts.push(decoder.decode());
    return parts.join('');
  } finally {
    reader.releaseLock();
  }
}
