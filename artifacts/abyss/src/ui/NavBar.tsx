import { useAbyssStore } from '../store/useAbyssStore';
import { useQuality } from '../hooks/useQuality';
import { AudioControls } from './AudioControls';
import { useIsMobile } from '../hooks/use-mobile';

export function NavBar() {
  const showAbout = useAbyssStore(s => s.showAbout);
  const setShowAbout = useAbyssStore(s => s.setShowAbout);
  const tourActive = useAbyssStore(s => s.tourActive);
  const setTourActive = useAbyssStore(s => s.setTourActive);
  const setFreeRoamActive = useAbyssStore(s => s.setFreeRoamActive);
  const setTourProgress = useAbyssStore(s => s.setTourProgress);
  const setCurrentTourStop = useAbyssStore(s => s.setCurrentTourStop);
  
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const freeCamActive = useAbyssStore(s => s.freeCamActive);
  const setFreeCamActive = useAbyssStore(s => s.setFreeCamActive);
  const quality = useQuality();
  const isMobile = useIsMobile();

  const handleSkipToExplore = () => {
    setTourActive(false);
    setFreeRoamActive(true);
    setFreeCamActive(false);
    setTourProgress(1);
    setCurrentTourStop(7);
  };

  const handleReturnToTour = () => {
    setFreeRoamActive(false);
    setFreeCamActive(false);
    setTourProgress(0);
    setCurrentTourStop(0);
    setTourActive(true);
  };
  
  return (
    <div className="absolute top-0 left-0 right-0 z-20 pointer-events-none">
      <div className="flex items-center justify-between p-4">
        {/* Logo / Title */}
        <div className="holo-panel px-5 py-3 pointer-events-auto">
          <h1 
            className="text-xl font-bold tracking-[0.3em] holo-text cursor-pointer hover:scale-105 transition-transform"
            style={{ fontFamily: 'var(--font-display)' }}
            onClick={() => setShowAbout(false)}
          >
            PROJECT ABYSS
          </h1>
        </div>
        
        {/* Nav Links */}
        <div className="flex gap-3 pointer-events-auto items-stretch">
          {!isMobile && <AudioControls />}

          {freeRoamActive && !quality.isTouch && (
            <button
              onClick={() => setFreeCamActive(!freeCamActive)}
              className={`holo-button px-4 py-2 text-xs font-bold tracking-wider ${freeCamActive ? 'border-cyan-400 text-cyan-400 bg-cyan-900/40' : ''}`}
            >
              {freeCamActive ? 'RETURN TO SUB' : 'FREE CAM'}
            </button>
          )}

          {tourActive && !freeRoamActive && (
            <button
              onClick={handleSkipToExplore}
              className="holo-button px-4 py-2 text-xs font-bold tracking-wider"
            >
              SKIP TO EXPLORE
            </button>
          )}

          {(freeRoamActive || !tourActive) && (
            <button
              onClick={handleReturnToTour}
              className="holo-button px-4 py-2 text-xs font-bold tracking-wider"
            >
              GUIDED TOUR
            </button>
          )}
          
          <button
            onClick={() => setShowAbout(!showAbout)}
            className={`holo-button px-4 py-2 text-xs font-bold tracking-wider ${showAbout ? 'active' : ''}`}
          >
            ABOUT
          </button>
        </div>
      </div>
    </div>
  );
}
