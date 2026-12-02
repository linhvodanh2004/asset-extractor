import { useMemo, useState } from 'react';
import { AssetType, type ExtractionResponse } from 'shared';
import { AssetPreview } from '../components/AssetPreview';
import { ResultsToolbar } from '../components/ResultsToolbar';
import { AssetTable } from '../components/AssetTable';
type FilterType = 'ALL' | AssetType;
const assetTypes: FilterType[] = ['ALL', ...Object.values(AssetType)];
export function ExtractionResults({
  response,
}: {
  response: ExtractionResponse;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<FilterType>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const filteredAssets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return response.assets.filter((asset) => {
      const haystack = (
        asset.name +
        ' ' +
        asset.url +
        ' ' +
        asset.type
      ).toLowerCase();
      const matchesType = typeFilter === 'ALL' || asset.type === typeFilter;
      return (
        matchesType && (!normalizedQuery || haystack.includes(normalizedQuery))
      );
    });
  }, [query, response, typeFilter]);
  const selectedAsset =
    filteredAssets.find((asset) => asset.id === selectedId) ??
    filteredAssets[0];
  function toggleSelected(id: string): void {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const selected = response.assets.filter(
    (asset) => !selectedIds.size || selectedIds.has(asset.id),
  );
  return (
    <section className="mt-[82px]">
      <div className="mb-[22px] desktop:flex desktop:items-end desktop:justify-between">
        <div>
          <div className="eyebrow">
            EXTRACTION COMPLETE <span>—</span> {response.metadata.durationMs}MS
          </div>
          <h2 className="mt-[9px] text-[35px] font-bold tracking-[-0.04em]">
            {response.metadata.totalAssets} <span className="text-[17px] font-normal text-subtle">assets found</span>
          </h2>
        </div>
        <ResultsToolbar assets={selected} selectedCount={selectedIds.size} />
      </div>
      {response.warnings.length > 0 && (
        <div className="border border-t-0 border-[#efe1a0] bg-[#fffbe5] px-[15px] py-[13px] font-mono text-[11px] text-[#756000]">
          △ {response.warnings.length} warning
          {response.warnings.length > 1 ? 's' : ''}: {response.warnings[0]}
        </div>
      )}
      <div className="grid gap-4 desktop:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div className="panel">
          <div className="flex gap-2.5 border-b border-line p-[13px]">
            <div className="flex min-w-0 flex-1 items-center gap-2 bg-soft px-2.5 text-accent">
              ⌕
              <input
                className="min-w-0 flex-1 bg-transparent py-2.5 font-mono text-xs text-ink outline-none"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search assets..."
              />
            </div>
            <select
              className="border border-line bg-white px-2.5 font-mono text-[11px] text-muted"
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as FilterType)
              }
            >
              {assetTypes.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'All types' : type.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <AssetTable
            assets={filteredAssets}
            selectedIds={selectedIds}
            activeId={selectedAsset?.id}
            onPreview={setSelectedId}
            onToggle={toggleSelected}
          />
        </div>
        <AssetPreview selectedAsset={selectedAsset} />
      </div>
    </section>
  );
}
