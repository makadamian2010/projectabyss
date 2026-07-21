import { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OceanScene } from './scene/OceanScene';
import { HUD } from './ui/HUD';
import { Loader } from '@react-three/drei';

export default function App() {
  const [started, setStarted] = useState(false);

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
  };

  return (
    <div className="w-screen h-screen bg-[#020b18] overflow-hidden">
      {!started && (
        <div 
          className="absolute inset-0 z-50 flex items-center justify-center bg-[#020b18] cursor-pointer"
          onClick={startAudio}
        >
          <div className="flex flex-col items-center gap-6 text-[#00E5FF] font-mono hover:scale-105 transition-transform duration-500">
            <h1 className="text-4xl font-bold tracking-[0.3em] text-center holo-text">PROJECT ABYSS</h1>
            <div className="h-[1px] w-64 bg-[#00E5FF]/50 animate-pulse"></div>
            <p className="tracking-widest opacity-80 animate-pulse">CLICK TO ENTER</p>
          </div>
        </div>
      )}

      {started && (
        <>
          <Canvas
            camera={{ fov: 60, near: 0.1, far: 2000 }}
            dpr={[1, 2]}
            gl={{ antialias: true, logarithmicDepthBuffer: true }}
          >
            <color attach="background" args={['#020b18']} />
            <Suspense fallback={null}>
              <OceanScene />
            </Suspense>
          </Canvas>
          <HUD />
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
