"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { COLOR_MODE_EVENT, setColorModeWithTransition } from "@/lib/color-mode";

function subscribe(onChange: () => void) {
  window.addEventListener(COLOR_MODE_EVENT, onChange);
  return () => window.removeEventListener(COLOR_MODE_EVENT, onChange);
}
function getSnapshot() {
  return document.documentElement.dataset.colorMode === "dark";
}
function getServerSnapshot() {
  return false;
}

export default function ColorModeToggle({
  className = "w-9 h-9",
  tabIndex,
}: {
  className?: string;
  tabIndex?: number;
}) {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      onClick={() => setColorModeWithTransition(isDark ? "light" : "dark")}
      aria-label="Toggle dark mode"
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`${className} shrink-0 rounded-full bg-surface shadow-studio-button border border-border-subtle text-studio-navy hover:bg-studio-neutral-50 active:scale-95 transition-[background-color,border-color,transform] duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue`}
    >
      <Moon aria-hidden="true" className="color-mode-moon w-4 h-4" />
      <Sun aria-hidden="true" className="color-mode-sun w-4 h-4" />
    </button>
  );
}
