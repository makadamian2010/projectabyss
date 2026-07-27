import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRegionAt } from './regions';
import { getTerrainHeight } from './terrain';

// Shared interaction radius for showing collect buttons and accepting collection
const COLLECT_RADIUS = 60;

interface PollutionItem {
  id: number;
  type: string;
  displayName: string;
  pos: THREE.Vector3;
  risk: 'HIGH' | 'MED' | 'LOW';
  weight: number;
  collected: boolean;
  scale: number;
  rotation: THREE.Euler;
  geometry: 'bottle' | 'net' | 'bag' | 'barrel' | 'tire' | 'crate' | 'container' | 'microplastic';
}

const POLLUTION_TYPES_BY_REGION: Record<string, Array<{ type: string; displayName: string; geometry: PollutionItem['geometry']; weight: [number, number]; risk: 'HIGH' | 'MED' | 'LOW' }>> = {
  'coral-reef': [
    { type: 'PLASTIC_BOTTLE', displayName: 'Plastic Bottle', geometry: 'bottle', weight: [0.5, 2], risk: 'MED' },
    { type: 'PLASTIC_BAG', displayName: 'Plastic Bag', geometry: 'bag', weight: [0.1, 0.5], risk: 'HIGH' },
    { type: 'MICROPLASTIC', displayName: 'Microplastic Cluster', geometry: 'microplastic', weight: [0.05, 0.2], risk: 'HIGH' },
    { type: 'GLASS_BOTTLE', displayName: 'Glass Bottle', geometry: 'bottle', weight: [1, 3], risk: 'LOW' },
  ],
  'kelp-forest': [
    { type: 'GHOST_NET', displayName: 'Ghost Net', geometry: 'net', weight: [15, 50], risk: 'HIGH' },
    { type: 'FISHING_LINE', displayName: 'Fishing Line', geometry: 'net', weight: [0.5, 2], risk: 'HIGH' },
    { type: 'PLASTIC_BAG', displayName: 'Plastic Bag', geometry: 'bag', weight: [0.1, 0.5], risk: 'HIGH' },
    { type: 'METAL_DEBRIS', displayName: 'Metal Debris', geometry: 'crate', weight: [5, 15], risk: 'MED' },
  ],
  'deep-trench': [
    { type: 'MICROPLASTIC', displayName: 'Microplastic Cluster', geometry: 'microplastic', weight: [0.05, 0.2], risk: 'HIGH' },
    { type: 'METAL_DEBRIS', displayName: 'Metal Debris', geometry: 'crate', weight: [5, 15], risk: 'MED' },
    { type: 'PLASTIC_BOTTLE', displayName: 'Plastic Bottle', geometry: 'bottle', weight: [0.5, 2], risk: 'MED' },
  ],
  'ship-graveyard': [
    { type: 'GHOST_NET', displayName: 'Ghost Net', geometry: 'net', weight: [15, 50], risk: 'HIGH' },
    { type: 'METAL_DEBRIS', displayName: 'Metal Debris', geometry: 'crate', weight: [5, 15], risk: 'MED' },
    { type: 'OIL_BARREL', displayName: 'Oil Barrel', geometry: 'barrel', weight: [20, 40], risk: 'HIGH' },
    { type: 'BROKEN_CRATE', displayName: 'Broken Crate', geometry: 'crate', weight: [10, 25], risk: 'LOW' },
    { type: 'RUBBER_TIRE', displayName: 'Rubber Tire', geometry: 'tire', weight: [8, 15], risk: 'MED' },
  ],
  'volcanic-area': [
    { type: 'OIL_BARREL', displayName: 'Oil Barrel', geometry: 'barrel', weight: [20, 40], risk: 'HIGH' },
    { type: 'METAL_DEBRIS', displayName: 'Metal Debris', geometry: 'crate', weight: [5, 15], risk: 'MED' },
    { type: 'RUBBER_TIRE', displayName: 'Rubber Tire', geometry: 'tire', weight: [8, 15], risk: 'MED' },
  ],
  'bioluminescent-zone': [
    { type: 'MICROPLASTIC', displayName: 'Microplastic Cluster', geometry: 'microplastic', weight: [0.05, 0.2], risk: 'HIGH' },
    { type: 'PLASTIC_BAG', displayName: 'Plastic Bag', geometry: 'bag', weight: [0.1, 0.5], risk: 'HIGH' },
    { type: 'PLASTIC_BOTTLE', displayName: 'Plastic Bottle', geometry: 'bottle', weight: [0.5, 2], risk: 'MED' },
  ],
  'open-ocean': [
    { type: 'SHIPPING_CONTAINER', displayName: 'Lost Shipping Container', geometry: 'container', weight: [1000, 3000], risk: 'MED' },
    { type: 'GHOST_NET', displayName: 'Ghost Net', geometry: 'net', weight: [15, 50], risk: 'HIGH' },
    { type: 'PLASTIC_BOTTLE', displayName: 'Plastic Bottle', geometry: 'bottle', weight: [0.5, 2], risk: 'MED' },
    { type: 'PLASTIC_BAG', displayName: 'Plastic Bag', geometry: 'bag', weight: [0.1, 0.5], risk: 'HIGH' },
  ],
};

