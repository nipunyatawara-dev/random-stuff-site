"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import Modal from "./Modal";

const SHORTCUTS = [
  { keys: ["⌘", "K"], alt: "Ctrl+K", label: "Open command palette" },
  { keys: ["/"], label: "Focus directory search" },
  { keys: ["R"], label: "Open Surprise Roulette" },
  { keys: ["D"], label: "Toggle dark / light mode" },
  { keys: ["?"], label: "Show keyboard shortcuts" },
  { keys: ["ESC"], label: "Close dialog or clear search" },
];

export default function ShortcutsModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <Modal
          key="shortcuts-modal"
          label="Keyboard Shortcuts"
          onClose={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent select-none"
        >
          <m.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          <m.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.3,
              ease: [0.16, 1, 0.3, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-md bg-tile rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 shadow-studio-card border border-tile-border"
          >
            <div className="flex items-center justify-between pb-4 border-b border-tile-border/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-studio-blue-wash text-studio-blue flex items-center justify-center">
                  <Keyboard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-phudu text-xl font-bold text-studio-navy leading-tight">
                    Keyboard Shortcuts
                  </h2>
                  <p className="text-xs text-studio-muted">
                    Navigate the directory without leaving the keyboard
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close keyboard shortcuts"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-canvas flex items-center justify-center text-studio-muted hover:text-studio-navy hover:bg-studio-neutral-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="mt-4 space-y-2">
              {SHORTCUTS.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl bg-canvas/80"
                >
                  <span className="text-sm text-studio-navy font-medium">
                    {item.label}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {item.keys.map((key) => (
                      <kbd
                        key={key}
                        className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md bg-surface border border-border-subtle text-studio-navy shadow-2xs"
                      >
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </m.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
