/**
 * Integration HUD for the walkable world. Functional reference implementation of the
 * WORLD CONTRACT for Antigravity: every value shown comes from useWalkingRuntime (avatar
 * position) or useWorldStore (progression). Restyle or replace freely; keep the contracts.
 */
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { useWalkingRuntime, walkingRuntimeStore } from '@/engine/walk/runtimeStore'
import { curatedExhibitById } from '@/data/exhibitions'
import { getArtifact } from '@/data/artifacts'
import { spatialExhibits } from '@/content/spatial'
import { thematicCollections } from '@/data/catalog'
import { useMuseumStore } from '@/store/museumStore'
import { ANNUAL_MARKERS, domainById, eraOfYear, type WorldMap } from './worldContract'
import { useWorldStore } from './worldStore'
import { closeInspection, interactWith, requestRouteTo } from './worldRuntime'
import './world.css'

const ERA_LABEL = { documented: 'Documented history', researched: 'Current research', speculative: 'Imagined future' } as const

function exhibitTitle(id: string): string {
  if (id.startsWith('challenge:')) return `Challenge entrance ${id.slice(10).toUpperCase()}`
  return curatedExhibitById.get(id)?.title ?? getArtifact(id)?.title ?? id
}

function Chronology() {
  const { year, domain, loading } = useWalkingRuntime()
  const visited = useWorldStore((s) => s.visitedYears.length)
  if (loading !== 'ready' || year === null) return null
  const d = domainById(domain)
  const era = eraOfYear(year)
  return (
    <section className={`world-chrono world-chrono--${era}`} aria-label={`You are in ${year}, ${d ? d.title : 'between domains'}`}>
      <span className="world-chrono__era">{ERA_LABEL[era]}</span>
      <strong className="world-chrono__year">{year}</strong>
      <span className="world-chrono__domain">
        <i style={{ background: d?.accent ?? 'var(--gold-bright)' }} aria-hidden="true" />
        {d ? d.title : 'Crossing'}
      </span>
      <span className="world-chrono__progress">{visited} / {ANNUAL_MARKERS.length} years walked</span>
    </section>
  )
}

function Minimap({ map }: { map: WorldMap }) {
  const { position, facingYaw, routeActive } = useWalkingRuntime()
  const discovered = useWorldStore((s) => s.discoveredExhibits)
  const svg = useRef<SVGSVGElement>(null)
  const { minX, maxX, minZ, maxZ } = map.bounds
  const pad = 1.2, w = maxX - minX + pad * 2, h = maxZ - minZ + pad * 2
  // SVG x = world x; SVG y = world z (deeper = up the screen because -Z is up).
  const view = `${minX - pad} ${minZ - pad} ${w} ${h}`
  const walkTo = (x: number, z: number) => { requestRouteTo({ x, z }) }
  const onClick = (event: ReactPointerEvent<SVGSVGElement>) => {
    const el = svg.current
    if (!el) return
    const ctm = el.getScreenCTM()
    if (!ctm) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    walkTo(p.x, p.y)
  }
  const key = (x: number, z: number) => (event: ReactKeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); walkTo(x, z) }
  }
  const builtYears = map.years.filter((y) => y.built)
  return (
    <figure className="world-map" aria-label="Map of the open-space museum. Select a point to walk there.">
      <svg ref={svg} viewBox={view} onPointerUp={onClick} role="img" aria-hidden={false}>
        {map.domains.map((d) => (
          <rect key={d.id} x={minX} y={d.minZ} width={maxX - minX} height={d.maxZ - d.minZ} fill={d.accent} opacity={0.16} />
        ))}
        {map.walkable.map((r) => <rect key={r.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} className="world-map__floor" />)}
        {map.obstacles.map((r) => <rect key={r.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} className="world-map__wall" />)}
        {builtYears.map((y) => <line key={y.year} x1={y.x} x2={y.x} y1={maxZ + 0.2} y2={maxZ + 0.9} className="world-map__tick" />)}
        {builtYears.filter((y) => y.year % 2 === 0).map((y) => <text key={y.year} x={y.x} y={maxZ + 1.05} className="world-map__year">{y.year}</text>)}
        {map.domains.map((d) => <text key={d.id} x={minX + 0.6} y={(d.minZ + d.maxZ) / 2} className="world-map__label">{d.title}</text>)}
        {map.installation2026 && <circle cx={map.installation2026.x} cy={map.installation2026.z} r={1.2} className="world-map__ring" />}
        {map.exhibits.map((e) => (
          <g key={e.exhibitId} role="button" tabIndex={0} aria-label={`Walk to ${exhibitTitle(e.exhibitId)}, ${e.year}`}
            onKeyDown={key(e.x, e.z + 1.2)} className="world-map__poi">
            <circle cx={e.x} cy={e.z} r={0.85} className={discovered.includes(e.exhibitId) ? 'is-found' : ''} />
          </g>
        ))}
        {map.challengeEntrances.map((c) => (
          <g key={c.id} role="button" tabIndex={0} aria-label={`Walk to challenge entrance ${c.id}`} onKeyDown={key(c.x, c.z + 1)} className="world-map__poi">
            <rect x={c.x - 0.9} y={c.z - 0.5} width={1.8} height={1} className="world-map__challenge" />
          </g>
        ))}
        {position && (
          <g transform={`translate(${position.x} ${position.z}) rotate(${(-facingYaw * 180) / Math.PI + 180})`} className="world-map__me">
            <circle r={0.95} />
            <path d="M0 -1.9 L0.8 -0.4 L-0.8 -0.4 Z" />
          </g>
        )}
      </svg>
      <figcaption>{routeActive ? 'Walking to destination…' : 'Tap the map to walk there'}</figcaption>
    </figure>
  )
}

