import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { artifacts } from '@/data/artifacts'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore } from '@/store/museumStore'
import { EvidenceStatusBadge } from './EvidenceBadge'

const STEP_DEG = 360 / artifacts.length

// Signature Interaction 09 — Spatial Cylinder Carousel.
// Genuine cylindrical 3D arrangement with drag momentum, damped magnetic snapping,
// keyboard/touch/button controls, and a clean flat fallback under reduced motion.
export function CylinderCarousel({
  onCross2026,
}: {
  onCross2026?: (fromYear: number, toYear: number) => void
}) {
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)
  const reducedMotion = useEffectiveReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [angleDeg, setAngleDeg] = useState(0)

  const physRef = useRef({
    angle: 0,
    targetAngle: 0,
    velocity: 0,
    dragging: false,
    lastX: 0,
    snapping: false,
    lastIndex: 0,
  })

  const notifyIndexChange = (nextIdx: number) => {
    const prevIdx = physRef.current.lastIndex
    if (prevIdx !== nextIdx) {
      const prevYear = artifacts[prevIdx]?.year
      const nextYear = artifacts[nextIdx]?.year
      physRef.current.lastIndex = nextIdx
      setActiveIndex(nextIdx)
      if (prevYear !== undefined && nextYear !== undefined) {
        const crossed = (prevYear <= 2026 && nextYear >= 2027) || (prevYear >= 2027 && nextYear <= 2026)
        if (crossed) {
          onCross2026?.(prevYear, nextYear)
        }
      }
    }
  }

  useEffect(() => {
    if (reducedMotion) return
    let rafId = 0
    const tick = () => {
      const p = physRef.current
      if (!p.dragging) {
        if (p.snapping) {
          const diff = p.targetAngle - p.angle
          p.angle += diff * 0.14
          if (Math.abs(diff) < 0.08) {
            p.angle = p.targetAngle
            p.snapping = false
          }
        } else if (Math.abs(p.velocity) > 0.04) {
          p.angle += p.velocity
          p.velocity *= 0.92
          if (Math.abs(p.velocity) <= 0.18) {
            p.velocity = 0
            p.targetAngle = Math.round(p.angle / STEP_DEG) * STEP_DEG
            p.snapping = true
          }
        }
      }
      setAngleDeg(p.angle)
      const normalized = (((Math.round(-p.angle / STEP_DEG) % artifacts.length) + artifacts.length) % artifacts.length)
      notifyIndexChange(normalized)
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion])

  const stepTo = (delta: number) => {
    if (reducedMotion) {
      const nextIdx = (activeIndex + delta + artifacts.length) % artifacts.length
      notifyIndexChange(nextIdx)
      setAngleDeg(-nextIdx * STEP_DEG)
      return
    }
    const p = physRef.current
    const currentStep = Math.round(p.angle / STEP_DEG)
    p.velocity = 0
    p.targetAngle = (currentStep - delta) * STEP_DEG
    p.snapping = true
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    if ((event.target as HTMLElement).closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    physRef.current.dragging = true
    physRef.current.snapping = false
    physRef.current.velocity = 0
    physRef.current.lastX = event.clientX
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!physRef.current.dragging) return
    const dx = event.clientX - physRef.current.lastX
    physRef.current.lastX = event.clientX
    physRef.current.angle += dx * 0.34
    physRef.current.velocity = dx * 0.28
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!physRef.current.dragging) return
    physRef.current.dragging = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (Math.abs(physRef.current.velocity) < 0.25) {
      physRef.current.targetAngle = Math.round(physRef.current.angle / STEP_DEG) * STEP_DEG
      physRef.current.snapping = true
    }
  }

  const focused = artifacts[activeIndex] ?? artifacts[0]

  return (
    <section
      className="cylinder-carousel"
      aria-label="Spatial cylindrical archive carousel"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          stepTo(1)
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault()
          stepTo(-1)
        }
      }}
    >
      <div className="cylinder-carousel__head">
        <div>
          <span className="modal-kicker">Spatial rotation · Drag or step</span>
          <h3>Cylindrical Exhibit Ring</h3>
        </div>
        <div className="cylinder-carousel__nav">
          <button type="button" className="icon-button" onClick={() => stepTo(-1)} aria-label="Previous exhibit in ring">
            <ArrowLeft size={16} />
          </button>
          <span className="cylinder-carousel__counter">
            {activeIndex + 1} / {artifacts.length}
          </span>
          <button type="button" className="icon-button" onClick={() => stepTo(1)} aria-label="Next exhibit in ring">
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {reducedMotion ? (
        <div className="cylinder-flat">
          {artifacts.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`cylinder-flat__item ${idx === activeIndex ? 'is-focused' : ''}`}
              onClick={() => openArtifact(item.id)}
            >
              <span>{item.year}</span>
              <strong>{item.title}</strong>
              <EvidenceStatusBadge status={item.evidenceStatus} compact />
            </button>
          ))}
        </div>
      ) : (
        <div
          className="cylinder-stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div
            className="cylinder-ring"
            style={{ transform: `translateZ(-235px) rotateY(${angleDeg}deg)` }}
          >
            {artifacts.map((item, idx) => {
              const panelAngle = idx * STEP_DEG
              const isFront = idx === activeIndex
              const isViewed = viewed.includes(item.id)
              return (
                <article
                  key={item.id}
                  className={`cylinder-panel ${isFront ? 'is-front' : ''} ${item.speculative ? 'is-speculative' : ''}`}
                  style={{ transform: `rotateY(${panelAngle}deg) translateZ(235px)` }}
                >
                  <div className="cylinder-panel__top">
                    <span className="cylinder-panel__year">{item.year}</span>
                    {isViewed && <Check size={14} aria-label="Remembered" />}
                  </div>
                  <EvidenceStatusBadge status={item.evidenceStatus} compact />
                  <h4>{item.title}</h4>
                  <p>{item.collection}</p>
                  <button
                    type="button"
                    className="cylinder-panel__cta"
                    onClick={() => openArtifact(item.id)}
                    tabIndex={isFront ? 0 : -1}
                  >
                    Approach exhibit <ArrowRight size={14} />
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      )}

      <div className="cylinder-carousel__foot">
        <span className="cylinder-carousel__focus-label">
          Focused: <strong>{focused.year} · {focused.title}</strong>
        </span>
        <button type="button" className="button button--primary button--compact" onClick={() => openArtifact(focused.id)}>
          Inspect {focused.year} <ArrowRight size={15} />
        </button>
      </div>
    </section>
  )
}
