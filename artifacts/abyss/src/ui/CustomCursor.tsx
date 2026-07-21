import { useEffect, useRef } from 'react';

/**
 * Bioluminescent underwater cursor.
 * - Soft cyan glow that always tracks the pointer (inner dot = responsive, outer glow = slight inertia)
 * - Shimmer ring that drifts behind the cursor like light through water
 * - Grows/brightens over interactive elements (DOM buttons/links, or when the 3D scene sets cursor:pointer)
 * - Sonar ripple pulse on click
 * - Disabled automatically on touch-only devices
 */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Skip entirely on touch-only devices and for users preferring reduced motion
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.documentElement.classList.add('abyss-cursor-active');

    const dot = dotRef.current!;
    const glow = glowRef.current!;
    const ring = ringRef.current!;
    const root = rootRef.current!;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let gx = mx, gy = my; // glow (inertia)
    let rx = mx, ry = my; // ring (more inertia)
    let visible = false;
    let hovering = false;
    let raf = 0;

    const INTERACTIVE_SEL =
      'button, a, [role="button"], input, select, textarea, label, [data-cursor-interactive]';

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        root.style.opacity = '1';
        // snap trailing elements so they don't fly across the screen
        gx = rx = mx;
        gy = ry = my;
      }
      const el = e.target as Element | null;
      const domInteractive = !!el?.closest?.(INTERACTIVE_SEL);
      hovering = domInteractive;
    };

    const onLeave = () => {
      visible = false;
      root.style.opacity = '0';
    };

    const onDown = (e: PointerEvent) => {
      // Sonar ripple pulse
      const ripple = document.createElement('div');
      ripple.className = 'abyss-cursor-ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      root.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    };

    let running = false;

    const tick = () => {
      // Pause the loop entirely when hidden or pointer left the window
      if (!visible || document.hidden) {
        running = false;
        return;
      }

      // 3D scene hover: scene meshes set body cursor to pointer on hoverable objects
      const sceneHover = document.body.style.cursor === 'pointer';
      const active = hovering || sceneHover;

      gx += (mx - gx) * 0.22;
      gy += (my - gy) * 0.22;
      rx += (mx - rx) * 0.1;
      ry += (my - ry) * 0.1;

      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%) scale(${active ? 1.6 : 1})`;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${active ? 1.35 : 1})`;

      glow.style.opacity = active ? '1' : '0.75';
      ring.style.opacity = active ? '0.9' : '0.35';

      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onMoveAndStart = (e: PointerEvent) => {
      onMove(e);
      start();
    };

    const onVisibility = () => {
      if (!document.hidden && visible) start();
    };

    window.addEventListener('pointermove', onMoveAndStart, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMoveAndStart);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      document.documentElement.classList.remove('abyss-cursor-active');
    };
  }, []);

  return (
    <div ref={rootRef} className="abyss-cursor-root" aria-hidden="true">
      <div ref={glowRef} className="abyss-cursor-glow" />
      <div ref={ringRef} className="abyss-cursor-ring" />
      <div ref={dotRef} className="abyss-cursor-dot" />
    </div>
  );
}
