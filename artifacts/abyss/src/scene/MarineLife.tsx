import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAbyssStore } from '../store/useAbyssStore';

const ANIMAL_DATA = {
  whale: { name: 'BLUE WHALE', scientific: 'Balaenoptera musculus', desc: 'The largest known animal to have ever lived. Filters krill through baleen plates.', size: '24 - 30 m', diet: 'Krill', status: 'Endangered' },
  shark: { name: 'GREAT WHITE SHARK', scientific: 'Carcharodon carcharias', desc: 'Large mackerel shark. An apex predator with incredible olfactory senses.', size: '4 - 6 m', diet: 'Fish, Marine Mammals', status: 'Vulnerable' },
  turtle: { name: 'LEATHERBACK TURTLE', scientific: 'Dermochelys coriacea', desc: 'The largest of all living turtles. Lacks a bony shell, covered instead by skin and oily flesh.', size: '1.8 - 2.2 m', diet: 'Jellyfish', status: 'Vulnerable' },
  ray: { name: 'GIANT MANTA RAY', scientific: 'Mobula birostris', desc: 'Large ray with distinctive horn-like cephalic lobes. Glides gracefully through the water.', size: '7 m wingspan', diet: 'Plankton', status: 'Endangered' },
  squid: { name: 'GIANT SQUID', scientific: 'Architeuthis dux', desc: 'Deep-ocean dwelling squid, rarely seen alive. Has enormous eyes to see in the dark.', size: '12 - 13 m', diet: 'Deep sea fish', status: 'Least Concern' }
};

const dummyFish = new THREE.Object3D();
const tempCenterVec = new THREE.Vector3(0, 5, 0);
const tempCenterForce = new THREE.Vector3();
const tempFleeForce = new THREE.Vector3();
const forwardVec = new THREE.Vector3(0, 0, 1);
const tempVel = new THREE.Vector3();
const fallbackSubPos = new THREE.Vector3();

