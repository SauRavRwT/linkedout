import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { usePrefersReducedMotion } from "./use-scroll-to.js";

const lenisOptions = {
  lerp: 0.1,
  smoothWheel: true,
  // Touch devices keep their native, momentum-based scrolling.
  syncTouch: false,
};

/**
 * Smooth, inertial page scrolling powered by Lenis.
 * Disabled entirely for people who prefer reduced motion.
 */
export function SmoothScroll({ children }) {
  const reducedMotion = usePrefersReducedMotion();
  if (reducedMotion) return children;

  return (
    <ReactLenis root options={lenisOptions}>
      {children}
    </ReactLenis>
  );
}
