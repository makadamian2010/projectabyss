// Interior room definitions. Positions are relative to the submarine group origin.
export interface RoomDef {
  id: string;
  name: string;
  // Camera position inside the room (sub-relative)
  camPos: [number, number, number];
  // Point the camera looks at (sub-relative)
  lookAt: [number, number, number];
  // Center of the room, used for the mini-map
  center: [number, number, number];
}

export const ROOMS: RoomDef[] = [
  {
    id: 'observation',
    name: 'Observation Deck',
    camPos: [5.2, 0.4, 0],
    lookAt: [30, 0.5, 0],
    center: [6, 0, 0],
  },
  {
    id: 'bridge',
    name: "Captain's Bridge",
    camPos: [0.2, 0.5, 0],
    lookAt: [5, 0.2, 0],
    center: [1.8, 0, 0],
  },
  {
    id: 'ai-core',
    name: 'AI Command Center',
    camPos: [-1.2, 0.5, 0],
    lookAt: [-4.5, 0.3, 0],
    center: [-3, 0, 0],
  },
];

export function getRoom(id: string | null): RoomDef | undefined {
  return ROOMS.find(r => r.id === id);
}
