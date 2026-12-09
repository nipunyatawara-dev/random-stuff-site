import { useEffect, useRef } from "react";
import { animate, type AnimationPlaybackControls } from "framer-motion";

export interface UseMagneticOptions {
  /** Proximity padding in px outside the button bounds to trigger magnetic attraction (default: 40) */
  proximity?: number;
  /** Maximum displacement of the outer button shell in px (default: 3) */
  outerLimit?: number;
  /** Maximum displacement of the inner icon and text in px (default: 5) */
  innerLimit?: number;
  /** Spring duration hint for outer shell in seconds (default: 1.0) */
  outerDuration?: number;
  /** Spring duration hint for inner content in seconds (default: 0.8) */
  innerDuration?: number;
  /** Whether the magnetic effect is active (default: true) */
  enabled?: boolean;
}

export function useMagnetic({
  outerLimit = 3,
  innerLimit = 5,
  enabled = true,
}: UseMagneticOptions = {}) {
  const containerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const container = containerRef.current;
    const inner = innerRef.current;
    if (!container || !inner) return;

    const effectiveOuterLimit = isReduced ? Math.min(outerLimit, 1.5) : outerLimit;
    const effectiveInnerLimit = isReduced ? Math.min(innerLimit, 2) : innerLimit;

    const outerTransition = isReduced
      ? { duration: 0.2, ease: "easeOut" as const }
      : { type: "spring" as const, stiffness: 260, damping: 18, mass: 0.5 };
    const innerTransition = isReduced
      ? { duration: 0.18, ease: "easeOut" as const }
      : { type: "spring" as const, stiffness: 300, damping: 20, mass: 0.45 };

    let cachedRect: DOMRect | null = null;
    let outerAnim: AnimationPlaybackControls | null = null;
    let innerAnim: AnimationPlaybackControls | null = null;

    const moveTo = (ox: number, oy: number, ix: number, iy: number) => {
      outerAnim?.stop();
      innerAnim?.stop();
      outerAnim = animate(container, { x: ox, y: oy }, outerTransition);
      innerAnim = animate(inner, { x: ix, y: iy }, innerTransition);
    };

    // Measure once on pointer entry instead of forcing layout reads every mousemove frame.
    const handleMouseEnter = () => {
      cachedRect = container.getBoundingClientRect();
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = cachedRect ?? container.getBoundingClientRect();
      cachedRect = rect;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = e.clientX - centerX;
      const deltaY = e.clientY - centerY;

      const ox = Math.max(-effectiveOuterLimit, Math.min(effectiveOuterLimit, 0.15 * deltaX));
      const oy = Math.max(-effectiveOuterLimit, Math.min(effectiveOuterLimit, 0.15 * deltaY));
      const ix = Math.max(-effectiveInnerLimit, Math.min(effectiveInnerLimit, 0.25 * deltaX));
      const iy = Math.max(-effectiveInnerLimit, Math.min(effectiveInnerLimit, 0.25 * deltaY));

      moveTo(ox, oy, ix, iy);
    };

    const handleMouseLeave = () => {
      cachedRect = null;
      moveTo(0, 0, 0, 0);
    };

    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      outerAnim?.stop();
      innerAnim?.stop();
      container.style.transform = "";
      inner.style.transform = "";
    };
  }, [outerLimit, innerLimit, enabled]);

  return { containerRef, innerRef };
}
