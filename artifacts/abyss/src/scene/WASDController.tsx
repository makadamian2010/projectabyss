import { useEffect, useRef } from 'react';
import { useAbyssStore } from '../store/useAbyssStore';

export function WASDController() {
  const freeRoamActive = useAbyssStore(s => s.freeRoamActive);
  const setSubmarineMovement = useAbyssStore(s => s.setSubmarineMovement);
  
  const keysPressed = useRef<Set<string>>(new Set());
  
  useEffect(() => {
    if (!freeRoamActive) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'q', 'c', ' ', 'shift'].includes(key)) {
        e.preventDefault();
        keysPressed.current.add(key);
        updateMovement();
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current.delete(key);
      updateMovement();
    };
    
    const updateMovement = () => {
      const keys = keysPressed.current;
      
      // Forward/backward
      let forward = 0;
      if (keys.has('w')) forward += 1;
      if (keys.has('s')) forward -= 1;
      
      // Turn left/right
      let turn = 0;
      if (keys.has('a')) turn += 1;
      if (keys.has('d')) turn -= 1;
      
      // Depth (Q up, E down, Space up, Shift down)
      let depth = 0;
      if (keys.has('q') || keys.has(' ')) depth += 1;
      // 'E' is reserved for pollution collection; use C or Shift to dive
      if (keys.has('c') || keys.has('shift')) depth -= 1;
      
      setSubmarineMovement({ forward, turn, depth });
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // Clear on unmount
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      setSubmarineMovement({ forward: 0, turn: 0, depth: 0 });
    };
  }, [freeRoamActive, setSubmarineMovement]);
  
  return null;
}
