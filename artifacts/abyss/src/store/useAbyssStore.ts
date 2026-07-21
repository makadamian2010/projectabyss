import { create } from 'zustand';

interface AbyssState {
  visionMode: 'normal' | 'sonar' | 'thermal' | 'nightvision' | 'ai' | 'wildlife';
  cleanupActive: boolean;
  cleanupStats: {
    oceanHealth: number;
    plasticRemoved: number;
    animalsProtected: number;
    coralRestored: number;
  };
  selectedAnimal: any | null;
  cameraPreset: string;
  submarineRef: any; // We'll store a reference to the submarine here for tracking
  currentRoom: string | null; // null = exterior view; otherwise interior room id
  
  setVisionMode: (mode: AbyssState['visionMode']) => void;
  setCleanupActive: (v: boolean) => void;
  updateCleanupStats: (stats: Partial<AbyssState['cleanupStats']>) => void;
  setSelectedAnimal: (animal: any | null) => void;
  setCameraPreset: (preset: string) => void;
  setSubmarineRef: (ref: any) => void;
  setCurrentRoom: (room: string | null) => void;
}

export const useAbyssStore = create<AbyssState>((set) => ({
  visionMode: 'normal',
  cleanupActive: false,
  cleanupStats: { oceanHealth: 72, plasticRemoved: 0, animalsProtected: 0, coralRestored: 0 },
  selectedAnimal: null,
  cameraPreset: 'Wide',
  submarineRef: null,
  currentRoom: null,
  
  setVisionMode: (mode) => set({ visionMode: mode }),
  setCleanupActive: (v) => set({ cleanupActive: v }),
  updateCleanupStats: (stats) => set((state) => ({ 
    cleanupStats: { ...state.cleanupStats, ...stats } 
  })),
  setSelectedAnimal: (animal) => set({ selectedAnimal: animal }),
  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  setSubmarineRef: (ref) => set({ submarineRef: ref }),
  setCurrentRoom: (room) => set({ currentRoom: room }),
}));
