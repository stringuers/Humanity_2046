/**
 * Interface du monde marchable (French, graphic charter « Musée de l’Humanité »).
 * Reference implementation of the WORLD CONTRACT for Antigravity: every value comes from
 * useWalkingRuntime (avatar position), useWorldStore (progression) or useChallengeStore.
 * Restyle freely; keep the contracts and the rules (no hub, French, real vs imagined, code never shown).
 */
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { useWalkingRuntime, walkingRuntimeStore } from '@/engine/walk/runtimeStore'
import { curatedExhibitById } from '@/data/exhibitions'
import { getArtifact } from '@/data/artifacts'
import { editorialDomainById, type Exploit } from '@/data/exploits'
import { spatialExhibits } from '@/content/spatial'
import { thematicCollections } from '@/data/catalog'
import { useMuseumStore } from '@/store/museumStore'
import { CHRONOLOGY, ENTRY_MODES, EXHIBIT_BINDINGS, domainById, type EntryMode, type WorldMap } from './worldContract'
import { useWorldStore } from './worldStore'
import { contentProvider } from './contentProvider'
import {
  CHALLENGES, challengeModule, clearDoorMessage, exitChallenge, reportChallengeResult, tryUnlockDoor, useChallengeStore,
  type ChallengeId,
} from './challenges'
import { GUIDE_SUGGESTIONS, askGuide, exploitLine, guideMode, type GuideContext } from './guide'
import {
  CHALLENGE_PREFIX, DOOR_ID, EXPLOIT_PREFIX, GUIDE_ID, closeInspection, getActiveWorld, interactWith, requestRouteTo, startEntry,
} from './worldRuntime'
import './world.css'

const tense = (year: number) => (year < CHRONOLOGY.originYear ? 'réel' : year > CHRONOLOGY.originYear ? 'imaginé' : 'présent')
const ERA_FR = { réel: 'Passé réel', présent: 'Présent · 2026', imaginé: 'Futur imaginé' } as const

function targetTitle(id: string): string {
  if (id.startsWith(EXPLOIT_PREFIX)) return contentProvider().getExploit(id.slice(EXPLOIT_PREFIX.length))?.titre ?? id
  if (id.startsWith(CHALLENGE_PREFIX)) {
    const c = CHALLENGES.find((x) => x.id === id.slice(CHALLENGE_PREFIX.length))
    return c ? `${c.id} · ${c.nom}` : id
  }
  if (id === DOOR_ID) return 'Porte du passé'
  if (id === GUIDE_ID) return 'Guide'
  return curatedExhibitById.get(id)?.title ?? getArtifact(id)?.title ?? id
}

/* ------------------------------------------------------------------ indicateur de position */

function PositionChip() {
  const { year, domain, nearbyId, loading } = useWalkingRuntime()
  const { codeObtained, doorOpen } = useChallengeStore()
  if (loading !== 'ready' || year === null) return null
  let label: string | null = null
  if (nearbyId === DOOR_ID) label = `Porte du passé · ${doorOpen ? 'ouverte' : 'verrouillée'}${codeObtained ? ' · code obtenu' : ''}`
  else if (nearbyId?.startsWith(CHALLENGE_PREFIX)) label = `Entrée ${targetTitle(nearbyId)}`
  else if (!domain) label = 'Entre deux domaines'
  if (!label) return null
  return (
    <div className="os-chips" role="status" aria-live="polite">
      <span className="os-chip">{label}</span>
    </div>
  )
}

function Identity() {
  return (
    <p className="os-identity">
      <strong>HUMANITY <em>2046</em></strong>
      <span>Musée de l’Humanité · quarante ans à parcourir</span>
    </p>
  )
}

function YearRail() {
  const { year, loading } = useWalkingRuntime()
  if (loading !== 'ready' || year === null) return null
  const t = Math.min(1, Math.max(0, (year - CHRONOLOGY.firstYear) / (CHRONOLOGY.lastYear - CHRONOLOGY.firstYear)))
  return (
    <div className="os-rail" role="group" aria-label={`Chronologie. Vous êtes en ${year}. À gauche, l’histoire documentée. À droite, les futurs possibles.`}>
      <span>Histoire documentée</span>
      <div className="os-rail__track">
        <i style={{ left: `${t * 100}%` }} />
        <b>2006</b>
        <b className="is-present">2026</b>
        <b>2046</b>
      </div>
      <span>Futurs possibles</span>
    </div>
  )
}

