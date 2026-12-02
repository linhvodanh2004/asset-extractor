import { lookup } from 'node:dns/promises';
import { isIP, type LookupFunction } from 'node:net';
import ipaddr from 'ipaddr.js';
import { UrlFetchError } from './fetch-error.js';

export function requirePublicAddress(address: string): void {
  const ip = ipaddr.process(address);
  if (
    ip.range() !== 'unicast' ||
    (ip instanceof ipaddr.IPv6 && !ip.match(ipaddr.IPv6.parse('2000::'), 3))
  ) {
    throw new UrlFetchError(
      'Private and special-use addresses are not allowed.',
    );
  }
}

export function publicTarget(value: string, base?: URL): URL {
  const url = URL.parse(value, base);
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new UrlFetchError(
      'Expected a public HTTP(S) URL without credentials.',
    );
  }
  if (url.port && !['80', '443'].includes(url.port))
    throw new UrlFetchError('Only ports 80 and 443 are allowed.');
  const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isIP(host)) requirePublicAddress(host);
  else if (/(^|\.)(localhost|local|internal)$/i.test(host))
    throw new UrlFetchError('Local hostnames are not allowed.');
  return url;
}

// Called by the socket during connection establishment. Only validated records reach connect().
export function createPublicLookup(resolve = lookup): LookupFunction {
  return (hostname, options, callback) => {
    resolve(hostname, { all: true, family: options.family ?? 0 })
      .then((records) => {
        if (!records.length) throw new Error('No DNS records');
        for (const record of records) requirePublicAddress(record.address);
        const first = records[0]!;
        if (options.all) callback(null, records);
        else callback(null, first.address, first.family);
      })
      .catch((error: unknown) => {
        callback(
          error instanceof UrlFetchError
            ? error
            : new UrlFetchError('Unable to resolve the target URL.', 502),
          '',
          0,
        );
      });
  };
}
