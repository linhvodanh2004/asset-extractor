import { useState } from 'react';
import type { Asset } from 'shared';
import { exportAssets } from '../services/export-assets';

export function ResultsToolbar({
  assets,
  selectedCount,
}: {
  assets: Asset[];
  selectedCount: number;
}) {
  const [notice, setNotice] = useState('');
  async function copyUrls() {
    try {
      await navigator.clipboard.writeText(
        assets.map((asset) => asset.url).join('\n'),
      );
      setNotice('URLs copied');
    } catch {
      setNotice('Clipboard unavailable');
    }
  }
  return (
    <div className="mt-[18px] flex flex-wrap gap-[3px] desktop:mt-0">
      <span role="status">{notice}</span>
      <button className="result-action" onClick={copyUrls}>COPY {selectedCount || 'ALL'} URLS</button>
      <button className="result-action" onClick={() => exportAssets(assets, 'json')}>JSON ↓</button>
      <button className="result-action" onClick={() => exportAssets(assets, 'csv')}>CSV ↓</button>
    </div>
  );
}
