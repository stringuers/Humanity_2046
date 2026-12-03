import { ArrowUpRight, BookOpen, ExternalLink, Scale } from 'lucide-react'
import { artifacts } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'
import type { Artifact } from '@/types/museum'
import { EvidenceStatusBadge } from './EvidenceBadge'
import { EVIDENCE_META } from './evidenceMeta'

interface ExhibitContext {
  challenge: string
  mechanism: string
  relatedIds: string[]
}

// Structured editorial framing derived strictly from canonical catalog records —
// no fabricated dates, statistics, or external claims.
const EXHIBIT_CONTEXT: Record<string, ExhibitContext> = {
  'personal-interface': {
    challenge: 'Bringing networked computing out of specialist desks into an intuitive, everyday hand-held tool.',
    mechanism: 'Multi-touch capacitive glass paired with mobile operating software unified telephony, web browsing, and media.',
    relatedIds: ['learning-machine', 'golden-eye'],
  },
  'genome-editors': {
    challenge: 'Editing specific regions of DNA with precision without bespoke protein engineering for every target.',
    mechanism: 'A guide RNA sequence directs the Cas9 enzyme to recognize and cleave a matching target sequence in DNA.',
    relatedIds: ['personal-interface', 'ocean-commons'],
  },
  'pluto-encounter': {
    challenge: 'Studying the Kuiper Belt and Pluto directly across billions of kilometres with severe power and signal limits.',
    mechanism: 'A compact high-velocity probe carried optical, infrared, and atmospheric instruments across a nine-year trajectory.',
    relatedIds: ['golden-eye', 'personal-interface'],
  },
  'learning-machine': {
    challenge: 'Evaluating vast branching spaces like Go, where brute-force search alone cannot capture long-horizon intuition.',
    mechanism: 'Deep neural networks trained on game patterns combined with Monte Carlo tree search to weigh candidate moves.',
    relatedIds: ['personal-interface', 'genome-editors'],
  },
  'golden-eye': {
    challenge: 'Observing faint infrared light from the earliest galaxies without interference from Earth’s atmosphere and heat.',
    mechanism: 'Eighteen gold-coated beryllium mirror segments unfold in deep space behind a five-layer sunshield.',
    relatedIds: ['pluto-encounter', 'ocean-commons'],
  },
  'ocean-commons': {
    challenge: 'Imagining how ecological restoration technologies might be governed transparently as shared stewardship.',
    mechanism: 'A speculative narrative pairing autonomous marine monitoring with open community governance — not a confirmed plan.',
    relatedIds: ['genome-editors', 'golden-eye'],
  },
}

export function ExhibitEditorialContext({ artifact }: { artifact: Artifact }) {
  const context = EXHIBIT_CONTEXT[artifact.id]
  if (!context) return null
  return (
    <div className="exhibit-context-grid">
      <div className="exhibit-context-item">
        <h4>Human challenge</h4>
        <p>{context.challenge}</p>
      </div>
      <div className="exhibit-context-item">
        <h4>How it works</h4>
        <p>{context.mechanism}</p>
      </div>
    </div>
  )
}

export function ExhibitEvidence({ artifact }: { artifact: Artifact }) {
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const resolvedStatus = artifact.evidenceStatus ?? 'UNRESOLVED'
  const meta = EVIDENCE_META[resolvedStatus]
  const relatedIds = EXHIBIT_CONTEXT[artifact.id]?.relatedIds ?? []
  const relatedExhibits = relatedIds
    .map((id) => artifacts.find((item) => item.id === id))
    .filter((item): item is Artifact => Boolean(item))

  return (
    <section className="exhibit-evidence" aria-label="Evidence, limitations, and sources">
      <div className="exhibit-evidence__header">
        <EvidenceStatusBadge status={resolvedStatus} />
        <p className="exhibit-evidence__caption">{meta.summary}</p>
      </div>

      <div className="exhibit-evidence__block">
        <h3>
          <Scale size={15} aria-hidden="true" /> Limitations &amp; uncertainty
        </h3>
        <p>{artifact.limitations ?? 'This exhibit is awaiting a complete evidence review.'}</p>
      </div>

      <div className="exhibit-evidence__block">
        <h3>
          <BookOpen size={15} aria-hidden="true" /> Read the sources
        </h3>
        {artifact.sources?.length ? (
          <ul className="exhibit-sources">
            {artifact.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  <span>{source.title}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="exhibit-evidence__empty">
            {artifact.speculative
              ? 'An original fictional scenario; no source verifies this imagined outcome.'
              : 'No supporting source has been added. Treat this exhibit as unresolved.'}
          </p>
        )}
      </div>

      {relatedExhibits.length > 0 && (
        <details className="exhibit-related">
          <summary>
            <span>Related exhibits in the archive</span>
            <small>{relatedExhibits.length} connections</small>
          </summary>
          <div className="exhibit-related__list">
            {relatedExhibits.map((related) => (
              <button
                key={related.id}
                type="button"
                className="exhibit-related__item"
                onClick={() => openArtifact(related.id)}
              >
                <span className="exhibit-related__year">{related.year}</span>
                <span className="exhibit-related__copy">
                  <strong>{related.title}</strong>
                  <small>{related.evidenceStatus ?? 'UNRESOLVED'}</small>
                </span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
