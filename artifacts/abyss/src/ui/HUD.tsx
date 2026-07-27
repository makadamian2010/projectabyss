import { useEffect, useState, useRef } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';
import { AnimalCard } from './AnimalCard';
import { ROOMS, getRoom } from '../scene/interiorRooms';
import { getTerminal } from '../scene/terminals';
import { OCEAN_REGIONS } from '../scene/regions';
import { useIsMobile } from '../hooks/use-mobile';
import { AudioControls } from './AudioControls';

const PRESETS = ['Front', 'Rear', 'Top', 'Cockpit', 'Observation Dome', 'Thrusters', 'Drone Bay', 'Wide'];
const VISION_MODES = ['normal', 'sonar', 'nightvision', 'ai'] as const;

export function HUD() {
  const isMobile = useIsMobile();
  return isMobile ? <MobileHUD /> : <DesktopHUD />;
}

/** Simulated telemetry + cleanup stat ticking + region-name toasts (shared) */
function useHudState() {
  const cleanupActive = useAbyssStore(s => s.cleanupActive);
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

  const regionData = currentRegion ? OCEAN_REGIONS.find(r => r.id === currentRegion) : null;

  return { depth, pressure, temp, statsUpdating, showRegionName, regionData, tourActive };
}

function CleanupStats({ statsUpdating, compact }: { statsUpdating: boolean; compact?: boolean }) {
  const cleanupStats = useAbyssStore(s => s.cleanupStats);
  return (
    <div className={`flex flex-col w-full font-mono holo-text ${compact ? 'gap-1.5 text-[10px] mt-2' : 'gap-2 text-xs mt-2'}`}>
      <div className="flex justify-between">
        <span>OCEAN HEALTH:</span>
        <span className={`text-[#00E5FF] ${statsUpdating ? 'stats-updating' : ''}`}>{cleanupStats.oceanHealth.toFixed(1)}%</span>
      </div>
      <div className={`w-full bg-black/50 border border-[#00E5FF]/30 ${compact ? 'h-1.5' : 'h-2'}`}>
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
  );
}

