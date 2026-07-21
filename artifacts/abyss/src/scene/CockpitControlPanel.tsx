import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';

const HOLO = '#00E5FF';

function ControlButton({ position, color = HOLO, active = false }: {
  position: [number, number, number];
  color?: string;
  active?: boolean;
}) {
  const lightRef = useRef<THREE.PointLight>(null);
  
  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = active 
        ? 1.5 + Math.sin(state.clock.elapsedTime * 4) * 0.5 
        : 0.3;
    }
  });
  
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.04, 0.04, 0.01, 16]} />
        <meshStandardMaterial 
          color={color} 
          emissive={color} 
          emissiveIntensity={active ? 2 : 0.5}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.02, 0]} color={color} intensity={0.5} distance={0.5} />
    </group>
  );
}

function HoloScreen({ position, rotation, size, content }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number];
  content: 'sonar' | 'depth' | 'nav';
}) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const sonarRef = useRef(0);
  
  useFrame((state, delta) => {
    if (matRef.current) {
      matRef.current.opacity = 0.4 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
    }
    if (content === 'sonar') {
      sonarRef.current += delta * 2;
      if (sonarRef.current > Math.PI * 2) sonarRef.current = 0;
    }
  });
  
  return (
    <group position={position} rotation={rotation || [0, 0, 0]}>
      {/* Screen surface */}
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial ref={matRef} color={HOLO} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      
      {/* Frame */}
      <mesh position={[0, 0, -0.005]}>
        <planeGeometry args={[size[0] + 0.02, size[1] + 0.02]} />
        <meshStandardMaterial color="#0a1420" metalness={0.8} roughness={0.3} />
      </mesh>
      
      {/* Content overlay */}
      {content === 'sonar' && (
        <Html
          position={[0, 0, 0.01]}
          transform
          occlude={false}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{ 
            width: size[0] * 100 + 'px', 
            height: size[1] * 100 + 'px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="100%" height="100%" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke={HOLO} strokeOpacity="0.3" strokeWidth="0.5" />
              <circle cx="50" cy="50" r="30" fill="none" stroke={HOLO} strokeOpacity="0.3" strokeWidth="0.5" />
              <circle cx="50" cy="50" r="20" fill="none" stroke={HOLO} strokeOpacity="0.3" strokeWidth="0.5" />
              <line 
                x1="50" y1="50" 
                x2={50 + Math.cos(sonarRef.current) * 40} 
                y2={50 + Math.sin(sonarRef.current) * 40}
                stroke={HOLO} 
                strokeOpacity="0.8" 
                strokeWidth="1"
              />
            </svg>
          </div>
        </Html>
      )}
      
      {content === 'depth' && (
        <Html
          position={[0, 0, 0.01]}
          transform
          occlude={false}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{ 
            width: size[0] * 100 + 'px', 
            height: size[1] * 100 + 'px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'monospace',
            fontSize: '8px',
            color: HOLO,
          }}>
            <div>DEPTH: 847.2m</div>
            <div>PRESSURE: 84.7 ATM</div>
            <div>TEMP: 2.3°C</div>
          </div>
        </Html>
      )}
      
      {content === 'nav' && (
        <Html
          position={[0, 0, 0.01]}
          transform
          occlude={false}
          style={{ pointerEvents: 'none' }}
        >
          <div style={{ 
            width: size[0] * 100 + 'px', 
            height: size[1] * 100 + 'px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="100%" height="100%" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="3" fill={HOLO} />
              <line x1="50" y1="10" x2="50" y2="30" stroke={HOLO} strokeWidth="1" strokeOpacity="0.6" />
              <text x="50" y="8" fontSize="6" fill={HOLO} textAnchor="middle">N</text>
            </svg>
          </div>
        </Html>
      )}
    </group>
  );
}

function InstrumentCluster({ position, count = 6 }: {
  position: [number, number, number];
  count?: number;
}) {
  const barsRef = useRef<THREE.Mesh[]>([]);
  
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    barsRef.current.forEach((bar, i) => {
      if (bar) {
        const h = 0.06 + Math.abs(Math.sin(t * (1.5 + i * 0.42) + i * 0.7)) * 0.12;
        bar.scale.y = h / 0.08;
      }
    });
  });
  
  return (
    <group position={position}>
      {Array.from({ length: count }).map((_, i) => (
        <mesh
          key={i}
          ref={el => { if (el) barsRef.current[i] = el; }}
          position={[(i - (count - 1) / 2) * 0.08, 0.04, 0]}
        >
          <boxGeometry args={[0.04, 0.08, 0.01]} />
          <meshStandardMaterial color={HOLO} emissive={HOLO} emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}

function Switch({ position, rotation }: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation || [0, 0, 0]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.03, 0.01, 0.05]} />
        <meshStandardMaterial color="#333333" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.01, 0.01]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[0.02, 0.02, 0.01]} />
        <meshStandardMaterial color="#00E5FF" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function CockpitControlPanel() {
  // Only render when in cockpit view
  // Position relative to submarine interior (bridge section)
  
  return (
    <group position={[3.2, -0.5, 0]}>
      {/* Main console base */}
      <mesh position={[0, 0, 0]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[1.8, 0.08, 0.7]} />
        <meshStandardMaterial color="#0d1524" metalness={0.7} roughness={0.4} />
      </mesh>
      
      {/* Top angled panel */}
      <mesh position={[0, 0.04, 0.2]} rotation={[-0.6, 0, 0]}>
        <boxGeometry args={[1.8, 0.02, 0.5]} />
        <meshStandardMaterial color="#0a111e" metalness={0.6} roughness={0.5} />
      </mesh>
      
      {/* Screens */}
      <HoloScreen 
        position={[-0.5, 0.12, 0.15]} 
        rotation={[-0.6, 0, 0]} 
        size={[0.4, 0.3]} 
        content="sonar"
      />
      <HoloScreen 
        position={[0, 0.12, 0.15]} 
        rotation={[-0.6, 0, 0]} 
        size={[0.4, 0.3]} 
        content="depth"
      />
      <HoloScreen 
        position={[0.5, 0.12, 0.15]} 
        rotation={[-0.6, 0, 0]} 
        size={[0.4, 0.3]} 
        content="nav"
      />
      
      {/* Button arrays */}
      <group position={[-0.7, 0.05, 0.35]}>
        <ControlButton position={[0, 0, 0]} active={true} />
        <ControlButton position={[0.06, 0, 0]} color="#00ff88" active={true} />
        <ControlButton position={[0.12, 0, 0]} color="#ff9500" />
      </group>
      
      <group position={[0.5, 0.05, 0.35]}>
        <ControlButton position={[0, 0, 0]} active={true} />
        <ControlButton position={[0.06, 0, 0]} active={true} />
        <ControlButton position={[0.12, 0, 0]} color="#ff3b30" />
        <ControlButton position={[0.18, 0, 0]} color="#ff3b30" />
      </group>
      
      {/* Instrument clusters */}
      <InstrumentCluster position={[-0.3, 0.06, 0.4]} count={5} />
      <InstrumentCluster position={[0.2, 0.06, 0.4]} count={7} />
      
      {/* Switches */}
      <Switch position={[-0.8, 0.05, 0.25]} />
      <Switch position={[-0.8, 0.05, 0.15]} />
      <Switch position={[0.8, 0.05, 0.25]} />
      <Switch position={[0.8, 0.05, 0.15]} />
      
      {/* Side indicator lights */}
      {[-0.85, -0.75, 0.75, 0.85].map((x, i) => (
        <ControlButton 
          key={i} 
          position={[x, 0.05, 0.05]} 
          color={i % 2 === 0 ? '#00ff88' : '#ff9500'}
          active={Math.random() > 0.5}
        />
      ))}
      
      {/* Ambient console lighting */}
      <pointLight position={[0, 0.15, 0.3]} color={HOLO} intensity={0.8} distance={2} />
    </group>
  );
}