function generateAllPollution(count: number): PollutionItem[] {
  const items: PollutionItem[] = [];
  const WORLD_RADIUS = 380;
  
  // Landmarks for light clustering
  const landmarks = [
    { pos: [-180, -120], radius: 40 }, // Shipwreck
    { pos: [200, -150], radius: 40 },  // Crashed plane
  ];
  
  for (let i = 0; i < count; i++) {
    let x = 0;
    let z = 0;
    
    if (i < 20) {
      // Cluster near landmarks (10 each)
      const landmark = landmarks[i % 2];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * landmark.radius;
      x = landmark.pos[0] + Math.cos(angle) * dist;
      z = landmark.pos[1] + Math.sin(angle) * dist;
    } else {
      // Uniformly distribute across the map to avoid central clumping
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * WORLD_RADIUS * 0.95; // 0.95 to keep slightly away from edge
      x = Math.cos(angle) * dist;
      z = Math.sin(angle) * dist;
    }
    
    const region = getRegionAt(x, z);
    const types = POLLUTION_TYPES_BY_REGION[region.id] || POLLUTION_TYPES_BY_REGION['open-ocean'];
    const typeData = types[Math.floor(Math.random() * types.length)];
    
    items.push({
      id: Math.random() * 1000000,
      type: typeData.type,
      displayName: typeData.displayName,
      pos: new THREE.Vector3(
        x,
        // Rest trash on the ocean floor (slight bob offset), never buried or floating
        getTerrainHeight(x, z) + 0.6 + Math.random() * 1.5,
        z
      ),
      risk: typeData.risk,
      weight: typeData.weight[0] + Math.random() * (typeData.weight[1] - typeData.weight[0]),
      collected: false,
      scale: typeData.geometry === 'container' ? 3 : typeData.geometry === 'microplastic' ? 0.3 : 1,
      rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
      geometry: typeData.geometry,
    });
  }
  
  return items;
}

// Preallocated temp vectors and objects (module-level)
const tempVec1 = new THREE.Vector3();
const tempVec2 = new THREE.Vector3();