/** Detail panel opened by clicking an in-world terminal (holo screen/console) */
function TerminalPanel({ compact }: { compact?: boolean }) {
  const activeTerminal = useAbyssStore(s => s.activeTerminal);
  const setActiveTerminal = useAbyssStore(s => s.setActiveTerminal);
  const terminal = getTerminal(activeTerminal);
  if (!terminal) return null;

  return (
    <div className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 z-20 ${compact ? 'top-16 w-[min(92vw,360px)] max-h-[70vh]' : 'top-1/2 -translate-y-1/2 w-[420px] max-h-[80vh]'}`}>
      <div className="holo-panel p-4 font-mono flex flex-col gap-3 overflow-y-auto max-h-[inherit] animate-fade-in" style={{ borderColor: `${terminal.color}66` }}>
        <div className="flex items-start justify-between gap-3 border-b pb-2" style={{ borderColor: `${terminal.color}4D` }}>
          <div className="min-w-0">
            <div className="text-[9px] tracking-widest opacity-60 truncate">{terminal.subtitle}</div>
            <div className="text-sm font-bold tracking-widest holo-text" style={{ color: terminal.color, fontFamily: 'var(--font-display)' }}>
              {terminal.name}
            </div>
          </div>
          <button
            aria-label="Close terminal"
            onClick={() => setActiveTerminal(null)}
            className="holo-button px-2 py-1 text-xs shrink-0"
          >
            ✕
          </button>
        </div>

        {terminal.sections.map(section => (
          <div key={section.heading}>
            <div className="text-[9px] tracking-widest opacity-60 border-b border-[#00E5FF]/20 pb-1 mb-1.5" style={{ color: terminal.color }}>
              {section.heading}
            </div>
            <div className="flex flex-col gap-1 text-[11px] holo-text">
              {section.lines.map(line => (
                <div key={line.label} className="flex justify-between gap-3">
                  <span className="opacity-70">{line.label}:</span>
                  <span className={line.highlight ? '' : 'opacity-80'} style={line.highlight ? { color: terminal.color } : undefined}>
                    {line.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {terminal.log && (
          <div>
            <div className="text-[9px] tracking-widest opacity-60 border-b border-[#00E5FF]/20 pb-1 mb-1.5" style={{ color: terminal.color }}>
              LOG STREAM
            </div>
            <div className="flex flex-col gap-1 text-[10px] holo-text opacity-80">
              {terminal.log.map(entry => (
                <div key={entry} className="truncate">▸ {entry}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- MOBILE HUD ----------------------------- */

function MobileHUD() {
  const { visionMode, setVisionMode, cleanupActive, setCleanupActive, cameraPreset, setCameraPreset, selectedAnimal, currentRoom, setCurrentRoom } = useAbyssStore();
  const { depth, statsUpdating, showRegionName, regionData, tourActive } = useHudState();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="absolute inset-0 pointer-events-none z-10 hud-safe">
      {/* Region name toast */}
      {showRegionName && regionData && !tourActive && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-none max-w-[90vw]">
          <div className="holo-panel p-3 text-center animate-fade-in">
            <div className="text-[10px] opacity-60 tracking-widest mb-1">ENTERING REGION</div>
            <div className="text-base font-bold tracking-wider holo-text" style={{ fontFamily: 'var(--font-display)' }}>
              {regionData.name.toUpperCase()}
            </div>
          </div>
        </div>
      )}

      {/* Top bar: title + depth + menu toggle (hidden during tour) */}
      <div className={`absolute top-0 left-0 right-0 flex items-center justify-between gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] transition-opacity duration-500 ${tourActive && !menuOpen ? 'opacity-0' : 'opacity-100'}`}>
        <div className="holo-panel px-3 py-2 holo-text font-mono text-[11px] flex items-center gap-2 pointer-events-auto min-w-0">
          <span className="w-2 h-2 bg-[#00E5FF] animate-pulse shrink-0"></span>
          <span className="font-bold tracking-widest truncate">ABYSS</span>
          <span className="opacity-70 whitespace-nowrap">{depth.toFixed(0)}m</span>
        </div>
        <button
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen(o => !o)}
          className="holo-button pointer-events-auto w-11 h-11 flex flex-col items-center justify-center gap-[5px] shrink-0"
        >
          {menuOpen ? (
            <span className="text-lg leading-none">✕</span>
          ) : (
            <>
              <span className="block w-5 h-[2px] bg-[#00E5FF]"></span>
              <span className="block w-5 h-[2px] bg-[#00E5FF]"></span>
              <span className="block w-5 h-[2px] bg-[#00E5FF]"></span>
            </>
          )}
        </button>
      </div>

      {/* Slide-in menu drawer */}
      {menuOpen && (
        <div className="absolute inset-x-0 top-14 bottom-0 pointer-events-auto overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="holo-panel p-4 flex flex-col gap-4 font-mono">
            {/* Sound */}
            <div>
              <div className="text-[10px] text-[#00E5FF]/70 tracking-widest border-b border-[#00E5FF]/30 pb-1 mb-2">SOUND</div>
              <AudioControls compact />
            </div>

            {/* Optics */}
            <div>
              <div className="text-[10px] text-[#00E5FF]/70 tracking-widest border-b border-[#00E5FF]/30 pb-1 mb-2">OPTICS MODE</div>
              <div className="grid grid-cols-2 gap-2">
                {VISION_MODES.map(mode => (
                  <button
                    key={mode}
                    onClick={() => setVisionMode(mode)}
                    className={`holo-button px-2 py-2.5 text-[10px] ${visionMode === mode ? 'active' : ''}`}
                  >
                    {mode.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera presets */}
            <div>
              <div className="text-[10px] text-[#00E5FF]/70 tracking-widest border-b border-[#00E5FF]/30 pb-1 mb-2">CAMERA</div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map(preset => (
                  <button
                    key={preset}
                    onClick={() => { setCurrentRoom(null); setCameraPreset(preset); setMenuOpen(false); }}
                    className={`holo-button px-2 py-2.5 text-[10px] ${cameraPreset === preset && !currentRoom ? 'active' : ''}`}
                  >
                    {preset.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Interior rooms */}
            <div>
              <div className="text-[10px] text-[#00E5FF]/70 tracking-widest border-b border-[#00E5FF]/30 pb-1 mb-2">INTERIOR</div>
              <div className="grid grid-cols-2 gap-2">
                {ROOMS.map(room => (
                  <button
                    key={room.id}
                    onClick={() => { setCurrentRoom(room.id); setMenuOpen(false); }}
                    className={`holo-button px-2 py-2.5 text-[10px] ${currentRoom === room.id ? 'active' : ''}`}
                  >
                    {room.name.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Cleanup */}
            <div>
              <button
                className={`holo-button px-4 py-3 text-xs font-bold w-full ${cleanupActive ? 'active !text-[#00E5FF] !border-[#00E5FF]' : ''}`}
                onClick={() => setCleanupActive(!cleanupActive)}
              >
                {cleanupActive ? 'AI CLEANUP: ENGAGED' : 'INITIATE AI CLEANUP'}
              </button>
              {cleanupActive && <CleanupStats statsUpdating={statsUpdating} compact />}
            </div>
          </div>
        </div>
      )}

      {/* Bottom strip: room breadcrumb / exit (only in interior) */}
      {!menuOpen && currentRoom && (
        <div className="absolute bottom-0 left-0 right-0 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex justify-center">
          <div className="holo-panel px-3 py-2 pointer-events-auto flex items-center gap-3 font-mono max-w-full">
            <span className="text-[10px] holo-text text-[#00E5FF] truncate">{getRoom(currentRoom)?.name.toUpperCase()}</span>
            <button
              onClick={() => setCurrentRoom(null)}
              className="holo-button px-3 py-1.5 text-[10px] font-bold whitespace-nowrap shrink-0"
            >
              ← EXIT
            </button>
          </div>
        </div>
      )}

      {/* Terminal detail panel */}
      {!menuOpen && <TerminalPanel compact />}

      {/* Selected animal card */}
      {!menuOpen && selectedAnimal && (
        <div className="pointer-events-auto absolute left-2 right-2 top-16 flex justify-center hud-animal-card-mobile">
          <AnimalCard animal={selectedAnimal} />
        </div>
      )}
    </div>
  );
}

/* ----------------------------- DESKTOP HUD ----------------------------- */

function DesktopHUD() {
  const { visionMode, setVisionMode, cleanupActive, setCleanupActive, cameraPreset, setCameraPreset, selectedAnimal, currentRoom, setCurrentRoom } = useAbyssStore();
  const { depth, pressure, temp, statsUpdating, showRegionName, regionData, tourActive } = useHudState();

  // Hide most HUD during tour
  const hideDuringTour = tourActive;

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
          
          {cleanupActive && <CleanupStats statsUpdating={statsUpdating} />}
        </div>
      </div>

      {/* Middle side panels */}
      <div className={`flex justify-between items-center flex-1 my-6 transition-opacity duration-500 ${hideDuringTour ? 'opacity-0' : 'opacity-100'}`}>
        
        {/* Left side: Vision Mode */}
        <div className="holo-panel p-3 pointer-events-auto flex flex-col gap-2">
          <div className="text-xs text-[#00E5FF]/70 mb-2 tracking-widest border-b border-[#00E5FF]/30 pb-1">OPTICS MODE</div>
          {VISION_MODES.map(mode => (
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
            <div className="grid grid-cols-2 gap-2">
              {ROOMS.map(room => (
                <button
                  key={room.id}
                  onClick={() => setCurrentRoom(room.id)}
                  className={`holo-button px-2 py-1.5 text-[10px] whitespace-nowrap ${currentRoom === room.id ? 'active' : ''}`}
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

        {/* Terminal detail panel */}
        <TerminalPanel />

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
          {PRESETS.map(preset => (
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
