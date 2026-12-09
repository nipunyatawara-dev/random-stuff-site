"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { clearLenisInstance, setLenisInstance } from "@/lib/lenis";

export default function PageClientWrapper({ children }: { children: React.ReactNode }) {
  // Defer offline precaching until the page's initial resources have loaded.
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      let cancelled = false;
      let idleId: number | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const register = () => {
        if (!cancelled) navigator.serviceWorker.register("/sw.js").catch(() => {});
      };
      const schedule = () => {
        if ("requestIdleCallback" in window) {
          idleId = window.requestIdleCallback(register, { timeout: 3000 });
        } else {
          timer = setTimeout(register, 1000);
        }
      };
      if (document.readyState === "complete") schedule();
      else window.addEventListener("load", schedule, { once: true });
      return () => {
        cancelled = true;
        window.removeEventListener("load", schedule);
        if (idleId !== undefined) window.cancelIdleCallback(idleId);
        if (timer !== undefined) clearTimeout(timer);
      };
    }
  }, []);

  // Desktop-only Lenis smooth scrolling with an idle-stopping rAF loop.
  // Touch / mobile devices keep native OS momentum scrolling.
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouchOrMobile =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(max-width: 767px)").matches;
    if (prefersReducedMotion || isTouchOrMobile) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      syncTouch: false,
    });

    let rafId: number | null = null;
    let idleFrames = 0;

    const tick = (time: number) => {
      lenis.raf(time);
      const isMoving = lenis.isScrolling || Math.abs(lenis.velocity) > 0.01;
      idleFrames = isMoving ? 0 : idleFrames + 1;
      if (idleFrames < 8 && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const wake = () => {
      idleFrames = 0;
      if (rafId === null && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setLenisInstance(lenis, wake);

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        wake();
      }
    };

    window.addEventListener("wheel", wake, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("keydown", wake, { passive: true });
    window.addEventListener("resize", wake, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearLenisInstance(lenis);
      lenis.destroy();
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", wake);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("resize", wake);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return <>{children}</>;
}
