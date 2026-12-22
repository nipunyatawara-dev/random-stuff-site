"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Sparkles, ExternalLink, RotateCw, X, Heart } from "lucide-react";
import Modal from "./Modal";
import ToolIcon from "./ToolIcon";
import type { Item } from "@/data/items";
import { playRollSound, playSuccessSound, playClickSound, playFavoriteSound } from "@/lib/sound-fx";
import { MagneticButton } from "./studio/MagneticButton";

interface RandomRouletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: Item[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
}

const SCOPE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "Websites", label: "Websites" },
  { id: "Softwares", label: "Software" },
  { id: "Scripts", label: "Scripts" },
] as const;

const SPARKLES = [
  { sx: "-36px", sy: "-28px", delay: "0ms" },
  { sx: "38px", sy: "-24px", delay: "40ms" },
  { sx: "-42px", sy: "18px", delay: "60ms" },
  { sx: "40px", sy: "22px", delay: "20ms" },
  { sx: "0px", sy: "-36px", delay: "80ms" },
];

export default function RandomRouletteModal({
  isOpen,
  onClose,
  items,
  favorites,
  onToggleFavorite,
}: RandomRouletteModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [scope, setScope] = useState<string>("all");
  const [isRolling, setIsRolling] = useState(false);
  const [displayItem, setDisplayItem] = useState<Item | null>(null);
  const [finalItem, setFinalItem] = useState<Item | null>(null);
  const [revealKey, setRevealKey] = useState(0);
  const rollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pool = useMemo(
    () => (scope === "all" ? items : items.filter((item) => item.category === scope)),
    [items, scope],
  );

  const clearTimer = () => {
    if (rollTimerRef.current) {
      clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
    }
  };

  const startRoll = useCallback(
    (overridePool?: Item[]) => {
      clearTimer();
      const candidates = overridePool ?? pool;
      if (candidates.length === 0) return;

      const target = candidates[Math.floor(Math.random() * candidates.length)];

      // Respect reduced motion: reveal immediately without rapid cycling.
      if (prefersReducedMotion) {
        setDisplayItem(target);
        setFinalItem(target);
        setIsRolling(false);
        setRevealKey((k) => k + 1);
        playSuccessSound();
        return;
      }

      setIsRolling(true);
      setFinalItem(null);

      let speed = 40;
      let elapsed = 0;
      const totalDuration = 1050;

      const tick = () => {
        const randomCandidate =
          candidates[Math.floor(Math.random() * candidates.length)];
        setDisplayItem(randomCandidate);
        playRollSound();

        elapsed += speed;
        if (elapsed > 520) speed += 28;

        if (elapsed < totalDuration) {
          rollTimerRef.current = setTimeout(tick, speed);
        } else {
          setDisplayItem(target);
          setFinalItem(target);
          setIsRolling(false);
          setRevealKey((k) => k + 1);
          playSuccessSound();
        }
      };

      rollTimerRef.current = setTimeout(tick, speed);
    },
    [pool, prefersReducedMotion],
  );

  useEffect(() => {
    if (isOpen) {
      startRoll();
    } else {
      clearTimer();
      setIsRolling(false);
    }
    return clearTimer;
  }, [isOpen, startRoll]);

  const current = finalItem || displayItem || pool[0] || items[0];
  const isFav = current ? favorites.includes(current.id) : false;

  const handleScopeChange = (nextScope: string) => {
    playClickSound();
    setScope(nextScope);
    const nextPool =
      nextScope === "all"
        ? items
        : items.filter((item) => item.category === nextScope);
    startRoll(nextPool);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Modal
          key="roulette-modal"
          label="Random Tool Roulette"
          onClose={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent"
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
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 20 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg bg-surface rounded-[22px] sm:rounded-[32px] p-4 sm:p-8 shadow-studio-card border border-studio-neutral-200 overflow-y-auto max-h-[90vh] flex flex-col select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-studio-neutral-100">
              <div className="flex items-center gap-2">
                <Sparkles className={`w-5 h-5 text-[#89E00F] ${isRolling && !prefersReducedMotion ? "animate-pulse" : ""}`} />
                <h3 className="font-phudu text-lg font-bold text-studio-navy">
                  {isRolling ? "ROULETTE SCANNING..." : "DISCOVERED ITEM"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close random tool roulette"
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                className="w-9 h-9 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 hover:bg-studio-neutral-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Scope Selector */}
            <div className="flex items-center justify-center gap-1.5 pt-4" role="group" aria-label="Roulette category scope">
              {SCOPE_OPTIONS.map((opt) => {
                const active = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleScopeChange(opt.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-tile text-studio-navy shadow-xs border border-tile-border font-bold"
                        : "bg-canvas text-studio-muted hover:text-studio-navy"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Content & Roll Stage */}
            <div className="py-4 sm:py-6 flex flex-col items-center text-center">
              <div
                className={`w-full py-6 sm:py-8 px-4 sm:px-6 rounded-2xl border transition-all duration-300 relative overflow-hidden mb-6 ${
                  isRolling
                    ? "border-[#82CCFF] bg-studio-blue-wash shadow-inner"
                    : "border-studio-neutral-200 bg-surface-soft shadow-studio-button"
                }`}
              >
                {/* Sparkle burst on reveal */}
                {!isRolling && !prefersReducedMotion && revealKey > 0 && (
                  <div
                    key={revealKey}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2"
                  >
                    {SPARKLES.map((sp, i) => (
                      <span
                        key={i}
                        className="roulette-sparkle absolute w-2 h-2 rounded-full bg-[#9DF71F]"
                        style={
                          {
                            "--sx": sp.sx,
                            "--sy": sp.sy,
                            animationDelay: sp.delay,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                {/* Tool Icon */}
                {current && (
                  <div className="relative z-10 w-14 h-14 mx-auto mb-3 rounded-2xl bg-surface border border-studio-neutral-200/80 shadow-xs p-2 flex items-center justify-center overflow-hidden">
                    <ToolIcon
                      id={current.id}
                      title={current.title}
                      src={current.image}
                      size={44}
                      eager
                    />
                  </div>
                )}

                {/* Category tag */}
                <div className="mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-widest px-3 py-1 rounded-full bg-surface border border-studio-neutral-200 text-studio-blue font-bold shadow-xs">
                    {current?.category === "Softwares" ? "Software" : current?.category || "Tool"}
                  </span>
                </div>

                {/* Title */}
                <h2 className="font-phudu text-2xl sm:text-3xl font-black text-studio-navy tracking-tight mb-2">
                  {current?.title}
                </h2>

                {/* Description */}
                <p className="text-sm text-studio-muted font-sans leading-relaxed line-clamp-3 max-w-sm mx-auto min-h-[4rem]">
                  {current?.description}
                </p>

                {/* Tags */}
                {current?.tags && current.tags.filter((t) => t !== "all").length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                    {current.tags
                      .filter((t) => t !== "all")
                      .slice(0, 4)
                      .map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-surface border border-studio-neutral-200 text-studio-neutral-600 shadow-2xs"
                        >
                          #{tag}
                        </span>
                      ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                <MagneticButton
                  variant="primary-light"
                  size="md"
                  icon={<RotateCw className={`w-4 h-4 ${isRolling && !prefersReducedMotion ? "animate-spin" : ""}`} />}
                  disabled={isRolling}
                  onClick={() => startRoll()}
                >
                  Roll Again
                </MagneticButton>

                {current && (
                  <>
                    <MagneticButton
                      variant="primary-light"
                      size="md"
                      icon={
                        <Heart
                          className={`w-4 h-4 ${isFav ? "fill-red-500 text-red-500" : "text-studio-neutral-400"}`}
                        />
                      }
                      onClick={() => {
                        if (!isFav) playFavoriteSound();
                        else playClickSound();
                        onToggleFavorite(current.id);
                      }}
                    >
                      {isFav ? "Saved" : "Save"}
                    </MagneticButton>

                    {!current.linkUnavailable && (
                      <MagneticButton
                        variant="accent-lime"
                        size="md"
                        icon={<ExternalLink className="w-4 h-4 text-studio-navy" />}
                        href={current.website || current.github}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Tool →
                      </MagneticButton>
                    )}
                  </>
                )}
              </div>
            </div>
          </m.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