export function MarineLife() {
  const submarineRef = useAbyssStore(s => s.submarineRef);
  const visionMode = useAbyssStore(s => s.visionMode);
  const setSelectedAnimal = useAbyssStore(s => s.setSelectedAnimal);

  const isAI = visionMode === 'ai';

  // 1. Whale
  const whaleRef = useRef<THREE.Group>(null);
  const whaleTailRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (whaleRef.current) {
      whaleRef.current.position.set(
        Math.sin(t * 0.05) * 150,
        40 + Math.sin(t * 0.2) * 5,
        Math.cos(t * 0.05) * 150
      );
      whaleRef.current.rotation.y = (t * 0.05) + Math.PI;
    }
    if (whaleTailRef.current) {
      whaleTailRef.current.rotation.x = Math.sin(t * 2) * 0.3;
    }
  });

  // 2. Shark
  const sharkRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (sharkRef.current) {
      sharkRef.current.position.set(
        Math.sin(t * 0.2) * 60,
        0,
        Math.cos(t * 0.2) * 60
      );
      sharkRef.current.rotation.y = (t * 0.2) + Math.PI;
    }
  });

  // 3. Turtle
  const turtleRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (turtleRef.current) {
      turtleRef.current.position.set(
        20 + Math.sin(t * 0.1) * 30,
        -20 + Math.sin(t * 0.5) * 2,
        -20 + Math.cos(t * 0.1) * 30
      );
      turtleRef.current.rotation.y = (t * 0.1) + Math.PI;
    }
  });

  // 4. Manta Ray
  const rayRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (rayRef.current) {
      rayRef.current.position.set(
        -40 + Math.sin(t * 0.15) * 40,
        10 + Math.sin(t * 0.4) * 5,
        30 + Math.cos(t * 0.15) * 40
      );
      rayRef.current.rotation.y = (t * 0.15) + Math.PI;
      // Wing flap
      rayRef.current.children[0].rotation.z = Math.sin(t * 3) * 0.2;
      rayRef.current.children[1].rotation.z = -Math.sin(t * 3) * 0.2;
    }
  });

  // 5. Giant Squid
  const squidRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (squidRef.current) {
      squidRef.current.position.y = -45 + Math.sin(t * 0.2) * 5;
      squidRef.current.rotation.y = t * 0.1;
    }
  });

  // 6. Fish School (Boids)
  const fishCount = 80;
  const fishRef = useRef<THREE.InstancedMesh>(null);
  const boidsData = useMemo(() => {
    return Array.from({ length: fishCount }).map(() => ({
      pos: new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 40),
      vel: new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).normalize().multiplyScalar(0.1)
    }));
  }, []);

  useFrame((state) => {
    if (!fishRef.current) return;
    const subPos = submarineRef?.current?.position || fallbackSubPos;

    const cameraPos = state.camera.position;
    
    boidsData.forEach((boid, i) => {
      if (cameraPos.distanceToSquared(boid.pos) > 40000) return; // distance culling
      
      // Very simple flocking/orbiting center
      tempCenterForce.copy(tempCenterVec).sub(boid.pos).normalize().multiplyScalar(0.01);

      
      // Flee submarine
      const distToSub = boid.pos.distanceTo(subPos);
      tempFleeForce.set(0, 0, 0);
      if (distToSub < 15) {
        tempFleeForce.copy(boid.pos).sub(subPos).normalize().multiplyScalar(0.05 * (15 - distToSub));
      }

      boid.vel.add(tempCenterForce).add(tempFleeForce);
      boid.vel.clampLength(0.05, 0.2); // Min/max speed
      boid.pos.add(boid.vel);

      dummyFish.position.copy(boid.pos);
      // Point in direction of velocity
      tempVel.copy(boid.vel).normalize();
      dummyFish.quaternion.setFromUnitVectors(forwardVec, tempVel);
      dummyFish.updateMatrix();
      fishRef.current!.setMatrixAt(i, dummyFish.matrix);
    });
    fishRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Whale */}
      <group ref={whaleRef} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={(e) => { e.stopPropagation(); setSelectedAnimal(ANIMAL_DATA.whale); }}>
        <mesh>
          <capsuleGeometry args={[2, 10, 16, 32]} />
          <meshStandardMaterial color="#1c3a5c" />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        <mesh ref={whaleTailRef} position={[0, -6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[3, 4, 3]} />
          <meshStandardMaterial color="#1c3a5c" />
        </mesh>
      </group>

      {/* Shark */}
      <group ref={sharkRef} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={(e) => { e.stopPropagation(); setSelectedAnimal(ANIMAL_DATA.shark); }}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.8, 4, 16]} />
          <meshStandardMaterial color="#555555" />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        {/* Dorsal Fin */}
        <mesh position={[0, 0.8, 0.5]} rotation={[-0.2, 0, 0]}>
          <coneGeometry args={[0.3, 1, 3]} />
          <meshStandardMaterial color="#444444" />
        </mesh>
      </group>

      {/* Turtle */}
      <group ref={turtleRef} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={(e) => { e.stopPropagation(); setSelectedAnimal(ANIMAL_DATA.turtle); }}>
        {/* Shell */}
        <mesh scale={[1.2, 0.5, 1.5]}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshStandardMaterial color="#2c4c2c" roughness={0.9} />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        {/* Flippers */}
        <mesh position={[1, 0, 1]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[1.5, 0.1, 0.5]} />
          <meshStandardMaterial color="#1a3a1a" />
        </mesh>
        <mesh position={[-1, 0, 1]} rotation={[0, -0.5, 0]}>
          <boxGeometry args={[1.5, 0.1, 0.5]} />
          <meshStandardMaterial color="#1a3a1a" />
        </mesh>
      </group>

      {/* Manta Ray */}
      <group ref={rayRef} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={(e) => { e.stopPropagation(); setSelectedAnimal(ANIMAL_DATA.ray); }}>
        {/* Wing Left */}
        <mesh position={[-1.5, 0, 0]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[3, 0.1, 2]} />
          <meshStandardMaterial color="#111111" />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        {/* Wing Right */}
        <mesh position={[1.5, 0, 0]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[3, 0.1, 2]} />
          <meshStandardMaterial color="#111111" />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        <mesh position={[0, 0, 1]}>
          <boxGeometry args={[1, 0.1, 1]} />
          <meshStandardMaterial color="#111111" />
        </mesh>
      </group>

      {/* Giant Squid */}
      <group ref={squidRef} position={[0, -40, 0]} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} onClick={(e) => { e.stopPropagation(); setSelectedAnimal(ANIMAL_DATA.squid); }}>
        {/* Mantle */}
        <mesh>
          <coneGeometry args={[1.5, 6, 16]} />
          <meshStandardMaterial color="#882222" emissive="#aa2222" emissiveIntensity={0.2} />
          {isAI && <meshBasicMaterial color="#00E5FF" wireframe />}
        </mesh>
        {/* Tentacles */}
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={`tentacle-${i}`} position={[Math.sin((i / 8) * Math.PI * 2) * 1, -4, Math.cos((i / 8) * Math.PI * 2) * 1]} rotation={[0.2 * Math.sin(i), 0, 0]}>
            <cylinderGeometry args={[0.2, 0.05, 4, 8]} />
            <meshStandardMaterial color="#882222" />
          </mesh>
        ))}
      </group>

      {/* Fish School */}
      <instancedMesh ref={fishRef} args={[new THREE.ConeGeometry(0.2, 0.8, 4), undefined, fishCount]}>
        <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
      </instancedMesh>
    </group>
  );
}
