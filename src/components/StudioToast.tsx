"use client";

import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "info" | "success" | "error";

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

const TOAST_EVENT = "studio-toast";
const AUTO_DISMISS_MS = 3800;

let nextToastId = 1;

const modalHosts: HTMLElement[] = [];
const hostListeners = new Set<() => void>();

function notifyModalHosts() {
  for (const listener of hostListeners) listener();
}

function subscribeModalHosts(listener: () => void) {
  hostListeners.add(listener);
  return () => {
    hostListeners.delete(listener);
  };
}

function getActiveModalHost(): HTMLElement | null {
  return modalHosts[modalHosts.length - 1] ?? null;
}

function getServerModalHost(): HTMLElement | null {
  return null;
}

export function registerModalToastHost(host: HTMLElement): () => void {
  modalHosts.push(host);
  notifyModalHosts();
  return () => {
    const idx = modalHosts.indexOf(host);
    if (idx !== -1) {
      modalHosts.splice(idx, 1);
      notifyModalHosts();
    }
  };
}

export function showToast(message: string, variant: ToastVariant = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ message: string; variant: ToastVariant }>(TOAST_EVENT, {
      detail: { message, variant },
    }),
  );
}

export default function StudioToast() {
  const prefersReducedMotion = useReducedMotion();
  const activeModalHost = useSyncExternalStore(
    subscribeModalHosts,
    getActiveModalHost,
    getServerModalHost,
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [liveMessage, setLiveMessage] = useState("");
  const lastLiveRef = useRef("");
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const pausedRef = useRef<Set<number>>(new Set());

  const dismiss = useCallback((id: number) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    pausedRef.current.delete(id);
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id: number) => {
      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      if (pausedRef.current.has(id)) return;
      timersRef.current.set(
        id,
        setTimeout(() => dismiss(id), AUTO_DISMISS_MS),
      );
    },
    [dismiss],
  );

  const pauseToast = useCallback((id: number) => {
    pausedRef.current.add(id);
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const resumeToast = useCallback(
    (id: number) => {
      pausedRef.current.delete(id);
      scheduleDismiss(id);
    },
    [scheduleDismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    const handleToast = (event: Event) => {
      const detail = (
        event as CustomEvent<{ message: string; variant?: ToastVariant }>
      ).detail;
      if (!detail?.message) return;

      const id = nextToastId++;
      const variant = detail.variant ?? "info";

      // Deduplicate consecutive identical messages so VoiceOver re-announces them.
      const nextLive =
        detail.message === lastLiveRef.current
          ? `${detail.message}\u00A0`
          : detail.message;
      lastLiveRef.current = nextLive;
      setLiveMessage("");
      requestAnimationFrame(() => setLiveMessage(nextLive));

      setToasts((prev) => [...prev.slice(-2), { id, message: detail.message, variant }]);
      scheduleDismiss(id);
    };

    window.addEventListener(TOAST_EVENT, handleToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, handleToast);
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, [scheduleDismiss]);

  const toastTree = (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>

      <div
        role="region"
        aria-label="Notifications"
        className="fixed bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 z-[95] flex flex-col items-center gap-2 max-w-[calc(100vw-2rem)] w-max pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon =
              toast.variant === "success"
                ? CheckCircle2
                : toast.variant === "error"
                  ? AlertCircle
                  : Info;
            const variantStyles =
              toast.variant === "success"
                ? {
                    border: "border-[#89E00F]/55",
                    badge: "bg-[#9DF71F]/30 border-[#89E00F]/50 text-studio-navy",
                  }
                : toast.variant === "error"
                  ? {
                      border: "border-studio-red-200",
                      badge: "bg-studio-red-50 border-studio-red-200 text-studio-red-700",
                    }
                  : {
                      border: "border-tile-border",
                      badge: "bg-studio-blue-wash border-studio-blue/25 text-studio-blue",
                    };

            return (
              <m.div
                key={toast.id}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 14, scale: 0.96 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10, scale: 0.96 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.08 }
                    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                }
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={() => pauseToast(toast.id)}
                onMouseLeave={() => resumeToast(toast.id)}
                onFocus={() => pauseToast(toast.id)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    resumeToast(toast.id);
                  }
                }}
                className={`pointer-events-auto flex items-center gap-2.5 pl-2.5 pr-2 py-2 rounded-full bg-tile text-studio-navy border ${variantStyles.border} shadow-studio-popover text-xs sm:text-sm font-medium max-w-[min(480px,calc(100vw-2rem))]`}
              >
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${variantStyles.badge}`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-snug font-semibold tracking-[-0.01em]">
                  {toast.message}
                </span>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="ml-0.5 w-7 h-7 rounded-full flex items-center justify-center bg-canvas border border-border-subtle/70 text-studio-muted hover:text-studio-navy hover:bg-studio-neutral-100 active:scale-95 transition-[background-color,color,transform] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );

  return activeModalHost ? createPortal(toastTree, activeModalHost) : toastTree;
}