function Chronology() {
  const { year, domain, loading } = useWalkingRuntime()
  const visited = useWorldStore((s) => s.visitedYears.length)
  if (loading !== 'ready' || year === null) return null
  const d = domainById(domain)
  const t = tense(year)
  return (
    <section className={`os-chrono os-chrono--${t === 'imaginé' ? 'future' : 'past'}`} aria-label={`Vous êtes en ${year}, ${d ? `domaine ${d.titleFr}` : 'entre deux domaines'}`}>
      <span className="os-chrono__era">{ERA_FR[t]}</span>
      <strong className="os-chrono__year">{year}</strong>
      <span className="os-chrono__domain"><i style={{ background: d?.accent ?? 'var(--os-path)' }} aria-hidden="true" />{d ? d.titleFr : 'Entre deux domaines'}</span>
      <span className="os-chrono__progress">{visited} / 41 années parcourues</span>
    </section>
  )
}

/* ------------------------------------------------------------------ carte vivante */

function Minimap({ map }: { map: WorldMap }) {
  const { position, facingYaw, routeActive, domain } = useWalkingRuntime()
  const discovered = useWorldStore((s) => s.discoveredExhibits)
  const readExploits = useWorldStore((s) => s.readExploits)
  const doorOpen = useChallengeStore((s) => s.doorOpen)
  const svg = useRef<SVGSVGElement>(null)
  const { minX, maxX, minZ, maxZ } = map.bounds
  const pad = 1.2, w = maxX - minX + pad * 2, h = maxZ - minZ + pad * 2 + 1.6
  const view = `${minX - pad} ${minZ - pad} ${w} ${h}`
  const layers = map.walkable.filter((r) => /^D\d$/.test(r.id))
  const layerX0 = layers.length ? Math.min(...layers.map((r) => r.minX)) : minX
  const layerX1 = layers.length ? Math.max(...layers.map((r) => r.maxX)) : maxX
  const walkTo = (x: number, z: number) => { requestRouteTo({ x, z }) }
  const onClick = (event: ReactPointerEvent<SVGSVGElement>) => {
    const ctm = svg.current?.getScreenCTM()
    if (!ctm) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    walkTo(p.x, p.y)
  }
  const key = (x: number, z: number) => (event: ReactKeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); walkTo(x, z) }
  }
  const lineZ = (d: WorldMap['domains'][number]) => d.maxZ - 3.5   // timeline line (3 m from the layer's near wall)
  const builtYears = map.years.filter((y) => y.built)
  const challengeIds = map.challengeEntrances
  return (
    <figure className="os-map" aria-label="Carte de l’Open Space. Sélectionnez un point pour y marcher.">
      <svg ref={svg} viewBox={view} onPointerUp={onClick} role="img" aria-label="Plan : trois domaines parallèles, chemin 2026, défis en haut, porte du passé en bas">
        <defs>
          <pattern id="os-hatch" width="0.9" height="0.9" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
            <rect width="0.45" height="0.9" fill="var(--os-hatch)" />
          </pattern>
        </defs>
        {map.walkable.filter((r) => !/^D\d$/.test(r.id)).map((r) => (
          <rect key={r.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} className="os-map__floor" />
        ))}
        {map.domains.map((d) => (
          <g key={d.id}>
            <rect x={layerX0} y={d.minZ} width={layerX1 - layerX0} height={d.maxZ - d.minZ} rx={0.9}
              fill={`color-mix(in srgb, ${d.accent} 12%, var(--os-panel))`} stroke={d.accent} strokeWidth={0.28} />
            <rect x={0} y={d.minZ + 0.15} width={layerX1} height={d.maxZ - d.minZ - 0.3} fill="url(#os-hatch)" />
            <line x1={layerX0 + 0.4} x2={-2.9} y1={lineZ(d)} y2={lineZ(d)} className="os-map__real" />
            <line x1={2.9} x2={layerX1 - 0.4} y1={lineZ(d)} y2={lineZ(d)} className="os-map__imagined" />
            <text x={layerX0 + 0.6} y={d.minZ + 1.3} className="os-map__label" fill={d.accent}>{d.title.toUpperCase()}</text>
            {domain && domain !== d.id && position && (
              <circle cx={position.x} cy={lineZ(d)} r={0.55} className="os-map__ghost" />
            )}
          </g>
        ))}
        <rect x={-2.8} y={minZ + 3} width={5.6} height={maxZ - minZ - 9} rx={0.8} className="os-map__path" />
        {map.passages.map((p) => (
          <g key={p.id} className="os-map__passage">
            <circle cx={p.x} cy={(p.minZ + p.maxZ) / 2} r={0.8} />
            <text x={p.x} y={(p.minZ + p.maxZ) / 2 + 0.05}>↕</text>
          </g>
        ))}
        {map.exploits.map((e) => (
          <g key={e.id} role="button" tabIndex={0} aria-label={`Marcher vers ${targetTitle(EXPLOIT_PREFIX + e.id)}`} onKeyDown={key(e.x, e.z)} className="os-map__poi">
            <circle cx={e.x} cy={e.z} r={0.42} fill={e.nature === 'réel' ? e.accent : 'var(--os-panel)'} stroke={e.accent}
              strokeWidth={e.nature === 'réel' ? 0 : 0.22} opacity={readExploits.includes(e.id) ? 0.55 : 1} />
          </g>
        ))}
        {map.exhibits.map((e) => (
          <g key={e.exhibitId} role="button" tabIndex={0} aria-label={`Marcher vers ${targetTitle(e.exhibitId)}, ${e.year}`} onKeyDown={key(e.x, e.z + 1.2)} className="os-map__poi">
            <rect x={e.x - 0.6} y={e.z - 0.4} width={1.2} height={0.8} className={`os-map__exhibit${discovered.includes(e.exhibitId) ? ' is-found' : ''}`} />
          </g>
        ))}
        {challengeIds.map((c) => {
          const def = CHALLENGES.find((x) => x.id === c.id)
          return (
            <g key={c.id} role="button" tabIndex={0} aria-label={`Marcher vers l’entrée du défi ${def?.nom ?? c.id}`} onKeyDown={key(c.x, c.z + 0.6)} className="os-map__poi">
              <rect x={c.x - 2.3} y={c.z - 1.2} width={4.6} height={2.4} rx={0.6} className="os-map__challenge" />
              <text x={c.x} y={c.z + 0.1} className="os-map__tile-text os-map__tile-text--ch">{c.id}</text>
            </g>
          )
        })}
        {map.doorPast && (
          <g role="button" tabIndex={0} aria-label={`Marcher vers la porte du passé (${doorOpen ? 'ouverte' : 'verrouillée'})`}
            onKeyDown={key(map.doorPast.x, map.doorPast.z - 0.3)} className="os-map__poi">
            <rect x={map.doorPast.x - 2.3} y={map.doorPast.z - 1.3} width={4.6} height={2.6} rx={0.6}
              className={`os-map__door${doorOpen ? ' is-open' : ''}`} />
            <text x={map.doorPast.x} y={map.doorPast.z + 0.1} className="os-map__tile-text">porte</text>
          </g>
        )}
        {map.guide && (
          <g role="button" tabIndex={0} aria-label="Marcher vers le guide" onKeyDown={key(map.guide.x - 1.2, map.guide.z)} className="os-map__poi">
            <rect x={map.guide.x - 0.8} y={map.guide.z - 0.7} width={1.6} height={1.4} rx={0.35} className="os-map__guide" />
          </g>
        )}
        {builtYears.filter((y) => y.year % 2 === 0).map((y) => <text key={y.year} x={y.x} y={maxZ + 1.6} className="os-map__year">{y.year}</text>)}
        {position && (
          <g transform={`translate(${position.x} ${position.z}) rotate(${(-facingYaw * 180) / Math.PI + 180})`} className="os-map__me">
            <circle r={0.9} />
            <path d="M0 -1.8 L0.7 -0.5 L-0.7 -0.5 Z" />
          </g>
        )}
      </svg>
      <figcaption>{routeActive ? 'En route…' : 'Touchez la carte pour y aller'}<span>2022–2030 construits · le reste en construction</span></figcaption>
    </figure>
  )
}

