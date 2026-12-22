"use client";

import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Trash2, X } from "lucide-react";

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
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [confirmingOpen, setConfirmingOpen] = useState(false);
  const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setConfirmingRemove(false);
    setConfirmingOpen(false);
  }, [selectedCount, isSelectionMode]);

  useEffect(() => {
    return () => {
      if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
    };
  }, []);

  const handleOpenClick = () => {
    if (selectedCount > 5 && !confirmingOpen) {
      setConfirmingOpen(true);
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      openTimerRef.current = setTimeout(() => setConfirmingOpen(false), 4500);
      return;
    }
    setConfirmingOpen(false);
    onOpenSelected();
  };

  const handleRemoveClick = () => {
    if (!confirmingRemove) {
      setConfirmingRemove(true);
      if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
      removeTimerRef.current = setTimeout(() => setConfirmingRemove(false), 4500);
      return;
    }
    setConfirmingRemove(false);
    onRemoveSelected();
  };

  return (
    <div className="p-4 rounded-2xl bg-canvas border border-studio-neutral-200/80 mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleSelectionMode}
          className={`px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all min-h-[36px] ${
            isSelectionMode
              ? "bg-studio-navy text-surface"
              : "bg-surface text-studio-navy shadow-xs hover:bg-studio-neutral-50"
          }`}
        >
          {isSelectionMode ? "Exit Selection" : "Select Multiple"}
        </button>

        {isSelectionMode && (
          <>
            <button
              type="button"
              onClick={onSelectAll}
              className="px-3.5 py-2 rounded-full text-xs font-semibold bg-surface text-studio-navy shadow-xs hover:bg-studio-neutral-100 transition-colors cursor-pointer min-h-[36px]"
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
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={handleOpenClick}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold text-white transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer min-h-[36px] ${
                confirmingOpen
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-[#007BE5] hover:bg-[#0066CC]"
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>
                {confirmingOpen ? `Open ${selectedCount} tabs?` : "Open in Tabs"}
              </span>
            </button>
            {confirmingOpen && (
              <button
                type="button"
                aria-label="Cancel opening tabs"
                onClick={() => setConfirmingOpen(false)}
                className="w-8 h-8 rounded-full bg-surface text-studio-muted hover:text-studio-navy flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={handleRemoveClick}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold text-white transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer min-h-[36px] ${
                confirmingRemove
                  ? "bg-red-700 hover:bg-red-800"
                  : "bg-red-500 hover:bg-red-600"
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {confirmingRemove
                  ? `Confirm remove (${selectedCount})?`
                  : "Remove"}
              </span>
            </button>
            {confirmingRemove && (
              <button
                type="button"
                aria-label="Cancel removal"
                onClick={() => setConfirmingRemove(false)}
                className="w-8 h-8 rounded-full bg-surface text-studio-muted hover:text-studio-navy flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
