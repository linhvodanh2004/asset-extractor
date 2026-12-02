import type { Asset } from 'shared';
interface Props {
  assets: Asset[];
  activeId?: string;
  selectedIds: Set<string>;
  onPreview: (id: string) => void;
  onToggle: (id: string) => void;
}
export function AssetTable({
  assets,
  activeId,
  selectedIds,
  onPreview,
  onToggle,
}: Props) {
  return (
    <>
      <div className="panel-heading">
        <span>{assets.length} visible</span>
        <span>Click a row to preview</span>
      </div>
      <div className="max-h-[430px] overflow-auto">
        {assets.map((asset) => (
          <div
            className="grid cursor-pointer grid-cols-[20px_34px_minmax(0,1fr)] items-center gap-2.5 border-b border-[#eeeaf1] px-[15px] py-[13px] hover:bg-[#faf8ff] data-[active=true]:bg-[#faf8ff] desktop:grid-cols-[20px_34px_minmax(0,1fr)_auto]"
            data-active={activeId === asset.id}
            key={asset.id}
            onClick={() => onPreview(asset.id)}
          >
            <input
              type="checkbox"
              className="accent-accent"
              checked={selectedIds.has(asset.id)}
              onChange={() => onToggle(asset.id)}
              onClick={(event) => event.stopPropagation()}
            />
            <div className="grid size-[30px] place-items-center border border-[#e5e0f7] bg-[#f7f5ff] text-base text-accent">
              {asset.type === 'IMAGE'
                ? '▧'
                : asset.type === 'SCRIPT'
                  ? '◈'
                  : asset.type === 'STYLE'
                    ? '◌'
                    : '↗'}
            </div>
            <div className="min-w-0">
              <strong className="mb-1 block truncate text-[13px] font-medium">{asset.name}</strong>
              <span className="block truncate font-mono text-[10px] text-[#9c96a7]">{asset.url}</span>
            </div>
            <span className="hidden font-mono text-[9px] text-[#9b94a7] desktop:inline">{asset.type.toLowerCase()}</span>
          </div>
        ))}
        {assets.length === 0 && (
          <div className="empty-state">No assets match this filter.</div>
        )}
      </div>
    </>
  );
}