/* ------------------------------------------------------------------ invite de proximité */

function Prompt() {
  const { nearbyId, paused } = useWalkingRuntime()
  const inspecting = useWorldStore((s) => s.inspecting)
  const reading = useWorldStore((s) => s.reading)
  if (!nearbyId || inspecting || reading || paused) return null
  if (nearbyId === DOOR_ID || nearbyId === GUIDE_ID || nearbyId.startsWith(CHALLENGE_PREFIX)) return null // context panel
  const verb = nearbyId.startsWith(EXPLOIT_PREFIX) ? 'Lire' : 'Inspecter'
  return (
    <div className="os-prompt" role="status">
      <button type="button" onClick={() => interactWith(nearbyId)}>
        <kbd>E</kbd> {verb} <strong>« {targetTitle(nearbyId)} »</strong>
      </button>
    </div>
  )
}

function Hint() {
  const { loading } = useWalkingRuntime()
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const unsubscribe = walkingRuntimeStore.subscribe(() => { if (walkingRuntimeStore.getSnapshot().speed > 0.2) setDismissed(true) })
    const t = window.setTimeout(() => setDismissed(true), 14000)
    return () => { unsubscribe(); window.clearTimeout(t) }
  }, [])
  if (dismissed || loading !== 'ready') return null
  return (
    <p className="os-hint">
      <span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> marcher</span>
      <span><kbd>Maj</kbd> aller plus vite</span>
      <span>Glisser pour regarder</span>
      <span><kbd>E</kbd> examiner</span>
      <span><kbd>M</kbd> carte</span>
    </p>
  )
}

