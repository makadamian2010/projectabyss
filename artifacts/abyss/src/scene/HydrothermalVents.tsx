import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

export function HydrothermalVents() {
  const particleGroupRefs = useRef<THREE.Group[]>([]);
  const quality = useAbyssStore(s => s.quality);
  
  const vents = useMemo(() => {
    return [
      { pos: [180, -48, 180] as [number, number, number], scale: 1.2 },
      { pos: [165, -47, 195] as [number, number, number], scale: 0.8 },
      { pos: [195, -49, 170] as [number, number, number], scale: 1.0 },
      { pos: [175, -48, 210] as [number, number, number], scale: 0.9 },
    ];
  }, []);
  
  // Particle systems for each vent
  const particleSystems = useMemo(() => {
    return vents.map(() => {
      const count = 150;
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      const velocities: number[] = [];
      
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 2;
        positions[i * 3 + 1] = Math.random() * -5;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
        velocities.push(Math.random() * 0.02 + 0.01);
      }
      
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      
      const material = new THREE.PointsMaterial({
        size: 0.3,
        color: '#ffaa44',
        transparent: true,
        opacity: 0.6,
        sizeAttenuation: true,
      });
      
      const points = new THREE.Points(geometry, material);
      
      return { points, velocities };
    });
  }, [vents]);
  
  useFrame((state) => {
    if (quality === 'low') return; // Skip updating particles on low quality
    
    particleSystems.forEach((system, ventIdx) => {
      const positions = system.points.geometry.attributes.position.array as Float32Array;
      const velocities = system.velocities;
      
      for (let i = 0; i < positions.length / 3; i++) {
        positions[i * 3 + 1] += velocities[i];
        
        // Reset particles that rise too high
        if (positions[i * 3 + 1] > 15) {
          positions[i * 3 + 1] = 0;
          positions[i * 3] = (Math.random() - 0.5) * 2;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
        }
      }
      
      system.points.geometry.attributes.position.needsUpdate = true;
    });
  });
  
  return (
    <group>
      {/* 1 shared point light for the entire vent area to save GPU instead of 4 */}
      {quality === 'high' && <pointLight position={[180, -35, 185]} color="#ff5500" intensity={2} distance={60} />}
      
      {vents.map((vent, i) => (
        <group key={`vent-${i}`} position={vent.pos} scale={vent.scale}>
          {/* Vent structure - rocky chimney */}
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[1.5, 2.5, 10, 8]} />
            <meshStandardMaterial
              color="#2a1a0a"
              roughness={0.95}
              emissive="#4a2a1a"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          {/* Glowing vent opening */}
          <mesh position={[0, 10, 0]}>
            <cylinderGeometry args={[0.8, 1.2, 1, 8]} />
            <meshStandardMaterial
              color="#ff6600"
              emissive="#ff4400"
              emissiveIntensity={1.5}
            />
          </mesh>
          
          {/* Rising particles (hot water/minerals) */}
          {quality !== 'low' && (
            <group
              ref={el => { if (el) particleGroupRefs.current[i] = el; }}
              position={[0, 10, 0]}
            >
              <primitive object={particleSystems[i].points} />
            </group>
          )}
          
          {/* Surrounding rocks */}
          {Array.from({ length: 6 }).map((_, j) => {
            const angle = (j / 6) * Math.PI * 2;
            const radius = 3 + Math.random();
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            
            return (
              <mesh
                key={`vent-rock-${j}`}
                position={[x, Math.random() * 2, z]}
                rotation={[Math.random() * 0.5, Math.random() * Math.PI * 2, Math.random() * 0.5]}
                scale={[1 + Math.random(), 0.8 + Math.random() * 0.5, 1 + Math.random()]}
              >
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color="#3a2a1a"
                  roughness={0.9}
                  emissive="#2a1a0a"
                  emissiveIntensity={0.2}
                />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}
