import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PanelId, RoomId } from '@/types/museum'
import { isMuseumYear } from '@/data/catalog'
import { getArtifact } from '@/data/artifacts'
import { rooms } from '@/data/rooms'

const isRoom = (value: unknown): value is RoomId => rooms.some((room) => room.id === value)
const isGallery = (value: unknown): value is RoomId => isRoom(value) && value.startsWith('gallery-')

function restoredIds<T extends string>(value: unknown, valid: (item: unknown) => item is T, fallback: T[]): T[] {
  return Array.isArray(value) ? [...new Set(value.filter(valid))] : fallback
}

interface MuseumState {
  room: RoomId
  discoveredRooms: RoomId[]
  viewedArtifacts: string[]
  surveyedGalleries: string[]
  selectedArtifact: string | null
  selectedGallery: RoomId | null
  selectedYear: number | null
  panel: PanelId
  guided: boolean
  entered: boolean
  reducedMotion: boolean
  mode2d: boolean
  sound: boolean
  sceneReady: boolean
  webglFailed: boolean
  travel: (room: RoomId) => void
  openArtifact: (id: string) => void
  closeArtifact: () => void
  openPanel: (panel: PanelId, gallery?: RoomId) => void
  closePanel: () => void
  surveyGallery: (id: RoomId) => void
  setEntered: () => void
  toggleGuided: () => void
  toggleReducedMotion: () => void
  toggleMode2d: () => void
  setMode2d: (enabled: boolean) => void
  selectYear: (year: number) => void
  toggleSound: () => void
  setSceneReady: (ready: boolean) => void
  markWebglFailed: () => void
  resetProgress: () => void
}

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set) => ({
      room: 'hall',
      discoveredRooms: ['hall'],
      viewedArtifacts: [],
      surveyedGalleries: [],
      selectedArtifact: null,
      selectedGallery: null,
      selectedYear: null,
      panel: null,
      guided: false,
      entered: false,
      reducedMotion: false,
      mode2d: typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === '2d',
      sound: false,
      sceneReady: false,
      webglFailed: false,
      travel: (room) => {
        if (!isRoom(room)) return
        set((state) => ({
          room,
          discoveredRooms: state.discoveredRooms.includes(room)
            ? state.discoveredRooms
            : [...state.discoveredRooms, room],
          selectedArtifact: null,
          selectedGallery: null,
          selectedYear: null,
          panel: null,
        }))
      },
      openArtifact: (id) => {
        const artifact = getArtifact(id)
        if (!artifact) return
        set((state) => ({
          room: 'collection',
          discoveredRooms: state.discoveredRooms.includes('collection')
            ? state.discoveredRooms
            : [...state.discoveredRooms, 'collection'],
          viewedArtifacts: state.viewedArtifacts.includes(id)
            ? state.viewedArtifacts
            : [...state.viewedArtifacts, id],
          selectedArtifact: id,
          selectedYear: artifact.year,
          selectedGallery: null,
          panel: null,
        }))
      },
      closeArtifact: () => set({ selectedArtifact: null }),
      openPanel: (panel, gallery) => set({ panel, selectedGallery: gallery ?? null, selectedArtifact: null }),
      closePanel: () => set({ panel: null, selectedGallery: null }),
      surveyGallery: (id) => {
        if (!isGallery(id)) return
        set((state) => ({
          surveyedGalleries: state.surveyedGalleries.includes(id)
            ? state.surveyedGalleries
            : [...state.surveyedGalleries, id],
        }))
      },
      setEntered: () => set({ entered: true }),
      toggleGuided: () => set((state) => ({ guided: !state.guided })),
      toggleReducedMotion: () => set((state) => ({ reducedMotion: !state.reducedMotion })),
      toggleMode2d: () => set((state) => ({ mode2d: !state.mode2d, sceneReady: false, panel: null, selectedArtifact: null })),
      setMode2d: (mode2d) => set((state) => state.mode2d === mode2d ? state : { mode2d, sceneReady: false, panel: null, selectedArtifact: null }),
      selectYear: (year) => {
        if (!isMuseumYear(year)) return
        set((state) => ({
          room: 'collection',
          discoveredRooms: state.discoveredRooms.includes('collection')
            ? state.discoveredRooms
            : [...state.discoveredRooms, 'collection'],
          selectedYear: year,
          selectedArtifact: null,
          selectedGallery: null,
          panel: null,
        }))
      },
      toggleSound: () => set((state) => ({ sound: !state.sound })),
      setSceneReady: (sceneReady) => set({ sceneReady }),
      markWebglFailed: () => set({ webglFailed: true, mode2d: true, sceneReady: false, panel: null, selectedArtifact: null }),
      resetProgress: () =>
        set({
          room: 'hall',
          discoveredRooms: ['hall'],
          viewedArtifacts: [],
          surveyedGalleries: [],
          selectedArtifact: null,
          selectedGallery: null,
          selectedYear: null,
          panel: null,
          guided: false,
        }),
    }),
    {
      name: 'memory-of-tomorrow-v1',
      merge: (persisted, current) => {
        const saved = persisted as Partial<MuseumState> | undefined
        // Only the known preference/progress fields are restored. A direct 2D
        // entry must win over a previously saved immersive preference.
        return {
          ...current,
          discoveredRooms: [...new Set<RoomId>(['hall', ...restoredIds(saved?.discoveredRooms, isRoom, [])])],
          viewedArtifacts: restoredIds(saved?.viewedArtifacts, (id): id is string => typeof id === 'string' && !!getArtifact(id), []),
          surveyedGalleries: restoredIds(saved?.surveyedGalleries, isGallery, []),
          entered: typeof saved?.entered === 'boolean' ? saved.entered : current.entered,
          reducedMotion: typeof saved?.reducedMotion === 'boolean' ? saved.reducedMotion : current.reducedMotion,
          mode2d: current.mode2d || saved?.mode2d === true,
          // A returning visitor resumes in the walkable museum. The hall is no longer the default doorway.
          room: saved?.entered === true && !(current.mode2d || saved?.mode2d === true) ? 'collection' : current.room,
        }
      },
      partialize: (state) => ({
        discoveredRooms: state.discoveredRooms,
        viewedArtifacts: state.viewedArtifacts,
        surveyedGalleries: state.surveyedGalleries,
        entered: state.entered,
        reducedMotion: state.reducedMotion,
        mode2d: state.mode2d,
      }),
    },
  ),
)

export const useMemoryProgress = () => {
  const viewed = useMuseumStore((state) => state.viewedArtifacts.length)
  const surveyed = useMuseumStore((state) => state.surveyedGalleries.length)
  return { viewed, surveyed, total: viewed + surveyed, percent: Math.round(((viewed + surveyed) / 11) * 100) }
}
