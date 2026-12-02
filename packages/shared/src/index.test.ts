import { describe, expect, it } from 'vitest';
import { AssetSource, AssetType } from './index.js';

describe('shared domain model', () => {
  it('exposes stable asset enums', () => {
    expect(AssetType.IMAGE).toBe('IMAGE');
    expect(AssetSource.EMBEDDED_JSON).toBe('EMBEDDED_JSON');
  });
});
