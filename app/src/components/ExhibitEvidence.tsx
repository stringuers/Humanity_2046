import type { Artifact } from '@/types/museum'

export function ExhibitEvidence({ artifact }: { artifact: Artifact }) {
  return (
    <section className="exhibit-evidence" aria-label="Evidence and sources">
      <p className={`evidence-status ${artifact.speculative ? 'evidence-status--future' : ''}`}>{artifact.evidenceStatus ?? 'UNRESOLVED'}</p>
      <h3>Limitations & uncertainty</h3>
      <p>{artifact.limitations ?? 'This exhibit is awaiting a complete evidence review.'}</p>
      <h3>Read the sources</h3>
      {artifact.sources?.length ? <ul>{artifact.sources.map((source) => (
        <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<span className="sr-only"> (opens in a new tab)</span></a></li>
      ))}</ul> : <p>{artifact.speculative ? 'An original fictional scenario; no source verifies this imagined outcome.' : 'No supporting source has been added. Treat this exhibit as unresolved.'}</p>}
    </section>
  )
}
