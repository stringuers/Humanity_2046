import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PanelId, RoomId } from '@/types/museum'

interface MuseumState {
  room: RoomId
  discoveredRooms: RoomId[]
  viewedArtifacts: string[]
  surveyedGalleries: string[]
  selectedArtifact: string | null
  selectedGallery: RoomId | null
  panel: PanelId
  guided: boolean
  entered: boolean
  reducedMotion: boolean
  mode2d: boolean
  sound: boolean
  sceneReady: boolean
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
  toggleSound: () => void
  setSceneReady: (ready: boolean) => void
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
      panel: null,
      guided: false,
      entered: false,
      reducedMotion: false,
      mode2d: false,
      sound: false,
      sceneReady: false,
      travel: (room) =>
        set((state) => ({
          room,
          discoveredRooms: state.discoveredRooms.includes(room)
            ? state.discoveredRooms
            : [...state.discoveredRooms, room],
          selectedArtifact: null,
          selectedGallery: null,
          panel: null,
        })),
      openArtifact: (id) =>
        set((state) => ({
          room: 'collection',
          discoveredRooms: state.discoveredRooms.includes('collection')
            ? state.discoveredRooms
            : [...state.discoveredRooms, 'collection'],
          viewedArtifacts: state.viewedArtifacts.includes(id)
            ? state.viewedArtifacts
            : [...state.viewedArtifacts, id],
          selectedArtifact: id,
          panel: null,
        })),
      closeArtifact: () => set({ selectedArtifact: null }),
      openPanel: (panel, gallery) => set({ panel, selectedGallery: gallery ?? null, selectedArtifact: null }),
      closePanel: () => set({ panel: null, selectedGallery: null }),
      surveyGallery: (id) =>
        set((state) => ({
          surveyedGalleries: state.surveyedGalleries.includes(id)
            ? state.surveyedGalleries
            : [...state.surveyedGalleries, id],
        })),
      setEntered: () => set({ entered: true }),
      toggleGuided: () => set((state) => ({ guided: !state.guided })),
      toggleReducedMotion: () => set((state) => ({ reducedMotion: !state.reducedMotion })),
      toggleMode2d: () => set((state) => ({ mode2d: !state.mode2d, panel: null, selectedArtifact: null })),
      toggleSound: () => set((state) => ({ sound: !state.sound })),
      setSceneReady: (sceneReady) => set({ sceneReady }),
      resetProgress: () =>
        set({
          room: 'hall',
          discoveredRooms: ['hall'],
          viewedArtifacts: [],
          surveyedGalleries: [],
          selectedArtifact: null,
          selectedGallery: null,
          panel: null,
          guided: false,
        }),
    }),
    {
      name: 'memory-of-tomorrow-v1',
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
