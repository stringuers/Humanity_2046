export {}

declare global {
  interface Window {
    __SCENE_READY__?: boolean
    __MUSEUM_TIME__?: number | null
    __seek?: (time: number) => void
    __MUSEUM_METRICS__?: {
      drawCalls: number
      triangles: number
      geometries: number
      textures: number
    }
  }
}
