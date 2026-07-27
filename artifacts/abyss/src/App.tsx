import { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OceanScene } from './scene/OceanScene';
import { HUD } from './ui/HUD';
import { NavBar } from './ui/NavBar';
import { AboutPage } from './ui/AboutPage';
import { TourInfoPanel } from './ui/TourInfoPanel';
import { WASDHint } from './ui/WASDHint';
import { ToastNotifications } from './ui/ToastNotifications';
import { ScrollTourController } from './scene/ScrollTourController';
import { Loader } from '@react-three/drei';
import { useAbyssStore } from './store/useAbyssStore';
import { useQuality } from './hooks/useQuality';

export default function App() {
  const [started, setStarted] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('autostart')
  );
  const setTourActive = useAbyssStore(s => s.setTourActive);
  const quality = useQuality();

  const startAudio = () => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();

    // Submarine hum
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 60;
    
    const humGain = ctx.createGain();
    humGain.gain.value = 0.02;
    
    osc.connect(humGain);
    humGain.connect(ctx.destination);
    osc.start();

    // Ocean noise (filtered white noise)
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSource.start();

    setStarted(true);
    setTourActive(true); // Start tour after splash
  };

  return (
    <div className="w-screen h-screen bg-[#020b18] overflow-hidden">
      {!started && (
        <div 
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#020b18] cursor-pointer"
          onClick={startAudio}
        >
          <div className="flex flex-col items-center gap-6 text-[#00E5FF] font-mono hover:scale-105 transition-transform duration-500">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-[0.3em] text-center holo-text px-4" style={{ fontFamily: 'var(--font-display)' }}>PROJECT ABYSS</h1>
            <div className="h-[1px] w-48 sm:w-64 bg-[#00E5FF]/50 animate-pulse"></div>
            <p className="tracking-widest opacity-80 animate-pulse text-sm">{quality.isTouch ? 'TAP TO ENTER' : 'CLICK TO ENTER'}</p>
            <p className="text-xs opacity-60 mt-2">Deep-ocean exploration experience</p>
          </div>
          
          {/* Scroll hint at bottom */}
          <div className="absolute bottom-12 flex flex-col items-center gap-2 opacity-60">
            <p className="text-[10px] tracking-widest">BEST EXPERIENCED WITH SCROLL</p>
            <div className="scroll-indicator">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M19 12l-7 7-7-7"/>
              </svg>
            </div>
          </div>
        </div>
      )}

      {started && (
        <>
          <ScrollTourController />
          <Canvas
            camera={{ fov: 60, near: 0.1, far: quality.farPlane }}
            dpr={quality.dpr}
            gl={{ antialias: quality.antialias, logarithmicDepthBuffer: true }}
          >
            <color attach="background" args={['#020b18']} />
            <Suspense fallback={null}>
              <OceanScene />
            </Suspense>
          </Canvas>
          <NavBar />
          <HUD />
          <TourInfoPanel />
          <WASDHint />
          <ToastNotifications />
          <AboutPage />
        </>
      )}
      
      <Loader 
        containerStyles={{ backgroundColor: '#020b18' }}
        innerStyles={{ width: '300px', height: '2px', background: 'rgba(0, 229, 255, 0.2)' }}
        barStyles={{ background: '#00E5FF' }}
        dataStyles={{ color: '#00E5FF', fontFamily: 'monospace' }}
        dataInterpolation={(p) => `CALIBRATING SENSORS... ${p.toFixed(0)}%`}
      />
    </div>
  );
}
