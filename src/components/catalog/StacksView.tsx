"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Heart, Share2 } from "lucide-react";
import { CURATED_STACKS, type CuratedStack } from "@/data/stacks";
import { stackShareUrl } from "@/lib/catalog-url";
import { copyText } from "@/lib/client-actions";
import { playClickSound, playFavoriteSound, playSuccessSound } from "@/lib/sound-fx";
import { useFavorites } from "@/hooks/useFavorites";
import { showToast } from "../StudioToast";
import { MagneticButton, TiltCard } from "../studio";

export interface StacksViewProps {
  activeStack: CuratedStack | null;
  onSelectStack: (stack: CuratedStack | null) => void;
  searchQuery?: string;
  onSearchAllTools?: () => void;
}

const STACK_VARIANTS: Array<"blue" | "green" | "amber" | "slate"> = [
  "blue",
  "green",
  "slate",
  "amber",
];

export default function StacksView({
  activeStack,
  onSelectStack,
  searchQuery = "",
  onSearchAllTools,
}: StacksViewProps) {
  const [stackCopied, setStackCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { favorites, addFavorites, removeFavorites } = useFavorites();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleStacks = normalizedQuery
    ? CURATED_STACKS.filter(
        (stack) =>
          stack.title.toLowerCase().includes(normalizedQuery) ||
          stack.description.toLowerCase().includes(normalizedQuery) ||
          stack.tagline.toLowerCase().includes(normalizedQuery) ||
          stack.badge.toLowerCase().includes(normalizedQuery),
      )
    : CURATED_STACKS;

  const isStackSaved = activeStack
    ? activeStack.itemIds.every((id) => favorites.includes(id))
    : false;

  const handleToggleSaveStack = () => {
    if (!activeStack) return;
    if (isStackSaved) {
      playClickSound();
      removeFavorites(activeStack.itemIds);
      showToast(`Removed ${activeStack.title} tools from favorites`, "info");
    } else {
      const fresh = activeStack.itemIds.filter((id) => !favorites.includes(id));
      playFavoriteSound();
      addFavorites(fresh);
      showToast(
        fresh.length === 1
          ? `Saved 1 tool from ${activeStack.title}`
          : `Saved ${fresh.length} tools from ${activeStack.title}`,
        "success",
      );
    }
  };

  const handleShareStack = async () => {
    if (!activeStack) return;
    const shareUrl = stackShareUrl(window.location.origin, activeStack);
    const ok = await copyText(shareUrl);
    if (ok) {
      setStackCopied(true);
      playSuccessSound();
      showToast("Stack link copied!", "success");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setStackCopied(false), 2000);
    } else {
      showToast("Could not copy link automatically. Copy from address bar.", "error");
    }
  };

  return (
    <div className="mb-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-6 pb-2 border-b border-studio-neutral-100">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-studio-blue font-bold">
            Tailored Toolkits
          </span>
          <h2 className="font-phudu text-2xl md:text-3xl font-black text-studio-navy">
            Curated Builder Stacks
          </h2>
        </div>
        {activeStack && (
          <button
            type="button"
            onClick={() => onSelectStack(null)}
            className="text-xs font-bold text-studio-blue hover:underline cursor-pointer min-h-[36px] inline-flex items-center"
          >
            ← View All Stacks
          </button>
        )}
      </div>

      {!activeStack ? (
        visibleStacks.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center justify-center bg-surface-soft rounded-3xl border border-studio-neutral-200/80 p-8">
            <h3 className="font-phudu text-xl font-bold text-studio-navy mb-1">
              No Stacks Match “{searchQuery.trim()}”
            </h3>
            <p className="text-sm text-studio-muted max-w-md mb-4">
              Stacks group handpicked workflows. You can search the full tool directory instead.
            </p>
            {onSearchAllTools && (
              <button
                type="button"
                onClick={onSearchAllTools}
                className="px-4 py-2 rounded-full bg-tile border border-tile-border shadow-studio-button text-xs font-semibold text-studio-blue hover:bg-canvas transition-colors cursor-pointer"
              >
                Search all tools
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
            {visibleStacks.map((stack, idx) => (
              <TiltCard
                key={stack.id}
                variant={STACK_VARIANTS[idx % STACK_VARIANTS.length]}
                title={stack.title}
                category="CURATED STACK"
                countOrPrice={`${stack.itemIds.length} Tools`}
                badgeText={stack.badge}
                description={stack.description}
                onClick={() => {
                  playClickSound();
                  onSelectStack(stack);
                }}
              />
            ))}
          </div>
        )
      ) : (
        <div className="p-6 rounded-3xl bg-canvas border border-studio-neutral-200/80 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-surface text-studio-blue font-bold border border-studio-neutral-200">
              {activeStack.badge} · {activeStack.itemIds.length} Tools
            </span>
            <h3 className="font-phudu text-2xl font-black text-studio-navy mt-1">
              {activeStack.title}
            </h3>
            <p className="text-xs sm:text-sm text-studio-muted mt-1 max-w-xl leading-relaxed">
              {activeStack.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <MagneticButton
              variant={isStackSaved ? "primary-dark" : "accent-lime"}
              size="sm"
              icon={
                <Heart
                  className={`w-3.5 h-3.5 ${
                    isStackSaved
                      ? "fill-red-400 text-red-400"
                      : "text-studio-ink"
                  }`}
                />
              }
              onClick={handleToggleSaveStack}
            >
              {isStackSaved ? "Stack Saved" : "Save Stack"}
            </MagneticButton>

            <MagneticButton
              variant="primary-light"
              size="sm"
              icon={
                stackCopied ? (
                  <Check className="w-3.5 h-3.5 text-studio-emerald-600" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )
              }
              onClick={handleShareStack}
            >
              {stackCopied ? "Link Copied!" : "Share Stack"}
            </MagneticButton>
          </div>
        </div>
      )}
    </div>
  );
}
