import { useAbyssStore } from '../store/useAbyssStore';

export function AboutPage() {
  const showAbout = useAbyssStore(s => s.showAbout);
  const setShowAbout = useAbyssStore(s => s.setShowAbout);
  
  if (!showAbout) return null;
  
  return (
    <div 
      className="fixed inset-0 z-40 bg-[#020b18]/95 backdrop-blur-lg flex items-center justify-center p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowAbout(false);
      }}
    >
      <div className="about-overlay holo-panel p-8 max-w-3xl w-full relative">
        {/* Close button */}
        <button
          onClick={() => setShowAbout(false)}
          className="absolute top-4 right-4 holo-button px-3 py-1 text-xs"
        >
          CLOSE
        </button>
        
        {/* Header */}
        <div className="mb-8">
          <h1 
            className="text-4xl font-bold tracking-[0.2em] holo-text mb-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            PROJECT ABYSS
          </h1>
          <div className="h-[2px] w-32 bg-gradient-to-r from-[#00E5FF] to-transparent"></div>
        </div>
        
        {/* Content */}
        <div className="space-y-6 text-[#00E5FF]/80 font-mono text-sm leading-relaxed">
          <p className="text-base">
            An immersive browser-based deep-ocean exploration experience built for judges who deserve to see something unforgettable.
          </p>
          
          <div>
            <h2 className="text-lg font-bold text-[#00E5FF] mb-2 tracking-wider">THE MISSION</h2>
            <p>
              Project Abyss is a cinematic 3D submarine simulator that blurs the line between website and documentary. 
              Scroll through a guided tour of the DSV Abyss, a next-generation deep-submergence vehicle designed for 
              extreme ocean exploration. Then take manual control and pilot the submarine yourself through the hadal zone, 
              discovering marine life and deploying AI-powered cleanup systems to restore ocean health.
            </p>
          </div>
          
          <div>
            <h2 className="text-lg font-bold text-[#00E5FF] mb-2 tracking-wider">THE TECH</h2>
            <p>
              Built entirely in React Three Fiber with custom camera systems, scroll-driven cinematics, 
              WASD submarine piloting, real-time 3D control panels, holographic UI overlays, and live cleanup stats. 
              Performance-optimized to run smoothly on laptops with no loading screens or cuts between interior and exterior views.
            </p>
          </div>
          
          <div>
            <h2 className="text-lg font-bold text-[#00E5FF] mb-2 tracking-wider">THE VISION</h2>
            <p>
              The ocean covers 70% of our planet, yet we've explored less than 5% of it. Project Abyss imagines 
              a future where advanced submersibles unlock the mysteries of the deep while actively protecting marine ecosystems. 
              This experience demonstrates that interactive storytelling can be just as powerful as traditional documentary film.
            </p>
          </div>
          
          <div className="pt-6 border-t border-[#00E5FF]/20">
            <h2 className="text-lg font-bold text-[#00E5FF] mb-3 tracking-wider">CREATED BY</h2>
            <div className="space-y-2">
              <p className="text-base font-bold text-[#00E5FF]">Mohammad Ali Khan</p>
              <p>High School Student, Bay Area, California</p>
              <p className="text-xs opacity-60 mt-4">
                Built for a 3D website hackathon with a single goal: create something judges remember days after they close the tab.
              </p>
            </div>
          </div>
          
          <div className="pt-6 space-y-2 text-xs opacity-60">
            <p>FEATURES: Scroll-driven cinematic tour • WASD submarine piloting • Real-time 3D control panels • AI cleanup mode with live stats • Interior exploration with three rooms • Marine life with scientific data • Multiple vision modes</p>
            <p>TECH STACK: React Three Fiber • Three.js • Zustand • PostProcessing • Orbitron + Space Mono</p>
          </div>
        </div>
        
        {/* Footer CTA */}
        <div className="mt-8 pt-6 border-t border-[#00E5FF]/20 flex justify-center">
          <button
            onClick={() => setShowAbout(false)}
            className="holo-button px-6 py-3 text-sm font-bold tracking-wider"
          >
            RETURN TO EXPERIENCE
          </button>
        </div>
      </div>
    </div>
  );
}
