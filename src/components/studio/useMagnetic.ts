import { useEffect, useRef } from "react";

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

    const container = containerRef.current;
    const inner = innerRef.current;
    if (!container || !inner) return;

    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mql.matches) return;

    // Single rAF-driven damped spring loop writing transform directly (zero animation churn).
    let cachedRect: DOMRect | null = null;
    let rafId: number | null = null;
    let lastTime = 0;

    let ox = 0, oy = 0, ovx = 0, ovy = 0;
    let ix = 0, iy = 0, ivx = 0, ivy = 0;
    let tox = 0, toy = 0, tix = 0, tiy = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Critically-damped spring constants
      const ok = 280;
      const od = 24;
      const ik = 320;
      const id = 26;

      ovx += ((tox - ox) * ok - ovx * od) * dt;
      ovy += ((toy - oy) * ok - ovy * od) * dt;
      ox += ovx * dt;
      oy += ovy * dt;

      ivx += ((tix - ix) * ik - ivx * id) * dt;
      ivy += ((tiy - iy) * ik - ivy * id) * dt;
      ix += ivx * dt;
      iy += ivy * dt;

      const settled =
        Math.abs(tox - ox) < 0.04 &&
        Math.abs(toy - oy) < 0.04 &&
        Math.abs(ovx) < 0.04 &&
        Math.abs(ovy) < 0.04 &&
        Math.abs(tix - ix) < 0.04 &&
        Math.abs(tiy - iy) < 0.04 &&
        Math.abs(ivx) < 0.04 &&
        Math.abs(ivy) < 0.04;

      if (settled) {
        ox = tox;
        oy = toy;
        ix = tix;
        iy = tiy;
        ovx = ovy = ivx = ivy = 0;
        container.style.transform =
          tox === 0 && toy === 0 ? "" : `translate3d(${tox}px, ${toy}px, 0)`;
        inner.style.transform =
          tix === 0 && tiy === 0 ? "" : `translate3d(${tix}px, ${tiy}px, 0)`;
        rafId = null;
        return;
      }

      container.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
      inner.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
      rafId = requestAnimationFrame(step);
    };

    const wake = () => {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    };

    const invalidateRect = () => {
      cachedRect = null;
    };

    const handleMouseEnter = () => {
      cachedRect = container.getBoundingClientRect();
      window.addEventListener("scroll", invalidateRect, { passive: true });
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = cachedRect ?? container.getBoundingClientRect();
      cachedRect = rect;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = e.clientX - centerX;
      const deltaY = e.clientY - centerY;

      tox = Math.max(-outerLimit, Math.min(outerLimit, 0.15 * deltaX));
      toy = Math.max(-outerLimit, Math.min(outerLimit, 0.15 * deltaY));
      tix = Math.max(-innerLimit, Math.min(innerLimit, 0.25 * deltaX));
      tiy = Math.max(-innerLimit, Math.min(innerLimit, 0.25 * deltaY));
      wake();
    };

    const handleMouseLeave = () => {
      cachedRect = null;
      window.removeEventListener("scroll", invalidateRect);
      tox = 0;
      toy = 0;
      tix = 0;
      tiy = 0;
      wake();
    };

    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("scroll", invalidateRect);
      if (rafId !== null) cancelAnimationFrame(rafId);
      container.style.transform = "";
      inner.style.transform = "";
    };
  }, [outerLimit, innerLimit, enabled]);

  return { containerRef, innerRef };
}
