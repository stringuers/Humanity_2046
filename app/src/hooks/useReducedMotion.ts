import { useEffect, useState } from 'react'
import { useMuseumStore } from '@/store/museumStore'

export function useEffectiveReducedMotion() {
  const preference = useMuseumStore((state) => state.reducedMotion)
  const [system, setSystem] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystem(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return preference || system
}
