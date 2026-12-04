import type { Room, RoomId } from '@/types/museum'

const gallery = (
  index: number,
  title: string,
  description: string,
  angle: number,
  accent: string,
  map: [number, number],
): Room => {
  const radians = (angle * Math.PI) / 180
  const x = 25.2 * Math.cos(radians)
  const z = -25.2 * Math.sin(radians)
  const rotationY = radians - Math.PI / 2
  const offset = (distance: number, height: number, localZ = 0): [number, number, number] => [
    x + localZ * Math.sin(rotationY) + distance * Math.cos(rotationY),
    height,
    z + localZ * Math.cos(rotationY) - distance * Math.sin(rotationY),
  ]
  return {
    id: `gallery-0${index}` as RoomId,
    title,
    shortTitle: `Archive 0${index}`,
    description,
    camera: offset(0, 2.8, 5),
    target: offset(0, 1.7, -1),
    map,
    accent,
    angle,
    position: [x, 0, z],
    rotationY,
  }
}

export const rooms: Room[] = [
  {
    id: 'hall',
    title: 'The Central Hall',
    shortTitle: 'Central Hall',
    description: 'You have returned from 2046. Your memories are fading. Follow the living timeline and help the museum remember what mattered.',
    camera: [0, 3.6, 11.8],
    target: [0, 2.8, -1.5],
    map: [50, 52],
    accent: '#C4A46C',
  },
  {
    id: 'collection',
    title: 'The Open Space',
    shortTitle: 'Open Space',
    description: 'Walk the chronology itself: three parallel domains — Humanity, Technology and Planet — run side by side from 2006 to 2046, and passages let you cross between them without leaving your year.',
    camera: [0, 3.1, -16.5],
    target: [0, 2.2, -33],
    map: [50, 15],
    accent: '#C4A46C',
  },
  gallery(1, 'The Unwritten Instrument', 'An unusual machine waits for a purpose. Its threshold can be restored now; its challenge will arrive with the first missing brief.', 0, '#B99B62', [85, 52]),
  gallery(2, 'The Incomplete Archive', 'Shelves curve around an absence. This gallery is prepared for a puzzle of fragments, sources, and things not yet said.', 55, '#8EAE91', [75, 27]),
  gallery(3, 'The Listening Room', 'A quiet shell tuned for voices and choices. Its future challenge may ask visitors to compare, compose, or decide.', 145, '#A7B7A0', [25, 27]),
  gallery(4, 'The Cartographer’s Void', 'An empty atlas hangs in the architecture. The room is ready for systems, places, and connections still to be defined.', 205, '#C18F68', [17, 65]),
  gallery(5, 'The Last Memory', 'The fifth archive remains deliberately unresolved. Restoring its threshold reserves a place for the final challenge without inventing its rules.', 325, '#7F9F96', [82, 78]),
  {
    id: 'forum',
    title: 'The Forum of Possibilities',
    shortTitle: 'The Forum',
    description: 'Every memory you recover returns light to the possibility tree. Reflect on the exhibits you discovered and the possibilities they open. Five challenge integrations await their official briefs.',
    camera: [0, 3.6, 18],
    target: [0, 2.4, 28],
    map: [50, 88],
    accent: '#C4A46C',
  },
]

export const roomById = (id: RoomId) => rooms.find((room) => room.id === id) ?? rooms[0]

export const galleryRooms = rooms.filter((room) => room.id.startsWith('gallery-'))
