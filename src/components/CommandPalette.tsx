"use client";

import React, { useState, useEffect, useRef, useMemo, useDeferredValue } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  Search,
  Sparkles,
  Scale,
  Download,
  X,
  Compass,
  CornerDownLeft,
  Layers,
  Moon,
  Plus,
  Volume2,
  ExternalLink,
} from "lucide-react";
import Modal from "./Modal";
import ToolIcon from "./ToolIcon";
import type { Item } from "@/data/items";
import { searchItems } from "@/lib/item-search";
import { setColorModeWithTransition } from "@/lib/color-mode";
import { playClickSound, toggleSound } from "@/lib/sound-fx";
import { showToast } from "./StudioToast";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  items: Item[];
  onSelectItem: (item: Item) => void;
  onOpenRandom: () => void;
  onOpenFavorites: () => void;
  onOpenStacks?: () => void;
  onOpenSandbox?: () => void;
  onOpenCompare: () => void;
  onExportFavorites: () => void;
}

interface ActionItem {
  id: string;
  type: "action";
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  handler: () => void;
  category: "Actions";
}

export default function CommandPalette({
  isOpen,
  onClose,
  items,
  onSelectItem,
  onOpenRandom,
  onOpenFavorites,
  onOpenStacks,
  onOpenCompare,
  onExportFavorites,
}: CommandPaletteProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const actions: ActionItem[] = useMemo(
    () => [
      {
        id: "action-random",
        type: "action",
        title: "Random Roulette",
        subtitle: "Let destiny pick a random tool for you",
        icon: <Sparkles className="w-4 h-4 text-amber-500" />,
        handler: () => {
          onClose();
          onOpenRandom();
        },
        category: "Actions",
      },
      {
        id: "action-favorites",
        type: "action",
        title: "View Favorites",
        subtitle: "Browse your saved bookmarks and tools",
        icon: <Compass className="w-4 h-4 text-studio-blue" />,
        handler: () => {
          onClose();
          onOpenFavorites();
        },
        category: "Actions",
      },
      ...(onOpenStacks
        ? [
            {
              id: "action-stacks",
              type: "action" as const,
              title: "Curated Stacks",
              subtitle: "Browse handpicked workflow toolkits",
              icon: <Layers className="w-4 h-4 text-violet-500" />,
              handler: () => {
                onClose();
                onOpenStacks();
              },
              category: "Actions" as const,
            },
          ]
        : []),
      {
        id: "action-compare",
        type: "action",
        title: "Compare Tools",
        subtitle: "Side-by-side comparison of tools",
        icon: <Scale className="w-4 h-4 text-emerald-500" />,
        handler: () => {
          onClose();
          onOpenCompare();
        },
        category: "Actions",
      },
      {
        id: "action-submit",
        type: "action",
        title: "Submit a Tool",
        subtitle: "Suggest a website, app, or CLI script",
        icon: <Plus className="w-4 h-4 text-[#89E00F]" />,
        handler: () => {
          onClose();
          router.push("/submit");
        },
        category: "Actions",
      },
      {
        id: "action-theme",
        type: "action",
        title: "Toggle Dark / Light Mode",
        subtitle: "Switch color theme",
        icon: <Moon className="w-4 h-4 text-studio-blue" />,
        handler: () => {
          onClose();
          const next =
            document.documentElement.dataset.colorMode === "dark" ? "light" : "dark";
          setColorModeWithTransition(next);
        },
        category: "Actions",
      },
      {
        id: "action-sound",
        type: "action",
        title: "Toggle Sound Effects",
        subtitle: "Mute or enable UI click chimes",
        icon: <Volume2 className="w-4 h-4 text-studio-slate" />,
        handler: () => {
          const enabled = toggleSound();
          showToast(enabled ? "Sound effects enabled" : "Sound effects muted", "info");
          onClose();
        },
        category: "Actions",
      },
      {
        id: "action-export",
        type: "action",
        title: "Export Favorites",
        subtitle: "Download favorites as Markdown",
        icon: <Download className="w-4 h-4 text-studio-slate" />,
        handler: () => {
          onClose();
          onExportFavorites();
        },
        category: "Actions",
      },
    ],
    [onClose, onOpenRandom, onOpenFavorites, onOpenStacks, onOpenCompare, onExportFavorites, router],
  );

  const filteredItems = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchItems(items, deferredQuery).slice(0, 8);
  }, [items, deferredQuery]);

  const filteredActions = useMemo(() => {
    if (!query.trim()) return actions;
    const q = query.toLowerCase().trim();
    return actions.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q),
    );
  }, [actions, query]);

  const totalResults = useMemo(
    () => [...filteredActions, ...filteredItems],
    [filteredActions, filteredItems],
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, deferredQuery]);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Keep active item visible inside the scrollable results list
  useEffect(() => {
    const active = totalResults[selectedIndex];
    if (!active) return;
    const el = document.getElementById(`command-${active.id}`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex, totalResults]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen || e.target !== inputRef.current) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < totalResults.length - 1 ? prev + 1 : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : totalResults.length - 1,
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        const selected = totalResults[selectedIndex];
        if (!selected) return;
        if ("handler" in selected) {
          selected.handler();
        } else if (e.metaKey || e.ctrlKey) {
          const href = selected.linkUnavailable
            ? undefined
            : selected.website || selected.github;
          if (href) window.open(href, "_blank", "noopener,noreferrer");
          onClose();
        } else {
          onSelectItem(selected);
          onClose();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, totalResults, onSelectItem, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <Modal
          key="command-palette"
          label="Command Palette"
          onClose={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-transparent select-none"
        >
          <m.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          <m.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-surface rounded-[28px] shadow-studio-card border border-studio-neutral-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-studio-neutral-100 bg-surface-soft">
              <Search className="w-5 h-5 text-studio-blue shrink-0" />
              <input
                ref={inputRef}
                role="combobox"
                aria-label="Search tools and commands"
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls="command-results"
                aria-activedescendant={
                  totalResults[selectedIndex]
                    ? `command-${totalResults[selectedIndex].id}`
                    : undefined
                }
                type="text"
                placeholder="Type a tool name, tag (#macos, #cli), or command..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent text-base sm:text-sm text-studio-navy font-medium placeholder-studio-neutral-400 focus:outline-hidden"
              />
              <button
                type="button"
                aria-label="Close command palette"
                onClick={onClose}
                className="p-1.5 rounded-full text-studio-neutral-400 hover:text-studio-neutral-600 hover:bg-studio-neutral-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results List */}
            <div
              ref={listRef}
              id="command-results"
              role="listbox"
              aria-label="Tools and commands"
              className="max-h-96 overflow-y-auto p-3 space-y-1"
            >
              {totalResults.length === 0 ? (
                <div className="py-12 text-center text-xs text-studio-neutral-400 font-mono">
                  No matching tools or commands found
                </div>
              ) : (
                totalResults.map((entry, idx) => {
                  const isSelected = idx === selectedIndex;
                  const isAction = "handler" in entry;
                  const directHref =
                    !isAction && !entry.linkUnavailable
                      ? entry.website || entry.github
                      : undefined;

                  return (
                    <div
                      key={entry.id}
                      id={`command-${entry.id}`}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        playClickSound();
                        if (isAction) {
                          entry.handler();
                        } else {
                          onSelectItem(entry);
                          onClose();
                        }
                      }}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-canvas shadow-xs text-studio-navy"
                          : "text-studio-muted hover:bg-studio-neutral-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-surface border border-studio-neutral-200/80 flex items-center justify-center shrink-0 shadow-xs overflow-hidden p-1">
                          {isAction ? (
                            entry.icon
                          ) : (
                            <ToolIcon
                              id={entry.id}
                              title={entry.title}
                              src={entry.image}
                              size={24}
                              eager
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-studio-navy truncate flex items-center gap-2">
                            <span>{entry.title}</span>
                            {!isAction && (
                              <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-studio-neutral-200 text-studio-slate">
                                {entry.category === "Softwares"
                                  ? "Software"
                                  : entry.category}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-studio-neutral-400 truncate">
                            {isAction ? entry.subtitle : entry.description}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {directHref && isSelected && (
                          <a
                            href={directHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClose();
                            }}
                            aria-label={`Open ${entry.title} in new tab`}
                            title="Open directly (⌘↵)"
                            className="p-1.5 rounded-lg bg-surface border border-border-subtle text-studio-muted hover:text-studio-blue transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {isSelected && (
                          <CornerDownLeft className="w-4 h-4 text-studio-blue" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer shortcuts */}
            <div className="px-5 py-2.5 border-t border-studio-neutral-100 bg-surface-soft flex items-center justify-between gap-2 text-[11px] text-studio-neutral-400 font-mono">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>↑↓ Navigate</span>
                <span>↵ Details</span>
                <span className="hidden sm:inline">⌘↵ Open</span>
                <span>ESC Close</span>
              </div>
              <span className="text-studio-blue font-bold shrink-0">Random Stuff</span>
            </div>
          </m.div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
