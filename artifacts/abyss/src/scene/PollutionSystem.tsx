import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { getRegionAt } from './regions';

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

function generatePollutionForRegion(regionId: string, center: [number, number], radius: number, count: number): PollutionItem[] {
  const types = POLLUTION_TYPES_BY_REGION[regionId] || POLLUTION_TYPES_BY_REGION['open-ocean'];
  const items: PollutionItem[] = [];
  
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * radius * 0.8;
    const typeData = types[Math.floor(Math.random() * types.length)];
    
    items.push({
      id: Math.random() * 1000000,
      type: typeData.type,
      displayName: typeData.displayName,
      pos: new THREE.Vector3(
        center[0] + Math.cos(angle) * dist,
        -30 + Math.random() * 25,
        center[1] + Math.sin(angle) * dist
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
  const addToast = useAbyssStore(s => s.addToast);
  
  const [allDebris, setAllDebris] = useState<PollutionItem[]>([]);
  const [collectingId, setCollectingId] = useState<number | null>(null);
  const [armTarget, setArmTarget] = useState<THREE.Vector3 | null>(null);
  const armProgress = useRef(0);

  // Generate pollution for all regions on cleanup activation
  useEffect(() => {
    if (cleanupActive && allDebris.length === 0) {
      const debris: PollutionItem[] = [];
      
      // Coral Reef
      debris.push(...generatePollutionForRegion('coral-reef', [0, 0], 80, 15));
      // Kelp Forest
      debris.push(...generatePollutionForRegion('kelp-forest', [-150, 180], 90, 18));
      // Deep Trench
      debris.push(...generatePollutionForRegion('deep-trench', [200, -150], 70, 8));
      // Ship Graveyard
      debris.push(...generatePollutionForRegion('ship-graveyard', [-180, -120], 85, 20));
      // Volcanic Area
      debris.push(...generatePollutionForRegion('volcanic-area', [180, 180], 75, 12));
      // Bioluminescent Zone
      debris.push(...generatePollutionForRegion('bioluminescent-zone', [0, -220], 80, 14));
      // Open Ocean (sparse)
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 150 + Math.random() * 180;
        debris.push(...generatePollutionForRegion('open-ocean', [Math.cos(angle) * dist, Math.sin(angle) * dist], 30, 2));
      }
      
      setAllDebris(debris);
      
      // Update store with total count
      updateCleanupStats({
        pollutionRemaining: debris.length,
      });
    } else if (!cleanupActive) {
      setAllDebris([]);
    }
  }, [cleanupActive, allDebris.length, updateCleanupStats]);

  // Filter debris to current region for display and interaction
  const visibleDebris = useMemo(() => {
    if (!submarineRef?.current || !currentRegion) return allDebris;
    
    const subPos = submarineRef.current.position;
    const region = getRegionAt(subPos.x, subPos.z);
    
    return allDebris.filter(d => {
      if (d.collected) return false;
      const itemRegion = getRegionAt(d.pos.x, d.pos.z);
      return itemRegion.id === region.id;
    });
  }, [allDebris, currentRegion, submarineRef]);

  // Arm animation
  useFrame((state, delta) => {
    if (collectingId !== null && armTarget) {
      armProgress.current = Math.min(1, armProgress.current + delta * 2);
      
      if (armProgress.current >= 1) {
        // Collection complete
        setAllDebris(prev => prev.map(d => d.id === collectingId ? { ...d, collected: true } : d));
        
        const item = allDebris.find(d => d.id === collectingId);
        if (item) {
          // Update stats
          const currentStats = useAbyssStore.getState().cleanupStats;
          updateCleanupStats({
            plasticRemoved: currentStats.plasticRemoved + item.weight,
            oceanHealth: Math.min(100, currentStats.oceanHealth + 0.8),
            animalsProtected: currentStats.animalsProtected + (Math.random() < 0.3 ? 1 : 0),
            debrisCollected: currentStats.debrisCollected + 1,
            pollutionRemaining: Math.max(0, (currentStats.pollutionRemaining || 0) - 1),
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
    
    const subPos = submarineRef?.current?.position;
    if (!subPos) return;
    
    const distance = subPos.distanceTo(pos);
    if (distance > 15) return; // Too far
    
    setCollectingId(id);
    setArmTarget(pos);
    armProgress.current = 0;
  };

  const playCollectionSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      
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
        const isNear = submarineRef?.current ? submarineRef.current.position.distanceTo(debris.pos) < 15 : false;
        const isTarget = debris.id === collectingId;
        
        return (
          <group key={debris.id} position={debris.pos} rotation={debris.rotation} scale={debris.scale}>
            <PollutionMesh 
              geometry={debris.geometry} 
              isTarget={isTarget}
              progress={isTarget ? armProgress.current : 0}
            />
            
            {isNear && !isTarget && (
              <Html position={[0, 1.5, 0]} center style={{ pointerEvents: 'none' }}>
                <div className="bg-black/80 border border-[#FF9500] p-2 text-[#FF9500] font-mono text-[10px] whitespace-nowrap backdrop-blur-sm">
                  <div className="font-bold border-b border-[#FF9500]/50 mb-1 pb-1">{debris.displayName}</div>
                  <div>RISK: <span className={debris.risk === 'HIGH' ? 'text-[#FF3B30]' : ''}>{debris.risk}</span></div>
                  <div>WT: {debris.weight.toFixed(1)}kg</div>
                  <div className="text-[#00E5FF] mt-1">PRESS E TO COLLECT</div>
                </div>
              </Html>
            )}
            
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                handleCollect(debris.id, debris.pos);
              }}
              onPointerOver={(e) => {
                if (isNear) {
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
      <KeyboardCollector onCollect={handleCollect} visibleDebris={visibleDebris} submarineRef={submarineRef} />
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

function KeyboardCollector({ onCollect, visibleDebris, submarineRef }: { onCollect: (id: number, pos: THREE.Vector3) => void; visibleDebris: PollutionItem[]; submarineRef: any }) {
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'e') {
        const subPos = submarineRef?.current?.position;
        if (!subPos) return;
        
        // Find nearest debris within range
        let nearest: PollutionItem | null = null;
        let nearestDist = 15;
        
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
  }, [onCollect, visibleDebris, submarineRef]);
  
  return null;
}
