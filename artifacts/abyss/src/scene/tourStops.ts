// Tour stop definitions for the scroll-driven cinematic experience
export interface TourStop {
  id: number;
  title: string;
  description: string;
  // Camera position relative to submarine
  cameraOffset: [number, number, number];
  // Point to look at relative to submarine
  lookAtOffset: [number, number, number];
  // Duration weight (higher = more scroll needed)
  weight: number;
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 0,
    title: 'DSV ABYSS',
    description: 'A next-generation deep-submergence vehicle designed for extreme ocean exploration. Operating depth: 6,000m. Crew capacity: 3. Mission duration: 72 hours.',
    cameraOffset: [50, 12, 35],
    lookAtOffset: [0, 0, 0],
    weight: 1.0,
  },
  {
    id: 1,
    title: 'OBSERVATION DOME',
    description: 'Reinforced acrylic viewport rated for 600 atmospheres. Provides panoramic visual access to the hadal zone. Enhanced with bioluminescent detection optics.',
    cameraOffset: [12, 2, 8],
    lookAtOffset: [7.5, 0, 0],
    weight: 1.0,
  },
  {
    id: 2,
    title: 'CAPTAIN\'S BRIDGE',
    description: 'Primary command center with holographic navigation, real-time sonar mapping, and AI-assisted threat detection. All critical systems accessible from this station.',
    cameraOffset: [8, 3, -10],
    lookAtOffset: [2, 0, 0],
    weight: 1.0,
  },
  {
    id: 3,
    title: 'PROPULSION ARRAY',
    description: 'Twin magnetohydrodynamic thrusters generate 180kN of thrust with zero acoustic signature. Powered by closed-cycle nuclear reactor with 20-year core life.',
    cameraOffset: [-18, 1, 12],
    lookAtOffset: [-6, 0, 0],
    weight: 1.0,
  },
  {
    id: 4,
    title: 'ROBOTIC MANIPULATORS',
    description: 'Seven-axis articulated arms with haptic feedback. Capable of precision sample collection, equipment deployment, and deep-sea construction at extreme pressure.',
    cameraOffset: [10, -4, 8],
    lookAtOffset: [4, -1.5, 0],
    weight: 1.0,
  },
  {
    id: 5,
    title: 'AUTONOMOUS DRONE BAY',
    description: 'Houses six surveyor drones and two heavy-lift ROVs. Drones can detach to explore areas inaccessible to the main vehicle, then return to dock automatically.',
    cameraOffset: [-2, -8, 10],
    lookAtOffset: [0, -2, 0],
    weight: 1.0,
  },
  {
    id: 6,
    title: 'AI CLEANUP SYSTEM',
    description: 'Neural-net powered debris recognition and retrieval. Targets ghost nets, microplastics, and industrial waste. Real-time impact tracking on ocean health metrics.',
    cameraOffset: [-8, 2, -12],
    lookAtOffset: [-3, 0, 0],
    weight: 1.0,
  },
  {
    id: 7,
    title: 'FREE EXPLORATION',
    description: 'Tour complete. Take manual control with WASD keys to pilot the submarine through the abyss. Discover marine life, activate cleanup mode, and explore the interior.',
    cameraOffset: [25, 8, 20],
    lookAtOffset: [0, 0, 0],
    weight: 1.5, // Finale gets extra scroll space
  },
];

export function getTourStopAtProgress(progress: number): number {
  // Map 0-1 progress to stop index based on cumulative weights
  const totalWeight = TOUR_STOPS.reduce((sum, stop) => sum + stop.weight, 0);
  let cumulative = 0;
  
  for (let i = 0; i < TOUR_STOPS.length; i++) {
    cumulative += TOUR_STOPS[i].weight;
    if (progress <= cumulative / totalWeight) {
      return i;
    }
  }
  
  return TOUR_STOPS.length - 1;
}

export function getProgressForStop(stopIndex: number): number {
  // Get the progress value at the start of a stop
  const totalWeight = TOUR_STOPS.reduce((sum, stop) => sum + stop.weight, 0);
  let cumulative = 0;
  
  for (let i = 0; i < stopIndex; i++) {
    cumulative += TOUR_STOPS[i].weight;
  }
  
  return cumulative / totalWeight;
}
