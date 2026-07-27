import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CockpitControlPanel } from './CockpitControlPanel';
import { useAbyssStore } from '../store/useAbyssStore';

/**
 * Interior rooms rendered inside the submarine group (sub-relative coords).
 * The hull capsule is front-side only, so from inside the camera sees the
 * ocean through any gap in the interior walls — those gaps are the
 * "panoramic windows".
 *
 * Layout along X (bow = +X):
 *   Observation Deck:  x ~ 4.2 .. 7.2
 *   Captain's Bridge:  x ~ -0.6 .. 4.2
 *   AI Command Center: x ~ -5.2 .. -0.6
 */

const HOLO = '#00E5FF';

function HoloScreen({ position, rotation = [0, 0, 0] as [number, number, number], size = [1.2, 0.7] as [number, number], color = HOLO, terminalId }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  color?: string;
  /** When set, the screen becomes a clickable terminal that opens a HUD detail panel */
  terminalId?: string;
}) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const [hovered, setHovered] = useState(false);
  const setActiveTerminal = useAbyssStore(s => s.setActiveTerminal);
  const interactive = !!terminalId;
  useFrame((state) => {
    if (matRef.current) {
      const base = hovered ? 0.65 : 0.35;
      matRef.current.opacity = base + Math.sin(state.clock.elapsedTime * 4 + position[0] * 7) * 0.1;
    }
  });
  return (
    <group position={position} rotation={rotation}>
      <mesh
        onClick={interactive ? (e) => { e.stopPropagation(); setActiveTerminal(terminalId!); } : undefined}
        onPointerOver={interactive ? (e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={interactive ? () => { setHovered(false); document.body.style.cursor = 'auto'; } : undefined}
      >
        <planeGeometry args={size} />
        <meshBasicMaterial ref={matRef} color={color} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* frame */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[size[0] + 0.08, size[1] + 0.08]} />
        <meshStandardMaterial color="#0a1420" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {/* interaction hint: pulsing corner brackets on interactive screens */}
      {interactive && (
        <mesh position={[size[0] / 2 - 0.06, size[1] / 2 - 0.06, 0.005]}>
          <ringGeometry args={[0.025, 0.04, 16]} />
          <meshBasicMaterial color={color} transparent opacity={hovered ? 1 : 0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function HoloGlobe({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const globeRef = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.6;
      globeRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.5) * 0.05;
    }
  });
  return (
    <group>
      {/* pedestal */}
      <mesh position={[position[0], position[1] - 0.45 * scale, position[2]]}>
        <cylinderGeometry args={[0.25 * scale, 0.35 * scale, 0.3 * scale, 16]} />
        <meshStandardMaterial color="#0a1420" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={globeRef} position={position} scale={scale}>
        <mesh>
          <sphereGeometry args={[0.3, 16, 12]} />
          <meshBasicMaterial color={HOLO} wireframe transparent opacity={0.7} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.008, 8, 48]} />
          <meshBasicMaterial color={HOLO} transparent opacity={0.5} />
        </mesh>
      </group>
      <pointLight position={position} color={HOLO} intensity={0.8} distance={3} />
    </group>
  );
}

function InstrumentBank({ position, rotation = [0, 0, 0] as [number, number, number], count = 5 }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  count?: number;
}) {
  const barsRef = useRef<THREE.Mesh[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    barsRef.current.forEach((bar, i) => {
      if (bar) {
        const h = 0.08 + Math.abs(Math.sin(t * (1.2 + i * 0.37) + i)) * 0.22;
        bar.scale.y = h / 0.15;
      }
    });
  });
  return (
    <group position={position} rotation={rotation}>
      {/* console body */}
      <mesh position={[0, -0.15, 0]} rotation={[-0.4, 0, 0]}>
        <boxGeometry args={[count * 0.22 + 0.2, 0.05, 0.4]} />
        <meshStandardMaterial color="#101826" metalness={0.7} roughness={0.4} />
      </mesh>
      {Array.from({ length: count }).map((_, i) => (
        <mesh
          key={i}
          ref={el => { if (el) barsRef.current[i] = el; }}
          position={[(i - (count - 1) / 2) * 0.22, 0.05, 0]}
        >
          <boxGeometry args={[0.1, 0.15, 0.03]} />
          <meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1.5} />
        </mesh>
      ))}
    </group>
  );
}

