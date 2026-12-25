import { useCallback, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(callback) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeToReducedMotion, getReducedMotion);
}

/**
 * Returns a scrollTo(target) function that uses Lenis when it's running
 * and falls back to native scrolling otherwise.
 * `target` can be a number (px), a CSS selector, or an element.
 */
export function useScrollTo() {
  const lenis = useLenis();

  return useCallback(
    (target, { offset = -88, immediate = false } = {}) => {
      if (lenis) {
        // The page may have just changed height (e.g. after a route change);
        // re-measure so Lenis doesn't clamp the scroll to the old limit.
        lenis.resize();
        lenis.scrollTo(target, {
          offset,
          immediate,
          duration: 1.1,
          force: true,
        });
        return;
      }

      const behavior = immediate || getReducedMotion() ? "auto" : "smooth";
      if (typeof target === "number") {
        window.scrollTo({ top: target, behavior });
        return;
      }

      const element =
        typeof target === "string" ? document.querySelector(target) : target;
      if (!element) return;
      const top = element.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top, behavior });
    },
    [lenis],
  );
}
