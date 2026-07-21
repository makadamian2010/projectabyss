import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

interface Debris {
  id: number;
  type: string;
  pos: THREE.Vector3;
  risk: 'HIGH' | 'MED' | 'LOW';
  weight: number;
  collected: boolean;
}

export function CleanupMode() {
  const cleanupActive = useAbyssStore(s => s.cleanupActive);
  const updateCleanupStats = useAbyssStore(s => s.updateCleanupStats);
  const submarineRef = useAbyssStore(s => s.submarineRef);
  
  const [debrisList, setDebrisList] = useState<Debris[]>([]);
  const [pulseRadius, setPulseRadius] = useState(0);

  // Generate debris when activated
  useEffect(() => {
    if (cleanupActive && debrisList.length === 0) {
      const newDebris: Debris[] = [];
      const types = ['PLASTIC BOTTLE', 'GHOST NET', 'TIRE', 'MICROPLASTICS'];
      const risks: ('HIGH' | 'MED' | 'LOW')[] = ['HIGH', 'MED', 'LOW'];
      
      for (let i = 0; i < 20; i++) {
        newDebris.push({
          id: i,
          type: types[Math.floor(Math.random() * types.length)],
          pos: new THREE.Vector3(
            (Math.random() - 0.5) * 100,
            -20 + Math.random() * 20,
            (Math.random() - 0.5) * 100
          ),
          risk: risks[Math.floor(Math.random() * risks.length)],
          weight: Math.round(Math.random() * 50 + 1),
          collected: false
        });
      }
      setDebrisList(newDebris);
      setPulseRadius(0); // Trigger sonar pulse
      
      // Play sonar audio
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
        
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch (e) {
        // Audio might be blocked, ignore
      }
    } else if (!cleanupActive) {
      setDebrisList([]);
    }
  }, [cleanupActive]);

  // Sonar pulse animation
  useFrame((state, delta) => {
    if (cleanupActive && pulseRadius < 150) {
      setPulseRadius(r => r + delta * 50);
    }
  });

  const handleCollect = (id: number, weight: number) => {
    setDebrisList(prev => prev.map(d => d.id === id ? { ...d, collected: true } : d));
    updateCleanupStats({
      plasticRemoved: useAbyssStore.getState().cleanupStats.plasticRemoved + weight,
      oceanHealth: Math.min(100, useAbyssStore.getState().cleanupStats.oceanHealth + 0.5),
      animalsProtected: useAbyssStore.getState().cleanupStats.animalsProtected + Math.floor(Math.random() * 3),
      debrisCollected: useAbyssStore.getState().cleanupStats.debrisCollected + 1,
    });
  };

  if (!cleanupActive) return null;

  return (
    <group>
      {/* Sonar Pulse Ring */}
      {pulseRadius > 0 && pulseRadius < 150 && submarineRef?.current && (
        <mesh position={submarineRef.current.position} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[pulseRadius, pulseRadius + 1, 64]} />
          <meshBasicMaterial color="#00E5FF" transparent opacity={1 - pulseRadius / 150} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Debris Objects */}
      {debrisList.map(debris => {
        if (debris.collected) return null;
        
        return (
          <group key={debris.id} position={debris.pos}>
            <mesh onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={() => handleCollect(debris.id, debris.weight)}>
              <boxGeometry args={[0.8, 0.8, 0.8]} />
              <meshStandardMaterial color="#555555" roughness={0.9} />
              <meshBasicMaterial color="#FF9500" wireframe />
            </mesh>
            
            <Html position={[0, 1.5, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="bg-black/80 border border-[#FF9500] p-2 text-[#FF9500] font-mono text-[10px] whitespace-nowrap backdrop-blur-sm">
                <div className="font-bold border-b border-[#FF9500]/50 mb-1 pb-1">{debris.type}</div>
                <div>RISK: <span className={debris.risk === 'HIGH' ? 'text-[#FF3B30]' : ''}>{debris.risk}</span></div>
                <div>WT: {debris.weight}kg</div>
              </div>
            </Html>
            
            {/* Target line to submarine (laser) */}
            {submarineRef?.current && (
              <Line
                points={[submarineRef.current.position, debris.pos]}
                color="#FF9500"
                opacity={0.2}
                transparent
                lineWidth={1}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
