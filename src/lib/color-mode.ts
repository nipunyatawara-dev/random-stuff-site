export type ColorMode = "light" | "dark";

export const COLOR_MODE_STORAGE_KEY = "random-stuff-color-mode";
export const COLOR_MODE_EVENT = "random-stuff-color-mode-change";
export const COLOR_MODE_PREFERENCE_EVENT = "random-stuff-color-mode-preference-change";

export function resolveColorMode(stored: unknown, prefersDark: boolean): ColorMode {
  return stored === "light" || stored === "dark" ? stored : prefersDark ? "dark" : "light";
}

// Runs synchronously in <head>, before the first paint. Keep this in sync with
// resolveColorMode; storage may be unavailable in private/embedded browsers.
export const COLOR_MODE_INIT_SCRIPT = `(()=>{let mode;try{mode=localStorage.getItem("${COLOR_MODE_STORAGE_KEY}")}catch{}document.documentElement.dataset.colorMode=mode==="light"||mode==="dark"?mode:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;

export function applyColorMode(mode: ColorMode) {
  document.documentElement.dataset.colorMode = mode;
  window.dispatchEvent(new Event(COLOR_MODE_EVENT));
}

export function setColorMode(mode: ColorMode) {
  // Apply even if persistence is blocked.
  applyColorMode(mode);
  window.dispatchEvent(new Event(COLOR_MODE_PREFERENCE_EVENT));
  try {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {}
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

let activeTransitionLine: HTMLDivElement | null = null;

export function setColorModeWithTransition(mode: ColorMode) {
  if (
    typeof document === "undefined" ||
    typeof window === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    setColorMode(mode);
    return;
  }

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== "function") {
    setColorMode(mode);
    return;
  }

  const root = document.documentElement;
  if (activeTransitionLine) {
    activeTransitionLine.remove();
    activeTransitionLine = null;
  }

  // Freeze per-element CSS color transitions so every pixel above the wipe line
  // flips in complete unison with zero staggered element lag.
  root.classList.add("theme-wiping");

  const line = document.createElement("div");
  line.className = "theme-wipe-line";
  line.dataset.targetMode = mode;
  line.style.transform = "translate3d(0, -2px, 0)";
  document.body.appendChild(line);
  activeTransitionLine = line;

  try {
    const transition = doc.startViewTransition(() => {
      setColorMode(mode);
      line.style.transform = `translate3d(0, ${window.innerHeight + 2}px, 0)`;
    });

    transition.finished.finally(() => {
      root.classList.remove("theme-wiping");
      if (activeTransitionLine === line) {
        activeTransitionLine = null;
      }
      line.remove();
    });
  } catch {
    root.classList.remove("theme-wiping");
    line.remove();
    if (activeTransitionLine === line) activeTransitionLine = null;
    setColorMode(mode);
  }
}
