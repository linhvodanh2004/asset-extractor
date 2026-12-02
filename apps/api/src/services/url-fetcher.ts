import { Agent } from 'undici';
import { createPublicLookup, publicTarget } from './public-target.js';
import { UrlFetchError } from './fetch-error.js';
import { readHtml } from './read-html.js';

const dispatcher = new Agent({ connect: { lookup: createPublicLookup() } });
const redirects = new Set([301, 302, 303, 307, 308]);

export async function fetchHtml(
  input: string,
  request = fetch,
  signal = AbortSignal.timeout(15_000),
) {
  let target = publicTarget(input);
  const options = {
    dispatcher,
    signal,
    redirect: 'manual' as const,
    headers: {
      accept: 'text/html,application/xhtml+xml',
      'user-agent': 'asset-extractor/0.1',
    },
  };
  try {
    for (let hop = 0; hop <= 3; hop++) {
      const response = await request(target, options);
      if (redirects.has(response.status)) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location || hop === 3)
          throw new UrlFetchError('Invalid or excessive redirects.', 502);
        target = publicTarget(location, target);
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        throw new UrlFetchError(
          'Remote server returned HTTP ' + response.status + '.',
          502,
        );
      }
      return { html: await readHtml(response), finalUrl: target.href };
    }
    throw new UrlFetchError('Too many redirects.', 502);
  } catch (error) {
    if (signal.aborted)
      throw new UrlFetchError('Remote request timed out.', 504);
    if (error instanceof UrlFetchError) throw error;
    if (error instanceof Error && error.cause instanceof UrlFetchError)
      throw error.cause;
    throw new UrlFetchError('Unable to fetch the target URL.', 502);
  }
}
