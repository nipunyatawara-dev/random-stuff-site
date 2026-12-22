export interface ScrollbarMetrics {
  top: number;
  height: number;
  trackHeight: number;
  scrollable: boolean;
}

const TRACK_PADDING = 3;
const MIN_THUMB_HEIGHT = 44;

let scrollLocks = 0;
let previousOverflow = "";
const lockListeners = new Set<(locked: boolean) => void>();

export function getScrollbarMetrics(): ScrollbarMetrics {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { top: TRACK_PADDING, height: 80, trackHeight: 600, scrollable: false };
  }
  const viewportHeight = window.innerHeight;
  const scrollHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body?.scrollHeight ?? 0,
  );
  const trackHeight = Math.max(0, viewportHeight - TRACK_PADDING * 2);
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  if (maxScroll <= 1 || trackHeight <= 0) {
    return {
      top: TRACK_PADDING,
      height: trackHeight,
      trackHeight,
      scrollable: false,
    };
  }
  const thumbHeight = Math.min(
    trackHeight,
    Math.max(MIN_THUMB_HEIGHT, (viewportHeight / scrollHeight) * trackHeight),
  );
  const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  const thumbTop = TRACK_PADDING + progress * (trackHeight - thumbHeight);
  return {
    top: thumbTop,
    height: thumbHeight,
    trackHeight,
    scrollable: true,
  };
}

export function isPageScrollLocked(): boolean {
  return scrollLocks > 0;
}

export function subscribeScrollLock(listener: (locked: boolean) => void) {
  lockListeners.add(listener);
  return () => {
    lockListeners.delete(listener);
  };
}

function notifyLockListeners() {
  const locked = scrollLocks > 0;
  for (const listener of lockListeners) {
    listener(locked);
  }
}

export function lockPageScroll() {
  if (scrollLocks++ === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    notifyLockListeners();
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--scrollLocks === 0) {
      document.body.style.overflow = previousOverflow;
      notifyLockListeners();
    }
  };
}

export function scrollToY(top: number, options: { immediate?: boolean } = {}) {
  if (typeof window === "undefined") return;
  const { immediate = false } = options;
  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top,
    behavior: immediate || prefersReduced ? "auto" : "smooth",
  });
}
