import { useEffect } from 'react'
import { useMuseumStore } from '@/store/museumStore'

export function useAmbientSound() {
  const enabled = useMuseumStore((state) => state.sound)

  useEffect(() => {
    if (!enabled) return
    const AudioContextClass = window.AudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const master = context.createGain()
    const filter = context.createBiquadFilter()
    master.gain.setValueAtTime(0, context.currentTime)
    master.gain.linearRampToValueAtTime(0.045, context.currentTime + 1.4)
    filter.type = 'lowpass'
    filter.frequency.value = 520
    filter.connect(master)
    master.connect(context.destination)
    const oscillators = [110, 164.81, 220].map((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = index === 1 ? 'triangle' : 'sine'
      oscillator.frequency.value = frequency
      oscillator.detune.value = index * 4 - 3
      gain.gain.value = index === 1 ? 0.22 : 0.32
      oscillator.connect(gain)
      gain.connect(filter)
      oscillator.start()
      return oscillator
    })
    void context.resume()
    return () => {
      master.gain.cancelScheduledValues(context.currentTime)
      master.gain.setTargetAtTime(0, context.currentTime, 0.12)
      for (const oscillator of oscillators) oscillator.stop(context.currentTime + 0.5)
      window.setTimeout(() => void context.close(), 650)
    }
  }, [enabled])
}
