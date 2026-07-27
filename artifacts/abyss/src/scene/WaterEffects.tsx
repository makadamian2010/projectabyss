import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';
import { useQuality } from '../hooks/useQuality';

const dummyBubble = new THREE.Object3D();

export function WaterEffects() {
  const { scene } = useThree();
  // Runtime FPS-adaptive tier (set by PerformanceMonitor)
  const quality = useAbyssStore(s => s.quality);
  // Static device capability profile (touch / low-power detection)
  const device = useQuality();

  // Set fog (denser on mobile = shorter effective draw distance)
  useEffect(() => {
    scene.fog = new THREE.FogExp2('#020b18', device.fogDensity);
    return () => { scene.fog = null; };
  }, [scene, device.fogDensity]);

  // Particles
  const maxParticles = 3000;
  const particlesRef = useRef<THREE.Points>(null);
  const particlesData = useMemo(() => {
    const positions = new Float32Array(maxParticles * 3);
    const speeds = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 200;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
      speeds[i] = 0.1 + Math.random() * 0.5;
    }
    return { positions, speeds };
  }, []);

  const particleBudget = Math.min(
    device.particleCount,
    quality === 'low' ? 500 : quality === 'medium' ? 1500 : 3000
  );

  useEffect(() => {
    if (particlesRef.current) {
      particlesRef.current.geometry.setDrawRange(0, particleBudget);
    }
  }, [particleBudget]);

  useFrame((state, delta) => {
    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleBudget; i++) {
        positions[i * 3 + 1] += particlesData.speeds[i] * delta * 5;
        // Drift
        positions[i * 3] += Math.sin(state.clock.getElapsedTime() * 0.5 + i) * delta * 0.5;
        
        if (positions[i * 3 + 1] > 50) {
          positions[i * 3 + 1] = -50;
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  // Bubbles
  const bubbleCount = 50;
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const bubblesData = useMemo(() => {
    return Array.from({ length: bubbleCount }).map(() => ({
      x: 80 + (Math.random() - 0.5) * 10,
      y: -10 + Math.random() * 20,
      z: 80 + (Math.random() - 0.5) * 10,
      speed: 2 + Math.random() * 3,
      scale: 0.1 + Math.random() * 0.3
    }));
  }, []);

  useFrame((state, delta) => {
    if (!bubblesRef.current) return;
    
    const activeBubbles = Math.min(
      device.bubbleCount,
      quality === 'low' ? 15 : quality === 'medium' ? 30 : bubbleCount
    );
    
    bubblesData.forEach((b, i) => {
      if (i >= activeBubbles) {
        dummyBubble.scale.set(0, 0, 0);
      } else {
        b.y += b.speed * delta;
        if (b.y > 50) b.y = -20;
        
        dummyBubble.position.set(
          b.x + Math.sin(state.clock.getElapsedTime() * 2 + i) * 0.5,
          b.y,
          b.z + Math.cos(state.clock.getElapsedTime() * 2 + i) * 0.5
        );
        dummyBubble.scale.set(b.scale, b.scale, b.scale);
      }
      dummyBubble.updateMatrix();
      bubblesRef.current!.setMatrixAt(i, dummyBubble.matrix);
    });
    bubblesRef.current.instanceMatrix.needsUpdate = true;
  });

  // God rays
  const raysRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (quality === 'low') return; // Skip god ray rotation on low
    if (raysRef.current) {
      raysRef.current.rotation.y = state.clock.getElapsedTime() * 0.05;
      raysRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.1) * 0.05;
    }
  });

  return (
    <>
      {/* Drifting Particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlesData.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial color="#aaffff" size={0.2} transparent opacity={0.4} sizeAttenuation={true} />
      </points>

      {/* Volcanic Bubbles — cheap material on low-power GPUs (transmission is very expensive) */}
      <instancedMesh ref={bubblesRef} args={[new THREE.SphereGeometry(1, device.isLowPower ? 6 : 8, device.isLowPower ? 6 : 8), undefined, bubbleCount]}>
        {device.isLowPower ? (
          <meshBasicMaterial color="#bfefff" transparent opacity={0.35} />
        ) : (
          <meshPhysicalMaterial color="#ffffff" transmission={0.9} roughness={0} transparent opacity={0.6} />
        )}
      </instancedMesh>

      {/* God Rays */}
      {quality !== 'low' && (
        <group ref={raysRef} position={[0, 50, 0]}>
          {Array.from({ length: device.godRayCount }).map((_, i) => (
            <mesh key={`ray-${i}`} position={[(Math.random() - 0.5) * 100, -50, (Math.random() - 0.5) * 100]} rotation={[0, 0, (Math.random() - 0.5) * 0.2]}>
              <coneGeometry args={[10 + Math.random() * 20, 150, 16]} />
              <meshBasicMaterial color="#aaffff" transparent opacity={0.03 + Math.random() * 0.02} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}