/** Keyboard focus in a field suspends walking (reference §7: movement keys ignored while typing). */
function useTypingSuspension() {
  return {
    onFocus: () => walkingRuntimeStore.input.suspend('hud-typing', true),
    onBlur: () => walkingRuntimeStore.input.suspend('hud-typing', false),
    onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => { if (event.key === 'Escape') event.currentTarget.blur() },
  }
}

/* ------------------------------------------------------------------ panneau contextuel (ch1, ch2, porte, guide) */

function ChallengePanel({ id }: { id: ChallengeId }) {
  const def = CHALLENGES.find((c) => c.id === id)!
  const { available, completed, codeObtained } = useChallengeStore()
  const installed = available.includes(id)
  return (
    <>
      <h2 className="os-panel__title"><span className="os-panel__tag os-panel__tag--ch">{id} · entrée du défi</span>{def.nom}</h2>
      {completed.includes(id) ? (
        <p>{id === 'ch1' && codeObtained ? 'Défi réussi. Saisissez le code qu’il vous a remis à la porte du passé.' : 'Défi réussi.'}</p>
      ) : installed ? (
        <button type="button" className="os-button os-button--ch" onClick={() => interactWith(`${CHALLENGE_PREFIX}${id}`)}>Entrer dans le défi</button>
      ) : (
        <p>Espace réservé : l’expérience officielle de ce défi n’est pas encore installée.{def.recompense ? ' Sa réussite délivrera le code de la porte du passé.' : ' Aucune récompense n’est définie.'}</p>
      )}
    </>
  )
}

function DoorPanel() {
  const { doorOpen, doorMessage } = useChallengeStore()
  const [value, setValue] = useState('')
  const typing = useTypingSuspension()
  useEffect(() => clearDoorMessage, [])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    tryUnlockDoor(value)
    setValue('')
  }
  return (
    <>
      <h2 className="os-panel__title"><span className="os-panel__tag">{doorOpen ? 'Ouverte' : 'Verrouillée'}</span>Porte du passé</h2>
      {doorOpen ? (
        <p>La porte est déverrouillée. Le passé s’étend derrière elle (avant 2006). Ce qu’il contient n’est pas encore défini.</p>
      ) : (
        <form onSubmit={submit} className="os-form">
          <p>Entrez le code du défi 1 pour déverrouiller la porte.</p>
          {doorMessage && <p className="os-panel__error" role="alert">{doorMessage}</p>}
          <div className="os-form__row">
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Code" aria-label="Code du défi 1"
              autoComplete="off" spellCheck={false} maxLength={64} {...typing} />
            <button type="submit" className="os-button">Valider</button>
          </div>
        </form>
      )}
    </>
  )
}

