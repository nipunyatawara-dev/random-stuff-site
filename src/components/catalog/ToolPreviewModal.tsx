"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, Github, Heart, Link2, X } from "lucide-react";
import type { Item } from "@/data/items";
import { formatCatalogDate } from "@/lib/catalog-dates";
import { playClickSound, playSuccessSound } from "@/lib/sound-fx";
import Modal from "../Modal";
import { MagneticButton } from "../studio";

export interface ToolPreviewModalProps {
  item: Item | null;
  isNew: boolean;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
}

export default function ToolPreviewModal({
  item,
  isNew,
  isFavorite,
  onClose,
  onToggleFavorite,
}: ToolPreviewModalProps) {
  const [linkCopied, setLinkCopied] = useState(false);

  return (
    <AnimatePresence>
      {item && (
        <Modal
          label={`${item.title} details`}
          onClose={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-200 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-lg bg-surface rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 shadow-studio-card border border-studio-neutral-200 overflow-y-auto max-h-[90vh] flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-studio-neutral-100 mb-5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-studio-neutral-100 text-studio-blue font-bold">
                  {item.category}
                </span>
                {isNew && (
                  <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#9DF71F]/30 text-studio-navy font-bold">
                    New
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label="Close tool details"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-4">
              <h3 className="font-phudu text-2xl sm:text-3xl font-black text-studio-navy mb-1">
                {item.title}
              </h3>
              {item.addedAt && (
                <p className="text-[11px] text-studio-neutral-400 mb-2">
                  Added{" "}
                  <time dateTime={item.addedAt}>
                    {formatCatalogDate(item.addedAt)}
                  </time>
                </p>
              )}
              <p className="text-sm text-studio-muted font-sans leading-relaxed">
                {item.description}
              </p>
            </div>

            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-6">
                {item.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-canvas text-studio-neutral-600"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-studio-neutral-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onToggleFavorite(item.id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-canvas text-xs font-semibold text-studio-navy hover:bg-studio-neutral-200 transition-colors"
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
                    const toolUrl = `${window.location.origin}/?tool=${item.id}`;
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

              <div className="flex items-center gap-2">
                {item.github && (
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

                <MagneticButton
                  variant="accent-lime"
                  size="md"
                  icon={<ExternalLink className="w-4 h-4 text-studio-navy" />}
                  href={item.website || item.github}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.website ? "Visit Website →" : "Launch Tool →"}
                </MagneticButton>
              </div>
            </div>
          </motion.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
