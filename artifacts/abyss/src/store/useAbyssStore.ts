import { create } from 'zustand';
import * as THREE from 'three';

interface Toast {
  id: number;
  message: string;
  timestamp: number;
}

interface AbyssState {
  visionMode: 'normal' | 'sonar' | 'nightvision' | 'ai';
  cleanupActive: boolean;
  cleanupStats: {
    oceanHealth: number;
    plasticRemoved: number;
    animalsProtected: number;
    coralRestored: number;
    debrisCollected: number;
    pollutionRemaining?: number;
  };
  selectedAnimal: any | null;
  cameraPreset: string;
  submarineRef: any;
  currentRoom: string | null;
  activeTerminal: string | null;
  
  // Scroll-driven tour state
  tourActive: boolean;
  tourProgress: number; // 0-1
  currentTourStop: number;
  
  // Free-roam state
  freeRoamActive: boolean;
  freeCamActive: boolean;
  submarineMovement: {
    forward: number; // -1 to 1
    turn: number; // -1 to 1
    depth: number; // -1 to 1
  };
  
  // Region tracking
  currentRegion: string | null;
  
  // About page
  showAbout: boolean;
  
  // Toast notifications
  toasts: Toast[];
  addToast: (message: string) => void;
  removeToast: (id: number) => void;
  
  setVisionMode: (mode: AbyssState['visionMode']) => void;
  setCleanupActive: (v: boolean) => void;
  updateCleanupStats: (stats: Partial<AbyssState['cleanupStats']>) => void;
  setSelectedAnimal: (animal: any | null) => void;
  setCameraPreset: (preset: string) => void;
  setSubmarineRef: (ref: any) => void;
  setCurrentRoom: (room: string | null) => void;
  setActiveTerminal: (terminal: string | null) => void;
  
  setTourActive: (active: boolean) => void;
  setTourProgress: (progress: number) => void;
  setCurrentTourStop: (stop: number) => void;
  
  setFreeRoamActive: (active: boolean) => void;
  setFreeCamActive: (active: boolean) => void;
  setSubmarineMovement: (movement: Partial<AbyssState['submarineMovement']>) => void;
  
  setCurrentRegion: (region: string | null) => void;
  
  setShowAbout: (show: boolean) => void;
  
  // Performance
  quality: 'low' | 'medium' | 'high';
  setQuality: (quality: 'low' | 'medium' | 'high') => void;
  
  // Auto-update cleanup stats while active
  tickCleanupStats: () => void;
}

export const useAbyssStore = create<AbyssState>((set, get) => ({
  visionMode: 'normal',
  cleanupActive: false,
  cleanupStats: { oceanHealth: 72, plasticRemoved: 0, animalsProtected: 0, coralRestored: 0, debrisCollected: 0, pollutionRemaining: 0 },
  selectedAnimal: null,
  cameraPreset: 'Wide',
  submarineRef: null,
  currentRoom: null,
  activeTerminal: null,
  
  tourActive: false, // Will be activated after splash
  tourProgress: 0,
  currentTourStop: 0,
  
  freeRoamActive: false,
  freeCamActive: false,
  submarineMovement: {
    forward: 0,
    turn: 0,
    depth: 0,
  },
  
  currentRegion: null,
  
  showAbout: false,
  quality: 'high',
  
  toasts: [],
  
  addToast: (message: string) => {
    const id = Date.now();
    set((state) => ({
      toasts: [...state.toasts, { id, message, timestamp: id }]
    }));
    setTimeout(() => {
      get().removeToast(id);
    }, 3000);
  },
  
  removeToast: (id: number) => {
    set((state) => ({
      toasts: state.toasts.filter(t => t.id !== id)
    }));
  },
  
  setVisionMode: (mode) => set({ visionMode: mode }),
  setCleanupActive: (v) => set({ cleanupActive: v }),
  updateCleanupStats: (stats) => set((state) => ({ 
    cleanupStats: { ...state.cleanupStats, ...stats } 
  })),
  setSelectedAnimal: (animal) => set({ selectedAnimal: animal }),
  setCameraPreset: (preset) => set({ cameraPreset: preset }),
  setSubmarineRef: (ref) => set({ submarineRef: ref }),
  setCurrentRoom: (room) => set({ currentRoom: room, activeTerminal: null }),
  setActiveTerminal: (terminal) => set({ activeTerminal: terminal }),
  
  setTourActive: (active) => set({ tourActive: active }),
  setTourProgress: (progress) => set({ tourProgress: progress }),
  setCurrentTourStop: (stop) => set({ currentTourStop: stop }),
  
  setFreeRoamActive: (active) => set({ freeRoamActive: active }),
  setFreeCamActive: (active: boolean) => {
    set({ freeCamActive: active });
  },
  setSubmarineMovement: (movement) => set((state) => ({
    submarineMovement: { ...state.submarineMovement, ...movement }
  })),
  
  setCurrentRegion: (region) => set({ currentRegion: region }),
  
  setShowAbout: (show) => set({ showAbout: show }),
  setQuality: (quality) => set({ quality }),
  
  tickCleanupStats: () => {
    const state = get();
    if (!state.cleanupActive) return;
    
    // Small ambient increments to make the panel feel alive.
    // Plastic/debris/health from collections are owned by the PollutionSystem,
    // so the tick only drifts secondary stats to avoid double counting.
    const animalIncrease = Math.random() < 0.2 ? 1 : 0; // 20% chance to increment
    
    set({
      cleanupStats: {
        ...state.cleanupStats,
        animalsProtected: state.cleanupStats.animalsProtected + animalIncrease,
      }
    });
  },
}));
