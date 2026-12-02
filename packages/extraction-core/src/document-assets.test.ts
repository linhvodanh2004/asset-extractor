import { describe, expect, it } from 'vitest';
import { AssetSource, AssetType } from 'shared';
import { extractAssets } from './index.js';

const page = 'https://example.org/page/';

describe('static asset discovery', () => {
  it.each([
    ['<script type="application/json">{"image":"images/logo.png","label":"Welcome home"}</script>', 'images/logo.png', AssetSource.EMBEDDED_JSON],
    ["<script>const poster='img/poster.jpg'; const label='release notes';</script>", 'img/poster.jpg', AssetSource.INLINE_SCRIPT],
  ] as const)('resolves file references in %s', (html, path, source) => {
    const { assets } = extractAssets({ html, baseUrl: page });
    expect(assets).toHaveLength(1);
    expect(assets[0]).toMatchObject({ url: page + path, type: AssetType.IMAGE, sources: expect.arrayContaining([source]) });
  });

  it('uses the first base for the whole document and omits base declarations from results', () => {
    const html = '<base href="/assets/"><base href="https://unused.example/"><img src="logo.png">';
    expect(extractAssets({ html, baseUrl: page }).assets.map(a => a.url))
      .toEqual(['https://example.org/assets/logo.png']);
  });

  it('uses an absolute document base even without a request base', () => {
    const html = '<base href="https://cdn.example/"><img src="logo.png">';
    expect(extractAssets({ html }).assets.map(a => a.url)).toEqual(['https://cdn.example/logo.png']);
  });

  it('extracts image candidates from img and picture, preserving URL commas and merging duplicates', () => {
    const html = '<picture><source srcset="/cover?v=1,2 480w, /large 960w"><img src="img/one.png" srcset="img/one.png 1x, img/two.png 2x"></picture>';
    const { assets } = extractAssets({ html, baseUrl: page });
    expect(assets.map(a => a.url).sort()).toEqual([
      'https://example.org/cover?v=1,2', 'https://example.org/large', page + 'img/one.png', page + 'img/two.png',
    ].sort());
    for (const asset of assets) {
      expect(asset.type).toBe(AssetType.IMAGE);
      expect(asset.sources).toContain(AssetSource.HTML_ATTRIBUTE);
    }
  });
});
