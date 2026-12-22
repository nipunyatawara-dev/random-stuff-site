"use client";

import React, { useEffect, useRef, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import {
  getScrollbarMetrics,
  isPageScrollLocked,
  subscribeScrollLock,
  type ScrollbarMetrics,
} from "@/lib/lenis";

const TRACK_PADDING = 3;

export default function CustomScrollbar() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartScrollRef = useRef(0);
  const lockedRef = useRef(false);

  const [isVisible, setIsVisible] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    // Match globals.css: only replace the native scrollbar on desktop fine-pointer viewports
    const mediaQuery = window.matchMedia("(min-width: 768px) and (pointer: fine)");
    if (!mediaQuery.matches) return;

    const applyThumb = (metrics: ScrollbarMetrics, locked: boolean) => {
      const thumb = thumbRef.current;
      const track = trackRef.current;
      if (!thumb) return;
      if (!metrics.scrollable && !locked) {
        setIsVisible(false);
        return;
      }
      setIsVisible(true);
      if (locked) {
        thumb.style.transform = `translate3d(0, ${TRACK_PADDING}px, 0)`;
        thumb.style.height = `${Math.max(0, window.innerHeight - TRACK_PADDING * 2)}px`;
        track?.setAttribute("aria-valuenow", "0");
      } else {
        thumb.style.transform = `translate3d(0, ${metrics.top}px, 0)`;
        thumb.style.height = `${metrics.height}px`;
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const pct = Math.round((window.scrollY / maxScroll) * 100);
        track?.setAttribute("aria-valuenow", String(Math.min(100, Math.max(0, pct))));
      }
    };

    const sync = () => {
      if (!mediaQuery.matches) {
        setIsVisible(false);
        return;
      }
      applyThumb(getScrollbarMetrics(), lockedRef.current);
    };

    let rafPending = false;
    const scheduleSync = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        sync();
      });
    };

    lockedRef.current = isPageScrollLocked();
    setIsLocked(lockedRef.current);
    sync();

    const unsubLock = subscribeScrollLock((locked) => {
      lockedRef.current = locked;
      setIsLocked(locked);
      if (mediaQuery.matches) {
        applyThumb(getScrollbarMetrics(), locked);
      }
    });

    const resizeObserver = new ResizeObserver(scheduleSync);
    if (document.body) resizeObserver.observe(document.body);

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });
    mediaQuery.addEventListener("change", scheduleSync);

    return () => {
      unsubLock();
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      mediaQuery.removeEventListener("change", scheduleSync);
    };
  }, []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lockedRef.current || e.target === thumbRef.current) return;
    const metrics = getScrollbarMetrics();
    if (!metrics.scrollable) return;
    const clickRatio = Math.min(
      1,
      Math.max(0, (e.clientY - TRACK_PADDING - metrics.height / 2) / Math.max(1, metrics.trackHeight - metrics.height)),
    );
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: clickRatio * maxScroll, behavior: "smooth" });
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lockedRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartYRef.current = e.clientY;
    dragStartScrollRef.current = window.scrollY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || lockedRef.current) return;
    const metrics = getScrollbarMetrics();
    const usableTrack = Math.max(1, metrics.trackHeight - metrics.height);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const deltaY = e.clientY - dragStartYRef.current;
    const nextScroll = dragStartScrollRef.current + (deltaY / usableTrack) * maxScroll;
    window.scrollTo({ top: Math.min(maxScroll, Math.max(0, nextScroll)), behavior: "auto" });
  };

  const handleThumbPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={trackRef}
      role="scrollbar"
      aria-label="Page scroll indicator"
      aria-controls="main-content"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      onPointerDown={handleTrackPointerDown}
      className={`custom-scrollbar-track fixed top-0 right-0 bottom-0 z-[45] w-[11px] hidden md:block select-none transition-opacity duration-200 ${
        isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        ref={thumbRef}
        onPointerDown={handleThumbPointerDown}
        onPointerMove={handleThumbPointerMove}
        onPointerUp={handleThumbPointerUp}
        onPointerCancel={handleThumbPointerUp}
        className={`custom-scrollbar-thumb absolute right-[2px] top-0 w-[7px] rounded-full ${
          isDragging
            ? "bg-[var(--studio-scrollbar-hover)]"
            : isLocked
              ? "bg-[var(--studio-scrollbar)] opacity-90 transition-[transform,height,background-color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "bg-[var(--studio-scrollbar)] hover:bg-[var(--studio-scrollbar-hover)] cursor-grab active:cursor-grabbing"
        }`}
        style={{ willChange: "transform" }}
      />
    </div>
  );
}

/**
 * Top-layer custom scrollbar rendered inside native <dialog> modals so the
 * scrollbar stays crisp above the modal backdrop and smoothly expands to fill
 * the entire viewport height (top to bottom) while the page cannot be scrolled,
 * then smoothly contracts back to the page's exact thumb position on close.
 */
export function ModalLockedScrollbar({
  initialMetrics,
  isClosing = false,
}: {
  initialMetrics: ScrollbarMetrics;
  isClosing?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  if (!initialMetrics.scrollable) return null;

  const fullTop = TRACK_PADDING;
  const fullHeight = Math.max(1, initialMetrics.trackHeight);
  const initialScaleY = Math.min(1, Math.max(0.01, initialMetrics.height / fullHeight));

  const transition = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 right-0 bottom-0 z-[60] w-[11px] hidden md:block pointer-events-none select-none"
    >
      <m.div
        initial={{
          y: initialMetrics.top,
          scaleY: initialScaleY,
        }}
        animate={
          isClosing
            ? { y: initialMetrics.top, scaleY: initialScaleY }
            : { y: fullTop, scaleY: 1 }
        }
        exit={{
          y: initialMetrics.top,
          scaleY: initialScaleY,
        }}
        transition={transition}
        className="absolute right-[2px] top-0 w-[7px] rounded-full bg-[var(--studio-scrollbar)]"
        style={{ height: fullHeight, transformOrigin: "top", willChange: "transform" }}
      />
    </div>
  );
}
