import { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw, Sparkles, FlipHorizontal2 } from 'lucide-react'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import type { Artifact } from '@/types/museum'

interface Particle3D {
  // Rest position on sculptural artifact
  tx: number
  ty: number
  tz: number
  // Exploded layer offset
  ex: number
  ey: number
  ez: number
  // Disintegration scatter direction
  sx: number
  sy: number
  sz: number
  // Layer group (0, 1, 2)
  layer: number
  size: number
  tone: 'gold' | 'ivory' | 'accent'
}

interface CompareFacts {
  originTitle: string
  originCopy: string
  horizonTitle: string
  horizonCopy: string
  layers: [string, string, string]
}

const ARTIFACT_LAYERS: Record<string, CompareFacts> = {
  'personal-interface': {
    originTitle: '2007 · Glass & Touch',
    originCopy: 'Capacitive multi-touch glass unified telephony, web, and software behind direct human gesture.',
    horizonTitle: '2046 Horizon Question',
    horizonCopy: 'How do personal interfaces remain calm, private, and repairable as computing becomes ambient?',
    layers: ['Multi-touch glass', 'Mobile OS core', 'Pocket network radio'],
  },
  'genome-editors': {
    originTitle: '2012 · Programmable Cut',
    originCopy: 'Guide RNA directed Cas9 to cleave chosen DNA sequences with unprecedented precision.',
    horizonTitle: '2046 Horizon Question',
    horizonCopy: 'Who governs access, safety, and ethics when molecular editing enters routine medicine?',
    layers: ['Guide RNA sequence', 'Cas9 enzyme scaffold', 'Target DNA helix'],
  },
  'pluto-encounter': {
    originTitle: '2015 · 4.8 Billion km',
    originCopy: 'Nine years of patient navigation turned a distant point of light into nitrogen plains and mountains.',
    horizonTitle: '2046 Horizon Question',
    horizonCopy: 'What outer-system worlds will patient international missions chart over the next two decades?',
    layers: ['High-gain dish', 'Optical & IR suite', 'Pluto surface flyby'],
  },
  'learning-machine': {
    originTitle: '2016 · Intuition & Search',
    originCopy: 'Neural evaluation and tree search met human mastery — remembered alongside Lee Sedol’s Game 4.',
    horizonTitle: '2046 Horizon Question',
    horizonCopy: 'How do learning systems augment scientific insight while keeping human accountability intact?',
    layers: ['Policy & value network', 'Monte Carlo tree', '19×19 Go board'],
  },
  'golden-eye': {
    originTitle: '2022 · Infrared Deep Time',
    originCopy: 'Eighteen gold-coated beryllium hexagons unfolded at L2 to gather light from the earliest galaxies.',
    horizonTitle: '2046 Horizon Question',
    horizonCopy: 'What atmospheric signatures of distant worlds will next-generation space observatories confirm?',
    layers: ['18-segment gold mirror', 'Optical instrument bus', '5-layer sunshield'],
  },
  'ocean-commons': {
    originTitle: '2035 · Speculative Scenario',
    originCopy: 'An imagined alliance of coastal stewards monitoring reefs as a shared living commons.',
    horizonTitle: 'Open Governance Question',
    horizonCopy: 'Not a forecast: what shared institutions would restoration technology require to benefit all?',
    layers: ['Observatory dome', 'Marine sensor array', 'Coastal commons lattice'],
  },
}

