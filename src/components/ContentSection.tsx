"use client";

import dynamic from "next/dynamic";
import DirectoryCard from "./DirectoryCard";
import { getToolCleanPath, readCatalogUrl, type SortOption } from "@/lib/catalog-url";
import { isRecentlyAdded, newestItems } from "@/lib/catalog-dates";
import React, { useEffect, useMemo, useRef, useState, useCallback, useDeferredValue } from "react";
import { m, useReducedMotion } from "framer-motion";
import { type Item } from "@/data/items";
import { type CuratedStack } from "@/data/stacks";
import {
  Search,
  Scale,
  Download,
  Upload,
  X,
  ArrowUpDown,
} from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { isVerifiedOpenSource, itemMatchesPlatformTag } from "@/lib/platform-tags";
import { searchItems } from "@/lib/item-search";
import { scrollToY } from "@/lib/lenis";
import { playClickSound, playSuccessSound } from "@/lib/sound-fx";
import { PillTabs, MagneticButton } from "./studio";
import { showToast } from "./StudioToast";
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

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: "curated", label: "Curated" },
  { id: "newest", label: "Newest" },
  { id: "az", label: "A–Z" },
];

export interface ContentSectionProps {
  initialItems: Item[];
  activeCategory?: string;
  onCategoryChange?: (category: string) => void;
  onOpenRoulette?: () => void;
  onOpenCompare?: (initialTool?: Item) => void;
  compareItemIds?: string[];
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
  compareItemIds = [],
  onReady,
  isNavDocked = false,
  onNavDockChange,
}: ContentSectionProps) {
  const prefersReducedMotion = useReducedMotion();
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
  const [sortBy, setSortBy] = useState<SortOption>("curated");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ITEMS);
  const [previewItem, setPreviewItem] = useState<Item | null>(null);

  // Favorites state
  const { favorites, isFavorite, toggleFavorite, clearFavorites, removeFavorites, addFavorites } = useFavorites();
  const [selectedFavs, setSelectedFavs] = useState<string[]>([]);
  const activeSelectedFavs = useMemo(() => {
    const favSet = new Set(favorites);
    return selectedFavs.filter((id) => favSet.has(id));
  }, [selectedFavs, favorites]);
  const selectedFavSet = useMemo(() => new Set(activeSelectedFavs), [activeSelectedFavs]);
  const compareIdSet = useMemo(() => new Set(compareItemIds), [compareItemIds]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tabsSentinelRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const filterScrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Exit selection mode when leaving Favorites or when all favorites are removed
  useEffect(() => {
    if (activeCategory !== "favorites" || favorites.length === 0) {
      setIsSelectionMode(false);
      setSelectedFavs([]);
    }
  }, [activeCategory, favorites.length]);

  // Update horizontal-scroll edge fade masks for overflowing PillTabs / Filter bars
  useEffect(() => {
    const elements = [tabsScrollRef.current, filterScrollRef.current].filter(
      (el): el is HTMLDivElement => el !== null,
    );
    if (elements.length === 0) return;

    const updateFade = (el: HTMLDivElement) => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 1) {
        el.dataset.fade = "none";
        return;
      }
      const hasLeft = el.scrollLeft > 2;
      const hasRight = el.scrollLeft < maxScroll - 2;
      el.dataset.fade = hasLeft && hasRight ? "both" : hasLeft ? "left" : hasRight ? "right" : "none";
    };

    const updateAll = () => elements.forEach(updateFade);
    const listeners = elements.map((el) => {
      const onScroll = () => updateFade(el);
      el.addEventListener("scroll", onScroll, { passive: true });
      return { el, onScroll };
    });

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateAll) : null;
    elements.forEach((el) => ro?.observe(el));
    updateAll();
    window.addEventListener("resize", updateAll, { passive: true });

    return () => {
      listeners.forEach(({ el, onScroll }) => el.removeEventListener("scroll", onScroll));
      ro?.disconnect();
      window.removeEventListener("resize", updateAll);
    };
  }, [activeCategory, isNavDocked, favorites.length]);

  // Close export menu on outside pointerdown or Escape
  useEffect(() => {
    if (!isExportMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsExportMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isExportMenuOpen]);

  // Signal the top header to clear space just before the sticky PillTabs glides
  // smoothly into its center.
  useEffect(() => {
    if (!onNavDockChange) return;
    const el = tabsSentinelRef.current;
    if (!el) return;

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

  // Modals state (fallback when uncontrolled)
  const [showRoulette, setShowRoulette] = useState(false);
  const [hasOpenedRoulette, setHasOpenedRoulette] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [hasOpenedCompare, setHasOpenedCompare] = useState(false);
  const [localCompareItems, setLocalCompareItems] = useState<Item[]>([]);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [hasOpenedCommandPalette, setHasOpenedCommandPalette] = useState(false);

  const openCommandPalette = useCallback(() => {
    setHasOpenedCommandPalette(true);
    setShowCommandPalette(true);
  }, []);

  const handleOpenRoulette = useCallback(() => {
    if (onOpenRoulette) onOpenRoulette();
    else {
      setHasOpenedRoulette(true);
      setShowRoulette(true);
    }
  }, [onOpenRoulette]);

  const handleOpenCompare = useCallback(
    (initialTool?: Item) => {
      if (onOpenCompare) {
        onOpenCompare(initialTool);
      } else {
        setHasOpenedCompare(true);
        if (initialTool) {
          setLocalCompareItems((prev) => {
            if (prev.some((i) => i.id === initialTool.id)) return prev;
            if (prev.length >= 3) return [...prev.slice(1), initialTool];
            return [...prev, initialTool];
          });
        }
        setShowCompare(true);
      }
    },
    [onOpenCompare],
  );

  const openCompareRef = useRef(handleOpenCompare);
  useEffect(() => {
    openCompareRef.current = handleOpenCompare;
  }, [handleOpenCompare]);

  const [activeStack, setActiveStack] = useState<CuratedStack | null>(null);
  const [urlReady, setUrlReady] = useState(false);
  const restoringFromHistoryRef = useRef(false);
  const prevNavRef = useRef<{ toolId: string | null; category: string; stackId: string | null } | null>(null);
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

  const openSourceCount = useMemo(
    () => items.filter((item) => isVerifiedOpenSource(item)).length,
    [items],
  );

  // Restore initial links, browser history, and legacy shared stack hashes.
  useEffect(() => {
    const restore = (fromHistoryEvent: boolean) => {
      if (fromHistoryEvent) restoringFromHistoryRef.current = true;
      try {
        const state = readCatalogUrl(new URL(window.location.href), items);
        setSearchQuery(state.query);
        setActiveCategory(state.category);
        setActiveTag(state.tag);
        setSortBy(state.sort);
        setActiveStack(state.stack);
        setPreviewItem(state.tool);
        if (state.compareTool) {
          openCompareRef.current(state.compareTool);
        }
      } catch {
        // Malformed links leave the current catalog available.
      }
      setUrlReady(true);
    };
    restore(false);
    const onPop = () => restore(true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, [items, setActiveCategory]);

  useEffect(() => {
    if (urlReady && searchQuery === deferredSearchQuery) onReady?.();
  }, [urlReady, searchQuery, deferredSearchQuery, onReady]);

  // Sync state changes back to URL: pushState for meaningful navigation transitions,
  // replaceState for live search/filter/sort adjustments.
  useEffect(() => {
    if (!urlReady) return;
    if (typeof window === "undefined") return;

    const currentNav = {
      toolId: previewItem?.id ?? null,
      category: activeCategory,
      stackId: activeCategory === "stacks" ? (activeStack?.id ?? null) : null,
    };

    const prevNav = prevNavRef.current;
    const isInitialSync = prevNav === null;
    const isNavChange =
      !isInitialSync &&
      (prevNav.toolId !== currentNav.toolId ||
        prevNav.category !== currentNav.category ||
        prevNav.stackId !== currentNav.stackId);

    prevNavRef.current = currentNav;
    const fromHistory = restoringFromHistoryRef.current;
    restoringFromHistoryRef.current = false;

    const shouldPush = isNavChange && !fromHistory;

    let nextUrl: string;
    if (previewItem) {
      nextUrl = getToolCleanPath(previewItem);
      document.title = `${previewItem.title} | RANDOM STUFF`;
    } else {
      document.title = "RANDOM STUFF";
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (activeCategory && activeCategory !== "all") params.set("category", activeCategory);
      if (activeTag && activeTag !== "all") params.set("tag", activeTag);
      if (sortBy !== "curated") params.set("sort", sortBy);
      if (activeCategory === "stacks" && activeStack) params.set("stack", activeStack.id);
      const nextSearch = params.toString();
      nextUrl = nextSearch ? `/?${nextSearch}` : "/";
    }

    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      if (shouldPush) {
        window.history.pushState(window.history.state, "", nextUrl);
      } else {
        window.history.replaceState(window.history.state, "", nextUrl);
      }
    }
  }, [searchQuery, activeCategory, activeTag, sortBy, previewItem, activeStack, urlReady]);

  // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setHasOpenedCommandPalette(true);
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isStacksOverview = activeCategory === "stacks" && !activeStack;

  // Keep candidate array stable while toggling favorites outside the Favorites tab.
  const favoriteFilterIds = activeCategory === "favorites" ? favorites : null;
  const candidateItems = useMemo(() => {
    if (activeCategory === "stacks") {
      if (!activeStack) return [];
      const stackSet = new Set(activeStack.itemIds);
      // Ignore hidden platform tag filter inside curated stacks so every stack tool shows.
      return items.filter((i) => stackSet.has(i.id));
    }

    let list = items;
    if (favoriteFilterIds !== null) {
      const favSet = new Set(favoriteFilterIds);
      list = list.filter((i) => favSet.has(i.id));
    } else if (activeCategory !== "all") {
      list = list.filter((i) => i.category === activeCategory);
    }

    if (activeTag !== "all") {
      list = list.filter((i) => itemMatchesPlatformTag(i, activeTag));
    }

    return list;
  }, [items, activeCategory, activeTag, favoriteFilterIds, activeStack]);

  const categoryTotal = useMemo(() => {
    if (activeCategory === "favorites") return favorites.length;
    if (activeCategory === "stacks") return activeStack ? activeStack.itemIds.length : 0;
    if (activeCategory === "all") return items.length;
    return items.filter((i) => i.category === activeCategory).length;
  }, [items, activeCategory, activeStack, favorites.length]);

  const filteredItems = useMemo(() => {
    if (isStacksOverview) return [];
    if (deferredSearchQuery.trim()) {
      return searchItems(candidateItems, deferredSearchQuery);
    }
    if (sortBy === "newest") return newestItems(candidateItems);
    if (sortBy === "az") return [...candidateItems].sort((a, b) => a.title.localeCompare(b.title));
    return candidateItems;
  }, [candidateItems, deferredSearchQuery, sortBy, isStacksOverview]);

  const displayedItems = useMemo(() => {
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, visibleCount]);

  // Reset pagination when filter criteria change
  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_ITEMS);
  }, [activeCategory, activeTag, sortBy, deferredSearchQuery, activeStack]);

  // Reset active stack when navigating to another category
  useEffect(() => {
    if (urlReady && activeCategory !== "stacks") {
      setActiveStack(null);
    }
  }, [activeCategory, urlReady]);

  // Handle clicking a #tag pill on any card or modal
  const handleTagClick = useCallback(
    (tag: string) => {
      const normalized = tag === "terminal" ? "cli" : tag;
      if (PLATFORM_TAGS.some((pt) => pt.id === normalized)) {
        if (activeCategory === "stacks") setActiveCategory("all");
        setActiveTag(normalized);
        showToast(`Filtered by #${normalized}`, "info");
      } else {
        if (activeCategory === "stacks") setActiveCategory("all");
        setSearchQuery(tag);
        showToast(`Searching for #${tag}`, "info");
      }
    },
    [activeCategory, setActiveCategory],
  );

  const handleResetFilters = useCallback(() => {
    playClickSound();
    setSearchQuery("");
    setActiveTag("all");
    setSortBy("curated");
  }, []);

  // Handle favorites batch actions
  const handleSelectFav = useCallback((id: string) => {
    setSelectedFavs((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  }, []);

  const handleSelectAllFavs = () => {
    const favIds = items.filter((item) => isFavorite(item.id)).map((item) => item.id);
    if (activeSelectedFavs.length === favIds.length) {
      setSelectedFavs([]);
    } else {
      setSelectedFavs(favIds);
    }
  };

  const handleOpenSelected = () => {
    const selected = items.filter(
      (item) => activeSelectedFavs.includes(item.id) && !item.linkUnavailable,
    );
    if (selected.length === 0) return;

    let blocked = 0;
    selected.forEach((item) => {
      const href = item.website || item.github;
      if (!href) return;
      const win = window.open(href, "_blank", "noopener,noreferrer");
      if (!win) blocked++;
    });

    if (blocked > 0) {
      showToast(
        `Browser blocked ${blocked} popup${blocked === 1 ? "" : "s"}. Allow popups for this site or open tools individually.`,
        "error",
      );
    } else {
      showToast(`Opened ${selected.length} tool${selected.length === 1 ? "" : "s"} in new tabs`, "success");
    }
  };

  const handleRemoveSelected = () => {
    if (activeSelectedFavs.length > 0) {
      const count = activeSelectedFavs.length;
      removeFavorites(activeSelectedFavs);
      setSelectedFavs([]);
      setIsSelectionMode(false);
      showToast(`Removed ${count} tool${count === 1 ? "" : "s"} from favorites`, "info");
    } else {
      clearFavorites();
      setSelectedFavs([]);
      setIsSelectionMode(false);
      showToast("Cleared all favorites", "info");
    }
  };

  const handleExport = async (format: "txt" | "md" | "json" | "html") => {
    playClickSound();
    const favItems = items.filter((item) => isFavorite(item.id));
    if (favItems.length === 0) {
      showToast("Save at least one tool before exporting.", "info");
      setIsExportMenuOpen(false);
      return;
    }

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
    showToast(`Exported ${favItems.length} favorites as .${format}`, "success");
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
        const notes: string[] = [];
        if (res.duplicateCount > 0) notes.push(`${res.duplicateCount} duplicate`);
        if (res.unknownCount > 0) notes.push(`${res.unknownCount} unknown`);
        const suffix = notes.length ? ` (${notes.join(", ")} skipped)` : "";
        playSuccessSound();
        showToast(`Imported ${res.ids.length} tool${res.ids.length === 1 ? "" : "s"}${suffix}`, "success");
      } else {
        showToast("No recognized catalog tools were found in that backup.", "info");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not read backup file. Choose a valid JSON export.",
        "error",
      );
    } finally {
      setIsExportMenuOpen(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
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

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    (!isStacksOverview && activeCategory !== "stacks" && activeTag !== "all") ||
    (!isStacksOverview && sortBy !== "curated");

  return (
    <section id="catalog-section" className="w-full select-none relative">
      {/* 1px non-sticky sentinel right above the sticky PillTabs */}
      <div
        ref={tabsSentinelRef}
        aria-hidden="true"
        className="w-full h-px pointer-events-none"
      />

      {/* Native Sticky Category PillTabs: glides 1:1 with scroll straight into the top navbar center */}
      <div
        className={`sticky top-[9px] sm:top-[7px] z-[42] w-full mb-6 pointer-events-none flex justify-center ${
          isNavDocked ? "pl-9 pr-11 sm:px-2" : "px-0"
        }`}
      >
        <div
          ref={tabsScrollRef}
          data-fade="none"
          className="pointer-events-auto max-w-full overflow-x-auto no-scrollbar rounded-full py-0.5 scroll-fade-x"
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

      {/* Top Filter, Sort & Search Bar */}
      <div className="flex flex-col gap-4 mb-7">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:flex-1">
            {/* Tactile Clay Search Input (16px on mobile avoids iOS auto-zoom) */}
            <div className="relative basis-full sm:basis-auto sm:flex-1 min-w-0 sm:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-studio-blue pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search tools by name, task or tag"
                placeholder={isStacksOverview ? "Filter curated stacks..." : "Search Anything"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && searchQuery) {
                    e.stopPropagation();
                    setSearchQuery("");
                  }
                }}
                className={`w-full h-[44px] pl-11 ${searchQuery ? "pr-9" : "pr-4 md:pr-16"} rounded-full bg-tile shadow-studio-button border border-tile-border text-base sm:text-sm text-studio-navy placeholder-studio-light-muted focus:outline-hidden focus:ring-2 focus:ring-[#007BE5]/25 focus:border-[#007BE5] transition-all font-sans`}
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-studio-neutral-400 hover:text-studio-neutral-600 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCommandPalette}
                  aria-label="Open command palette"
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
              onClick={() => handleOpenCompare()}
              className="h-[44px] py-0 px-4 shrink-0"
            >
              Compare{compareItemIds.length > 0 ? ` (${compareItemIds.length})` : ""}
            </MagneticButton>

            {!isStacksOverview && (
              <div
                role="group"
                aria-label="Sort tools"
                className="inline-flex items-center gap-0.5 p-1 rounded-full bg-canvas-subtle border border-border-subtle shrink-0 h-[44px]"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-studio-muted ml-2 mr-1 hidden sm:block shrink-0" aria-hidden="true" />
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playClickSound();
                        setSortBy(opt.id);
                      }}
                      className={`px-2.5 sm:px-3 h-full rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? "bg-tile text-studio-navy shadow-xs"
                          : "text-studio-muted hover:text-studio-navy"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeCategory === "favorites" && (
            <div ref={exportMenuRef} className="relative shrink-0 self-start sm:self-auto">
              <MagneticButton
                variant="primary-light"
                size="sm"
                icon={<Download className="w-4 h-4 text-studio-slate" />}
                aria-expanded={isExportMenuOpen}
                aria-haspopup="menu"
                onClick={() => setIsExportMenuOpen((open) => !open)}
                className="h-[44px] py-0 px-4"
              >
                Export / Import
              </MagneticButton>

              {isExportMenuOpen && (
                <div
                  role="menu"
                  aria-label="Export or import favorites"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-52 bg-surface rounded-2xl shadow-studio-popover border border-border-subtle p-2 z-30 space-y-1"
                >
                  <button type="button" role="menuitem" onClick={() => handleExport("txt")} className="w-full text-left px-3 py-2 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors cursor-pointer">
                    Export as plain text (.txt)
                  </button>
                  <button type="button" role="menuitem" onClick={() => handleExport("md")} className="w-full text-left px-3 py-2 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors cursor-pointer">
                    Export as Markdown (.md)
                  </button>
                  <button type="button" role="menuitem" onClick={() => handleExport("json")} className="w-full text-left px-3 py-2 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors cursor-pointer">
                    Export as JSON (.json)
                  </button>
                  <button type="button" role="menuitem" onClick={() => handleExport("html")} className="w-full text-left px-3 py-2 rounded-xl text-xs text-studio-navy hover:bg-canvas transition-colors cursor-pointer">
                    Export as HTML (.html)
                  </button>
                  <div className="border-t border-studio-neutral-100 my-1" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs text-studio-blue hover:bg-canvas font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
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

        {/* Platform Tags Filter Bar with sliding indicator */}
        {activeCategory !== "stacks" && (
          <div
            ref={filterScrollRef}
            data-fade="none"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 scroll-fade-x"
            role="group"
            aria-label="Filter by platform or license"
          >
            <span className="text-[11px] font-mono uppercase tracking-wider text-studio-label/60 font-bold mr-1 shrink-0">
              Filter:
            </span>
            {PLATFORM_TAGS.map((tag) => {
              const isActive = activeTag === tag.id;
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    playClickSound();
                    setActiveTag(tag.id);
                  }}
                  className={`relative px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue ${
                    isActive
                      ? "text-studio-navy font-bold"
                      : "bg-canvas text-studio-muted hover:text-studio-navy hover:bg-studio-neutral-200/80"
                  }`}
                >
                  {isActive && (
                    <m.span
                      layoutId="platformTagPill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { type: "spring", stiffness: 450, damping: 34 }
                      }
                      className="absolute inset-0 rounded-full bg-tile shadow-studio-button border border-tile-border"
                    />
                  )}
                  <span className="relative z-10">{tag.label}</span>
                  {tag.id === "open-source" && (
                    <span className="relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-studio-neutral-200/70 text-studio-muted">
                      {openSourceCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filter Summary Bar */}
        {!isStacksOverview && hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-canvas/80 border border-border-subtle/70 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-studio-muted" role="status" aria-live="polite">
                Showing <strong className="text-studio-navy">{filteredItems.length}</strong> of {categoryTotal} tools
              </span>
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-border-subtle text-studio-navy font-medium hover:bg-studio-neutral-100 cursor-pointer"
                >
                  <span>“{searchQuery.trim()}”</span>
                  <X className="w-3 h-3 text-studio-muted" />
                </button>
              )}
              {activeTag !== "all" && (
                <button
                  type="button"
                  onClick={() => setActiveTag("all")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-border-subtle text-studio-navy font-medium hover:bg-studio-neutral-100 cursor-pointer"
                >
                  <span>#{activeTag}</span>
                  <X className="w-3 h-3 text-studio-muted" />
                </button>
              )}
              {sortBy !== "curated" && !searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSortBy("curated")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-border-subtle text-studio-navy font-medium hover:bg-studio-neutral-100 cursor-pointer"
                >
                  <span>Sort: {sortBy === "newest" ? "Newest" : "A–Z"}</span>
                  <X className="w-3 h-3 text-studio-muted" />
                </button>
              )}
              {deferredSearchQuery.trim() && (
                <span className="text-[11px] font-mono text-studio-muted">
                  (ranked by relevance)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-studio-blue hover:underline cursor-pointer shrink-0"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* CURATED STACKS VIEW */}
      {activeCategory === "stacks" && (
        <StacksView
          activeStack={activeStack}
          onSelectStack={setActiveStack}
          searchQuery={deferredSearchQuery}
          onSearchAllTools={() => {
            setActiveCategory("all");
            setActiveStack(null);
          }}
        />
      )}

      {/* FAVORITES TOOLBAR */}
      {activeCategory === "favorites" && favorites.length > 0 && (
        <FavoritesToolbar
          totalFavorites={favorites.length}
          selectedCount={activeSelectedFavs.length}
          isSelectionMode={isSelectionMode}
          onToggleSelectionMode={() => setIsSelectionMode(!isSelectionMode)}
          onSelectAll={handleSelectAllFavs}
          onOpenSelected={handleOpenSelected}
          onRemoveSelected={handleRemoveSelected}
        />
      )}

      {/* DIRECTORY ITEMS GRID (hidden on Stacks Overview so the 463-tool catalog doesn't bleed below stack cards) */}
      {!isStacksOverview && (
        displayedItems.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center bg-surface-soft rounded-3xl border border-studio-neutral-200/80 p-8">
            <div className="w-16 h-16 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-400 mb-3">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="font-phudu text-xl font-bold text-studio-navy mb-1">
              {activeCategory === "favorites" && favorites.length === 0
                ? "No Saved Tools Yet"
                : "No Tools Found"}
            </h3>
            <p className="text-sm text-studio-muted max-w-md mb-5">
              {activeCategory === "favorites" && favorites.length === 0
                ? "Favorites are saved on this browser. Click the heart icon on any card, or restore a JSON backup below."
                : activeCategory === "favorites"
                  ? "None of your saved tools match the current search or platform filters."
                  : "Try adjusting your search keywords or switching platform filters."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {activeCategory === "favorites" && favorites.length === 0 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-tile border border-tile-border shadow-studio-button text-xs font-semibold text-studio-blue hover:bg-canvas transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON Backup</span>
                </button>
              )}
              {(searchQuery || activeTag !== "all" || sortBy !== "curated") && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 rounded-full bg-canvas text-xs font-bold text-studio-blue hover:bg-studio-neutral-200/70 transition-colors cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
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
                isCompared={compareIdSet.has(item.id)}
                eagerImage={index < 8}
                roleNote={activeStack?.roles[item.id]}
                onPreview={setPreviewItem}
                onSelectFavorite={handleSelectFav}
                toggleFavorite={toggleFavorite}
                onTagClick={handleTagClick}
                onCompare={handleOpenCompare}
              />
            ))}
          </div>
        )
      )}

      {/* PROGRESSIVE LOAD / LOAD MORE BUTTON */}
      {!isStacksOverview && displayedItems.length < filteredItems.length && (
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
        onTagClick={(tag) => {
          setPreviewItem(null);
          handleTagClick(tag);
        }}
        onCompare={(tool) => {
          setPreviewItem(null);
          handleOpenCompare(tool);
        }}
      />

      {/* COMMAND PALETTE (lazy-mounted on first open) */}
      {hasOpenedCommandPalette && (
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          items={items}
          onSelectItem={setPreviewItem}
          onOpenRandom={handleOpenRoulette}
          onOpenFavorites={() => {
            setActiveCategory("favorites");
            const el = document.getElementById("catalog-section");
            if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 70);
          }}
          onOpenStacks={() => {
            setActiveCategory("stacks");
            const el = document.getElementById("catalog-section");
            if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 70);
          }}
          onOpenCompare={() => handleOpenCompare()}
          onExportFavorites={() => handleExport("md")}
        />
      )}

      {/* Fallback Modals (Only active if not controlled globally by parent layout) */}
      {!onOpenCompare && hasOpenedCompare && (
        <CompareModal
          isOpen={showCompare}
          onClose={() => setShowCompare(false)}
          allItems={items}
          selectedItems={localCompareItems}
          onSelectedItemsChange={setLocalCompareItems}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {!onOpenRoulette && hasOpenedRoulette && (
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
