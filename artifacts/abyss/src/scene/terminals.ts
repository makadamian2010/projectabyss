// Interactive terminal definitions for the submarine interior rooms.
// Each terminal maps to a 3D console/holo-screen that opens a HUD detail panel.

export interface TerminalLine {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface TerminalDef {
  id: string;
  roomId: string; // matches RoomDef.id in interiorRooms.ts
  name: string;
  subtitle: string;
  color: string;
  sections: {
    heading: string;
    lines: TerminalLine[];
  }[];
  log?: string[];
}

export const TERMINALS: TerminalDef[] = [
  {
    id: 'bridge-helm',
    roomId: 'bridge',
    name: 'HELM DIAGNOSTICS',
    subtitle: "CAPTAIN'S BRIDGE // MAIN CONSOLE",
    color: '#00E5FF',
    sections: [
      {
        heading: 'SHIP SYSTEMS',
        lines: [
          { label: 'HULL INTEGRITY', value: '98.4%', highlight: true },
          { label: 'BALLAST TANKS', value: 'TRIM NOMINAL' },
          { label: 'MAIN THRUSTERS', value: '4/4 ONLINE', highlight: true },
          { label: 'REACTOR OUTPUT', value: '61.2 MW' },
          { label: 'O2 RESERVES', value: '96.1% · 41 DAYS' },
        ],
      },
      {
        heading: 'NAVIGATION',
        lines: [
          { label: 'HEADING', value: '087° ENE' },
          { label: 'SPEED', value: '4.2 KN' },
          { label: 'DEPTH HOLD', value: 'ENGAGED', highlight: true },
          { label: 'COLLISION SONAR', value: 'CLEAR · 500m' },
        ],
      },
    ],
    log: [
      'T-00:12 · Depth hold engaged at 847m',
      'T-01:48 · Course correction +3° for thermal vent field',
      'T-04:31 · Ballast trim auto-adjusted (-0.4%)',
      'T-07:02 · All-systems check: PASS',
    ],
  },
  {
    id: 'ai-core-status',
    roomId: 'ai-core',
    name: 'A.B.Y.S.S. CORE STATUS',
    subtitle: 'AI COMMAND CENTER // CORE INTERFACE',
    color: '#66FFD9',
    sections: [
      {
        heading: 'NEURAL CORE',
        lines: [
          { label: 'CORE STATE', value: 'ACTIVE · LEARNING', highlight: true },
          { label: 'MODEL SYNC', value: '99.97%' },
          { label: 'INFERENCE LOAD', value: '38% CAPACITY' },
          { label: 'COOLANT LOOP', value: '2.1°C STABLE' },
        ],
      },
      {
        heading: 'ACTIVE PROCESSES',
        lines: [
          { label: 'SPECIES TRACKING', value: '14 SIGNATURES', highlight: true },
          { label: 'DEBRIS MAPPING', value: 'SECTOR 7 SCAN' },
          { label: 'ROUTE PLANNING', value: 'OPTIMIZING' },
          { label: 'DRONE UPLINK', value: '3 CHANNELS' },
        ],
      },
    ],
    log: [
      'T-00:03 · Bioacoustic match: Grimpoteuthis (dumbo octopus)',
      'T-02:17 · Plastic density anomaly flagged @ 11°21N 142°12E',
      'T-05:44 · Self-diagnostic complete · 0 faults',
      'T-09:10 · Cleanup route recomputed · efficiency +7%',
    ],
  },
  {
    id: 'observation-log',
    roomId: 'observation',
    name: 'MISSION LOG',
    subtitle: 'OBSERVATION DECK // SURVEY ARCHIVE',
    color: '#00E5FF',
    sections: [
      {
        heading: 'EXPEDITION ABYSS-7',
        lines: [
          { label: 'MISSION DAY', value: '23', highlight: true },
          { label: 'ZONE', value: 'BATHYPELAGIC' },
          { label: 'SPECIES CATALOGUED', value: '147', highlight: true },
          { label: 'DEBRIS RECOVERED', value: '1,204 kg' },
        ],
      },
      {
        heading: 'RECENT SIGHTINGS',
        lines: [
          { label: 'GIANT SQUID', value: 'DAY 21 · 780m' },
          { label: 'ANGLERFISH PAIR', value: 'DAY 22 · 912m' },
          { label: 'WHALE FALL SITE', value: 'DAY 23 · 863m', highlight: true },
          { label: 'BIOLUM. BLOOM', value: 'DAY 23 · 840m' },
        ],
      },
    ],
    log: [
      'Day 23 · Whale fall discovered — ecosystem survey scheduled',
      'Day 22 · Hydrothermal vent field mapped in full',
      'Day 21 · First confirmed giant squid footage this expedition',
      'Day 20 · Crossed into the Hadal Trench approach corridor',
    ],
  },
];

export function getTerminal(id: string | null): TerminalDef | undefined {
  return TERMINALS.find(t => t.id === id);
}
