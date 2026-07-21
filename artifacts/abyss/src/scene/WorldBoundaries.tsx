import { useMemo } from 'react';
import * as THREE from 'three';

const WORLD_RADIUS = 380;
const CLIFF_HEIGHT = 80;
const CLIFF_SEGMENTS = 48;

export function WorldBoundaries() {
  // Circular cliff wall
  const cliffGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [];
    const indices: number[] = [];
    
    for (let i = 0; i <= CLIFF_SEGMENTS; i++) {
      const angle = (i / CLIFF_SEGMENTS) * Math.PI * 2;
      const x = Math.cos(angle) * WORLD_RADIUS;
      const z = Math.sin(angle) * WORLD_RADIUS;
      
      // Vary the radius slightly for natural look
      const radiusVariation = 1 + Math.sin(i * 0.7) * 0.05 + Math.cos(i * 1.3) * 0.03;
      const xVar = x * radiusVariation;
      const zVar = z * radiusVariation;
      
      // Bottom vertex
      vertices.push(xVar, -50, zVar);
      // Top vertex
      vertices.push(xVar, CLIFF_HEIGHT - 50, zVar);
    }
    
    // Build indices for cliff face
    for (let i = 0; i < CLIFF_SEGMENTS; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    
    return geometry;
  }, []);
  
  // Rock formations around the boundary
  const rockFormations = useMemo(() => {
    const formations: Array<{ pos: [number, number, number]; scale: [number, number, number]; rotation: number }> = [];
    const rockCount = 36;
    
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2 + Math.random() * 0.3;
      const radius = WORLD_RADIUS - 20 - Math.random() * 30;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      
      formations.push({
        pos: [x, -50 + Math.random() * 15, z],
        scale: [
          8 + Math.random() * 12,
          15 + Math.random() * 25,
          8 + Math.random() * 12
        ],
        rotation: Math.random() * Math.PI * 2,
      });
    }
    
    return formations;
  }, []);
  
  // Deep trenches near boundaries
  const trenchPositions = useMemo(() => {
    return [
      { angle: 0, depth: 35 },
      { angle: Math.PI * 0.4, depth: 40 },
      { angle: Math.PI * 0.9, depth: 38 },
      { angle: Math.PI * 1.3, depth: 42 },
      { angle: Math.PI * 1.75, depth: 36 },
    ];
  }, []);
  
  return (
    <group>
      {/* Main cliff wall */}
      <mesh geometry={cliffGeometry} position={[0, 0, 0]}>
        <meshStandardMaterial 
          color="#1a1a2a" 
          roughness={0.95} 
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {/* Rock formations */}
      {rockFormations.map((rock, i) => (
        <mesh 
          key={`boundary-rock-${i}`} 
          position={rock.pos}
          rotation={[
            (Math.random() - 0.5) * 0.3,
            rock.rotation,
            (Math.random() - 0.5) * 0.3
          ]}
          scale={rock.scale}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial 
            color="#2a2a3a" 
            roughness={0.9} 
            metalness={0.05}
          />
        </mesh>
      ))}
      
      {/* Trenches - dark areas near boundaries */}
      {trenchPositions.map((trench, i) => {
        const x = Math.cos(trench.angle) * (WORLD_RADIUS - 60);
        const z = Math.sin(trench.angle) * (WORLD_RADIUS - 60);
        
        return (
          <mesh 
            key={`trench-${i}`}
            position={[x, -50 - trench.depth, z]}
            rotation={[-Math.PI / 2, trench.angle, 0]}
          >
            <circleGeometry args={[50, 32]} />
            <meshStandardMaterial 
              color="#050510" 
              roughness={0.95}
              emissive="#000000"
            />
          </mesh>
        );
      })}
      
      {/* Fog plane at boundary to obscure far distance */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[WORLD_RADIUS + 50, WORLD_RADIUS + 200, 64]} />
        <meshBasicMaterial 
          color="#020b18" 
          transparent 
          opacity={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
