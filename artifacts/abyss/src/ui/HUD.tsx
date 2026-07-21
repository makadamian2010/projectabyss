import { useEffect, useState } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';
import { AnimalCard } from './AnimalCard';

export function HUD() {
  const { visionMode, setVisionMode, cleanupActive, setCleanupActive, cleanupStats, cameraPreset, setCameraPreset, selectedAnimal } = useAbyssStore();
  
  const [depth, setDepth] = useState(847.0);
  const [pressure, setPressure] = useState(84.7);
  const [temp, setTemp] = useState(2.3);

  useEffect(() => {
    const interval = setInterval(() => {
      setDepth(d => d + (Math.random() * 0.4 - 0.2));
      setPressure(p => p + (Math.random() * 0.04 - 0.02));
      setTemp(t => Math.max(1.5, t + (Math.random() * 0.1 - 0.05)));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const presets = ['Front', 'Rear', 'Top', 'Cockpit', 'Observation Dome', 'Thrusters', 'Drone Bay', 'Wide'];
  const visionModes = ['normal', 'sonar', 'thermal', 'nightvision', 'ai', 'wildlife'] as const;

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
      
      {/* Top Left: Mission Status */}
      <div className="flex justify-between items-start">
        <div className="holo-panel p-4 holo-text font-mono text-sm inline-flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-[#00E5FF] animate-pulse"></span>
            <span className="font-bold tracking-widest text-lg">PROJECT ABYSS</span>
          </div>
          <div className="h-[1px] w-full bg-[#00E5FF]/30 my-1"></div>
          <div>DEPTH: {depth.toFixed(1)}m</div>
          <div>PRESSURE: {pressure.toFixed(2)} ATM</div>
          <div>TEMP: {temp.toFixed(1)}°C</div>
        </div>

        {/* Right side: Cleanup Panel */}
        <div className="holo-panel p-4 pointer-events-auto flex flex-col items-end gap-3 min-w-[250px]">
          <button 
            className={`holo-button px-4 py-2 text-sm font-bold w-full text-center ${cleanupActive ? 'active !text-[#00E5FF] !border-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.4)]' : ''}`}
            onClick={() => setCleanupActive(!cleanupActive)}
          >
            {cleanupActive ? 'AI CLEANUP: ENGAGED' : 'INITIATE AI CLEANUP'}
          </button>
          
          {cleanupActive && (
            <div className="flex flex-col gap-2 w-full text-xs mt-2 font-mono holo-text">
              <div className="flex justify-between">
                <span>OCEAN HEALTH:</span>
                <span className="text-[#00E5FF]">{cleanupStats.oceanHealth.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 bg-black/50 border border-[#00E5FF]/30">
                <div className="h-full bg-[#00E5FF] transition-all duration-1000" style={{ width: `${cleanupStats.oceanHealth}%` }}></div>
              </div>
              <div className="flex justify-between mt-1">
                <span>PLASTIC REMOVED:</span>
                <span>{cleanupStats.plasticRemoved} kg</span>
              </div>
              <div className="flex justify-between">
                <span>ANIMALS PROTECTED:</span>
                <span>{cleanupStats.animalsProtected}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Middle side panels */}
      <div className="flex justify-between items-center flex-1 my-6">
        
        {/* Left side: Vision Mode */}
        <div className="holo-panel p-3 pointer-events-auto flex flex-col gap-2">
          <div className="text-xs text-[#00E5FF]/70 mb-2 tracking-widest border-b border-[#00E5FF]/30 pb-1">OPTICS MODE</div>
          {visionModes.map(mode => (
            <button 
              key={mode}
              onClick={() => setVisionMode(mode)}
              className={`holo-button px-3 py-2 text-xs text-left ${visionMode === mode ? 'active' : ''}`}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Selected Animal Card */}
        {selectedAnimal && (
          <div className="pointer-events-auto absolute right-6 top-48">
            <AnimalCard animal={selectedAnimal} />
          </div>
        )}
      </div>

      {/* Bottom Layout */}
      <div className="flex justify-between items-end">
        
        {/* Bottom Left: Diagnostics */}
        <div className="holo-panel p-3 text-xs holo-text font-mono flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center justify-between gap-4">
            <span>THRUSTERS:</span>
            <span className="text-[#00E5FF]">ONLINE</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>SONAR:</span>
            <span className={visionMode === 'sonar' ? 'text-[#00E5FF] animate-pulse' : 'text-[#00E5FF]/60'}>ACTIVE</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>LIFE SUPPORT:</span>
            <span className="text-[#00E5FF]">NOMINAL</span>
          </div>
        </div>

        {/* Bottom Center: Camera Presets */}
        <div className="holo-panel p-3 pointer-events-auto flex gap-2 overflow-x-auto max-w-[50vw]">
          {presets.map(preset => (
            <button 
              key={preset}
              onClick={() => setCameraPreset(preset)}
              className={`holo-button px-3 py-1.5 text-[10px] whitespace-nowrap ${cameraPreset === preset ? 'active' : ''}`}
            >
              {preset.toUpperCase()}
            </button>
          ))}
        </div>
        
        {/* Bottom Right: Coordinates */}
        <div className="holo-panel p-3 text-xs holo-text font-mono text-right pointer-events-auto opacity-70">
          <div>LAT: 11°21'N</div>
          <div>LONG: 142°12'E</div>
          <div>ZONE: BATHYPELAGIC</div>
        </div>
      </div>
    </div>
  );
}
