"use client";

import { memo, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ExternalLink, Github, Heart, Scale } from "lucide-react";
import type { Item } from "@/data/items";
import { getVisiblePlatformTags } from "@/lib/platform-tags";
import { playClickSound, playFavoriteSound } from "@/lib/sound-fx";
import ToolIcon from "./ToolIcon";

type DirectoryCardProps = {
  item: Item;
  isNew: boolean;
  isFav: boolean;
  isSelected: boolean;
  isSelectionMode: boolean;
  isCompared?: boolean;
  eagerImage?: boolean;
  roleNote?: string;
  onPreview: (item: Item) => void;
  onSelectFavorite: (id: string) => void;
  toggleFavorite: (id: string) => void;
  onTagClick?: (tag: string) => void;
  onCompare?: (item: Item) => void;
};

// Keep unchanged cards out of search-input, modal, and favorites rerenders.
const DirectoryCard = memo(function DirectoryCard({
  item,
  isNew,
  isFav,
  isSelected,
  isSelectionMode,
  isCompared = false,
  eagerImage = false,
  roleNote,
  onPreview,
  onSelectFavorite,
  toggleFavorite,
  onTagClick,
  onCompare,
}: DirectoryCardProps) {
  const visibleTags = getVisiblePlatformTags(item);
  const domain = item.domain ?? "";
  const primaryHref = item.linkUnavailable ? undefined : item.website || item.github;
  const [heartBurst, setHeartBurst] = useState(false);
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const handleHeartClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isFav) {
      playFavoriteSound();
      setHeartBurst(false);
      requestAnimationFrame(() => setHeartBurst(true));
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      burstTimerRef.current = setTimeout(() => setHeartBurst(false), 460);
    } else {
      playClickSound();
    }
    toggleFavorite(item.id);
  };

  return (
    <div
      onClick={() => onPreview(item)}
      className="directory-card group relative bg-tile hover:bg-tile-hover rounded-[20px] sm:rounded-[24px] p-4 sm:p-5 md:p-6 shadow-studio-tile border border-tile-border hover:border-[#82CCFF]/80 hover:-translate-y-0.5 transition-[background-color,border-color,transform] duration-200 flex flex-col justify-between h-full overflow-hidden select-none cursor-pointer"
    >
      <button type="button" className="sr-only preview-trigger" aria-haspopup="dialog">
        View details for {item.title}
      </button>
      <div>
        {/* Top Row: Avatar Icon + Category / New badges */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-canvas border border-studio-neutral-200/80 flex items-center justify-center overflow-hidden shrink-0 shadow-xs relative p-1.5 transition-transform duration-200 group-hover:scale-105">
            <ToolIcon
              id={item.id}
              title={item.title}
              src={item.image}
              size={36}
              eager={eagerImage}
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {isNew && (
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider rounded-full bg-[#9DF71F]/30 text-studio-navy border border-[#9DF71F]/50">
                New
              </span>
            )}
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-full bg-studio-neutral-100 text-studio-muted">
              {item.category === "Softwares" ? "Software" : item.category}
            </span>
          </div>
        </div>

        {/* Title and Domain */}
        <div className="mb-2">
          {primaryHref ? (
            <a
              href={primaryHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-phudu text-lg font-bold text-studio-navy group-hover:text-studio-blue active:text-studio-blue transition-colors inline-flex items-center gap-1.5 tracking-tight"
            >
              <span className="line-clamp-1">{item.title}</span>
              <ArrowUpRight className="w-4 h-4 text-studio-neutral-400 group-hover:text-studio-blue group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[color,transform] duration-200 shrink-0" />
            </a>
          ) : (
            <span className="font-phudu text-lg font-bold text-studio-navy inline-flex items-center gap-2 tracking-tight flex-wrap">
              <span className="line-clamp-1">{item.title}</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded-full bg-studio-neutral-100 text-studio-muted border border-border-subtle shrink-0">
                Link unavailable
              </span>
            </span>
          )}

          {domain && (
            <span className="text-[11px] font-mono text-studio-light-muted font-medium block truncate mt-0.5">
              {domain}
            </span>
          )}
        </div>

        {/* Optional Curated Stack Role Note */}
        {roleNote && (
          <p className="mb-3 px-3 py-2 rounded-xl bg-studio-blue-wash/80 border border-studio-blue/15 text-xs text-studio-slate leading-relaxed font-medium">
            {roleNote}
          </p>
        )}

        {/* Description */}
        <p className="text-xs sm:text-sm text-studio-muted font-sans leading-relaxed line-clamp-3 mb-4">
          {item.description}
        </p>

        {/* Visible Platform Tags (clickable to filter) */}
        {visibleTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {visibleTags.map((t) =>
              onTagClick ? (
                <button
                  key={t}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickSound();
                    onTagClick(t);
                  }}
                  aria-label={`Filter by ${t}`}
                  className="text-[11px] sm:text-[10px] font-mono font-semibold px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-full bg-canvas text-studio-muted hover:bg-studio-blue-wash hover:text-studio-blue transition-colors cursor-pointer"
                >
                  #{t}
                </button>
              ) : (
                <span
                  key={t}
                  className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-canvas text-studio-muted"
                >
                  #{t}
                </span>
              ),
            )}
          </div>
        )}
      </div>

      {/* Footer Row: Source Button + Compare + Favorite + Launch */}
      <div className="pt-3 border-t border-tile-border/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {item.github && !item.linkUnavailable && (
            <a
              href={item.github}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-canvas hover:bg-studio-navy text-studio-navy hover:text-surface text-xs font-semibold transition-colors cursor-pointer min-h-[36px] touch-manipulation"
              title="Go to Source Code on GitHub"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Source</span>
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isSelectionMode && (
            <button
              type="button"
              aria-label={`Select ${item.title}`}
              aria-pressed={isSelected}
              onClick={(e) => {
                e.stopPropagation();
                onSelectFavorite(item.id);
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isSelected
                  ? "bg-studio-navy text-surface"
                  : "bg-studio-neutral-100 text-studio-neutral-400 hover:bg-studio-neutral-200"
              }`}
            >
              {isSelected ? <Check className="w-3.5 h-3.5" /> : <div className="w-2 h-2 rounded-full border border-studio-neutral-400" />}
            </button>
          )}

          {onCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playClickSound();
                onCompare(item);
              }}
              className={`p-2 min-w-[38px] min-h-[38px] rounded-full transition-colors cursor-pointer flex items-center justify-center touch-manipulation ${
                isCompared
                  ? "bg-studio-blue-wash text-studio-blue"
                  : "bg-canvas hover:bg-studio-blue-wash text-studio-neutral-400 hover:text-studio-blue"
              }`}
              title={isCompared ? "Open in Compare" : "Add to Compare"}
              aria-label={`Compare ${item.title}`}
              aria-pressed={isCompared}
            >
              <Scale className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleHeartClick}
            className={`relative p-2 min-w-[38px] min-h-[38px] rounded-full bg-canvas hover:bg-studio-red-50 text-studio-neutral-400 hover:text-red-500 transition-colors cursor-pointer group/fav flex items-center justify-center touch-manipulation ${
              heartBurst ? "heart-ring" : ""
            }`}
            aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={isFav}
          >
            <Heart
              className={`w-4 h-4 transition-transform duration-200 group-hover/fav:scale-115 ${
                heartBurst ? "heart-pop" : ""
              } ${isFav ? "fill-red-500 text-red-500" : "text-studio-neutral-400"}`}
            />
          </button>

          {primaryHref && (
            <a
              href={primaryHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-2 min-w-[38px] min-h-[38px] rounded-full bg-canvas hover:bg-[#007BE5] text-studio-neutral-500 hover:text-white transition-colors cursor-pointer flex items-center justify-center touch-manipulation"
              title={item.website ? "Visit Website" : "Open on GitHub"}
              aria-label={`Visit ${item.title}`}
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
});

export default DirectoryCard;
