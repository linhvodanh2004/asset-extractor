import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

const app = createApp();

describe('API', () => {
  it('returns health status', async () => {
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('extracts assets from HTML', async () => {
    const response = await request(app).post('/api/v1/extract').send({
      inputType: 'HTML',
      baseUrl: 'https://example.com',
      html: '<img src="/photo.jpg"><script src="/app.js"></script>',
    });
    expect(response.status).toBe(200);
    expect(response.body.metadata.totalAssets).toBe(2);
  });

  it('rejects malformed requests', async () => {
    const response = await request(app)
      .post('/api/v1/extract')
      .send({ inputType: 'URL', url: 'file:///etc/passwd' });
    expect(response.status).toBe(400);
  });

  it('serves local Swagger assets and the extraction contract', async () => {
    await request(app)
      .get('/api/docs/')
      .expect(200, /swagger-ui/);
    await request(app)
      .get('/api/docs/swagger-ui-init.js')
      .expect(200, /openapi.json/);
    const spec = await request(app).get('/api/v1/openapi.json').expect(200);
    expect(spec.body.components.schemas.ExtractionResponse.required).toContain(
      'assets',
    );
  });

  it('rejects malformed JSON and oversized request bodies', async () => {
    await request(app)
      .post('/api/v1/extract')
      .type('json')
      .send('{')
      .expect(400);
    await request(app)
      .post('/api/v1/extract')
      .send({ html: 'a'.repeat(5 * 1024 * 1024) })
      .expect(413);
  });

  it('emits CORS headers for configured origins only', async () => {
    const local = createApp('https://ui.example');
    await request(local)
      .get('/api/v1/health')
      .set('Origin', 'https://ui.example')
      .expect('Access-Control-Allow-Origin', 'https://ui.example');
    const denied = await request(local)
      .get('/api/v1/health')
      .set('Origin', 'https://other.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