function WallPanel({ position, size, rotation = [0, 0, 0] as [number, number, number] }: {
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#0d1524" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

function WindowFrame({ position, rotation, width = 1.4, height = 1.1 }: {
  position: [number, number, number];
  rotation: [number, number, number];
  width?: number;
  height?: number;
}) {
  const t = 0.06;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, height / 2, 0]}><boxGeometry args={[width + t, t, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, -height / 2, 0]}><boxGeometry args={[width + t, t, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[-width / 2, 0, 0]}><boxGeometry args={[t, height, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[width / 2, 0, 0]}><boxGeometry args={[t, height, t]} /><meshStandardMaterial color="#16202f" metalness={0.8} roughness={0.3} /></mesh>
      {/* faint glass */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#66d9ff" transparent opacity={0.06} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function SubmarineInterior() {
  return (
    <group>
      {/* ===== Shared deck floor running through all rooms ===== */}
      <mesh position={[1, -1.1, 0]}>
        <boxGeometry args={[12.5, 0.1, 3.2]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Floor glow strips */}
      {[-1.4, 1.4].map((z, i) => (
        <mesh key={i} position={[1, -1.04, z]}>
          <boxGeometry args={[12.5, 0.02, 0.06]} />
          <meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1.2} />
        </mesh>
      ))}
      {/* Ceiling */}
      <mesh position={[1, 1.5, 0]}>
        <boxGeometry args={[12.5, 0.1, 3.2]} />
        <meshStandardMaterial color="#0a111e" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Ceiling light strip */}
      <mesh position={[1, 1.44, 0]}>
        <boxGeometry args={[12, 0.02, 0.3]} />
        <meshStandardMaterial color="#bfeaff" emissive="#bfeaff" emissiveIntensity={0.8} />
      </mesh>

      {/* Bulkheads separating rooms (with door openings in the middle) */}
      {[4.2, -0.6].map((x, i) => (
        <group key={i}>
          <WallPanel position={[x, 0.2, -1.05]} size={[0.12, 2.6, 1.1]} />
          <WallPanel position={[x, 0.2, 1.05]} size={[0.12, 2.6, 1.1]} />
          <WallPanel position={[x, 1.15, 0]} size={[0.12, 0.7, 1.0]} />
          {/* Door frame glow */}
          <mesh position={[x, 0.15, -0.52]}><boxGeometry args={[0.14, 1.9, 0.03]} /><meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1} /></mesh>
          <mesh position={[x, 0.15, 0.52]}><boxGeometry args={[0.14, 1.9, 0.03]} /><meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1} /></mesh>
        </group>
      ))}

      {/* ===== Observation Deck (bow, x 4.2 .. 7.2) ===== */}
      <group>
        {/* No forward wall — the transparent dome is the panoramic window */}
        <WindowFrame position={[6.9, 0.3, -0.9]} rotation={[0, Math.PI / 3, 0]} width={1.3} height={1.3} />
        <WindowFrame position={[6.9, 0.3, 0.9]} rotation={[0, -Math.PI / 3, 0]} width={1.3} height={1.3} />
        <WindowFrame position={[7.4, 0.3, 0]} rotation={[0, Math.PI / 2, 0]} width={1.5} height={1.4} />
        {/* Bench seating */}
        {[-0.9, 0.9].map((z, i) => (
          <mesh key={i} position={[5, -0.8, z]}>
            <boxGeometry args={[1.6, 0.4, 0.5]} />
            <meshStandardMaterial color="#13202f" metalness={0.4} roughness={0.6} />
          </mesh>
        ))}
        <HoloGlobe position={[5.2, -0.35, 0]} scale={0.8} />
        {/* Mission log terminal beside the starboard bench */}
        <HoloScreen position={[4.55, 0.35, -1.15]} rotation={[0, 0.35, 0]} size={[0.95, 0.6]} terminalId="observation-log" />
      </group>

      {/* ===== Captain's Bridge (x -0.6 .. 4.2) ===== */}
      <group>
        {/* Side walls with window cutouts */}
        <WallPanel position={[1.8, -0.55, -1.55]} size={[4.6, 1.0, 0.1]} />
        <WallPanel position={[1.8, 1.15, -1.55]} size={[4.6, 0.7, 0.1]} />
        <WallPanel position={[1.8, -0.55, 1.55]} size={[4.6, 1.0, 0.1]} />
        <WallPanel position={[1.8, 1.15, 1.55]} size={[4.6, 0.7, 0.1]} />
        <WindowFrame position={[1.8, 0.25, -1.55]} rotation={[0, 0, 0]} width={3.8} height={0.6} />
        <WindowFrame position={[1.8, 0.25, 1.55]} rotation={[0, 0, 0]} width={3.8} height={0.6} />
        {/* Captain's chair */}
        <group position={[1.2, -0.7, 0]}>
          <mesh position={[0, 0.1, 0]}><boxGeometry args={[0.6, 0.15, 0.6]} /><meshStandardMaterial color="#16202f" /></mesh>
          <mesh position={[-0.3, 0.5, 0]}><boxGeometry args={[0.12, 0.8, 0.6]} /><meshStandardMaterial color="#16202f" /></mesh>
        </group>
        {/* Helm console + screens */}
        <InstrumentBank position={[3.2, -0.35, 0]} count={7} />
        <HoloScreen position={[3.9, 0.5, -0.7]} rotation={[0, -0.5, 0]} size={[1.1, 0.65]} />
        <HoloScreen position={[3.9, 0.5, 0.7]} rotation={[0, 0.5, 0]} size={[1.1, 0.65]} />
        <HoloScreen position={[4.05, 0.55, 0]} rotation={[0, 0, 0]} size={[1.3, 0.75]} terminalId="bridge-helm" />
        <pointLight position={[1.8, 0.8, 0]} color="#7fd4ff" intensity={0.6} distance={5} />
        
        {/* Cockpit Control Panel */}
        <CockpitControlPanel />
      </group>

      {/* ===== AI Command Center (x -5.2 .. -0.6) ===== */}
      <group>
        {/* Rear wall */}
        <WallPanel position={[-5.2, 0.2, 0]} size={[0.12, 2.6, 3.2]} />
        {/* Side walls with narrow window slits */}
        <WallPanel position={[-2.9, -0.5, -1.55]} size={[4.4, 1.1, 0.1]} />
        <WallPanel position={[-2.9, 1.1, -1.55]} size={[4.4, 0.8, 0.1]} />
        <WallPanel position={[-2.9, -0.5, 1.55]} size={[4.4, 1.1, 0.1]} />
        <WallPanel position={[-2.9, 1.1, 1.55]} size={[4.4, 0.8, 0.1]} />
        <WindowFrame position={[-2.9, 0.25, -1.55]} width={2.6} height={0.4} rotation={[0, 0, 0]} />
        <WindowFrame position={[-2.9, 0.25, 1.55]} width={2.6} height={0.4} rotation={[0, 0, 0]} />
        {/* Central AI core */}
        <HoloGlobe position={[-3, 0.1, 0]} scale={1.4} />
        {/* Server racks with blinking instruments */}
        <InstrumentBank position={[-4.6, 0, -1.0]} rotation={[0, Math.PI / 2, 0]} count={4} />
        <InstrumentBank position={[-4.6, 0, 1.0]} rotation={[0, Math.PI / 2, 0]} count={4} />
        <InstrumentBank position={[-1.4, -0.2, -1.2]} count={5} />
        <InstrumentBank position={[-1.4, -0.2, 1.2]} rotation={[0, Math.PI, 0]} count={5} />
        <HoloScreen position={[-5.1, 0.5, 0]} rotation={[0, Math.PI / 2, 0]} size={[1.8, 0.9]} color="#66ffd9" terminalId="ai-core-status" />
      </group>
    </group>
  );
}
