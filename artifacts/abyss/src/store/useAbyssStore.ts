import { create } from 'zustand';
import * as THREE from 'three';

interface AbyssState {
  visionMode: 'normal' | 'sonar' | 'thermal' | 'nightvision' | 'ai' | 'wildlife';
  cleanupActive: boolean;
  cleanupStats: {
    oceanHealth: number;
    plasticRemoved: number;
    animalsProtected: number;
    coralRestored: number;
    debrisCollected: number;
  };
  selectedAnimal: any | null;
  cameraPreset: string;
  submarineRef: any;
  currentRoom: string | null;
  
  // Scroll-driven tour state
  tourActive: boolean;
  tourProgress: number; // 0-1
  currentTourStop: number;
  
  // Free-roam state
  freeRoamActive: boolean;
  submarineMovement: {
    forward: number; // -1 to 1
    turn: number; // -1 to 1
    depth: number; // -1 to 1
  };
  
  // About page
  showAbout: boolean;
  
  setVisionMode: (mode: AbyssState['visionMode']) => void;
  setCleanupActive: (v: boolean) => void;
  updateCleanupStats: (stats: Partial<AbyssState['cleanupStats']>) => void;
  setSelectedAnimal: (animal: any | null) => void;
  setCameraPreset: (preset: string) => void;
  setSubmarineRef: (ref: any) => void;
  setCurrentRoom: (room: string | null) => void;
  
  setTourActive: (active: boolean) => void;
  setTourProgress: (progress: number) => void;
  setCurrentTourStop: (stop: number) => void;
  
  setFreeRoamActive: (active: boolean) => void;
  setSubmarineMovement: (movement: Partial<AbyssState['submarineMovement']>) => void;
  
  setShowAbout: (show: boolean) => void;
  
  // Auto-update cleanup stats while active
  tickCleanupStats: () => void;
}

export const useAbyssStore = create<AbyssState>((set, get) => ({
  visionMode: 'normal',
  cleanupActive: false,
  cleanupStats: { oceanHealth: 72, plasticRemoved: 0, animalsProtected: 0, coralRestored: 0, debrisCollected: 0 },
  selectedAnimal: null,
  cameraPreset: 'Wide',
  submarineRef: null,
  currentRoom: null,
  
  tourActive: false, // Will be activated after splash
  tourProgress: 0,
  currentTourStop: 0,
  
  freeRoamActive: false,
  submarineMovement: {
    forward: 0,
    turn: 0,
    depth: 0,
  },
  
  showAbout: false,
  
  setVisionMode: (mode) => set({ visionMode: mode }),
  setCleanupActive: (v) => set({ cleanupActive: v }),
  updateCleanupStats: (stats) => set((state) => ({ 
    cleanupStats: { ...state.cleanupStats, ...stats } 
  })),
  setSelectedAnimal: (animal) => set({ selectedAnimal: animal }),
  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  setSubmarineRef: (ref) => set({ submarineRef: ref }),
  setCurrentRoom: (room) => set({ currentRoom: room }),
  
  setTourActive: (active) => set({ tourActive: active }),
  setTourProgress: (progress) => set({ tourProgress: progress }),
  setCurrentTourStop: (stop) => set({ currentTourStop: stop }),
  
  setFreeRoamActive: (active) => set({ freeRoamActive: active }),
  setSubmarineMovement: (movement) => set((state) => ({
    submarineMovement: { ...state.submarineMovement, ...movement }
  })),
  
  setShowAbout: (show) => set({ showAbout: show }),
  
  tickCleanupStats: () => {
    const state = get();
    if (!state.cleanupActive) return;
    
    // Small random increments to make it feel alive
    const healthIncrease = Math.random() * 0.3;
    const plasticIncrease = Math.random() * 2 + 0.5;
    const animalIncrease = Math.random() < 0.2 ? 1 : 0; // 20% chance to increment
    
    set({
      cleanupStats: {
        ...state.cleanupStats,
        oceanHealth: Math.min(100, state.cleanupStats.oceanHealth + healthIncrease),
        plasticRemoved: state.cleanupStats.plasticRemoved + plasticIncrease,
        animalsProtected: state.cleanupStats.animalsProtected + animalIncrease,
      }
    });
  },
}));
