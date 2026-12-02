import { ExtractionInput } from './components/ExtractionInput';
import { ExtractionResults } from './features/ExtractionResults';
import { useExtraction } from './features/useExtraction';
import { API_URL } from './services/extraction';

export default function App() {
  const { response, error, loading, extract } = useExtraction();
  return (
    <main className="mx-auto min-h-screen max-w-[1440px] bg-canvas px-[18px] desktop:px-[42px]">
      <header className="flex items-start justify-between gap-[15px] border-b border-line py-[18px] font-mono text-[11px] tracking-[0.04em] desktop:h-[78px] desktop:items-center desktop:py-0">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <span className="text-xl text-accent">✦</span>
          <span>
            asset<span className="text-accent">/</span>extractor
          </span>
          <span className="ml-2 hidden border border-[#d8d2ef] px-[7px] py-[5px] text-[9px] text-accent desktop:inline">V1 BASELINE</span>
        </div>
        <div className="text-right leading-[1.8] text-[#928d9c] desktop:leading-[normal]">
          <span className="mr-[7px] inline-block size-1.5 rounded-full bg-[#81c341]" /> LOCAL ENGINE{' '}
          <span className="mx-[13px] inline-block h-3 w-px bg-line align-middle" />{' '}
          <a className="text-accent" href={API_URL + '/api/docs/'} target="_blank" rel="noreferrer">
            API DOCS ↗
          </a>
        </div>
      </header>
      <section className="max-w-[800px] pt-[60px] pb-[45px] desktop:px-2 desktop:pt-[82px] desktop:pb-[66px]">
        <div className="eyebrow">
          WEB ASSET INTELLIGENCE <span>—</span> FAST, LOCAL, EXPLICIT
        </div>
        <h1 className="mt-[18px] mb-[21px] text-[clamp(48px,6vw,86px)] leading-[0.98] font-semibold tracking-[-0.065em]">
          See everything
          <br />
          <em className="text-accent not-italic">behind the page.</em>
        </h1>
        <p className="my-[1em] max-w-[520px] text-[15px] leading-[1.7] text-muted">
          Extract every discoverable asset from a URL or raw HTML. Inspect,
          search, and export without sending your source anywhere else.
        </p>
      </section>
      <section className="pb-[70px]">
        <ExtractionInput loading={loading} onExtract={extract} />
        {error && (
          <div role="alert" className="mt-4 border border-[#f3c9d2] bg-[#fff0f2] px-[15px] py-[13px] font-mono text-[11px] text-[#9c3d52]">
            {error}
          </div>
        )}
        {response && (
          <ExtractionResults
            key={response.metadata.extractedAt}
            response={response}
          />
        )}
      </section>
      <footer className="flex flex-col items-start justify-between gap-3.5 border-t border-line py-5 font-mono text-[9px] tracking-[0.08em] text-subtle desktop:flex-row">
        <span>V1.0.0 / LOCAL BASELINE</span>
        <span>
          STATIC EXTRACTION ENGINE <span className="mx-1 text-accent">•</span> NO
          STORAGE <span className="mx-1 text-accent">•</span> NO TRACKING
        </span>
      </footer>
    </main>
  );
}