function Prompt() {
  const { nearbyId, paused } = useWalkingRuntime()
  const inspecting = useWorldStore((s) => s.inspecting)
  if (!nearbyId || inspecting || paused) return null
  const challenge = nearbyId.startsWith('challenge:')
  return (
    <div className="world-prompt" role="status">
      {challenge ? (
        <p><strong>{exhibitTitle(nearbyId)}</strong> Awaiting its official challenge brief.</p>
      ) : (
        <button type="button" onClick={() => interactWith(nearbyId)}>
          <kbd>E</kbd> Inspect <strong>{exhibitTitle(nearbyId)}</strong>
        </button>
      )}
    </div>
  )
}

function Hint() {
  const { loading } = useWalkingRuntime()
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    // Dismiss on first real movement (external store callback) or after 14 s.
    const unsubscribe = walkingRuntimeStore.subscribe(() => { if (walkingRuntimeStore.getSnapshot().speed > 0.2) setDismissed(true) })
    const t = window.setTimeout(() => setDismissed(true), 14000)
    return () => { unsubscribe(); window.clearTimeout(t) }
  }, [])
  if (dismissed || loading !== 'ready') return null
  return (
    <p className="world-hint">
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows walk</span>
      <span><kbd>Shift</kbd> brisk</span>
      <span>Drag to look · tap the floor to walk there</span>
      <span><kbd>E</kbd> inspect</span>
    </p>
  )
}

function TouchStick() {
  const [coarse] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches)
  const knob = useRef<HTMLSpanElement>(null)
  const active = useRef<number | null>(null)
  if (!coarse) return null
  const R = 46
  const update = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    let dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2)
    const length = Math.hypot(dx, dy)
    if (length > R) { dx *= R / length; dy *= R / length }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
    walkingRuntimeStore.input.setMovement(dx / R, -dy / R, length > R * 1.15)
  }
  const end = () => {
    active.current = null
    if (knob.current) knob.current.style.transform = ''
    walkingRuntimeStore.input.setMovement(0, 0)
  }
  return (
    <div className="world-stick" aria-label="Movement joystick" role="application"
      onPointerDown={(e) => { active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e) }}
      onPointerMove={(e) => { if (active.current === e.pointerId) update(e) }}
      onPointerUp={end} onPointerCancel={end}>
      <span ref={knob} />
    </div>
  )
}

function ExhibitCard({ id }: { id: string }) {
  const exhibit = curatedExhibitById.get(id)
  const spatial = spatialExhibits.find((s) => s.exhibitId === id)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    close.current?.focus()
    return () => { if (previous && document.contains(previous)) previous.focus() }
  }, [])
  if (!exhibit) return null
  const theme = thematicCollections.find((t) => t.id === exhibit.galleryId)
  return (
    <aside className="world-card" role="dialog" aria-modal="false" aria-labelledby="world-card-title">
      <header>
        <span className="world-card__kicker">{exhibit.year} · {theme?.title ?? exhibit.galleryId} · {exhibit.evidenceStatus}</span>
        <h2 id="world-card-title">{exhibit.title}</h2>
        {spatial && <p className="world-card__lede">{spatial.proximityIntro}</p>}
        <button ref={close} type="button" className="world-card__close" onClick={closeInspection} aria-label="Close exhibit (Escape)">×</button>
      </header>
      <div className="world-card__body">
        <h3>The breakthrough</h3><p>{exhibit.breakthrough}</p>
        <h3>How it works</h3><p>{exhibit.howItWorks}</p>
        <h3>Human impact</h3><p>{exhibit.humanImpact}</p>
        <h3>Limitations</h3><ul>{exhibit.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="world-card__note">{exhibit.uncertaintyNote}</p>
        <h3>Sources</h3>
        <ul className="world-card__sources">
          {exhibit.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> <span>{s.publisher}</span></li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

export function WorldHud() {
  const room = useMuseumStore((s) => s.room)
  const entered = useMuseumStore((s) => s.entered)
  const map = useWorldStore((s) => s.map)
  const inspecting = useWorldStore((s) => s.inspecting)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && useWorldStore.getState().inspecting && !useMuseumStore.getState().selectedArtifact) closeInspection()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const legacy = new URLSearchParams(window.location.search).get('walk') === 'legacy'
  if (room !== 'collection' || !entered || legacy) return null
  return (
    <div className="world-hud">
      <Chronology />
      {map && <Minimap map={map} />}
      <Prompt />
      <Hint />
      <TouchStick />
      {inspecting && curatedExhibitById.has(inspecting) && <ExhibitCard key={inspecting} id={inspecting} />}
    </div>
  )
}

