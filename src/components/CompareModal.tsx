"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { X, Scale, Plus, ExternalLink, Trash2, Heart } from "lucide-react";
import Modal from "./Modal";
import ComparisonFacts from "./ComparisonFacts";
import ToolIcon from "./ToolIcon";
import type { Item } from "@/data/items";
import { getVisiblePlatformTags } from "@/lib/platform-tags";
import { searchItems } from "@/lib/item-search";
import { playClickSound, playFavoriteSound } from "@/lib/sound-fx";

const POPULAR_IDS = [
  "softwares-raycast",
  "softwares-tabby",
  "softwares-gimp",
  "websites-excalidraw",
  "softwares-flameshot",
  "softwares-obs-studio",
];

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  allItems: Item[];
  selectedItems?: Item[];
  onSelectedItemsChange?: (items: Item[]) => void;
  initialItems?: Item[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
}

export default function CompareModal({
  isOpen,
  onClose,
  allItems,
  selectedItems: controlledItems,
  onSelectedItemsChange,
  initialItems = [],
  favorites,
  onToggleFavorite,
}: CompareModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [internalItems, setInternalItems] = useState<Item[]>(() =>
    initialItems.slice(0, 3),
  );
  const selectedItems = controlledItems ?? internalItems;
  const setSelectedItems = (next: Item[]) => {
    if (onSelectedItemsChange) onSelectedItemsChange(next);
    else setInternalItems(next);
  };

  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const selectedIdSet = useMemo(
    () => new Set(selectedItems.map((i) => i.id)),
    [selectedItems],
  );

  // Suggest same-topic alternatives when tools are selected, otherwise popular picks.
  const suggestedAlternatives = useMemo(() => {
    if (selectedItems.length === 0) {
      return POPULAR_IDS.map((id) => allItems.find((i) => i.id === id))
        .filter((i): i is Item => Boolean(i))
        .slice(0, 4);
    }
    const topicSet = new Set(selectedItems.flatMap((item) => item.topics));
    return allItems
      .filter((item) => !selectedIdSet.has(item.id))
      .map((item) => ({
        item,
        score: item.topics.filter((t) => topicSet.has(t)).length,
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
      .slice(0, 4)
      .map((entry) => entry.item);
  }, [allItems, selectedItems, selectedIdSet]);

  const availableToAdd = useMemo(() => {
    const candidates = allItems.filter((item) => !selectedIdSet.has(item.id));
    if (!searchQuery.trim()) return candidates.slice(0, 10);
    return searchItems(candidates, searchQuery).slice(0, 10);
  }, [allItems, selectedIdSet, searchQuery]);

  const handleRemove = (id: string) => {
    playClickSound();
    setSelectedItems(selectedItems.filter((i) => i.id !== id));
  };

  const handleAdd = (item: Item) => {
    playClickSound();
    if (selectedItems.length >= 3 || selectedIdSet.has(item.id)) return;
    setSelectedItems([...selectedItems, item]);
    setIsAdding(false);
    setSearchQuery("");
  };

  const handleToggleFav = (id: string) => {
    const already = favorites.includes(id);
    if (!already) playFavoriteSound();
    else playClickSound();
    onToggleFavorite(id);
  };

  const attributeRows: Array<{ label: string; render: (item: Item) => string }> = [
    {
      label: "Category",
      render: (item) => (item.category === "Softwares" ? "Software" : item.category),
    },
    {
      label: "Platforms",
      render: (item) => getVisiblePlatformTags(item).join(", ") || "Not verified",
    },
    {
      label: "Pricing",
      render: (item) => item.details?.pricing ?? "Not verified",
    },
    {
      label: "License",
      render: (item) => item.details?.license ?? "Not verified",
    },
    {
      label: "Account",
      render: (item) => item.details?.accountRequired ?? "Not verified",
    },
    {
      label: "Offline",
      render: (item) => item.details?.offlineSupport ?? "Not verified",
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <Modal
          key="compare-modal"
          label="Compare Tools"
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
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-5xl bg-surface rounded-[22px] sm:rounded-[32px] p-4 sm:p-8 shadow-studio-card border border-studio-neutral-200 overflow-hidden flex flex-col max-h-[90vh] select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-studio-neutral-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-studio-blue-tint flex items-center justify-center text-studio-blue">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-phudu text-xl font-bold text-studio-navy">
                    Tool Comparator
                  </h3>
                  <p className="text-xs text-studio-muted">
                    Compare up to 3 tools side-by-side with sourced facts
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close compare tools"
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                className="w-9 h-9 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 hover:bg-studio-neutral-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto py-5 space-y-5">
              {/* Compact Aligned Matrix for Mobile when 2+ items are selected */}
              {selectedItems.length >= 2 && (
                <div className="md:hidden overflow-x-auto rounded-2xl border border-tile-border bg-tile shadow-studio-tile">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-tile z-10 border-b border-tile-border">
                      <tr>
                        <th className="p-2.5 font-mono text-[10px] uppercase tracking-wider text-studio-muted w-20">
                          Spec
                        </th>
                        {selectedItems.map((item) => (
                          <th key={item.id} className="p-2.5 min-w-[115px] align-top">
                            <div className="flex items-start justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-canvas p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                                  <ToolIcon id={item.id} title={item.title} src={item.image} size={20} eager />
                                </span>
                                <span className="font-phudu font-bold text-studio-navy truncate text-sm">
                                  {item.title}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemove(item.id)}
                                aria-label={`Remove ${item.title}`}
                                className="p-1 text-studio-neutral-400 hover:text-red-500 shrink-0 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {attributeRows.map((row) => (
                        <tr key={row.label} className="border-b border-tile-border/70 last:border-b-0">
                          <th className="p-2.5 font-medium text-studio-muted align-top">
                            {row.label}
                          </th>
                          {selectedItems.map((item) => {
                            const val = row.render(item);
                            return (
                              <td
                                key={item.id}
                                className={`p-2.5 align-top ${
                                  val === "Not verified" ? "text-studio-neutral-400" : "text-studio-navy font-medium"
                                }`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      <tr className="bg-canvas/50">
                        <th className="p-2.5 font-medium text-studio-muted">Actions</th>
                        {selectedItems.map((item) => {
                          const isFav = favorites.includes(item.id);
                          return (
                            <td key={item.id} className="p-2.5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleFav(item.id)}
                                  aria-label={`${isFav ? "Remove" : "Save"} ${item.title}`}
                                  className="p-1.5 rounded-full bg-surface border border-border-subtle cursor-pointer"
                                >
                                  <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-red-500 text-red-500" : "text-studio-neutral-400"}`} />
                                </button>
                                {!item.linkUnavailable && (
                                  <a
                                    href={item.website || item.github}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center min-h-[32px] px-3 py-1.5 rounded-full bg-studio-navy text-surface hover:opacity-90 transition-opacity text-xs font-semibold"
                                  >
                                    Visit
                                  </a>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Desktop Cards (and single-item mobile card) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {selectedItems.map((item) => {
                  const isFav = favorites.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`${
                        selectedItems.length >= 2 ? "hidden md:flex" : "flex"
                      } bg-tile rounded-2xl border border-tile-border p-5 shadow-studio-tile flex-col justify-between relative`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-canvas border border-studio-neutral-200/80 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                              <ToolIcon id={item.id} title={item.title} src={item.image} size={32} eager />
                            </div>
                            <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-studio-neutral-100 text-studio-navy font-bold">
                              {item.category === "Softwares" ? "Software" : item.category}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemove(item.id)}
                            className="p-1.5 text-studio-neutral-400 hover:text-red-500 transition-colors cursor-pointer"
                            title="Remove from comparison"
                            aria-label={`Remove ${item.title} from comparison`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <h4 className="font-phudu text-xl font-bold text-studio-navy mb-1">
                          {item.title}
                        </h4>
                        <p className="text-xs text-studio-muted font-sans line-clamp-3 leading-relaxed mb-4">
                          {item.description}
                        </p>

                        {item.tags && item.tags.filter((t) => t !== "all").length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-4">
                            {item.tags
                              .filter((t) => t !== "all")
                              .map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-canvas text-studio-neutral-600"
                                >
                                  #{t}
                                </span>
                              ))}
                          </div>
                        )}
                        <ComparisonFacts item={item} />
                      </div>

                      <div className="pt-4 border-t border-tile-border/80 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleToggleFav(item.id)}
                          aria-label={`${isFav ? "Remove" : "Save"} ${item.title} ${isFav ? "from" : "to"} favorites`}
                          className="p-2 rounded-full hover:bg-studio-neutral-200/60 transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${isFav ? "fill-red-500 text-red-500" : "text-studio-neutral-400"}`}
                          />
                        </button>
                        {!item.linkUnavailable && (
                          <a
                            href={item.website || item.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-studio-navy text-surface text-xs font-semibold hover:opacity-90 transition-opacity"
                          >
                            <span>Visit Tool</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Add Tool Slot with Suggested Alternatives */}
                {selectedItems.length < 3 && (
                  <div className="border-2 border-dashed border-studio-neutral-200 rounded-2xl p-5 flex flex-col justify-center text-center bg-surface-soft/60 min-h-[260px]">
                    {!isAdding ? (
                      <div className="flex flex-col items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setIsAdding(true)}
                          className="flex flex-col items-center gap-2 text-studio-neutral-500 hover:text-studio-blue transition-colors cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-full bg-surface shadow-xs border border-studio-neutral-200 flex items-center justify-center">
                            <Plus className="w-6 h-6" />
                          </div>
                          <span className="font-phudu text-sm font-bold">
                            Add Tool to Compare
                          </span>
                        </button>

                        {suggestedAlternatives.length > 0 && (
                          <div className="w-full pt-3 border-t border-studio-neutral-200/70">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-studio-muted font-bold mb-2">
                              {selectedItems.length > 0 ? "Suggested Alternatives" : "Popular Picks"}
                            </p>
                            <div className="flex flex-wrap justify-center gap-1.5">
                              {suggestedAlternatives.map((alt) => (
                                <button
                                  key={alt.id}
                                  type="button"
                                  onClick={() => handleAdd(alt)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border-subtle text-xs font-medium text-studio-navy hover:border-studio-blue hover:text-studio-blue transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>{alt.title}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="w-full space-y-3">
                        <input
                          type="text"
                          placeholder="Search tool..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full px-3 py-2 text-base sm:text-xs rounded-xl bg-surface border border-studio-neutral-300 text-studio-navy placeholder-studio-neutral-400 focus:outline-hidden focus:border-[#007BE5]"
                          autoFocus
                        />
                        <div className="max-h-44 overflow-y-auto space-y-1 text-left">
                          {availableToAdd.map((avail) => (
                            <button
                              key={avail.id}
                              type="button"
                              onClick={() => handleAdd(avail)}
                              className="w-full text-left px-2.5 py-2 rounded-lg text-xs hover:bg-canvas text-studio-navy flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-md bg-canvas flex items-center justify-center shrink-0 overflow-hidden">
                                  <ToolIcon id={avail.id} title={avail.title} src={avail.image} size={18} />
                                </span>
                                <span className="font-semibold truncate">{avail.title}</span>
                              </span>
                              <span className="text-[10px] text-studio-neutral-400 font-mono shrink-0">
                                {avail.category === "Softwares" ? "Software" : avail.category}
                              </span>
                            </button>
                          ))}
                          {availableToAdd.length === 0 && (
                            <p className="text-xs text-studio-muted text-center py-4">
                              No matching tools found
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAdding(false);
                            setSearchQuery("");
                          }}
                          className="text-xs text-studio-neutral-400 hover:text-studio-neutral-600 underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </m.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
