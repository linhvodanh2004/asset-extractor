import { describe, expect, it } from 'vitest';
import { AssetSource, AssetType } from 'shared';
import { classifyAsset, extractAssets, normalizeAssetUrl } from './index.js';
import { extractDocument } from './extractors/html-extractor.js';
import { extractRawSource } from './extractors/raw-source-extractor.js';
import { deduplicateAssets } from './processors/deduplicator.js';

describe('asset extraction core', () => {
  it('normalizes relative and protocol-relative URLs', () => {
    expect(normalizeAssetUrl('../img/logo.png', 'https://example.com/a/page').url).toBe('https://example.com/img/logo.png');
    expect(normalizeAssetUrl('//cdn.example.com/app.js', 'https://example.com').url).toBe('https://cdn.example.com/app.js');
    expect(normalizeAssetUrl('data:image/png;base64,abc', 'https://example.com').url).toBeNull();
    expect(normalizeAssetUrl('/logo.svg').warning).toContain('without a base URL');
  });

  it('classifies common asset types', () => {
    expect(classifyAsset('https://example.com/download').type).toBe(AssetType.UNKNOWN);
    expect(classifyAsset('https://example.com/photo.webp').type).toBe(AssetType.IMAGE);
    expect(classifyAsset('https://example.com/app.js').type).toBe(AssetType.SCRIPT);
    expect(classifyAsset('https://example.com/font.woff2').type).toBe(AssetType.FONT);
    expect(classifyAsset('https://example.com/download', AssetType.DOCUMENT).type).toBe(AssetType.DOCUMENT);
  });

  it('extracts attributes and preserves script block source kinds', () => {
    const html = '<img src="/hero.png"><link href="/app.css"><script src="/app.js"></script><script type="application/ld+json">{"image":"/card.jpg"}</script>';
    const { attributes, scripts } = extractDocument(html);
    expect(attributes.map((item) => item.originalUrl)).toEqual(expect.arrayContaining(['/hero.png', '/app.css', '/app.js']));
    expect(scripts.map((block) => block.source)).toEqual([AssetSource.EMBEDDED_JSON]);
  });

  it('extracts URLs from raw scripts, CSS, and escaped JSON', () => {
    const scripts = [{ content: '{"image":"https:\\/\\/cdn.example.com\\/photo.webp"}', source: AssetSource.EMBEDDED_JSON }];
    const urls = extractRawSource(".hero{background:url('/hero.jpg')}", scripts).map((item) => item.originalUrl);
    expect(urls).toEqual(expect.arrayContaining(['https://cdn.example.com/photo.webp', '/hero.jpg']));
  });

  it('deduplicates normalized URLs and merges discovery sources', () => {
    const result = deduplicateAssets([
      { originalUrl: '/app.js#ref', source: AssetSource.HTML_ATTRIBUTE, hint: AssetType.SCRIPT },
      { originalUrl: 'https://example.com/app.js', source: AssetSource.INLINE_SCRIPT },
    ], 'https://example.com/page');
    expect(result.assets).toHaveLength(1);
    expect(result.assets[0]?.sources).toEqual(expect.arrayContaining([AssetSource.HTML_ATTRIBUTE, AssetSource.INLINE_SCRIPT]));
  });

  it('extracts and deduplicates HTML, scripts, and embedded JSON', () => {
    const result = extractAssets({
      baseUrl: 'https://example.com/products/item',
      html: `
        <img src="/images/item.png"><script src="/app.js"></script>
        <script type="application/json">{"image":"/images/item.png","video":"https://cdn.example.com/demo.mp4"}</script>
        <style>.hero { background: url('/images/hero.jpg') }</style>
      `,
    });
    expect(result.assets).toHaveLength(4);
    expect(result.assets.map((asset) => asset.url)).toEqual(expect.arrayContaining([
      'https://example.com/images/item.png',
      'https://example.com/app.js',
      'https://cdn.example.com/demo.mp4',
      'https://example.com/images/hero.jpg',
    ]));
    expect(result.assets.find((asset) => asset.url.endsWith('item.png'))?.sources).toEqual(
      expect.arrayContaining([AssetSource.HTML_ATTRIBUTE, AssetSource.RAW_SOURCE, AssetSource.EMBEDDED_JSON]),
    );
  });
});