interface ChatLine { who: 'moi' | 'guide'; text: string; exploits?: Exploit[] }
function GuidePanel() {
  const [log, setLog] = useState<ChatLine[]>([{ who: 'guide', text: 'Bonjour, je suis le guide. Posez-moi vos questions sur la porte du passé, le code, les défis ou une année.' }])
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const typing = useTypingSuspension()
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight }) }, [log])
  const ask = async (q: string) => {
    const question = q.trim()
    if (!question || busy) return
    setValue(''); setBusy(true)
    setLog((l) => [...l, { who: 'moi' as const, text: question }].slice(-8))
    const snap = walkingRuntimeStore.getSnapshot(), world = useWorldStore.getState(), ch = useChallengeStore.getState()
    const ctx: GuideContext = {
      domain: snap.domain, year: snap.year, codeObtained: ch.codeObtained, doorOpen: ch.doorOpen,
      visitedYears: world.visitedYears.length, discovered: world.discoveredExhibits.length + world.readExploits.length,
      availableChallenges: ch.available,
    }
    const answer = await askGuide(question, ctx)
    setLog((l) => [...l, { who: 'guide' as const, text: answer.texte, exploits: answer.exploits }].slice(-8))
    setBusy(false)
  }
  return (
    <>
      <h2 className="os-panel__title"><span className="os-panel__tag">{guideMode() === 'local' ? 'Guide local' : 'Guide'}</span>Guide du musée</h2>
      <div className="os-chat" ref={body} aria-live="polite">
        {log.map((line, i) => (
          <div key={i} className={`os-chat__line os-chat__line--${line.who}`}>
            <p>{line.text}</p>
            {line.exploits && line.exploits.length > 0 && (
              <ul>{line.exploits.map((e) => (
                <li key={e.id}><button type="button" className="os-link" onClick={() => useWorldStore.getState().read(e.id)}>{exploitLine(e)}</button></li>
              ))}</ul>
            )}
          </div>
        ))}
      </div>
      <div className="os-chips-row">
        {GUIDE_SUGGESTIONS.map((s) => <button key={s} type="button" className="os-pill" onClick={() => ask(s)}>{s}</button>)}
      </div>
      <form className="os-form__row" onSubmit={(e) => { e.preventDefault(); void ask(value) }}>
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Posez une question…" aria-label="Question au guide" maxLength={400} {...typing} />
        <button type="submit" className="os-button" disabled={busy}>Envoyer</button>
      </form>
    </>
  )
}

function ContextPanel() {
  const { nearbyId } = useWalkingRuntime()
  const reading = useWorldStore((s) => s.reading)
  if (!nearbyId || reading) return null
  let content = null
  if (nearbyId === DOOR_ID) content = <DoorPanel />
  else if (nearbyId === GUIDE_ID) content = <GuidePanel />
  else if (nearbyId.startsWith(CHALLENGE_PREFIX)) content = <ChallengePanel id={nearbyId.slice(CHALLENGE_PREFIX.length) as ChallengeId} />
  if (!content) return null
  return <aside key={nearbyId} className={`os-panel${nearbyId === DOOR_ID ? ' os-panel--door' : ''}`} aria-label={targetTitle(nearbyId)}>{content}</aside>
}

/* ------------------------------------------------------------------ article d’exploit (popout) */

