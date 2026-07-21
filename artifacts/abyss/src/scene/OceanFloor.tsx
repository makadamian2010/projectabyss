import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export function OceanFloor() {
  const planeSize = 800; // Match world boundaries (radius 380 * 2 + buffer)
  const segments = 128;

  // Generate noisy terrain
  const positions = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(planeSize, planeSize, segments, segments);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // Since plane is XY initially
      
      // Calculate noise height
      let z = Math.sin(x * 0.05) * Math.cos(y * 0.05) * 5;
      z += Math.sin(x * 0.01) * Math.cos(y * 0.02) * 15;
      
      // Create a trench
      if (Math.abs(x) < 50) {
        z -= (50 - Math.abs(x)) * 0.5;
      }
      
      // Volcanic vent mound
      const distToVent = Math.sqrt(Math.pow(x - 80, 2) + Math.pow(y - 80, 2));
      if (distToVent < 40) {
        z += (40 - distToVent) * 0.8;
      }

      pos.setZ(i, z - 30); // Move entire floor down
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  // Instanced Corals
  const coralCount = 60;
  const coralMatrices = useMemo(() => {
    const matrices = new Float32Array(coralCount * 16);
    const colors = new Float32Array(coralCount * 3);
    const dummy = new THREE.Object3D();
    const colorChoices = [new THREE.Color('#FF6B6B'), new THREE.Color('#FF8C42'), new THREE.Color('#FF69B4'), new THREE.Color('#9B59B6')];
    
    for (let i = 0; i < coralCount; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * 100,
        -25 + Math.random() * 5,
        (Math.random() - 0.5) * 100
      );
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.5,
        Math.random() * Math.PI,
        (Math.random() - 0.5) * 0.5
      );
      dummy.scale.set(1 + Math.random(), 2 + Math.random() * 3, 1 + Math.random());
      dummy.updateMatrix();
      dummy.matrix.toArray(matrices, i * 16);
      
      colorChoices[i % colorChoices.length].toArray(colors, i * 3);
    }
    return { matrices, colors };
  }, []);

  const instancedCoralRef = useRef<THREE.InstancedMesh>(null);
  if (instancedCoralRef.current) {
    const instancedMesh = instancedCoralRef.current;
    instancedMesh.instanceMatrix.array.set(coralMatrices.matrices);
    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) {
      instancedMesh.instanceColor.array.set(coralMatrices.colors);
      instancedMesh.instanceColor.needsUpdate = true;
    }
  }

  // Sea Grass
  const grassCount = 200;
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const grassData = useMemo(() => {
    const data = [];
    for (let i = 0; i < grassCount; i++) {
      const x = (Math.random() - 0.5) * 120;
      const z = (Math.random() - 0.5) * 120;
      data.push({ x, z, phase: Math.random() * Math.PI * 2 });
    }
    return data;
  }, []);

  useFrame((state) => {
    if (!grassRef.current) return;
    const dummy = new THREE.Object3D();
    const time = state.clock.getElapsedTime();
    grassData.forEach((d, i) => {
      dummy.position.set(d.x, -28, d.z);
      // Sway animation
      dummy.rotation.set(
        Math.sin(time + d.phase) * 0.2,
        0,
        Math.cos(time * 0.8 + d.phase) * 0.2
      );
      dummy.scale.set(0.3, 4 + Math.sin(d.phase)*2, 0.3);
      dummy.updateMatrix();
      grassRef.current!.setMatrixAt(i, dummy.matrix);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Terrain */}
      <mesh geometry={positions} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#c2b280" roughness={1} metalness={0} />
      </mesh>

      {/* Corals */}
      <instancedMesh ref={instancedCoralRef} args={[new THREE.ConeGeometry(0.5, 2, 8), undefined, coralCount]}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>

      {/* Sea Grass */}
      <instancedMesh ref={grassRef} args={[new THREE.BoxGeometry(1, 1, 0.1), undefined, grassCount]}>
        <meshStandardMaterial color="#2E8B57" side={THREE.DoubleSide} roughness={0.9} />
      </instancedMesh>

      {/* Volcanic Vent */}
      <group position={[80, -20, 80]}>
        <mesh>
          <coneGeometry args={[15, 20, 16]} />
          <meshStandardMaterial color="#222222" roughness={0.9} />
        </mesh>
        <pointLight position={[0, 15, 0]} color="#ff4400" intensity={3} distance={50} />
      </group>

      {/* Bioluminescent Zone */}
      <group position={[-80, -25, -50]}>
        {Array.from({ length: 10 }).map((_, i) => (
          <group key={`bio-${i}`} position={[(Math.random() - 0.5) * 30, Math.random() * 5, (Math.random() - 0.5) * 30]}>
            <mesh>
              <sphereGeometry args={[1 + Math.random(), 16, 16]} />
              <meshStandardMaterial color="#00FFFF" emissive="#00FFFF" emissiveIntensity={1.5} transparent opacity={0.8} />
            </mesh>
            <pointLight color="#00FFFF" intensity={0.5} distance={20} />
          </group>
        ))}
      </group>

      {/* Shipwreck */}
      <group position={[40, -26, -60]} rotation={[0, 0.4, 0.1]}>
        <mesh position={[0, 2, 0]}>
          <boxGeometry args={[10, 4, 30]} />
          <meshStandardMaterial color="#3d2817" roughness={1} />
        </mesh>
        <mesh position={[0, 8, -5]} rotation={[0.2, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 15, 8]} />
          <meshStandardMaterial color="#2c1d11" />
        </mesh>
      </group>

      {/* Crystal Formations */}
      <group position={[-50, -25, 60]}>
        {Array.from({ length: 15 }).map((_, i) => (
          <mesh key={`crystal-${i}`} position={[(Math.random() - 0.5) * 20, Math.random() * 3, (Math.random() - 0.5) * 20]} rotation={[Math.random(), Math.random(), Math.random()]}>
            <octahedronGeometry args={[1 + Math.random() * 2, 0]} />
            <meshPhysicalMaterial color="#88ccff" emissive="#2266aa" emissiveIntensity={0.5} transmission={0.9} roughness={0.1} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
