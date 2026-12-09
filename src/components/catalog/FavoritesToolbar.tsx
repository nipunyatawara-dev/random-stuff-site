"use client";

import React from "react";
import { ExternalLink, Trash2 } from "lucide-react";

export interface FavoritesToolbarProps {
  totalFavorites: number;
  selectedCount: number;
  isSelectionMode: boolean;
  onToggleSelectionMode: () => void;
  onSelectAll: () => void;
  onOpenSelected: () => void;
  onRemoveSelected: () => void;
}

export default function FavoritesToolbar({
  totalFavorites,
  selectedCount,
  isSelectionMode,
  onToggleSelectionMode,
  onSelectAll,
  onOpenSelected,
  onRemoveSelected,
}: FavoritesToolbarProps) {
  return (
    <div className="p-4 rounded-2xl bg-canvas border border-studio-neutral-200/80 mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSelectionMode}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
            isSelectionMode
              ? "bg-[#14334D] text-white"
              : "bg-surface text-studio-navy shadow-xs"
          }`}
        >
          {isSelectionMode ? "Exit Selection" : "Select Multiple"}
        </button>

        {isSelectionMode && (
          <>
            <button
              type="button"
              onClick={onSelectAll}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-surface text-studio-navy shadow-xs hover:bg-studio-neutral-100 transition-colors"
            >
              {selectedCount === totalFavorites ? "Deselect All" : "Select All"}
            </button>
            <span className="text-xs font-mono text-studio-muted">
              ({selectedCount} selected)
            </span>
          </>
        )}
      </div>

      {isSelectionMode && selectedCount > 0 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSelected}
            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#007BE5] text-white hover:bg-[#0066CC] transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Tabs</span>
          </button>
          <button
            type="button"
            onClick={onRemoveSelected}
            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-red-500 text-white hover:bg-red-600 transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        </div>
      )}
    </div>
  );
}
