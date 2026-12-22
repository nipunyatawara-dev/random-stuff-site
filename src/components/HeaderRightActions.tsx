"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { Github, Moon, Plus, Sun, Volume2, VolumeX } from "lucide-react";
import ColorModeToggle from "./ColorModeToggle";
import { MagneticButton } from "./studio";
import { playClickSound } from "@/lib/sound-fx";

const ABSORB_EASE = [0.22, 1, 0.36, 1] as const;
const GITHUB_URL = "https://github.com/nipunyatawara-dev/random-stuff-site";

export interface HeaderRightActionsProps {
  isDocked: boolean;
  isDarkMode: boolean;
  soundOn: boolean;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onToggleColorMode: () => void;
  onToggleSound: () => void;
}

/**
 * Persistent desktop right-side navbar action cluster using GPU-composited
 * transforms and opacity only (zero width/margin/padding layout animation).
 *
 * When docking, the controls glide smoothly right into the circular menu trigger;
 * when undocking, they fan back out identically.
 */
export default function HeaderRightActions({
  isDocked,
  isDarkMode,
  soundOn,
  menuOpen,
  onMenuOpenChange,
  onToggleColorMode,
  onToggleSound,
}: HeaderRightActionsProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onMenuOpenChange(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onMenuOpenChange(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, onMenuOpenChange]);

  const t = (forwardDelay: number, reverseDelay: number, duration: number) =>
    prefersReducedMotion
      ? { duration: 0.01 }
      : {
          duration,
          delay: isDocked ? forwardDelay : reverseDelay,
          ease: ABSORB_EASE,
        };

  return (
    <div ref={containerRef} className="hidden sm:flex items-center justify-end shrink-0 relative h-9">
      {/* Un-docked row positioned cleanly to the left of the 36x36 anchor without animating layout width */}
      <div className="relative flex items-center justify-end gap-2.5">
        {/* 1. Brightness / Theme Button */}
        <m.div
          initial={false}
          animate={
            isDocked
              ? { x: 120, scale: 0.65, opacity: 0 }
              : { x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.0, 0.16, 0.22)}
          aria-hidden={isDocked}
          className={`relative z-10 flex items-center justify-center shrink-0 will-change-transform ${
            isDocked ? "pointer-events-none" : ""
          }`}
        >
          <ColorModeToggle className="w-9 h-9" tabIndex={isDocked ? -1 : 0} />
        </m.div>

        {/* 2. Sound Button */}
        <m.div
          initial={false}
          animate={
            isDocked
              ? { x: 96, scale: 0.65, opacity: 0 }
              : { x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.06, 0.11, 0.22)}
          aria-hidden={isDocked}
          className={`relative z-20 flex items-center justify-center shrink-0 will-change-transform ${
            isDocked ? "pointer-events-none" : ""
          }`}
        >
          <button
            type="button"
            tabIndex={isDocked ? -1 : 0}
            onClick={onToggleSound}
            className="w-9 h-9 shrink-0 rounded-full bg-surface shadow-studio-button border border-border-subtle text-studio-navy hover:bg-studio-neutral-50 active:scale-95 transition-[background-color,border-color,transform] duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue"
            title={soundOn ? "Disable Sound Effects" : "Enable Sound Effects"}
            aria-label={soundOn ? "Disable Sound Effects" : "Enable Sound Effects"}
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-studio-blue" />
            ) : (
              <VolumeX className="w-4 h-4 text-studio-neutral-400" />
            )}
          </button>
        </m.div>

        {/* 3. Submit Tool Pill */}
        <m.div
          initial={false}
          animate={
            isDocked
              ? { x: 56, scale: 0.72, opacity: 0 }
              : { x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.11, 0.06, 0.22)}
          aria-hidden={isDocked}
          className={`relative z-30 flex items-center justify-center shrink-0 will-change-transform ${
            isDocked ? "pointer-events-none" : ""
          }`}
        >
          <MagneticButton
            variant="primary-light"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5 text-studio-blue" />}
            href="/submit"
            tabIndex={isDocked ? -1 : 0}
          >
            Submit Tool
          </MagneticButton>
        </m.div>

        {/* 4. Right-anchored slot: GitHub pill (undocked) crossfades smoothly with circular Hamburger trigger (docked) */}
        <div className="relative z-40 h-9 w-[96px] shrink-0 flex items-center justify-end">
          {/* Undocked GitHub Pill */}
          <m.a
            initial={false}
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isDocked ? -1 : 0}
            aria-hidden={isDocked}
            aria-label="GitHub Repository"
            animate={
              isDocked
                ? { scale: 0.72, opacity: 0, x: 12 }
                : { scale: 1, opacity: 1, x: 0 }
            }
            transition={t(0.15, 0.02, 0.2)}
            style={{ transformOrigin: "right center" }}
            className={`absolute right-0 h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-canvas hover:bg-surface text-studio-slate border border-border-subtle hover:border-studio-border-hover shadow-studio-button active:scale-95 transition-[background-color,border-color,color,box-shadow] duration-200 cursor-pointer no-underline select-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue ${
              isDocked ? "pointer-events-none" : ""
            }`}
          >
            <Github className="w-3.5 h-3.5 text-studio-navy shrink-0" />
            <span className="text-xs md:text-sm font-medium whitespace-nowrap leading-none">
              GitHub
            </span>
          </m.a>

          {/* Docked 36x36 Circular Hamburger / X Trigger */}
          <m.button
            type="button"
            initial={false}
            tabIndex={isDocked ? 0 : -1}
            aria-hidden={!isDocked}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isDocked ? menuOpen : undefined}
            aria-haspopup="menu"
            onClick={() => {
              playClickSound();
              onMenuOpenChange(!menuOpen);
            }}
            animate={
              isDocked
                ? { scale: 1, opacity: 1 }
                : { scale: 0.6, opacity: 0 }
            }
            transition={t(0.16, 0.0, 0.2)}
            className={`absolute right-0 w-9 h-9 inline-flex items-center justify-center rounded-full bg-canvas hover:bg-surface text-studio-slate border border-border-subtle hover:border-studio-border-hover shadow-studio-button active:scale-95 transition-[background-color,border-color,color,box-shadow] duration-200 cursor-pointer select-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue ${
              isDocked ? "" : "pointer-events-none"
            }`}
          >
            <span className="relative w-4 h-4 shrink-0 flex items-center justify-center">
              <m.span
                initial={false}
                animate={
                  menuOpen
                    ? { y: 0, rotate: 45 }
                    : { y: -4, rotate: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: ABSORB_EASE }
                }
                className="absolute h-[1.75px] w-[13px] rounded-full bg-studio-navy"
              />
              <m.span
                initial={false}
                animate={
                  menuOpen
                    ? { opacity: 0, scaleX: 0 }
                    : { opacity: 1, scaleX: 1 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.16, ease: ABSORB_EASE }
                }
                className="absolute h-[1.75px] w-[13px] rounded-full bg-studio-navy"
              />
              <m.span
                initial={false}
                animate={
                  menuOpen
                    ? { y: 0, rotate: -45 }
                    : { y: 4, rotate: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: ABSORB_EASE }
                }
                className="absolute h-[1.75px] w-[13px] rounded-full bg-studio-navy"
              />
            </span>
          </m.button>
        </div>
      </div>

      {/* Docked Desktop Popover Menu */}
      <AnimatePresence>
        {isDocked && menuOpen && (
          <m.div
            role="menu"
            aria-label="Quick menu"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -8, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -8, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.22, ease: ABSORB_EASE }
            }
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 top-full mt-2.5 w-60 bg-tile rounded-2xl shadow-studio-popover border border-tile-border p-2 z-50 space-y-1"
          >
            <button
              type="button"
              role="menuitem"
              onClick={onToggleColorMode}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-studio-navy hover:bg-canvas transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {isDarkMode ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-studio-blue" />
                )}
                <span>{isDarkMode ? "Light Mode" : "Dark Mode"}</span>
              </span>
              <span className="text-[10px] font-mono uppercase text-studio-light-muted">
                {isDarkMode ? "Dark" : "Light"}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={onToggleSound}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-studio-navy hover:bg-canvas transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {soundOn ? (
                  <Volume2 className="w-4 h-4 text-studio-blue" />
                ) : (
                  <VolumeX className="w-4 h-4 text-studio-neutral-400" />
                )}
                <span>Sound Effects</span>
              </span>
              <span className="text-[10px] font-mono uppercase text-studio-light-muted">
                {soundOn ? "On" : "Off"}
              </span>
            </button>

            <div className="border-t border-tile-border/80 my-1" />

            <Link
              role="menuitem"
              href="/submit"
              onClick={() => onMenuOpenChange(false)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-studio-navy hover:bg-canvas transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Plus className="w-4 h-4 text-studio-blue" />
                <span>Submit Tool</span>
              </span>
            </Link>

            <a
              role="menuitem"
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onMenuOpenChange(false)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-studio-navy hover:bg-canvas transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Github className="w-4 h-4 text-studio-navy" />
                <span>GitHub</span>
              </span>
            </a>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
