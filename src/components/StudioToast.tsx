"use client";

import { useEffect, useRef, useState, useCallback } from "react";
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

  return (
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
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] flex flex-col items-center gap-2 max-w-[calc(100vw-2rem)] w-max pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon =
              toast.variant === "success"
                ? CheckCircle2
                : toast.variant === "error"
                  ? AlertCircle
                  : Info;
            const iconColor =
              toast.variant === "success"
                ? "text-studio-emerald-600"
                : toast.variant === "error"
                  ? "text-studio-red-700"
                  : "text-studio-blue";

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
                onMouseEnter={() => pauseToast(toast.id)}
                onMouseLeave={() => resumeToast(toast.id)}
                onFocus={() => pauseToast(toast.id)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    resumeToast(toast.id);
                  }
                }}
                className="pointer-events-auto flex items-center gap-2.5 pl-3.5 pr-2 py-2 rounded-full bg-tile text-studio-navy border border-tile-border shadow-studio-popover text-xs sm:text-sm font-medium max-w-[min(480px,calc(100vw-2rem))]"
              >
                <Icon aria-hidden="true" className={`w-4 h-4 shrink-0 ${iconColor}`} />
                <span className="leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="ml-1 w-7 h-7 rounded-full flex items-center justify-center text-studio-muted hover:text-studio-navy hover:bg-canvas transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-studio-blue"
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
}
