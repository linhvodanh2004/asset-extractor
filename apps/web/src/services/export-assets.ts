import type { Asset } from 'shared';
function download(filename: string, content: string, type: string): void {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
}
export function exportAssets(assets: Asset[], format: 'json' | 'csv') {
  if (format === 'json')
    download(
      'assets.json',
      JSON.stringify(assets, null, 2),
      'application/json',
    );
  else {
    const rows = [
      ['name', 'type', 'url', 'mimeType', 'sources'],
      ...assets.map((asset) => [
        asset.name,
        asset.type,
        asset.url,
        asset.mimeType ?? '',
        asset.sources.join('|'),
      ]),
    ];
    download(
      'assets.csv',
      rows
        .map((row) =>
          row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(','),
        )
        .join('\n'),
      'text/csv',
    );
  }
}