// Deterministic sculptural point-cloud generator tailored to each museum artifact
function generateArtifactPoints(artifactId: string): Particle3D[] {
  const pts: Particle3D[] = []
  const count = 360

  const seeded = (i: number, salt: number) => {
    const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
    return x - Math.floor(x)
  }

  for (let i = 0; i < count; i++) {
    const u = i / count
    const r1 = seeded(i, 1)
    const r2 = seeded(i, 2)
    const r3 = seeded(i, 3)

    let tx = 0
    let ty = 0
    let tz = 0
    let layer = i % 3
    let tone: Particle3D['tone'] = i % 4 === 0 ? 'gold' : i % 3 === 0 ? 'accent' : 'ivory'

    if (artifactId === 'golden-eye') {
      // 18 hexagonal mirror rings + sunshield below
      if (i < 240) {
        layer = 0
        const ring = i < 60 ? 1 : 2
        const a = (i / (ring === 1 ? 60 : 180)) * Math.PI * 2
        const rad = ring === 1 ? 0.38 : 0.72 + (i % 6) * 0.03
        const hexSnap = Math.cos(Math.PI / 6) / Math.cos(((a % (Math.PI / 3)) - Math.PI / 6))
        tx = Math.cos(a) * rad * hexSnap * 0.82
        ty = Math.sin(a) * rad * hexSnap * 0.82 + 0.1
        tz = (r3 - 0.5) * 0.12
        tone = 'gold'
      } else if (i < 300) {
        layer = 1
        const a = u * Math.PI * 10
        tx = Math.cos(a) * 0.22
        ty = Math.sin(a) * 0.22 + 0.1
        tz = 0.28 + (r1 - 0.5) * 0.25
        tone = 'ivory'
      } else {
        layer = 2
        tx = (r1 - 0.5) * 1.45
        ty = -0.58 + (r2 - 0.5) * 0.14
        tz = (r3 - 0.5) * 0.8
        tone = 'accent'
      }
    } else if (artifactId === 'genome-editors') {
      // Double helix + base-pair rungs
      const angle = u * Math.PI * 6
      const y = (u - 0.5) * 1.75
      if (i % 3 === 0) {
        layer = 0
        tx = Math.cos(angle) * 0.52
        tz = Math.sin(angle) * 0.52
        ty = y
        tone = 'gold'
      } else if (i % 3 === 1) {
        layer = 1
        tx = Math.cos(angle + Math.PI) * 0.52
        tz = Math.sin(angle + Math.PI) * 0.52
        ty = y
        tone = 'ivory'
      } else {
        layer = 2
        const bridge = (r1 - 0.5) * 2
        tx = Math.cos(angle) * 0.48 * bridge
        tz = Math.sin(angle) * 0.48 * bridge
        ty = y
        tone = 'accent'
      }
    } else if (artifactId === 'pluto-encounter') {
      // High-gain antenna dish + spacecraft body + distant planet sphere
      if (i < 160) {
        layer = 0
        const a = r1 * Math.PI * 2
        const rad = Math.sqrt(r2) * 0.65
        tx = Math.cos(a) * rad
        tz = Math.sin(a) * rad
        ty = 0.28 + rad * rad * 0.35
        tone = 'ivory'
      } else if (i < 250) {
        layer = 1
        tx = (r1 - 0.5) * 0.72
        ty = -0.15 + (r2 - 0.5) * 0.34
        tz = (r3 - 0.5) * 0.58
        tone = 'gold'
      } else {
        layer = 2
        const phi = Math.acos(1 - 2 * r1)
        const theta = r2 * Math.PI * 2
        tx = Math.sin(phi) * Math.cos(theta) * 0.34 + 0.52
        ty = Math.cos(phi) * 0.34 - 0.45
        tz = Math.sin(phi) * Math.sin(theta) * 0.34
        tone = 'accent'
      }
    } else if (artifactId === 'learning-machine') {
      // 3D layered Go lattice & luminous stone constellation
      const gx = ((i % 12) / 11 - 0.5) * 1.45
      const gz = (Math.floor((i % 144) / 12) / 11 - 0.5) * 1.45
      layer = i < 144 ? 2 : i < 252 ? 1 : 0
      tx = gx
      tz = gz
      ty = layer === 2 ? -0.35 : layer === 1 ? 0.08 + Math.sin(gx * 3) * 0.14 : 0.48 + Math.cos(gz * 3) * 0.14
      tone = layer === 0 ? 'gold' : layer === 1 ? 'accent' : 'ivory'
    } else if (artifactId === 'personal-interface') {
      // Layered architectural monolith slab (glass / core / frame)
      layer = i < 140 ? 0 : i < 250 ? 1 : 2
      tx = (r1 - 0.5) * 0.86
      ty = (r2 - 0.5) * 1.46
      tz = layer === 0 ? 0.18 : layer === 1 ? 0 : -0.18
      tone = layer === 0 ? 'accent' : layer === 1 ? 'gold' : 'ivory'
    } else {
      // Ocean Commons: geodesic floating biosphere + ocean wave ring
      const phi = Math.acos(1 - 2 * r1)
      const theta = r2 * Math.PI * 2
      if (i < 220) {
        layer = 0
        tx = Math.sin(phi) * Math.cos(theta) * 0.68
        ty = Math.cos(phi) * 0.68
        tz = Math.sin(phi) * Math.sin(theta) * 0.68
        tone = 'accent'
      } else {
        layer = i < 290 ? 1 : 2
        const a = u * Math.PI * 10
        const rad = layer === 1 ? 0.96 : 1.12
        tx = Math.cos(a) * rad
        tz = Math.sin(a) * rad
        ty = Math.sin(a * 3) * 0.08
        tone = layer === 1 ? 'gold' : 'ivory'
      }
    }

    const layerShift = (layer - 1) * 0.48
    pts.push({
      tx,
      ty,
      tz,
      ex: tx * 1.12,
      ey: ty + layerShift,
      ez: tz + layerShift * 0.75,
      sx: (r1 - 0.5) * 3.4,
      sy: (r2 - 0.5) * 3.0,
      sz: (r3 - 0.5) * 2.8,
      layer,
      size: 1.45 + r3 * 1.65,
      tone,
    })
  }
  return pts
}

