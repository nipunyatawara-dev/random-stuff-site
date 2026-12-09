"use client";

import dynamic from "next/dynamic";
import DirectoryCard from "./DirectoryCard";
import { getToolCleanPath, readCatalogUrl } from "@/lib/catalog-url";
import { isRecentlyAdded } from "@/lib/catalog-dates";
import React, { useEffect, useMemo, useRef, useState, useCallback, useDeferredValue } from "react";
import { type Item } from "@/data/items";
import { type CuratedStack } from "@/data/stacks";
import {
  Search,
  Scale,
  Download,
  Upload,
  X,
} from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { itemMatchesPlatformTag } from "@/lib/platform-tags";
import { searchItems } from "@/lib/item-search";
import { scrollToY } from "@/lib/lenis";
import { playClickSound, playSuccessSound } from "@/lib/sound-fx";
import { PillTabs, MagneticButton } from "./studio";
import {
  FavoritesToolbar,
  StacksView,
  ToolPreviewModal,
} from "./catalog";

const CommandPalette = dynamic(() => import("./CommandPalette"));
const CompareModal = dynamic(() => import("./CompareModal"));
const RandomRouletteModal = dynamic(() => import("./RandomRouletteModal"));

const INITIAL_VISIBLE_ITEMS = 36;
const LOAD_MORE_ITEMS = 24;

const PLATFORM_TAGS = [
  { id: "all", label: "All Platforms" },
  { id: "macos", label: "macOS" },
  { id: "windows", label: "Windows" },
  { id: "linux", label: "Linux" },
  { id: "web", label: "Web" },
  { id: "cli", label: "CLI / Terminal" },
  { id: "open-source", label: "Open Source" },
] as const;

export interface ContentSectionProps {
  initialItems: Item[];
  activeCategory?: string;
  onCategoryChange?: (category: string) => void;
  onOpenRoulette?: () => void;
  onOpenCompare?: () => void;
  onReady?: () => void;
  isNavDocked?: boolean;
  onNavDockChange?: (docked: boolean) => void;
}

