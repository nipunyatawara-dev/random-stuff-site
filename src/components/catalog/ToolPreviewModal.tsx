"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ExternalLink, Github, Heart, Link2, Scale, X } from "lucide-react";
import type { Item } from "@/data/items";
import { formatCatalogDate } from "@/lib/catalog-dates";
import { getToolCleanPath } from "@/lib/catalog-url";
import { copyText } from "@/lib/client-actions";
import { playClickSound, playFavoriteSound, playSuccessSound } from "@/lib/sound-fx";
import Modal from "../Modal";
import ToolIcon from "../ToolIcon";
import ComparisonFacts from "../ComparisonFacts";
import { showToast } from "../StudioToast";
import { MagneticButton } from "../studio";

export interface ToolPreviewModalProps {
  item: Item | null;
  isNew: boolean;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onTagClick?: (tag: string) => void;
  onCompare?: (item: Item) => void;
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
  onTagClick,
  onCompare,
}: ToolPreviewModalProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setLinkCopied(false);
  }, [item?.id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const backdropEnter = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.32, ease: BACKDROP_EASE };
  const backdropExit = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.24, ease: BACKDROP_EASE };
  const panelEnter = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.38, ease: OPEN_EASE };
  const panelExit = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.26, ease: CLOSE_EASE };

  const hasDistinctWebsite = Boolean(
    item?.website &&
      normalizeUrlForCompare(item.website) !== normalizeUrlForCompare(item.github),
  );

  const handleCopyLink = async () => {
    if (!item) return;
    const toolUrl = `${window.location.origin}${getToolCleanPath(item)}`;
    const ok = await copyText(toolUrl);
    if (ok) {
      setLinkCopied(true);
      playSuccessSound();
      showToast("Tool link copied!", "success");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setLinkCopied(false), 2000);
    } else {
      showToast("Could not copy automatically. Copy the URL from your address bar.", "error");
    }
  };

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
          <m.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: backdropEnter }}
            exit={{ opacity: 0, transition: backdropExit }}
            onClick={onClose}
            style={{ willChange: "opacity" }}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          {/* Mirrored Dialog Panel */}
          <m.div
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
            {/* Top Row: Icon + Title + Close */}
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
                className="w-9 h-9 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 hover:bg-studio-neutral-200 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-studio-blue transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Description */}
            <p className="text-sm text-studio-muted font-sans leading-relaxed mb-4">
              {item.description}
            </p>

            {/* Category + New + Clickable Platform Tags */}
            <div className="flex flex-wrap items-center gap-1.5 mb-4">
              <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-studio-blue-wash text-studio-blue border border-studio-blue/20 font-bold">
                {formatCategoryTag(item.category)}
              </span>
              {isNew && (
                <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#9DF71F]/30 text-studio-navy border border-[#9DF71F]/50 font-bold">
                  New
                </span>
              )}
              {item.tags &&
                item.tags
                  .filter((t) => t !== "all")
                  .map((t) =>
                    onTagClick ? (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          onTagClick(t);
                        }}
                        className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-canvas text-studio-neutral-600 hover:bg-studio-blue-wash hover:text-studio-blue transition-colors cursor-pointer"
                      >
                        #{t}
                      </button>
                    ) : (
                      <span
                        key={t}
                        className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-canvas text-studio-neutral-600"
                      >
                        #{t}
                      </span>
                    ),
                  )}
            </div>

            {/* Verified Comparison Facts (when present) */}
            {item.details && <ComparisonFacts item={item} />}

            {/* Secondary Meta Links: Compare + Full Details */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs">
              {onCompare && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onCompare(item);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-studio-blue hover:underline cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Compare this tool</span>
                </button>
              )}
              <Link
                href={`/tools/${item.id}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 font-semibold text-studio-muted hover:text-studio-navy transition-colors ml-auto"
              >
                <span>Full details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Unavailable link notice */}
            {item.linkUnavailable && (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-studio-navy leading-relaxed">
                <p className="mb-1.5">
                  The previously listed destination no longer responds. Its visit link is disabled until an official replacement is verified.
                </p>
                <a
                  href={`https://github.com/nipunyatawara-dev/random-stuff-site/issues/new?title=${encodeURIComponent(`Listing correction: ${item.title}`)}&body=${encodeURIComponent(`Tool: https://randomstuff.shocka.site/tools/${item.id}\n\nWhat is incorrect or broken?\n\nOfficial replacement source:`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-studio-blue hover:underline"
                >
                  Report a broken link or replacement ↗
                </a>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-tile-border/80">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={isFavorite}
                  onClick={() => {
                    if (!isFavorite) playFavoriteSound();
                    else playClickSound();
                    onToggleFavorite(item.id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full bg-canvas text-xs font-semibold text-studio-navy hover:bg-studio-neutral-200 transition-colors cursor-pointer"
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
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full bg-canvas text-xs font-semibold text-studio-navy hover:bg-studio-neutral-200 transition-colors cursor-pointer"
                  title="Copy direct shareable link to this tool"
                >
                  {linkCopied ? (
                    <Check className="w-3.5 h-3.5 text-studio-emerald-600" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 text-studio-blue" />
                  )}
                  <span>{linkCopied ? "Copied!" : "Copy Link"}</span>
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
                      Source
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
          </m.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
