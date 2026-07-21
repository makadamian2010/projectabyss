import { useEffect, useRef } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';
import { getTourStopAtProgress, TOUR_STOPS } from './tourStops';

/**
 * Virtual scroll controller for the guided tour.
 *
 * Listens to wheel / touch / keyboard input directly on the window instead of
 * using a DOM scroll container — the R3F canvas sits on top of everything and
 * would swallow scroll events from a proxy layer. A rAF loop applies easing so
 * the camera glide feels cinematic regardless of input device.
 */
const VIRTUAL_MAX = 6000; // total virtual scroll distance in px

export function ScrollTourController() {
  const tourActive = useAbyssStore(s => s.tourActive);
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);

  const target = useRef(0);      // where the user has scrolled to
  const current = useRef(0);     // eased position
  const touchY = useRef<number | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    if (!tourActive || freeRoamActive) return;

    const { setTourProgress, setCurrentTourStop, setFreeRoamActive, setTourActive, tourProgress } = useAbyssStore.getState();

    // Initialize from the store so returning to the tour restarts cleanly
    // instead of resuming from a stale internal position.
    target.current = tourProgress * VIRTUAL_MAX;
    current.current = tourProgress * VIRTUAL_MAX;

    const clamp = (v: number) => Math.max(0, Math.min(VIRTUAL_MAX, v));

    const onWheel = (e: WheelEvent) => {
      // Normalize delta across devices (line vs pixel mode)
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      target.current = clamp(target.current + delta);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchY.current = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY.current === null) return;
      const y = e.touches[0].clientY;
      target.current = clamp(target.current + (touchY.current - y) * 2.2);
      touchY.current = y;
    };
    const onTouchEnd = () => { touchY.current = null; };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') target.current = clamp(target.current + 260);
      if (e.key === 'ArrowUp' || e.key === 'PageUp') target.current = clamp(target.current - 260);
    };

    const tick = () => {
      // Cinematic easing toward the scrolled target
      current.current += (target.current - current.current) * 0.08;
      const progress = current.current / VIRTUAL_MAX;

      setTourProgress(progress);
      setCurrentTourStop(getTourStopAtProgress(progress));

      // Release into free roam at the very end of the tour
      if (progress > 0.98 && target.current >= VIRTUAL_MAX - 1) {
        // Enter the SAME exploration state as "Skip to Explore":
        // tour off + free roam on, so the full HUD/controls initialize
        // identically regardless of entry path.
        setTourActive(false);
        setFreeRoamActive(true);
        return; // stop the loop; effect cleanup runs via state change
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKey);
    };
  }, [tourActive, freeRoamActive]);

  return null;
}

export const TOUR_STOP_COUNT = TOUR_STOPS.length;
