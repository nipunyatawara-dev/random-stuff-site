"use client";

import { useEffect } from "react";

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

  return <>{children}</>;
}
