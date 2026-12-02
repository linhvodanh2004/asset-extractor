import type { ReactNode } from 'react';
import type { Asset } from 'shared';
function renderPreview(asset: Asset): ReactNode {
  if (asset.type === 'IMAGE')
    return (
      <img
        className="max-h-[220px] max-w-full object-contain"
        src={asset.url}
        alt={asset.name}
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
    );
  if (asset.type === 'VIDEO')
    return <video className="max-h-[220px] max-w-full object-contain" controls preload="metadata" src={asset.url} />;
  if (asset.type === 'AUDIO')
    return <audio className="w-9/10" controls preload="metadata" src={asset.url} />;
  return (
    <div className="grid place-items-center gap-3 text-subtle">
      <span className="text-[42px] text-accent">⌘</span>
      <small className="font-mono text-[9px]">{asset.type} PREVIEW</small>
    </div>
  );
}
export function AssetPreview({
  selectedAsset,
}: {
  selectedAsset: Asset | undefined;
}) {
  return (
    <aside className="panel min-h-[310px]">
      {selectedAsset ? (
        <>
          <div className="panel-heading">
            <span>PREVIEW</span>
            <span>{selectedAsset.mimeType ?? selectedAsset.type}</span>
          </div>
          <div className="m-[15px] grid min-h-[220px] place-items-center overflow-hidden bg-[#f2f0f5]">{renderPreview(selectedAsset)}</div>
          <div className="px-[15px] pb-[15px]">
            <strong className="mb-[7px] block text-sm">{selectedAsset.name}</strong>
            <a className="block truncate font-mono text-[10px] text-accent" href={selectedAsset.url} target="_blank" rel="noreferrer">
              {selectedAsset.url} ↗
            </a>
            <div className="mt-3 flex flex-wrap gap-[5px] *:bg-soft *:px-1.5 *:py-1 *:font-mono *:text-[8px] *:text-[#8e8899]">
              <span>
                {selectedAsset.extension
                  ? '.' + selectedAsset.extension
                  : 'no extension'}
              </span>
              {selectedAsset.sources.map((source) => (
                <span key={source}>{source.replace('_', ' ')}</span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">Select an asset to preview.</div>
      )}
    </aside>
  );
}