function ArticlePopout({ id }: { id: string }) {
  const exploit = contentProvider().getExploit(id)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    close.current?.focus()
    return () => { if (previous && document.contains(previous)) previous.focus() }
  }, [])
  if (!exploit) return null
  const d = editorialDomainById(exploit.domaine)
  const linked = exploit.expositionLiee ? EXHIBIT_BINDINGS.find((b) => b.exhibitId === exploit.expositionLiee) : undefined
  const goToExhibit = () => {
    const a = linked && getActiveWorld()?.anchors[linked.anchor]
    if (a) requestRouteTo({ x: a.x, z: a.z + 1.3 })
    useWorldStore.getState().read(null)
  }
  return (
    <aside className="os-article" role="dialog" aria-modal="false" aria-labelledby="os-article-title">
      <header>
        <span className="os-article__meta">{exploit.periode} · {d.titre}</span>
        <h2 id="os-article-title" style={{ color: d.accent }}>{exploit.titre}</h2>
        <button ref={close} type="button" className="os-article__close" onClick={() => useWorldStore.getState().read(null)} aria-label="Fermer l’article (Échap)">×</button>
      </header>
      <p className="os-article__text">{exploit.texte}</p>
      <p className={`os-article__badge os-article__badge--${exploit.nature === 'réel' ? 'real' : 'imagined'}`}>
        {exploit.nature === 'réel' ? 'Passé réel · réalisé ou développé' : 'Futur imaginé · projection plausible, pas une prédiction'}
      </p>
      <p className="os-article__verify">
        {exploit.verification === 'vérifié' ? 'Sources vérifiées.' : 'Sources en cours de vérification : ce texte vient du catalogue éditorial et n’a pas encore été vérifié.'}
      </p>
      {exploit.sources.length > 0 && (
        <ul className="os-article__sources">{exploit.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul>
      )}
      {linked && <button type="button" className="os-button" onClick={goToExhibit}>Aller voir l’exposition « {targetTitle(linked.exhibitId)} »</button>}
    </aside>
  )
}

