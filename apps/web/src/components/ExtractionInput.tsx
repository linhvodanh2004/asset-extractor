import { useState } from 'react';
import type { ExtractionRequest } from 'shared';
interface Props {
  loading: boolean;
  onExtract: (input: ExtractionRequest) => void;
}
export function ExtractionInput({ loading, onExtract }: Props) {
  const [mode, setMode] = useState<'URL' | 'HTML'>('URL');
  const [url, setUrl] = useState('https://example.com');
  const [html, setHtml] = useState(
    '<img src="/images/example.png">\n<script src="/assets/app.js"></script>',
  );
  const [baseUrl, setBaseUrl] = useState('https://example.com');
  function submit() {
    if (mode === 'URL') onExtract({ inputType: 'URL', url });
    else onExtract({ inputType: 'HTML', html, ...(baseUrl && { baseUrl }) });
  }
  return (
    <div className="panel grid desktop:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 p-[25px]">
        <div className="mb-[18px] flex gap-2">
          <button
            className="mode-tab"
            aria-pressed={mode === 'URL'}
            onClick={() => setMode('URL')}
          >
            ● URL
          </button>
          <button
            className="mode-tab"
            aria-pressed={mode === 'HTML'}
            onClick={() => setMode('HTML')}
          >
            ▱ HTML SOURCE
          </button>
        </div>
        {mode === 'URL' ? (
          <input
            className="source-field p-[18px] text-[15px]"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com"
          />
        ) : (
          <textarea
            className="source-field min-h-[122px] resize-y p-4 text-[13px] leading-normal"
            value={html}
            onChange={(event) => setHtml(event.target.value)}
            placeholder="Paste HTML source here..."
          />
        )}
        {mode === 'HTML' && (
          <input
            className="source-field mt-2.5 px-3.5 py-[11px] text-xs"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
            placeholder="Optional base URL for relative assets"
          />
        )}
        <div className="mt-[18px] flex flex-col items-start justify-between gap-3.5 desktop:flex-row desktop:items-center">
          <span className="font-mono text-[10px] text-[#a5a0ad]">
            ⌁ Processed locally through your running API
          </span>
          <button
            className="bg-ink px-[18px] py-[13px] font-mono text-[10px] tracking-[0.08em] text-white hover:bg-accent disabled:cursor-wait disabled:opacity-60"
            disabled={loading}
            onClick={submit}
          >
            {loading ? 'EXTRACTING...' : 'EXTRACT ASSETS  →'}
          </button>
        </div>
      </div>
      <aside className="border-t border-line bg-soft px-[22px] py-[25px] desktop:border-t-0 desktop:border-l">
        <div className="mb-[22px] font-mono text-[9px] tracking-[0.12em] text-[#a29cab]">ENGINE CAPABILITIES</div>
        <div className="capability">
          01 <span>Static HTML parsing</span>
        </div>
        <div className="capability">
          02 <span>Embedded JSON discovery</span>
        </div>
        <div className="capability">
          03 <span>URL normalization + dedupe</span>
        </div>
        <div className="capability">
          04 <span>Preview-ready output</span>
        </div>
      </aside>
    </div>
  );
}
