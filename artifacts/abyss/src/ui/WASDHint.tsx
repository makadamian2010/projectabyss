import { useState, useEffect } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';

export function WASDHint() {
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const [show, setShow] = useState(false);
  
  useEffect(() => {
    if (!freeRoamActive) {
      setShow(false);
      return;
    }
    
    setShow(true);
    const timer = setTimeout(() => setShow(false), 8000); // Show for 8 seconds
    return () => clearTimeout(timer);
  }, [freeRoamActive]);
  
  if (!show) return null;
  
  return (
    <div className="fixed left-1/2 -translate-x-1/2 top-32 z-30 pointer-events-none wasd-hint">
      <div className="holo-panel p-6 max-w-lg">
        <h3 
          className="text-xl font-bold tracking-[0.15em] holo-text mb-4 text-center"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          MANUAL CONTROL ENGAGED
        </h3>
        
        <div className="grid grid-cols-2 gap-6 text-xs font-mono text-[#00E5FF]/80">
          <div>
            <div className="text-[#00E5FF] font-bold mb-2 tracking-wider">MOVEMENT</div>
            <div className="space-y-1">
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">W</span> Forward</div>
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">S</span> Reverse</div>
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">A</span> Turn Left</div>
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">D</span> Turn Right</div>
            </div>
          </div>
          
          <div>
            <div className="text-[#00E5FF] font-bold mb-2 tracking-wider">DEPTH</div>
            <div className="space-y-1">
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">Q</span> Ascend</div>
              <div><span className="inline-block w-8 text-center bg-[#00E5FF]/20 border border-[#00E5FF]/40 rounded px-1 mr-2">C</span> Descend</div>
              <div className="text-[10px] opacity-60 mt-2">Or use SPACE / SHIFT</div>
              <div className="text-[10px] opacity-60 mt-1"><span className="text-[#00E5FF]">E</span> collects nearby pollution</div>
            </div>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-[#00E5FF]/20 text-center text-[10px] text-[#00E5FF]/60">
          Camera controls remain active. Click + drag to look around.
        </div>
      </div>
    </div>
  );
}
