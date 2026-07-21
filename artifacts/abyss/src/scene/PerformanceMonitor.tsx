import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { useAbyssStore } from '../store/useAbyssStore';

export function PerformanceMonitor() {
  const setQuality = useAbyssStore(s => s.setQuality);
  const gl = useThree(s => s.gl);
  
  const framesRef = useRef(0);
  const startTimeRef = useRef(performance.now());
  const tierRef = useRef(3); // 3: High, 2: Medium, 1: Low
  const lastDropTimeRef = useRef(0);
  
  // Initialize tier based on device capability
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches || ('ontouchstart' in window);
    if (isMobile) {
      tierRef.current = 2; // Start at medium on mobile
      setQuality('medium');
      gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    } else {
      tierRef.current = 3;
      setQuality('high');
      gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }
  }, [gl, setQuality]);

  useFrame(() => {
    framesRef.current++;
    const now = performance.now();
    const elapsed = now - startTimeRef.current;
    
    // Check every 2 seconds
    if (elapsed > 2000) {
      const fps = (framesRef.current / elapsed) * 1000;
      
      // Step down with cooldown
      if (fps < 30 && tierRef.current > 1 && (now - lastDropTimeRef.current) > 5000) {
        const newTier = tierRef.current - 1;
        tierRef.current = newTier;
        lastDropTimeRef.current = now;
        
        setQuality(newTier === 2 ? 'medium' : 'low');
        gl.setPixelRatio(newTier === 2 ? 1.5 : 1);
        console.log(`[Perf] Dropping quality to tier ${newTier} (FPS: ${fps.toFixed(1)})`);
      }
      
      framesRef.current = 0;
      startTimeRef.current = now;
    }
  });

  return null;
}
