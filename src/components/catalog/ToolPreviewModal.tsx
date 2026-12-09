"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ExternalLink, Github, Heart, Link2, X } from "lucide-react";
import type { Item } from "@/data/items";
import { formatCatalogDate } from "@/lib/catalog-dates";
import { getToolCleanPath } from "@/lib/catalog-url";
import { playClickSound, playSuccessSound } from "@/lib/sound-fx";
import Modal from "../Modal";
import ToolIcon from "../ToolIcon";
import { MagneticButton } from "../studio";

export interface ToolPreviewModalProps {
  item: Item | null;
  isNew: boolean;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
}

const OPEN_EASE = [0.16, 1, 0.3, 1] as const;
const CLOSE_EASE = [0.32, 0, 0.2, 1] as const;
const BACKDROP_EASE = [0.22, 1, 0.36, 1] as const;

function formatCategoryTag(category: string): string {
  if (category === "Softwares") return "Software";
  if (category === "Websites") return "Website";
  if (category === "Scripts") return "Script";
  return category;
}

function normalizeUrlForCompare(url?: string): string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    return parsed.toString().replace(/\/+$/, "").toLowerCase();
  } catch {
    return url.trim().replace(/\/+$/, "").toLowerCase();
  }
}

export default function ToolPreviewModal({
  item,
  isNew,
  isFavorite,
  onClose,
  onToggleFavorite,
}: ToolPreviewModalProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const backdropEnter = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.38, ease: BACKDROP_EASE };
  const backdropExit = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.32, ease: BACKDROP_EASE };
  const panelEnter = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.44, ease: OPEN_EASE };
  const panelExit = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.34, ease: CLOSE_EASE };

  const hasDistinctWebsite = Boolean(
    item?.website &&
      normalizeUrlForCompare(item.website) !== normalizeUrlForCompare(item.github),
  );

  return (
    <AnimatePresence>
      {item && (
        <Modal
          key={item.id}
          label={`${item.title} details`}
          onClose={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent select-none"
        >
          {/* Mirrored Backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: backdropEnter }}
            exit={{ opacity: 0, transition: backdropExit }}
            onClick={onClose}
            style={{ willChange: "opacity" }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          {/* Mirrored Dialog Panel */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.92, y: 20 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1, transition: panelEnter }
                : { opacity: 1, scale: 1, y: 0, transition: panelEnter }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: panelExit }
                : { opacity: 0, scale: 0.92, y: 20, transition: panelExit }
            }
            style={{ willChange: "transform, opacity", transformOrigin: "center center" }}
            className="relative z-10 w-full max-w-lg bg-tile rounded-[24px] sm:rounded-[32px] p-5 sm:p-7 shadow-studio-card border border-tile-border overflow-y-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Row: Icon + Title at the top, Close button on right */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-canvas border border-studio-neutral-200/80 flex items-center justify-center overflow-hidden shrink-0 shadow-xs p-1.5">
                  <ToolIcon
                    id={item.id}
                    title={item.title}
                    src={item.image}
                    size={40}
                    eager
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="font-phudu text-2xl sm:text-[26px] font-black text-studio-navy leading-tight truncate">
                    {item.title}
                  </h3>
                  {(item.domain || item.addedAt) && (
                    <p className="text-xs font-mono text-studio-light-muted mt-0.5 truncate">
                      {item.domain && <span>{item.domain}</span>}
                      {item.domain && item.addedAt && (
                        <span className="mx-1.5 opacity-60">·</span>
                      )}
                      {item.addedAt && (
                        <span>
                          Added{" "}
                          <time dateTime={item.addedAt}>
                            {formatCatalogDate(item.addedAt)}
                          </time>
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                aria-label="Close tool details"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 hover:bg-studio-neutral-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-studio-blue transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Description */}
            <p className="text-sm text-studio-muted font-sans leading-relaxed mb-4">
              {item.description}
            </p>

            {/* Category + New + Platform Tags grouped together */}
            <div className="flex flex-wrap items-center gap-1.5 mb-6">
              <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-studio-blue-wash text-studio-blue border border-studio-blue/20 font-bold">
                {formatCategoryTag(item.category)}
              </span>
              {isNew && (
                <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#9DF71F]/30 text-studio-navy border border-[#9DF71F]/50 font-bold">
                  New
                </span>
              )}
              {item.tags &&
                item.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-canvas text-studio-neutral-600"
                  >
                    #{t}
                  </span>
                ))}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-tile-border/80">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onToggleFavorite(item.id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-canvas text-xs font-semibold text-studio-navy hover:bg-studio-neutral-200 transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isFavorite
                        ? "fill-red-500 text-red-500"
                        : "text-studio-neutral-400"
                    }`}
                  />
                  <span>{isFavorite ? "In Favorites" : "Save Tool"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const toolUrl = `${window.location.origin}${getToolCleanPath(item)}`;
                    navigator.clipboard.writeText(toolUrl);
                    setLinkCopied(true);
                    playSuccessSound();
                    setTimeout(() => setLinkCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-canvas text-xs font-semibold text-studio-navy hover:bg-studio-neutral-200 transition-colors cursor-pointer"
                  title="Copy direct shareable link to this tool"
                >
                  <Link2 className="w-3.5 h-3.5 text-studio-blue" />
                  <span>{linkCopied ? "Link Copied!" : "Copy Link"}</span>
                </button>
              </div>

              {!item.linkUnavailable && (
                <div className="flex items-center gap-2">
                  {item.github && hasDistinctWebsite && (
                    <MagneticButton
                      variant="primary-light"
                      size="md"
                      icon={<Github className="w-4 h-4 text-studio-navy" />}
                      href={item.github}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Go to Source
                    </MagneticButton>
                  )}

                  {hasDistinctWebsite ? (
                    <MagneticButton
                      variant="accent-lime"
                      size="md"
                      icon={<ExternalLink className="w-4 h-4 text-studio-navy" />}
                      href={item.website}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit Website →
                    </MagneticButton>
                  ) : item.github ? (
                    <MagneticButton
                      variant="accent-lime"
                      size="md"
                      icon={<Github className="w-4 h-4 text-studio-navy" />}
                      href={item.github}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View on GitHub →
                    </MagneticButton>
                  ) : null}
                </div>
              )}
            </div>
          </motion.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
