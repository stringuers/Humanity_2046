import { CheckCircle2, Compass, FlaskConical, HelpCircle, Sparkles } from 'lucide-react'
import type { EvidenceStatus } from '@/types/museum'
import type { VisitorEmblemId } from './visitorProfile'
import { EVIDENCE_META } from './evidenceMeta'

export function EvidenceStatusBadge({
  status,
  compact = false,
}: {
  status?: EvidenceStatus
  compact?: boolean
}) {
  const resolved: EvidenceStatus = status ?? 'UNRESOLVED'
  const meta = EVIDENCE_META[resolved]
  const iconSize = compact ? 12 : 14

  return (
    <span className={`evidence-badge ${meta.toneClass} ${compact ? 'evidence-badge--compact' : ''}`}>
      <span className="evidence-badge__icon" aria-hidden="true">
        {resolved === 'VERIFIED HISTORY' && <CheckCircle2 size={iconSize} strokeWidth={2.2} />}
        {resolved === 'CURRENT RESEARCH' && <FlaskConical size={iconSize} strokeWidth={2.1} />}
        {resolved === 'PLAUSIBLE SCENARIO' && <Compass size={iconSize} strokeWidth={2.1} />}
        {resolved === 'SPECULATIVE FUTURE' && <Sparkles size={iconSize} strokeWidth={2.1} />}
        {resolved === 'UNRESOLVED' && <HelpCircle size={iconSize} strokeWidth={2.1} />}
      </span>
      <span>{meta.label}</span>
    </span>
  )
}

export function VisitorEmblemMark({ emblem, size = 18 }: { emblem: VisitorEmblemId; size?: number }) {
  if (emblem === 'none') return null
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className="visitor-emblem-svg"
    >
      {emblem === 'astrolabe' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <ellipse cx="12" cy="12" rx="8.5" ry="3.5" transform="rotate(-28 12 12)" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
        </>
      )}
      {emblem === 'olive' && (
        <>
          <path d="M5 19C9 14 14 9 19 5" />
          <path d="M11 13C8 12.5 7 9.5 9.5 8C11.5 9 12 11 11 13Z" />
          <path d="M14 10C14.5 7 17.5 6 19 8.5C18 10.5 16 11 14 10Z" />
          <path d="M13 14.5C16 14 17.5 16.5 15.5 18.5C13.5 18 12.5 16.5 13 14.5Z" />
        </>
      )}
      {emblem === 'compass' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <polygon points="12,5.5 14.2,12 12,18.5 9.8,12" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
        </>
      )}
      {emblem === 'prism' && (
        <>
          <polygon points="12,4 20,18.5 4,18.5" />
          <line x1="12" y1="4" x2="12" y2="18.5" />
          <line x1="8" y1="11.5" x2="16" y2="11.5" />
        </>
      )}
    </svg>
  )
}
