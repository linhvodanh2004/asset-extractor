import { describe, expect, it, vi } from 'vitest';
import type { lookup } from 'node:dns/promises';
import { createPublicLookup, requirePublicAddress } from './public-target.js';
import { fetchHtml } from './url-fetcher.js';
import { readHtml } from './read-html.js';

describe('public page transport', () => {
  it.each(['127.0.0.1', '10.0.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1'])(
    'rejects non-public address %s',
    (address) => {
      expect(() => requirePublicAddress(address)).toThrow();
    },
  );

  it('passes the validated DNS record to the socket', async () => {
    const records = [{ address: '93.184.216.34', family: 4 }];
    const resolver = vi.fn().mockResolvedValue(records);
    const safeLookup = createPublicLookup(resolver as unknown as typeof lookup);
    const addresses = await new Promise((resolve, reject) =>
      safeLookup('example.org', { all: true }, (err, result) =>
        err ? reject(err) : resolve(result),
      ),
    );
    expect(addresses).toEqual(records);
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it('maps DNS resolution failure to a gateway error', async () => {
    const resolver = vi.fn().mockRejectedValue(new Error('DNS unavailable'));
    const safeLookup = createPublicLookup(resolver as unknown as typeof lookup);
    await expect(
      new Promise((_resolve, reject) =>
        safeLookup('example.org', {}, (error) => reject(error)),
      ),
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it('validates a redirect before requesting the next page', async () => {
    const send = vi
      .fn()
      .mockResolvedValue(Response.redirect('http://localhost'));
    await expect(fetchHtml('https://example.org', send)).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('maps remote deadline expiration to 504', async () => {
    const signal = AbortSignal.abort();
    await expect(
      fetchHtml(
        'https://example.org',
        async () => {
          signal.throwIfAborted();
          return new Response();
        },
        signal,
      ),
    ).rejects.toMatchObject({ statusCode: 504 });
  });

  it('stops a stream at the byte limit without a length header', async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream({
      pull(c) {
        c.enqueue(new Uint8Array(3));
      },
      cancel,
    });
    await expect(readHtml(new Response(stream), 5)).rejects.toMatchObject({
      statusCode: 413,
    });
    expect(cancel).toHaveBeenCalledOnce();
  });

  it('accepts exactly the byte limit', async () => {
    await expect(readHtml(new Response('abc'), 3)).resolves.toBe('abc');
  });
});