export function PollutionSystem() {
  const cleanupActive = useAbyssStore(s => s.cleanupActive);
  const updateCleanupStats = useAbyssStore(s => s.updateCleanupStats);
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const currentRegion = useAbyssStore(s => s.currentRegion);
  const freeCamActive = useAbyssStore(s => s.freeCamActive);
  const addToast = useAbyssStore(s => s.addToast);
  
  const [allDebris, setAllDebris] = useState<PollutionItem[]>([]);
  const [collectingId, setCollectingId] = useState<number | null>(null);
  const [armTarget, setArmTarget] = useState<THREE.Vector3 | null>(null);
  const [nearbyIds, setNearbyIds] = useState<Set<number>>(new Set());
  const armProgress = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const frameCounter = useRef(0);

  // Generate pollution for all regions on cleanup activation
  useEffect(() => {
    if (cleanupActive && allDebris.length === 0) {
      const debris = generateAllPollution(120);
      setAllDebris(debris);
      
      // Update store with total count
      updateCleanupStats({
        pollutionRemaining: debris.length,
        debrisCollected: 0, // Reset to 0 when starting fresh
        oceanHealth: 72,
      });
    } else if (!cleanupActive) {
      setAllDebris([]);
    }
  }, [cleanupActive, allDebris.length, updateCleanupStats]);

  // Calculate nearby items periodically outside of useFrame to obey zero-allocation rule
  useEffect(() => {
    if (!cleanupActive) return;
    
    const interval = setInterval(() => {
      if (!submarineRef?.current) return;
      const subPos = submarineRef.current.position;
      
      const distances = allDebris
        .filter(d => !d.collected)
        .map(d => ({ id: d.id, dist: subPos.distanceTo(d.pos) }))
        .filter(d => d.dist < COLLECT_RADIUS)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 15);
        
      const newNearbySet = new Set(distances.map(d => d.id));
      setNearbyIds(prev => {
        let changed = newNearbySet.size !== prev.size;
        if (!changed) {
          for (const id of newNearbySet) {
            if (!prev.has(id)) {
              changed = true;
              break;
            }
          }
        }
        return changed ? newNearbySet : prev;
      });
    }, 500); // 2Hz is plenty fast for UI buttons
    
    return () => clearInterval(interval);
  }, [allDebris, cleanupActive, submarineRef]);

  // Filter debris to nearby for display and interaction
  const visibleDebris = useMemo(() => {
    if (!submarineRef?.current) return allDebris.filter(d => !d.collected);
    
    // We update this via state theoretically, but useMemo on submarineRef won't trigger re-renders
    // as submarineRef is stable. To make debris pop in based on distance, we can just 
    // rely on nearbyIds for the HTML buttons, and render all uncollected debris in 3D. 
    // Three.js frustum culling handles the rest.
    return allDebris.filter(d => !d.collected);
  }, [allDebris, submarineRef]);

  // Arm animation
  useFrame((state, delta) => {
    if (collectingId !== null && armTarget) {
      armProgress.current = Math.min(1, armProgress.current + delta * 2);
      
      if (armProgress.current >= 1) {
        // Collection complete
        setAllDebris(prev => prev.map(d => (d.id === collectingId && !d.collected) ? { ...d, collected: true } : d));
        
        const item = allDebris.find(d => d.id === collectingId);
        if (item) {
          // Update stats
          const currentStats = useAbyssStore.getState().cleanupStats;
          const newCollected = currentStats.debrisCollected + 1;
          const newRemaining = Math.max(0, (currentStats.pollutionRemaining || 0) - 1);
          const total = newCollected + newRemaining;
          const base = 72;
          const newHealth = total > 0 ? base + (newCollected / total) * (100 - base) : 100;

          updateCleanupStats({
            plasticRemoved: currentStats.plasticRemoved + item.weight,
            oceanHealth: Math.min(100, newHealth),
            animalsProtected: currentStats.animalsProtected + (Math.random() < 0.3 ? 1 : 0),
            debrisCollected: newCollected,
            pollutionRemaining: newRemaining,
          });
          
          // Toast notification
          addToast(`${item.displayName} Collected`);
          
          // Collection sound
          playCollectionSound();
        }
        
        // Reset arm
        setCollectingId(null);
        setArmTarget(null);
        armProgress.current = 0;
      }
    }
  });

  const handleCollect = (id: number, pos: THREE.Vector3) => {
    if (collectingId !== null) return; // Already collecting
    
    // Defensive double-collect guard
    const target = allDebris.find(d => d.id === id);
    if (!target || target.collected) return;
    
    const subPos = submarineRef?.current?.position;
    if (!subPos) return;
    
    const distance = subPos.distanceTo(pos);
    if (distance > COLLECT_RADIUS) return; // Too far
    
    setCollectingId(id);
    setArmTarget(pos);
    armProgress.current = 0;
  };

  const playCollectionSound = () => {
    try {
      // Reuse a single AudioContext — browsers cap concurrent contexts
      const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContextCtor();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      // Pleasant collection blip
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1);
      
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(660, ctx.currentTime);
      osc2.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.1);
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.15);
      osc2.stop(ctx.currentTime + 0.15);
    } catch (e) {
      // Ignore
    }
  };

  if (!cleanupActive) return null;

  return (
    <group>
      {/* Robotic Arm Extension Animation */}
      {collectingId !== null && armTarget && submarineRef?.current && (
        <group>
          <RoboticArm 
            start={submarineRef.current.position} 
            end={armTarget} 
            progress={armProgress.current} 
          />
          {/* Particle burst at target */}
          {armProgress.current > 0.8 && (
            <mesh position={armTarget}>
              <sphereGeometry args={[0.5 + (1 - armProgress.current) * 2, 8, 8]} />
              <meshBasicMaterial color="#00E5FF" transparent opacity={(1 - armProgress.current) * 0.5} />
            </mesh>
          )}
        </group>
      )}

      {/* Debris Objects */}
      {visibleDebris.map(debris => {
        const isNear = nearbyIds.has(debris.id);
        const isTarget = debris.id === collectingId;
        
        return (
          <group key={debris.id} position={debris.pos} rotation={debris.rotation} scale={debris.scale}>
            <PollutionMesh 
              geometry={debris.geometry} 
              isTarget={isTarget}
              progress={isTarget ? armProgress.current : 0}
            />
            
            {isNear && !isTarget && (
              <Html position={[0, 1.5, 0]} center zIndexRange={[100, 0]}>
                <div className="bg-black/80 border border-[#FF9500] p-2 text-[#FF9500] font-mono text-[10px] whitespace-nowrap backdrop-blur-sm pointer-events-auto shadow-lg flex flex-col items-center">
                  <div className="font-bold border-b border-[#FF9500]/50 mb-1 pb-1 w-full text-center">{debris.displayName}</div>
                  <div className="w-full text-left">RISK: <span className={debris.risk === 'HIGH' ? 'text-[#FF3B30]' : ''}>{debris.risk}</span></div>
                  <div className="w-full text-left">WT: {debris.weight.toFixed(1)}kg</div>
                  {!freeCamActive ? (
                    <button 
                      className="mt-2 bg-[#00E5FF]/20 border border-[#00E5FF] text-[#00E5FF] px-3 py-1 hover:bg-[#00E5FF]/40 transition-colors w-full cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCollect(debris.id, debris.pos);
                      }}
                    >
                      COLLECT
                    </button>
                  ) : (
                    <div className="mt-2 text-[8px] text-[#00E5FF] text-center border border-[#00E5FF]/30 bg-[#00E5FF]/10 py-1 px-1">
                      RETURN TO SUB TO COLLECT
                    </div>
                  )}
                </div>
              </Html>
            )}
            
            <mesh
              onClick={(e) => {
                if (freeCamActive) return;
                e.stopPropagation();
                handleCollect(debris.id, debris.pos);
              }}
              onPointerOver={(e) => {
                if (isNear && !freeCamActive) {
                  e.stopPropagation();
                  document.body.style.cursor = "pointer";
                }
              }}
              onPointerOut={() => {
                document.body.style.cursor = "";
              }}
            >
              <boxGeometry args={[1.5, 1.5, 1.5]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>
          </group>
        );
      })}
      
      {/* E key listener */}
      <KeyboardCollector onCollect={handleCollect} visibleDebris={visibleDebris} submarineRef={submarineRef} freeCamActive={freeCamActive} />
    </group>
  );
}