export function ArtifactInspectionStage({ artifact }: { artifact: Artifact }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useEffectiveReducedMotion()
  const [exploded, setExploded] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [reconstructNonce, setReconstructNonce] = useState(1)

  const stateRef = useRef({
    rotY: 0.42,
    rotX: 0.24,
    velY: 0.028,
    velX: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    explodeMix: 0,
    targetExplode: 0,
    scatter: 1,
  })

  useEffect(() => {
    stateRef.current.targetExplode = exploded ? 1 : 0
  }, [exploded])

  useEffect(() => {
    // Signature Interaction 04: Particle Disintegration -> Memory Reconstruction pulse
    stateRef.current.scatter = reducedMotion ? 0 : 1
    stateRef.current.velY = reducedMotion ? 0 : 0.055
  }, [artifact.id, reconstructNonce, reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const points = generateArtifactPoints(artifact.id)
    let rafId = 0

    const draw = () => {
      const s = stateRef.current
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.floor(rect.width))
      const h = Math.max(1, Math.floor(rect.height))
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }

      // Signature Interaction 03: Object Click Momentum (damped spring inertia)
      if (!reducedMotion) {
        if (!s.dragging) {
          s.rotY += s.velY + 0.0035
          s.rotX += s.velX
          s.velY *= 0.94
          s.velX *= 0.92
          // Gentle vertical equilibrium spring
          s.rotX += (0.24 - s.rotX) * 0.025
        }
        s.explodeMix += (s.targetExplode - s.explodeMix) * 0.1
        s.scatter *= 0.915
        if (s.scatter < 0.002) s.scatter = 0
      } else {
        s.explodeMix = s.targetExplode
        s.scatter = 0
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // Subtle architectural astrolabe backdrop ring
      const cx = w * 0.5
      const cy = h * 0.52
      const scale = Math.min(w, h) * 0.36

      ctx.strokeStyle = 'rgba(196, 164, 108, 0.24)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, scale * 1.12, 0, Math.PI * 2)
      ctx.stroke()

      const cosY = Math.cos(s.rotY)
      const sinY = Math.sin(s.rotY)
      const cosX = Math.cos(s.rotX)
      const sinX = Math.sin(s.rotX)

      // Project & depth-sort particles
      const projected = points.map((pt) => {
        const bx = pt.tx + (pt.ex - pt.tx) * s.explodeMix + pt.sx * s.scatter
        const by = pt.ty + (pt.ey - pt.ty) * s.explodeMix + pt.sy * s.scatter
        const bz = pt.tz + (pt.ez - pt.tz) * s.explodeMix + pt.sz * s.scatter

        // Rotate Y then X
        const x1 = bx * cosY - bz * sinY
        const z1 = bx * sinY + bz * cosY
        const y2 = by * cosX - z1 * sinX
        const z2 = by * sinX + z1 * cosX

        const fov = 3.2
        const persp = fov / (fov - z2 * 0.72)
        return {
          x: cx + x1 * scale * persp,
          y: cy - y2 * scale * persp,
          z: z2,
          r: Math.max(0.8, pt.size * persp * (1 + s.scatter * 0.35)),
          tone: pt.tone,
        }
      })

      projected.sort((a, b) => a.z - b.z)

      for (const p of projected) {
        const depthAlpha = Math.max(0.22, Math.min(1, 0.56 + p.z * 0.38))
        if (p.tone === 'gold') {
          ctx.fillStyle = `rgba(235, 214, 167, ${depthAlpha})`
        } else if (p.tone === 'accent') {
          ctx.fillStyle = artifact.color
          ctx.globalAlpha = depthAlpha * 0.92
        } else {
          ctx.fillStyle = `rgba(244, 239, 228, ${depthAlpha * 0.88})`
        }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    draw()
    return () => window.cancelAnimationFrame(rafId)
  }, [artifact.id, artifact.color, reducedMotion, exploded])

  const facts = ARTIFACT_LAYERS[artifact.id]

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    stateRef.current.dragging = true
    stateRef.current.lastX = event.clientX
    stateRef.current.lastY = event.clientY
  }

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stateRef.current.dragging) return
    const dx = event.clientX - stateRef.current.lastX
    const dy = event.clientY - stateRef.current.lastY
    stateRef.current.lastX = event.clientX
    stateRef.current.lastY = event.clientY
    stateRef.current.rotY += dx * 0.011
    stateRef.current.rotX = Math.max(-1.05, Math.min(1.05, stateRef.current.rotX + dy * 0.009))
    stateRef.current.velY = dx * 0.0085
    stateRef.current.velX = dy * 0.0065
  }

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stateRef.current.dragging) return
    stateRef.current.dragging = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const impulseSpin = () => {
    // Tactile click momentum impulse
    stateRef.current.velY += 0.14
  }

  const resetView = () => {
    stateRef.current.rotY = 0.42
    stateRef.current.rotX = 0.24
    stateRef.current.velY = 0
    stateRef.current.velX = 0
    setExploded(false)
    setFlipped(false)
  }

  return (
    <div className={`artifact-stage ${flipped ? 'is-flipped' : ''}`}>
      <div className="artifact-stage__card">
        <div className="artifact-stage__face artifact-stage__face--front">
          <canvas
            ref={canvasRef}
            className="artifact-stage__canvas"
            aria-label={`Editorial visual metaphor sculpture for ${artifact.title} (not a scientific 3D scan). Drag to rotate with momentum.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={impulseSpin}
          />
          <span className="artifact-stage__caption">
            {exploded && facts
              ? `Editorial metaphor · ${facts.layers.join(' · ')}`
              : 'Editorial visual metaphor · drag to rotate'}
          </span>
        </div>

        <div className="artifact-stage__face artifact-stage__face--back" aria-hidden={!flipped}>
          {facts && (
            <div className="artifact-stage__compare">
              <div>
                <span>{facts.originTitle}</span>
                <p>{facts.originCopy}</p>
              </div>
              <div className="artifact-stage__compare-divider" aria-hidden="true" />
              <div>
                <span>{facts.horizonTitle}</span>
                <p>{facts.horizonCopy}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="artifact-stage__controls" role="toolbar" aria-label="Artifact inspection controls">
        <button
          type="button"
          className={exploded ? 'is-active' : ''}
          aria-pressed={exploded}
          onClick={() => {
            setFlipped(false)
            setExploded((v) => !v)
          }}
        >
          <Layers size={14} aria-hidden="true" />
          <span>{exploded ? 'Assemble' : 'Explode layers'}</span>
        </button>
        <button
          type="button"
          className={flipped ? 'is-active' : ''}
          aria-pressed={flipped}
          onClick={() => setFlipped((v) => !v)}
        >
          <FlipHorizontal2 size={14} aria-hidden="true" />
          <span>{flipped ? 'Visual Metaphor' : 'Flip 2006↔2046'}</span>
        </button>
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => {
              setFlipped(false)
              setReconstructNonce((n) => n + 1)
            }}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Reconstruct</span>
          </button>
        )}
        <button type="button" onClick={resetView} aria-label="Reset sculpture view">
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
