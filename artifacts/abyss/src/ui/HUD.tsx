import { useEffect, useState, useRef } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';
import { AnimalCard } from './AnimalCard';
import { ROOMS, getRoom } from '../scene/interiorRooms';
import { OCEAN_REGIONS } from '../scene/regions';

export function HUD() {
  const visionMode = useAbyssStore(s => s.visionMode);
  const setVisionMode = useAbyssStore(s => s.setVisionMode);
  const cleanupActive = useAbyssStore(s => s.cleanupActive);
  const setCleanupActive = useAbyssStore(s => s.setCleanupActive);
  const cleanupStats = useAbyssStore(s => s.cleanupStats);
  const cameraPreset = useAbyssStore(s => s.cameraPreset);
  const setCameraPreset = useAbyssStore(s => s.setCameraPreset);
  const selectedAnimal = useAbyssStore(s => s.selectedAnimal);
  const currentRoom = useAbyssStore(s => s.currentRoom);
  const setCurrentRoom = useAbyssStore(s => s.setCurrentRoom);
  const tickCleanupStats = useAbyssStore(s => s.tickCleanupStats);
  const tourActive = useAbyssStore(s => s.tourActive);
  const currentRegion = useAbyssStore(s => s.currentRegion);
  
  const [depth, setDepth] = useState(847.0);
  const [pressure, setPressure] = useState(84.7);
  const [temp, setTemp] = useState(2.3);
  const [statsUpdating, setStatsUpdating] = useState(false);
  const [showRegionName, setShowRegionName] = useState(false);
  const regionTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setDepth(d => d + (Math.random() * 0.4 - 0.2));
      setPressure(p => p + (Math.random() * 0.04 - 0.02));
      setTemp(t => Math.max(1.5, t + (Math.random() * 0.1 - 0.05)));
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Auto-update cleanup stats while active
  useEffect(() => {
    if (!cleanupActive) return;
    
    const interval = setInterval(() => {
      tickCleanupStats();
      setStatsUpdating(true);
      setTimeout(() => setStatsUpdating(false), 400);
    }, 2000 + Math.random() * 2000); // Random interval 2-4s
    
    return () => clearInterval(interval);
  }, [cleanupActive, tickCleanupStats]);
  
  // Show region name when it changes
  useEffect(() => {
    if (currentRegion && !tourActive) {
      setShowRegionName(true);
      
      if (regionTimeoutRef.current) {
        window.clearTimeout(regionTimeoutRef.current);
      }
      
      regionTimeoutRef.current = window.setTimeout(() => {
        setShowRegionName(false);
      }, 3000);
    }
    
    return () => {
      if (regionTimeoutRef.current) {
        window.clearTimeout(regionTimeoutRef.current);
      }
    };
  }, [currentRegion, tourActive]);

  const presets = ['Front', 'Rear', 'Top', 'Cockpit', 'Observation Dome', 'Thrusters', 'Drone Bay', 'Wide'];
  const visionModes = ['normal', 'sonar', 'thermal', 'nightvision', 'ai', 'wildlife'] as const;

  // Hide most HUD during tour
  const hideDuringTour = tourActive;
  
  const regionData = currentRegion ? OCEAN_REGIONS.find(r => r.id === currentRegion) : null;
  
  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between px-6 pb-6 pt-24">
      
      {/* Region Name Display - Center Top */}
      {showRegionName && regionData && !tourActive && (
        <div className="absolute top-32 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="holo-panel p-4 text-center animate-fade-in">
            <div className="text-sm opacity-60 tracking-widest mb-1">ENTERING REGION</div>
            <div className="text-2xl font-bold tracking-wider holo-text" style={{ fontFamily: 'var(--font-display)' }}>
              {regionData.name.toUpperCase()}
            </div>
          </div>
        </div>
      )}
      
      {/* Top Left: Mission Status */}
      <div className={`flex justify-between items-start transition-opacity duration-500 ${hideDuringTour ? 'opacity-0' : 'opacity-100'}`}>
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
                <span className={`text-[#00E5FF] ${statsUpdating ? 'stats-updating' : ''}`}>{cleanupStats.oceanHealth.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 bg-black/50 border border-[#00E5FF]/30">
                <div className="h-full bg-[#00E5FF] transition-all duration-1000" style={{ width: `${cleanupStats.oceanHealth}%` }}></div>
              </div>
              <div className="flex justify-between mt-1">
                <span>PLASTIC REMOVED:</span>
                <span className={statsUpdating ? 'stats-updating' : ''}>{cleanupStats.plasticRemoved.toFixed(1)} kg</span>
              </div>
              <div className="flex justify-between">
                <span>DEBRIS COLLECTED:</span>
                <span className={statsUpdating ? 'stats-updating' : ''}>{cleanupStats.debrisCollected}</span>
              </div>
              <div className="flex justify-between">
                <span>POLLUTION REMAINING:</span>
                <span className={statsUpdating ? 'stats-updating' : ''}>{cleanupStats.pollutionRemaining || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>ANIMALS PROTECTED:</span>
                <span className={statsUpdating ? 'stats-updating' : ''}>{cleanupStats.animalsProtected}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Middle side panels */}
      <div className={`flex justify-between items-center flex-1 my-6 transition-opacity duration-500 ${hideDuringTour ? 'opacity-0' : 'opacity-100'}`}>
        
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

        {/* Interior navigation: breadcrumb + mini-map */}
        {currentRoom && (
          <div className="holo-panel p-4 pointer-events-auto flex flex-col gap-3 absolute left-1/2 -translate-x-1/2 bottom-32 min-w-[320px]">
            <div className="text-xs holo-text font-mono tracking-widest border-b border-[#00E5FF]/30 pb-2">
              <span className="opacity-60">EXTERIOR</span>
              <span className="opacity-60 mx-1">//</span>
              <span className="opacity-60">INTERIOR</span>
              <span className="opacity-60 mx-1">//</span>
              <span className="text-[#00E5FF]">{getRoom(currentRoom)?.name.toUpperCase()}</span>
            </div>
            {/* Mini-map: submarine silhouette with room markers */}
            <svg viewBox="0 0 160 40" className="w-full h-10">
              <ellipse cx="80" cy="20" rx="70" ry="13" fill="none" stroke="#00E5FF" strokeOpacity="0.4" strokeWidth="1" />
              <path d="M 40 7 L 55 2 L 55 7" fill="none" stroke="#00E5FF" strokeOpacity="0.4" strokeWidth="1" />
              {ROOMS.map(room => {
                // Map sub-relative X (-6..+7.5) to svg X (bow on the right)
                const x = 80 + (room.center[0] / 7.5) * 62;
                const active = room.id === currentRoom;
                return (
                  <g key={room.id}>
                    <circle cx={x} cy={20} r={active ? 5 : 3.5} fill={active ? '#00E5FF' : 'transparent'} stroke="#00E5FF" strokeWidth="1">
                      {active && <animate attributeName="r" values="4;6;4" dur="1.5s" repeatCount="indefinite" />}
                    </circle>
                  </g>
                );
              })}
            </svg>
            <div className="flex gap-2">
              {ROOMS.map(room => (
                <button
                  key={room.id}
                  onClick={() => setCurrentRoom(room.id)}
                  className={`holo-button px-2 py-1.5 text-[10px] flex-1 whitespace-nowrap ${currentRoom === room.id ? 'active' : ''}`}
                >
                  {room.name.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentRoom(null)}
              className="holo-button px-3 py-1.5 text-[10px] font-bold tracking-widest"
            >
              ← EXIT TO EXTERIOR
            </button>
          </div>
        )}

        {/* Selected Animal Card */}
        {selectedAnimal && (
          <div className="pointer-events-auto absolute right-6 top-48">
            <AnimalCard animal={selectedAnimal} />
          </div>
        )}
      </div>

      {/* Bottom Layout */}
      <div className={`flex justify-between items-end transition-opacity duration-500 ${hideDuringTour ? 'opacity-0' : 'opacity-100'}`}>
        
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
              onClick={() => { setCurrentRoom(null); setCameraPreset(preset); }}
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