function PollutionMesh({ geometry, isTarget, progress }: { geometry: PollutionItem['geometry']; isTarget: boolean; progress: number }) {
  const scale = isTarget ? 1 - progress * 0.5 : 1;
  
  switch (geometry) {
    case 'bottle':
      return (
        <group scale={scale}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.6, 8]} />
            <meshStandardMaterial color="#88ccff" transparent opacity={0.6} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.1, 8]} />
            <meshStandardMaterial color="#88ccff" transparent opacity={0.6} />
          </mesh>
        </group>
      );
    
    case 'net':
      return (
        <mesh scale={scale}>
          <torusGeometry args={[0.8, 0.05, 8, 16]} />
          <meshStandardMaterial color="#556655" wireframe />
        </mesh>
      );
    
    case 'bag':
      return (
        <mesh scale={scale}>
          <boxGeometry args={[0.6, 0.01, 0.6]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.3} side={THREE.DoubleSide} />
        </mesh>
      );
    
    case 'barrel':
      return (
        <mesh scale={scale}>
          <cylinderGeometry args={[0.4, 0.4, 0.8, 16]} />
          <meshStandardMaterial color="#ff4400" roughness={0.8} />
        </mesh>
      );
    
    case 'tire':
      return (
        <mesh scale={scale} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.2, 12, 24]} />
          <meshStandardMaterial color="#222222" roughness={0.9} />
        </mesh>
      );
    
    case 'crate':
      return (
        <mesh scale={scale}>
          <boxGeometry args={[0.7, 0.7, 0.7]} />
          <meshStandardMaterial color="#664422" roughness={0.9} />
        </mesh>
      );
    
    case 'container':
      return (
        <mesh scale={scale}>
          <boxGeometry args={[2, 1.2, 1]} />
          <meshStandardMaterial color="#cc4444" metalness={0.3} roughness={0.7} />
        </mesh>
      );
    
    case 'microplastic':
      return (
        <group scale={scale}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={i} position={[(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3]}>
              <sphereGeometry args={[0.05, 4, 4]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.7} />
            </mesh>
          ))}
        </group>
      );
    
    default:
      return (
        <mesh scale={scale}>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color="#555555" roughness={0.9} />
        </mesh>
      );
  }
}

