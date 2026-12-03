export type RoomId =
  | 'hall'
  | 'collection'
  | 'gallery-01'
  | 'gallery-02'
  | 'gallery-03'
  | 'gallery-04'
  | 'gallery-05'
  | 'forum'

export type PanelId = 'map' | 'collection' | 'settings' | 'timeline' | 'gallery' | null

export interface Artifact {
  id: string
  year: number
  title: string
  collection: string
  people: string
  story: string
  impact: string
  speculative: boolean
  position: [number, number, number]
  color: string
}

export interface Room {
  id: RoomId
  title: string
  shortTitle: string
  description: string
  camera: [number, number, number]
  target: [number, number, number]
  map: [number, number]
  accent: string
  angle?: number
  position?: [number, number, number]
  rotationY?: number
}