/* ------------------------------------------------------------------ fiche d’exposition (contenu Kimi) */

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
    <aside className="os-article os-article--exhibit" role="dialog" aria-modal="false" aria-labelledby="os-exhibit-title">
      <header>
        <span className="os-article__meta">{exhibit.year} · {theme?.title ?? exhibit.galleryId} · {exhibit.evidenceStatus}</span>
        <h2 id="os-exhibit-title">{exhibit.title}</h2>
        <button ref={close} type="button" className="os-article__close" onClick={closeInspection} aria-label="Fermer l’exposition (Échap)">×</button>
      </header>
      <div className="os-article__body" lang="en">
        {spatial && <p className="os-article__lede">{spatial.proximityIntro}</p>}
        <h3 lang="fr">La découverte</h3><p>{exhibit.breakthrough}</p>
        <h3 lang="fr">Comment ça marche</h3><p>{exhibit.howItWorks}</p>
        <h3 lang="fr">Impact humain</h3><p>{exhibit.humanImpact}</p>
        <h3 lang="fr">Limites</h3><ul>{exhibit.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="os-article__note">{exhibit.uncertaintyNote}</p>
        <h3 lang="fr">Sources</h3>
        <ul className="os-article__sources">
          {exhibit.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> <span>{s.publisher}</span></li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

/* ------------------------------------------------------------------ choix d’entrée + parcours chronologique */

function EntryChoice() {
  const { loading } = useWalkingRuntime()
  const mode = useWorldStore((s) => s.entryMode)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (loading === 'ready' && mode === null) first.current?.focus() }, [loading, mode])
  if (loading !== 'ready' || mode !== null) return null
  const choose = (m: EntryMode) => { const w = getActiveWorld(); if (w) startEntry(m, w); else useWorldStore.getState().setEntryMode(m) }
  return (
    <div className="os-entry" role="dialog" aria-modal="true" aria-labelledby="os-entry-title"
      onKeyDown={(e) => { if (e.key === 'Escape') choose('libre') }}>
      <div className="os-entry__card">
        <h2 id="os-entry-title">Comment voulez-vous visiter ?</h2>
        <p>Aucun parcours n’est obligatoire : vous pourrez circuler librement à tout moment.</p>
        {(['libre', 'chronologique'] as const).map((m, i) => (
          <button key={m} ref={i === 0 ? first : undefined} type="button" className="os-entry__option" onClick={() => choose(m)}>
            <strong>{ENTRY_MODES[m].label}</strong><span>{ENTRY_MODES[m].detail}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

interface JourneyStep { key: string; year: number; title: string; x: number; z: number; done: boolean }
function Journey({ map }: { map: WorldMap }) {
  const mode = useWorldStore((s) => s.entryMode)
  const readExploits = useWorldStore((s) => s.readExploits)
  const inspected = useWorldStore((s) => s.inspectedExhibits)
  const steps = useMemo<JourneyStep[]>(() => {
    const order = (domain: string) => ['humanity', 'technology', 'planet'].indexOf(domain)
    const exploits = map.exploits.map((p) => {
      const e = contentProvider().getExploit(p.id)!
      return { key: p.id, year: e.anneeAncre, title: e.titre, x: p.x, z: p.z, done: readExploits.includes(p.id), o: order(p.domain) }
    })
    const exhibits = map.exhibits.map((b) => ({ key: b.exhibitId, year: b.year, title: targetTitle(b.exhibitId), x: b.x, z: b.z + 1.3, done: inspected.includes(b.exhibitId), o: order(b.domain) }))
    return [...exploits, ...exhibits].sort((a, b) => a.year - b.year || a.o - b.o)
  }, [map, readExploits, inspected])
  if (mode !== 'chronologique') return null
  const next = steps.find((s) => !s.done)
  const done = steps.filter((s) => s.done).length
  return (
    <section className="os-journey" aria-label="Parcours chronologique">
      <span className="os-journey__kicker">Parcours chronologique · {done}/{steps.length}</span>
      <p className="os-journey__note">2006–2021 : travées en construction. Le parcours commence à 2022.</p>
      {next ? (
        <>
          <p className="os-journey__next"><strong>{next.year}</strong> {next.title}</p>
          <button type="button" className="os-button" onClick={() => requestRouteTo({ x: next.x, z: next.z })}>Y aller</button>
        </>
      ) : <p className="os-journey__next">Parcours terminé pour les années construites.</p>}
      <button type="button" className="os-link" onClick={() => useWorldStore.getState().setEntryMode('libre')}>Quitter le parcours</button>
    </section>
  )
}

/* ------------------------------------------------------------------ hôte des défis réels */

function ChallengeHost() {
  const active = useChallengeStore((s) => s.active)
  const module = active ? challengeModule(active) : null
  if (!active || !module) return null
  const { Experience } = module
  return (
    <div className="os-challenge-host" role="dialog" aria-modal="true" aria-label={targetTitle(`${CHALLENGE_PREFIX}${active}`)}>
      <Experience onExit={exitChallenge} onComplete={(result) => reportChallengeResult(result)} />
    </div>
  )
}

/* ------------------------------------------------------------------ tactile */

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
    <div className="os-stick" aria-label="Manette de déplacement" role="application"
      onPointerDown={(e) => { active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); update(e) }}
      onPointerMove={(e) => { if (active.current === e.pointerId) update(e) }}
      onPointerUp={end} onPointerCancel={end}>
      <span ref={knob} />
    </div>
  )
}

export function WorldHud() {
  const room = useMuseumStore((s) => s.room)
  const entered = useMuseumStore((s) => s.entered)
  const map = useWorldStore((s) => s.map)
  const inspecting = useWorldStore((s) => s.inspecting)
  const reading = useWorldStore((s) => s.reading)
  const [mapOpen, setMapOpen] = useState(false)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof Element && !!event.target.closest('input, textarea, select, [contenteditable="true"]')
      if (event.key === 'Escape') {
        if (useWorldStore.getState().reading) useWorldStore.getState().read(null)
        else if (mapOpen) setMapOpen(false)
        else if (useWorldStore.getState().inspecting && !useMuseumStore.getState().selectedArtifact) closeInspection()
      }
      if (!typing && (event.key === 'm' || event.key === 'M') && !event.repeat) setMapOpen((open) => !open)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mapOpen])
  const legacy = new URLSearchParams(window.location.search).get('walk') === 'legacy'
  if (room !== 'collection' || !entered || legacy) return null
  return (
    <div className={`world-hud os-hud${mapOpen ? ' is-map-open' : ''}`} lang="fr">
      <Identity />
      <PositionChip />
      <Chronology />
      <YearRail />
      {map && <Minimap map={map} />}
      {map && <Journey map={map} />}
      <Prompt />
      <Hint />
      <ContextPanel />
      <TouchStick />
      {reading && <ArticlePopout key={reading} id={reading} />}
      {!reading && inspecting && curatedExhibitById.has(inspecting) && <ExhibitCard key={inspecting} id={inspecting} />}
      <EntryChoice />
      <ChallengeHost />
    </div>
  )
}
