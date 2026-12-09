import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, it } from 'node:test';
import { unzipSync } from 'fflate';

let directory;
let handler;
let authorize;
before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'asset-extractor-lambda-'));
  const zip = await readFile(new URL('../../../dist/releases/asset-extractor-lambda.zip', import.meta.url));
  for (const [key, contents] of Object.entries(unzipSync(zip))) {
    const path = join(directory, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents);
  }
  handler = createRequire(import.meta.url)(join(directory, 'index.cjs')).handler;
  authorize = createRequire(import.meta.url)(join(directory, 'authorizer.cjs')).handler;
});
after(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

function invoke(method, path, body, base64 = false) {
  return handler({
    version: '2.0',
    rawPath: path,
    rawQueryString: '',
    requestContext: { http: { method, sourceIp: '127.0.0.1' } },
    headers: { 'content-type': 'application/json' },
    isBase64Encoded: base64,
    body,
  }, { awsRequestId: 'local-contract-test' });
}

it('accepts only the configured CloudFront origin key and fails closed', async () => {
  const original = process.env.GATEWAY_ORIGIN_KEY;
  const key = 'ab'.repeat(32);
  try {
    process.env.GATEWAY_ORIGIN_KEY = key;
    for (const identitySource of [undefined, [], [''], ['short'], ['0'.repeat(64)], ['é'.repeat(64)]]) {
      assert.deepEqual(await authorize({ identitySource }), { isAuthorized: false });
    }
    assert.deepEqual(await authorize({ identitySource: [key] }), { isAuthorized: true });
    delete process.env.GATEWAY_ORIGIN_KEY;
    assert.deepEqual(await authorize({ identitySource: [key] }), { isAuthorized: false });
  } finally {
    if (original === undefined) delete process.env.GATEWAY_ORIGIN_KEY;
    else process.env.GATEWAY_ORIGIN_KEY = original;
  }
});

it('serves health through the HTTP API v2 adapter', async () => {
  const response = await invoke('GET', '/api/v1/health');
  assert.equal(response.statusCode, 200);
  assert.equal(JSON.parse(response.body).status, 'ok');
});

it('decodes a base64 JSON request and preserves document base and srcset', async () => {
  const payload = JSON.stringify({
    inputType: 'HTML', baseUrl: 'https://example.org/page/',
    html: '<base href="/assets/"><img srcset="one.png 1x, two.png 2x">',
  });
  const response = await invoke('POST', '/api/v1/extract', Buffer.from(payload).toString('base64'), true);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body).assets.map(asset => asset.url).sort(), [
    'https://example.org/assets/one.png', 'https://example.org/assets/two.png',
  ]);
});

it('passes URL mode through the existing extraction service', async (test) => {
  test.mock.method(globalThis, 'fetch', async () => new Response('<script src="/app.js"></script>'));
  const payload = JSON.stringify({ inputType: 'URL', url: 'https://example.org/' });
  const response = await invoke('POST', '/api/v1/extract', payload);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body).assets.map(asset => asset.url), ['https://example.org/app.js']);
});

it('preserves malformed JSON and validation errors', async () => {
  for (const body of ['{', '{}']) {
    const response = await invoke('POST', '/api/v1/extract', body);
    assert.equal(response.statusCode, 400);
    assert.ok(JSON.parse(response.body).error);
  }
});

it('ships the OpenAPI contract and static Swagger assets inside the ZIP', async () => {
  const spec = await invoke('GET', '/api/v1/openapi.json');
  assert.equal(spec.statusCode, 200);
  assert.ok(JSON.parse(spec.body).paths['/api/v1/extract']);
  const css = await invoke('GET', '/api/docs/swagger-ui.css');
  assert.equal(css.statusCode, 200);
  assert.match(css.body, /\.swagger-ui/);
  const image = await invoke('GET', '/api/docs/favicon-32x32.png');
  assert.equal(image.statusCode, 200);
  assert.equal(image.isBase64Encoded, true);
  assert.equal(Buffer.from(image.body, 'base64').readUInt32BE(), 0x89504e47);
});
