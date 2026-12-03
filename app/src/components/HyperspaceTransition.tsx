import { useEffect, useRef } from 'react'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'

export interface HyperspaceEvent {
  fromYear: number
  toYear: number
  direction: 'future' | 'history'
  key: number
}

// Signature Interaction 07 — Hyperspace Tunnel across the 2026 chronological boundary.
// Short (~1.05s), smooth radial brass-and-ivory filaments, zero strobing/flashing,
// skippable via click or Escape, instant bypass under reduced motion.
export function HyperspaceTransition({
  crossing,
  onDone,
}: {
  crossing: HyperspaceEvent | null
  onDone: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useEffectiveReducedMotion()

  useEffect(() => {
    if (!crossing) return
    if (reducedMotion) {
      onDone()
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === ' ') {
        onDone()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    let rafId = 0
    const duration = 1050
    const start = performance.now()

    // Deterministic radial filament seeds
    const filaments = Array.from({ length: 64 }, (_, i) => {
      const angle = (i / 64) * Math.PI * 2 + (i % 5) * 0.04
      const depth = 0.15 + ((i * 37) % 100) / 100
      const isWarm = i % 3 !== 0
      return { angle, depth, isWarm }
    })

    const render = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / duration)

      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        const w = window.innerWidth
        const h = window.innerHeight
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr)
          canvas.height = Math.floor(h * dpr)
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)

        // Smooth bell-curve opacity envelope (gentle ease in & out, zero flash)
        const envelope = Math.sin(progress * Math.PI)
        const cx = w * 0.5
        const cy = h * 0.5
        const maxR = Math.hypot(cx, cy)

        // Deep architectural horizon vignette
        const grad = ctx.createRadialGradient(cx, cy, maxR * 0.06, cx, cy, maxR)
        if (crossing.direction === 'future') {
          grad.addColorStop(0, `rgba(28, 59, 55, ${0.28 * envelope})`)
          grad.addColorStop(0.55, `rgba(16, 40, 31, ${0.72 * envelope})`)
          grad.addColorStop(1, `rgba(11, 26, 20, ${0.9 * envelope})`)
        } else {
          grad.addColorStop(0, `rgba(196, 164, 108, ${0.2 * envelope})`)
          grad.addColorStop(0.55, `rgba(23, 52, 40, ${0.7 * envelope})`)
          grad.addColorStop(1, `rgba(14, 32, 25, ${0.88 * envelope})`)
        }
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)

        // Concentric curved tunnel rings
        for (let rIdx = 0; rIdx < 6; rIdx++) {
          const phase = (rIdx / 6 + (crossing.direction === 'future' ? progress * 1.15 : (1 - progress) * 1.15)) % 1
          const radius = Math.pow(phase, 1.75) * maxR * 0.95
          ctx.beginPath()
          ctx.ellipse(cx, cy, radius, radius * 0.78, 0, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(235, 214, 167, ${(1 - phase) * 0.34 * envelope})`
          ctx.lineWidth = 1.1
          ctx.stroke()
        }

        // Directional archival starlight filaments
        for (const f of filaments) {
          const travel = crossing.direction === 'future' ? progress * 1.4 : (1 - progress) * 1.4
          const p0 = ((f.depth + travel) % 1)
          const r0 = Math.pow(p0, 1.8) * maxR
          const r1 = Math.pow(Math.min(1, p0 + 0.14), 1.8) * maxR
          ctx.beginPath()
          ctx.moveTo(cx + Math.cos(f.angle) * r0, cy + Math.sin(f.angle) * r0 * 0.82)
          ctx.lineTo(cx + Math.cos(f.angle) * r1, cy + Math.sin(f.angle) * r1 * 0.82)
          ctx.strokeStyle = f.isWarm
            ? `rgba(235, 214, 167, ${0.42 * envelope})`
            : `rgba(164, 206, 198, ${0.32 * envelope})`
          ctx.lineWidth = 1.25
          ctx.stroke()
        }
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(render)
      } else {
        onDone()
      }
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [crossing, onDone, reducedMotion])

  if (!crossing || reducedMotion) return null

  return (
    <div
      className="hyperspace-overlay"
      role="status"
      aria-live="polite"
      onClick={onDone}
    >
      <canvas ref={canvasRef} className="hyperspace-canvas" aria-hidden="true" />
      <div className="hyperspace-inscription">
        <span className="hyperspace-inscription__years">
          {crossing.fromYear} → {crossing.toYear}
        </span>
        <strong>
          {crossing.direction === 'future'
            ? 'Crossing the 2026 horizon'
            : 'Returning to the documented record'}
        </strong>
        <p>
          {crossing.direction === 'future'
            ? 'Ahead of 2026 lie research trajectories and open scenarios — never guaranteed outcomes.'
            : '2006–2026 holds achievements documented by primary and institutional sources.'}
        </p>
      </div>
    </div>
  )
}
