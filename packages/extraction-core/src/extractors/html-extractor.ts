import { load, type CheerioAPI } from 'cheerio';
import { AssetSource, AssetType } from 'shared';
import type { DiscoveredAsset } from '../types.js';

const selectors: Array<[string, string, AssetType | undefined]> = [
  ['img[src]', 'src', AssetType.IMAGE],
  ['picture source[src]', 'src', AssetType.IMAGE],
  ['video[src]', 'src', AssetType.VIDEO],
  ['audio[src]', 'src', AssetType.AUDIO],
  ['video source[src], audio source[src]', 'src', undefined],
  ['script[src]', 'src', AssetType.SCRIPT],
  ['link[href]', 'href', undefined],
  ['iframe[src]', 'src', AssetType.DOCUMENT],
  ['embed[src]', 'src', undefined],
  ['object[data]', 'data', undefined],
  ['input[src]', 'src', undefined],
  ['a[href]', 'href', AssetType.LINK],
  ['form[action]', 'action', AssetType.LINK],
];

function extractHtmlAttributes($: CheerioAPI): DiscoveredAsset[] {
  const assets: DiscoveredAsset[] = [];

  for (const [selector, attribute, hint] of selectors) {
    $(selector).each((_index, element) => {
      const value = $(element).attr(attribute);
      if (value) assets.push({ originalUrl: value, source: AssetSource.HTML_ATTRIBUTE, ...(hint ? { hint } : {}) });
    });
  }

  $('img[srcset], picture source[srcset]').each((_index, element) => {
    const srcset = $(element).attr('srcset') ?? '';
    for (const originalUrl of srcsetUrls(srcset)) {
      assets.push({ originalUrl, source: AssetSource.HTML_ATTRIBUTE, hint: AssetType.IMAGE });
    }
    // The raw scanner must not interpret a candidate list as one URL.
    $(element).removeAttr('srcset');
  });
  return assets;
}

function* srcsetUrls(value: string): Generator<string> {
  // A URL token extends to whitespace: commas inside a URL (including data URLs) are legal.
  let pos = 0;
  while (pos < value.length) {
    while (pos < value.length && /[\t\n\f\r ,]/.test(value.charAt(pos))) pos++;
    const start = pos;
    while (pos < value.length && !/[\t\n\f\r ]/.test(value.charAt(pos))) pos++;
    if (start === pos) break;
    const token = value.slice(start, pos);
    yield token.replace(/,+$/, '');
    if (!token.endsWith(',')) {
      const separator = value.indexOf(',', pos);
      pos = separator === -1 ? value.length : separator + 1;
    }
  }
}

function extractScriptBlocks($: CheerioAPI): Array<{ content: string; source: AssetSource }> {
  const blocks: Array<{ content: string; source: AssetSource }> = [];
  $('script').each((_index, element) => {
    const content = $(element).html() ?? '';
    const type = ($(element).attr('type') ?? '').toLowerCase();
    const source = type.includes('json') ? AssetSource.EMBEDDED_JSON : AssetSource.INLINE_SCRIPT;
    if (content.trim()) blocks.push({ content, source });
  });
  return blocks;
}

export function extractDocument(html: string, pageUrl?: string) {
  const $ = load(html);
  const bases = $('base[href]');
  const href = bases.first().attr('href');
  const base = href === undefined ? null : URL.parse(href, pageUrl);
  const baseUrl = base && ['http:', 'https:'].includes(base.protocol) ? base.href : pageUrl;
  const hasSpecialAttributes = bases.length > 0 || $('img[srcset], picture source[srcset]').length > 0;
  bases.removeAttr('href');
  const attributes = extractHtmlAttributes($);
  return {
    baseUrl, attributes, scripts: extractScriptBlocks($),
    rawSource: hasSpecialAttributes ? $.html() : html,
  };
}
