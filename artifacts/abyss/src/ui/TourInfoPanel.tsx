import { useAbyssStore } from '../store/useAbyssStore';
import { TOUR_STOPS } from '../scene/tourStops';
import { useState, useEffect } from 'react';

export function TourInfoPanel() {
  const tourActive = useAbyssStore(s => s.tourActive);
  const currentTourStop = useAbyssStore(s => s.currentTourStop);
  const tourProgress = useAbyssStore(s => s.tourProgress);
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const [visible, setVisible] = useState(true);
  
  useEffect(() => {
    // Fade out/in when stop changes
    setVisible(false);
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, [currentTourStop]);
  
  if (!tourActive || freeRoamActive) return null;
  
  const stop = TOUR_STOPS[currentTourStop];
  if (!stop) return null;
  
  return (
    <>
      {/* Tour info panel */}
      <div className={`fixed left-1/2 -translate-x-1/2 bottom-32 z-30 pointer-events-none transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="tour-info-panel holo-panel p-6 max-w-xl">
          <h2 
            className="text-2xl font-bold tracking-[0.2em] holo-text mb-3"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {stop.title}
          </h2>
          <p className="text-sm text-[#00E5FF]/80 leading-relaxed font-mono">
            {stop.description}
          </p>
        </div>
      </div>
      
      {/* Progress indicator */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
        <div className="flex flex-col items-center gap-2">
          <div className="text-[10px] font-mono text-[#00E5FF]/60 tracking-widest">
            SCROLL TO CONTINUE
          </div>
          <div className="w-64 h-1 bg-black/50 border border-[#00E5FF]/30 overflow-hidden">
            <div 
              className="tour-progress-bar h-full bg-[#00E5FF]"
              style={{ width: `${tourProgress * 100}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-[#00E5FF]/60">
            {currentTourStop + 1} / {TOUR_STOPS.length}
          </div>
        </div>
      </div>
    </>
  );
}