export default function ContentSection({
  initialItems,
  activeCategory: externalCategory,
  onCategoryChange: externalCategoryChange,
  onOpenRoulette,
  onOpenCompare,
  onReady,
  isNavDocked = false,
  onNavDockChange,
}: ContentSectionProps) {
  const [items] = useState<Item[]>(initialItems);
  const [internalCategory, setInternalCategory] = useState("all");
  const activeCategory = externalCategory ?? internalCategory;

  const setActiveCategory = useCallback(
    (cat: string) => {
      if (externalCategoryChange) {
        externalCategoryChange(cat);
      } else {
        setInternalCategory(cat);
      }
    },
    [externalCategoryChange],
  );

  const [activeTag, setActiveTag] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ITEMS);
  const [previewItem, setPreviewItem] = useState<Item | null>(null);

  // Favorites state
  const { favorites, isFavorite, toggleFavorite, clearFavorites, removeFavorites, addFavorites } = useFavorites();
  const [selectedFavs, setSelectedFavs] = useState<string[]>([]);
  const selectedFavSet = useMemo(() => new Set(selectedFavs), [selectedFavs]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tabsSentinelRef = useRef<HTMLDivElement>(null);

  // Signal the top header to clear space just before the sticky PillTabs glides
  // smoothly into its center at top: 7px (zero teleport, zero unmount/remount).
  useEffect(() => {
    if (!onNavDockChange) return;
    const el = tabsSentinelRef.current;
    if (!el) return;

    // Trigger header space-clearing slightly before PillTabs crosses the 71px
    // header bottom edge so the middle of the top bar is open as it enters.
    const clearThreshold = 112;
    let lastDocked: boolean | null = null;
    let rafId: number | null = null;

    const checkDock = () => {
      rafId = null;
      const rect = el.getBoundingClientRect();
      const shouldDock = rect.top <= clearThreshold;
      if (shouldDock !== lastDocked) {
        lastDocked = shouldDock;
        onNavDockChange(shouldDock);
      }
    };

    const scheduleCheck = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(checkDock);
    };

    checkDock();
    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", scheduleCheck, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", scheduleCheck);
      onNavDockChange(false);
    };
  }, [onNavDockChange]);

  // Modals state
  const [showRoulette, setShowRoulette] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [hasOpenedCompare, setHasOpenedCompare] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  const handleOpenRoulette = useCallback(() => {
    if (onOpenRoulette) onOpenRoulette();
    else setShowRoulette(true);
  }, [onOpenRoulette]);

  const handleOpenCompare = useCallback(() => {
    if (onOpenCompare) onOpenCompare();
    else {
      setHasOpenedCompare(true);
      setShowCompare(true);
    }
  }, [onOpenCompare]);

  const [activeStack, setActiveStack] = useState<CuratedStack | null>(null);
  const [urlReady, setUrlReady] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 3_600_000);
    return () => clearInterval(timer);
  }, []);

  const recentIds = useMemo(
    () =>
      new Set(
        items
          .filter((item) => (now === null ? item.isNew : isRecentlyAdded(item.addedAt, now)))
          .map((item) => item.id),
      ),
    [items, now],
  );

  // Restore initial links, browser history, and legacy shared stack hashes.
  useEffect(() => {
    const restore = () => {
      try {
        const state = readCatalogUrl(new URL(window.location.href), items);
        setSearchQuery(state.query);
        setActiveCategory(state.category);
        setActiveTag(state.tag);
        setActiveStack(state.stack);
        setPreviewItem(state.tool);
      } catch {
        // Malformed links leave the current catalog available.
      }
      setUrlReady(true);
    };
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [items, setActiveCategory]);

  useEffect(() => {
    if (urlReady && searchQuery === deferredSearchQuery) onReady?.();
  }, [urlReady, searchQuery, deferredSearchQuery, onReady]);

  // Sync state changes back to URL without reloading.
  // When a tool modal is open, use a clean /<category>/<slug> path (e.g. /software/tabby).
  useEffect(() => {
    if (!urlReady) return;
    if (typeof window === "undefined") return;
    const currentParams = new URLSearchParams(window.location.search);
    if (currentParams.has("screenshot") || currentParams.has("p")) return;

    if (previewItem) {
      const cleanPath = getToolCleanPath(previewItem);
      if (window.location.pathname !== cleanPath || window.location.search) {
        window.history.replaceState(window.history.state, "", cleanPath);
      }
      return;
    }

    const params = new URLSearchParams();
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    if (activeCategory && activeCategory !== "all") {
      params.set("category", activeCategory);
    }
    if (activeTag && activeTag !== "all") {
      params.set("tag", activeTag);
    }
    if (activeCategory === "stacks" && activeStack) {
      params.set("stack", activeStack.id);
    }

    const nextSearch = params.toString();
    const nextUrl = nextSearch ? `/?${nextSearch}` : "/";
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [searchQuery, activeCategory, activeTag, previewItem, activeStack, urlReady]);

  // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Keep the candidate array stable while typing so search can reuse its index.
  const candidateItems = useMemo(() => {
    let list = items;

    if (activeCategory === "favorites") {
      list = list.filter((i) => isFavorite(i.id));
    } else if (activeCategory === "stacks") {
      if (activeStack) {
        const stackSet = new Set(activeStack.itemIds);
        list = list.filter((i) => stackSet.has(i.id));
      }
    } else if (activeCategory !== "all") {
      list = list.filter((i) => i.category === activeCategory);
    }

    if (activeTag !== "all") {
      list = list.filter((i) => itemMatchesPlatformTag(i, activeTag));
    }

    return list;
  }, [items, activeCategory, activeTag, isFavorite, activeStack]);

  const filteredItems = useMemo(() => {
    return deferredSearchQuery.trim()
      ? searchItems(candidateItems, deferredSearchQuery)
      : candidateItems;
  }, [candidateItems, deferredSearchQuery]);

  const displayedItems = useMemo(() => {
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, visibleCount]);

  // Reset pagination when filter criteria change
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_ITEMS);
  }, [activeCategory, activeTag, deferredSearchQuery, activeStack]);

  // Reset active stack when navigating to another category
  useEffect(() => {
    if (urlReady && activeCategory !== "stacks") {
      setActiveStack(null);
    }
  }, [activeCategory, urlReady]);

  // Handle favorites batch actions
  const handleSelectFav = useCallback((id: string) => {
    setSelectedFavs((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  }, []);

  const handleSelectAllFavs = () => {
    const favIds = items.filter((item) => isFavorite(item.id)).map((item) => item.id);
    if (selectedFavs.length === favIds.length) {
      setSelectedFavs([]);
    } else {
      setSelectedFavs(favIds);
    }
  };

  const handleOpenSelected = () => {
    const selected = items.filter((item) => selectedFavs.includes(item.id));
    if (selected.length > 5) {
      if (!confirm(`You are about to open ${selected.length} tabs. Continue?`)) return;
    }
    selected.forEach((item, index) => {
      setTimeout(() => {
        if (!item.linkUnavailable) window.open(item.website || item.github, "_blank", "noopener,noreferrer");
      }, index * 100);
    });
  };

  const handleRemoveSelected = () => {
    if (selectedFavs.length > 0) {
      if (confirm(`Remove ${selectedFavs.length} items from favorites?`)) {
        removeFavorites(selectedFavs);
        setSelectedFavs([]);
        setIsSelectionMode(false);
      }
    } else {
      if (confirm("Are you sure you want to remove all favorites?")) {
        clearFavorites();
        setSelectedFavs([]);
        setIsSelectionMode(false);
      }
    }
  };

  const handleExport = async (format: "txt" | "md" | "json" | "html") => {
    playClickSound();
    const favItems = items.filter((item) => isFavorite(item.id));
    if (favItems.length === 0) return;

    const {
      triggerFileDownload,
      exportFavoritesText,
      exportFavoritesMarkdown,
      exportFavoritesJson,
      exportFavoritesHtml,
    } = await import("@/lib/export-favorites");

    if (format === "txt") {
      triggerFileDownload(
        "random-stuff-favorites.txt",
        exportFavoritesText(items.filter((item) => favorites.includes(item.id))),
        "text/plain;charset=utf-8",
      );
    } else if (format === "md") {
      triggerFileDownload("favorites.md", exportFavoritesMarkdown(favItems), "text/markdown");
    } else if (format === "json") {
      triggerFileDownload("favorites.json", exportFavoritesJson(favItems), "application/json");
    } else if (format === "html") {
      triggerFileDownload("favorites.html", exportFavoritesHtml(favItems), "text/html");
    }
    setIsExportMenuOpen(false);
    playSuccessSound();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { parseFavoritesImport } = await import("@/lib/export-favorites");
      const res = parseFavoritesImport(text);
      if (res.ids.length > 0) {
        addFavorites(res.ids);
        alert(`Successfully imported ${res.ids.length} tools into your favorites!`);
      }
    } catch {
      alert("Failed to parse favorites file. Please upload a valid JSON export.");
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const categoryCounts = useMemo(() => {
    let websites = 0;
    let softwares = 0;
    let scripts = 0;
    for (const item of items) {
      if (item.category === "Websites") websites++;
      else if (item.category === "Softwares") softwares++;
      else if (item.category === "Scripts") scripts++;
    }
    return { websites, softwares, scripts };
  }, [items]);

  const categoryTabs = useMemo(
    () => [
      { id: "all", label: "All Tools", count: items.length },
      { id: "Websites", label: "Websites", count: categoryCounts.websites },
      { id: "Softwares", label: "Software", count: categoryCounts.softwares },
      { id: "Scripts", label: "Scripts", count: categoryCounts.scripts },
      { id: "stacks", label: "Curated Stacks" },
      { id: "favorites", label: "Favorites", count: favorites.length },
    ],
    [items.length, categoryCounts, favorites.length],
  );

  return (
    <section id="catalog-section" className="w-full select-none relative">
      {/* 1px non-sticky sentinel right above the sticky PillTabs */}
      <div
        ref={tabsSentinelRef}
        aria-hidden="true"
        className="w-full h-px pointer-events-none"
      />

      {/* Native Sticky Category PillTabs: glides 1:1 with scroll straight into the top navbar center and stops */}
      <div className="sticky top-[9px] sm:top-[5px] z-[42] w-full mb-6 pointer-events-none flex justify-center">
        <div
          className={`pointer-events-auto max-w-full overflow-x-auto no-scrollbar py-0.5 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isNavDocked ? "px-11 sm:px-14" : "px-0.5"
          }`}
        >
          <PillTabs
            tabs={categoryTabs}
            activeTab={activeCategory}
            layoutIdPrefix="catalogPillTab"
            onChange={(id) => {
              playClickSound();
              setActiveCategory(id);
              if (id !== "stacks") setActiveStack(null);
              if (isNavDocked && tabsSentinelRef.current) {
                const sentinelTop =
                  tabsSentinelRef.current.getBoundingClientRect().top + window.scrollY;
                if (window.scrollY > sentinelTop + 40) {
                  scrollToY(sentinelTop - 7);
                }
              }
            }}
          />
        </div>
      </div>

      {/* Top Filter & Search Bar */}
      <div className="flex flex-col gap-5 mb-8">

        {/* Search Bar & Compare Action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 w-full sm:flex-1">
            {/* Tactile Clay Search Input */}
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-studio-blue" />
              <input
                type="search"
                aria-label="Search tools by name, task or tag"
                placeholder="Search Anything"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-[44px] pl-11 pr-9 md:pr-16 rounded-full bg-tile shadow-studio-button border border-tile-border text-sm text-studio-navy placeholder-studio-light-muted focus:outline-hidden focus:ring-2 focus:ring-[#007BE5]/25 focus:border-[#007BE5] transition-all font-sans"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-studio-neutral-400 hover:text-studio-neutral-600 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center text-[10px] font-mono uppercase tracking-wider text-studio-neutral-400 bg-studio-neutral-100 border border-studio-neutral-200 px-2 py-0.5 rounded-md hover:bg-studio-neutral-200 transition-colors cursor-pointer"
                >
                  ⌘K
                </button>
              )}
            </div>

            <MagneticButton
              variant="primary-light"
              size="sm"
              icon={<Scale className="w-4 h-4 text-studio-blue" />}
              onClick={handleOpenCompare}
              className="h-[44px] py-0 px-4 shrink-0"
            >
              Compare
            </MagneticButton>
          </div>

          {activeCategory === "favorites" && (
            <div className="relative shrink-0 self-start sm:self-auto">
              <MagneticButton
                variant="primary-light"
                size="sm"
                icon={<Download className="w-4 h-4 text-studio-slate" />}
                onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                className="h-[44px] py-0 px-4"
              >
                Export / Import
              </MagneticButton>

              {isExportMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface rounded-2xl shadow-studio-popover border border-border-subtle p-2 z-30 space-y-1">
                  <button type="button" onClick={() => handleExport("txt")} className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors">
                    Export as plain text (.txt)
                  </button>
                  <button type="button" onClick={() => handleExport("md")} className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors">
                    Export as Markdown (.md)
                  </button>
                  <button type="button" onClick={() => handleExport("json")} className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors">
                    Export as JSON (.json)
                  </button>
                  <button type="button" onClick={() => handleExport("html")} className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors">
                    Export as HTML (.html)
                  </button>
                  <div className="border-t border-studio-neutral-100 my-1" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-left px-3 py-1.5 rounded-xl text-xs text-studio-blue hover:bg-canvas font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Import JSON</span>
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          )}
        </div>

        {/* Platform Tags Filter Bar */}
        {activeCategory !== "stacks" && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 py-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-studio-label/50 font-bold mr-1 shrink-0">
              Filter:
            </span>
            {PLATFORM_TAGS.map((tag) => {
              const isActive = activeTag === tag.id;
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setActiveTag(tag.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-tile text-studio-navy shadow-studio-button font-bold border border-tile-border"
                      : "bg-canvas text-studio-muted hover:text-studio-navy hover:bg-studio-neutral-200/80"
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CURATED STACKS VIEW */}
      {activeCategory === "stacks" && (
        <StacksView activeStack={activeStack} onSelectStack={setActiveStack} />
      )}

      {/* FAVORITES TOOLBAR */}
      {activeCategory === "favorites" && favorites.length > 0 && (
        <FavoritesToolbar
          totalFavorites={favorites.length}
          selectedCount={selectedFavs.length}
          isSelectionMode={isSelectionMode}
          onToggleSelectionMode={() => setIsSelectionMode(!isSelectionMode)}
          onSelectAll={handleSelectAllFavs}
          onOpenSelected={handleOpenSelected}
          onRemoveSelected={handleRemoveSelected}
        />
      )}

      {/* DIRECTORY ITEMS GRID */}
      {displayedItems.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center justify-center bg-surface-soft rounded-3xl border border-studio-neutral-200/80 p-8">
          <div className="w-16 h-16 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-400 mb-3">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="font-phudu text-xl font-bold text-studio-navy mb-1">
            No Tools Found
          </h3>
          <p className="text-sm text-studio-muted max-w-md mb-4">
            {activeCategory === "favorites"
              ? "You haven't added any tools to your favorites yet. Click the heart icon on any card to save it!"
              : "Try adjusting your search keywords or switching platform filters."}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs font-bold text-studio-blue hover:underline"
            >
              Clear Search Query
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {displayedItems.map((item, index) => (
            <DirectoryCard
              key={item.id}
              item={item}
              isNew={recentIds.has(item.id)}
              isFav={isFavorite(item.id)}
              isSelected={selectedFavSet.has(item.id)}
              isSelectionMode={isSelectionMode}
              eagerImage={index < 18}
              onPreview={setPreviewItem}
              onSelectFavorite={handleSelectFav}
              toggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}

      {/* PROGRESSIVE LOAD / LOAD MORE BUTTON */}
      {displayedItems.length < filteredItems.length && (
        <div className="flex justify-center mt-12 mb-4">
          <MagneticButton
            variant="primary-light"
            size="lg"
            onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_ITEMS)}
          >
            Load More Tools ({filteredItems.length - displayedItems.length} remaining)
          </MagneticButton>
        </div>
      )}

      {/* MODAL: TOOL DETAILS INSPECTOR */}
      <ToolPreviewModal
        item={previewItem}
        isNew={previewItem ? recentIds.has(previewItem.id) : false}
        isFavorite={previewItem ? isFavorite(previewItem.id) : false}
        onClose={() => setPreviewItem(null)}
        onToggleFavorite={toggleFavorite}
      />

      {/* COMMAND PALETTE */}
      {showCommandPalette && (
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          items={items}
          onSelectItem={setPreviewItem}
          onOpenRandom={handleOpenRoulette}
          onOpenFavorites={() => setActiveCategory("favorites")}
          onOpenCompare={handleOpenCompare}
          onExportFavorites={() => handleExport("md")}
        />
      )}

      {/* Fallback Modals (Only active if not controlled globally by parent layout) */}
      {!onOpenCompare && hasOpenedCompare && (
        <CompareModal
          isOpen={showCompare}
          onClose={() => setShowCompare(false)}
          allItems={items}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {!onOpenRoulette && showRoulette && (
        <RandomRouletteModal
          isOpen={showRoulette}
          onClose={() => setShowRoulette(false)}
          items={items}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}
    </section>
  );
}