function RoboticArm({ start, end, progress }: { start: THREE.Vector3; end: THREE.Vector3; progress: number }) {
  // Preallocate vectors for lerp and direction (component-level refs)
  const currentPosRef = useRef(new THREE.Vector3());
  const directionRef = useRef(new THREE.Vector3());
  const upVectorRef = useRef(new THREE.Vector3(0, 1, 0));
  const quaternionRef = useRef(new THREE.Quaternion());
  
  const meshRef = useRef<THREE.Mesh>(null);
  const clawRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  
  useFrame(() => {
    // Update current position via lerp
    currentPosRef.current.lerpVectors(start, end, progress);
    
    // Update direction
    directionRef.current.subVectors(end, start);
    const length = directionRef.current.length();
    directionRef.current.normalize();
    
    // Update quaternion
    quaternionRef.current.setFromUnitVectors(upVectorRef.current, directionRef.current);
    
    // Apply to meshes
    if (meshRef.current) {
      meshRef.current.position.copy(currentPosRef.current);
      meshRef.current.quaternion.copy(quaternionRef.current);
      meshRef.current.scale.set(1, length * progress, 1);
    }
    
    if (clawRef.current) {
      clawRef.current.position.copy(currentPosRef.current);
    }
    
    if (lightRef.current) {
      lightRef.current.position.copy(currentPosRef.current);
    }
  });
  
  return (
    <group>
      {/* Arm beam */}
      <mesh ref={meshRef}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={0.5} />
      </mesh>
      {/* Claw at end */}
      <mesh ref={clawRef}>
        <sphereGeometry args={[0.15, 8, 8]} />
        <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={1} />
      </mesh>
      <pointLight ref={lightRef} color="#00E5FF" intensity={2} distance={5} />
    </group>
  );
}

function KeyboardCollector({ onCollect, visibleDebris, submarineRef, freeCamActive }: { onCollect: (id: number, pos: THREE.Vector3) => void; visibleDebris: PollutionItem[]; submarineRef: any; freeCamActive: boolean }) {
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (freeCamActive) return;
      if (e.key.toLowerCase() === 'e') {
        const subPos = submarineRef?.current?.position;
        if (!subPos) return;
        
        // Find nearest debris within range
        let nearest: PollutionItem | null = null;
        let nearestDist = 65;
        
        for (let i = 0; i < visibleDebris.length; i++) {
          const debris = visibleDebris[i];
          const dist = subPos.distanceTo(debris.pos);
          if (dist < nearestDist) {
            nearest = debris;
            nearestDist = dist;
          }
        }
        
        if (nearest) {
          onCollect(nearest.id, nearest.pos);
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [onCollect, visibleDebris, submarineRef, freeCamActive]);
  
  return null;
}
