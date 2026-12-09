"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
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
 * Persistent desktop right-side navbar action cluster.
 *
 * When docking, the 4 controls perform a clean sequential right-to-left
 * absorption without unmounting:
 *   1. Brightness slides into Sound
 *   2. Sound slides into Submit Tool
 *   3. Submit Tool slides into GitHub
 *   4. The GitHub pill smoothly rounds into a 36x36 circle as its icon morphs
 *      into a 3-bar hamburger menu trigger (and reverses identically on undock).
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
    <div ref={containerRef} className="hidden sm:flex items-center justify-end shrink-0 relative">
      <div className="flex items-center justify-end">
        {/* 1. Brightness / Theme Button -> absorbed into Sound */}
        <motion.div
          initial={false}
          animate={
            isDocked
              ? { width: 0, marginRight: 0, x: 42, scale: 0.72, opacity: 0 }
              : { width: 36, marginRight: 10, x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.0, 0.21, 0.18)}
          aria-hidden={isDocked}
          className={`relative z-10 flex items-center justify-center shrink-0 ${
            isDocked ? "pointer-events-none" : ""
          }`}
        >
          <ColorModeToggle className="w-9 h-9" tabIndex={isDocked ? -1 : 0} />
        </motion.div>

        {/* 2. Sound Button -> absorbs Brightness, then absorbed into Submit Tool */}
        <motion.div
          initial={false}
          animate={
            isDocked
              ? { width: 0, marginRight: 0, x: 52, scale: 0.72, opacity: 0 }
              : { width: 36, marginRight: 10, x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.09, 0.14, 0.18)}
          aria-hidden={isDocked}
          className={`relative z-20 flex items-center justify-center shrink-0 ${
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
        </motion.div>

        {/* 3. Submit Tool Pill -> absorbs Sound, then absorbed into GitHub */}
        <motion.div
          initial={false}
          animate={
            isDocked
              ? { width: 0, marginRight: 0, x: 52, scale: 0.78, opacity: 0 }
              : { width: "auto", marginRight: 10, x: 0, scale: 1, opacity: 1 }
          }
          transition={t(0.18, 0.07, 0.19)}
          aria-hidden={isDocked}
          className={`relative z-30 flex items-center justify-center shrink-0 ${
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
        </motion.div>

        {/* 4. GitHub Pill -> absorbs Submit Tool, converts into a 36x36 circle & morphs icon to Hamburger */}
        <motion.a
          initial={false}
          href={isDocked ? undefined : GITHUB_URL}
          target={isDocked ? undefined : "_blank"}
          rel={isDocked ? undefined : "noopener noreferrer"}
          role={isDocked ? "button" : undefined}
          tabIndex={0}
          aria-label={
            isDocked ? (menuOpen ? "Close menu" : "Open menu") : "GitHub Repository"
          }
          aria-expanded={isDocked ? menuOpen : undefined}
          aria-haspopup={isDocked ? "menu" : undefined}
          onClick={(e) => {
            if (isDocked) {
              e.preventDefault();
              playClickSound();
              onMenuOpenChange(!menuOpen);
            }
          }}
          onKeyDown={(e) => {
            if (isDocked && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              playClickSound();
              onMenuOpenChange(!menuOpen);
            }
          }}
          animate={
            isDocked
              ? { paddingLeft: 9, paddingRight: 9 }
              : { paddingLeft: 14, paddingRight: 14 }
          }
          transition={t(0.28, 0.0, 0.22)}
          className="relative z-40 h-9 min-w-[36px] inline-flex items-center justify-center rounded-full bg-canvas hover:bg-surface text-studio-slate border border-border-subtle hover:border-studio-border-hover shadow-studio-button active:scale-95 transition-[background-color,border-color,color,box-shadow] duration-200 cursor-pointer no-underline select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue"
        >
          {/* Morphing Icon Stage (16x16 exact square so 16 + 9*2 + 2px border = 36px circle) */}
          <span className="relative w-4 h-4 shrink-0 flex items-center justify-center">
            {/* GitHub Octocat Icon */}
            <motion.span
              initial={false}
              animate={
                isDocked
                  ? { opacity: 0, scale: 0.35, rotate: -90 }
                  : { opacity: 1, scale: 1, rotate: 0 }
              }
              transition={t(0.27, 0.02, 0.21)}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Github className="w-3.5 h-3.5 text-studio-navy" />
            </motion.span>

            {/* Morphing 3-Bar Hamburger / X Icon */}
            <motion.span
              initial={false}
              animate={
                isDocked
                  ? { opacity: 1, scale: 1, rotate: 0 }
                  : { opacity: 0, scale: 0.35, rotate: 90 }
              }
              transition={t(0.3, 0.0, 0.22)}
              className="absolute inset-0 flex items-center justify-center"
            >
              <motion.span
                initial={false}
                animate={
                  menuOpen
                    ? { y: 0, rotate: 45, width: 13 }
                    : { y: -4, rotate: 0, width: 13 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: ABSORB_EASE }
                }
                className="absolute h-[1.75px] rounded-full bg-studio-navy"
              />
              <motion.span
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
              <motion.span
                initial={false}
                animate={
                  menuOpen
                    ? { y: 0, rotate: -45, width: 13 }
                    : { y: 4, rotate: 0, width: 13 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.2, ease: ABSORB_EASE }
                }
                className="absolute h-[1.75px] rounded-full bg-studio-navy"
              />
            </motion.span>
          </span>

          {/* "GitHub" Pill Text -> cleanly collapses to turn pill into 36x36 circle */}
          <motion.span
            initial={false}
            animate={
              isDocked
                ? { width: 0, opacity: 0, marginLeft: 0 }
                : { width: "auto", opacity: 1, marginLeft: 6 }
            }
            transition={t(0.28, 0.0, 0.22)}
            className="text-xs md:text-sm font-medium whitespace-nowrap overflow-hidden inline-flex items-center leading-none"
          >
            GitHub
          </motion.span>
        </motion.a>
      </div>

      {/* Docked Desktop Popover Menu */}
      <AnimatePresence>
        {isDocked && menuOpen && (
          <motion.div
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
