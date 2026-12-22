"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { items as defaultItems, type Item } from "@/data/items";
import { OtterLogo } from "./studio";
import HeaderRightActions from "./HeaderRightActions";
import HeroSection from "./HeroSection";
import ContentSection from "./ContentSection";
import Footer from "./Footer";
import Modal from "./Modal";
import TopProgressBar from "./TopProgressBar";
import { INITIAL_PAGE_LOADING, trackPageLoading } from "@/lib/page-loading";
import { COLOR_MODE_EVENT, setColorModeWithTransition } from "@/lib/color-mode";
import ColorModeToggle from "./ColorModeToggle";
import { useFavorites } from "@/hooks/useFavorites";
import { showToast } from "./StudioToast";
import {
  Sparkles,
  Plus,
  Github,
  Menu,
  X,
  Compass,
  Globe,
  Monitor,
  Terminal,
  Layers,
  Heart,
  Scale,
  ArrowRight,
  ArrowUp,
  Keyboard,
  Volume2,
  VolumeX,
  Moon,
  Sun,
} from "lucide-react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { scrollToY } from "@/lib/lenis";
import { isSoundEnabled, toggleSound, playClickSound } from "@/lib/sound-fx";

const RandomRouletteModal = dynamic(() => import("./RandomRouletteModal"));
const CompareModal = dynamic(() => import("./CompareModal"));
const ShortcutsModal = dynamic(() => import("./ShortcutsModal"));

const NAV_MORPH_EASE = [0.22, 1, 0.36, 1] as const;

function subscribeColorMode(onChange: () => void) {
  window.addEventListener(COLOR_MODE_EVENT, onChange);
  return () => window.removeEventListener(COLOR_MODE_EVENT, onChange);
}
function getIsDarkMode() {
  return document.documentElement.dataset.colorMode === "dark";
}
function getServerIsDarkMode() {
  return false;
}

export default function ClientPageLayout({ items = defaultItems }: { items?: Item[] }) {
  const prefersReducedMotion = useReducedMotion();
  const isDarkMode = useSyncExternalStore(
    subscribeColorMode,
    getIsDarkMode,
    getServerIsDarkMode,
  );
  const [activeCategory, setActiveCategory] = useState("all");
  const { favorites, toggleFavorite } = useFavorites();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isNavDocked, setIsNavDocked] = useState(false);
  const [dockedMenuOpen, setDockedMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showRoulette, setShowRoulette] = useState(false);
  const [hasOpenedRoulette, setHasOpenedRoulette] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [hasOpenedCompare, setHasOpenedCompare] = useState(false);
  const [compareItems, setCompareItems] = useState<Item[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [hasOpenedShortcuts, setHasOpenedShortcuts] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(INITIAL_PAGE_LOADING);
  const catalogReadyRef = useRef(false);
  const loadingTrackerRef = useRef<ReturnType<typeof trackPageLoading> | null>(null);
  const handleCatalogReady = useCallback(() => {
    catalogReadyRef.current = true;
    loadingTrackerRef.current?.markCatalogReady();
  }, []);
  const [soundOn, setSoundOn] = useState(false);

  const openRoulette = useCallback(() => {
    setHasOpenedRoulette(true);
    setShowRoulette(true);
  }, []);

  const openShortcuts = useCallback(() => {
    setHasOpenedShortcuts(true);
    setShowShortcuts(true);
  }, []);

  const openCompare = useCallback((initialTool?: Item) => {
    setHasOpenedCompare(true);
    if (initialTool) {
      setCompareItems((prev) => {
        if (prev.some((i) => i.id === initialTool.id)) return prev;
        if (prev.length >= 3) {
          showToast(`Replaced oldest item with ${initialTool.title} in Compare`, "info");
          return [...prev.slice(1), initialTool];
        }
        return [...prev, initialTool];
      });
    }
    setShowCompare(true);
  }, []);

  const navMorphTransition = useMemo(
    () =>
      prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.3, ease: NAV_MORPH_EASE },
    [prefersReducedMotion],
  );

  // Close the docked desktop popover when undocking back to the top
  useEffect(() => {
    if (!isNavDocked && dockedMenuOpen) {
      setDockedMenuOpen(false);
    }
  }, [isNavDocked, dockedMenuOpen]);

  // Floating "Back to top" button visibility
  useEffect(() => {
    let rafId: number | null = null;
    const check = () => {
      rafId = null;
      const shouldShow = window.scrollY > 600;
      setShowBackToTop((prev) => (prev === shouldShow ? prev : shouldShow));
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Sync sound effect preference
  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const onSoundToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ enabled: boolean }>).detail;
      if (detail && typeof detail.enabled === "boolean") {
        setSoundOn(detail.enabled);
      }
    };
    window.addEventListener("sound-toggle", onSoundToggle);
    return () => window.removeEventListener("sound-toggle", onSoundToggle);
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = toggleSound();
    setSoundOn(next);
  }, []);

  const handleToggleColorMode = useCallback(() => {
    setColorModeWithTransition(isDarkMode ? "light" : "dark");
  }, [isDarkMode]);

  // Non-blocking top progress bar tracking initial startup resources
  useEffect(() => {
    const tracker = trackPageLoading(document, window, setLoadingProgress);
    loadingTrackerRef.current = tracker;
    if (catalogReadyRef.current) tracker.markCatalogReady();
    return () => {
      tracker.dispose();
      loadingTrackerRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts (ignored when typing in inputs or when a dialog is open)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector("dialog[open]")) return;

      if (e.key === "/") {
        const searchInput = document.querySelector<HTMLInputElement>(
          'input[type="search"][aria-label*="Search tools"]',
        );
        if (searchInput) {
          e.preventDefault();
          searchInput.focus({ preventScroll: false });
          searchInput.select();
        }
      } else if (e.key === "?") {
        e.preventDefault();
        openShortcuts();
      } else if (!e.shiftKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        playClickSound();
        openRoulette();
      } else if (!e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setColorModeWithTransition(
          document.documentElement.dataset.colorMode === "dark" ? "light" : "dark",
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openRoulette, openShortcuts]);

  const scrollToCatalog = () => {
    const el = document.getElementById("catalog-section");
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 70;
      scrollToY(top);
    }
  };

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setMobileDrawerOpen(false);
    scrollToCatalog();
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

  const navItems = useMemo(
    () => [
      { id: "all", label: "Explore All Tools", icon: <Compass className="w-4 h-4" />, count: items.length },
      { id: "Websites", label: "Websites", icon: <Globe className="w-4 h-4" />, count: categoryCounts.websites },
      { id: "Softwares", label: "Software", icon: <Monitor className="w-4 h-4" />, count: categoryCounts.softwares },
      { id: "Scripts", label: "Scripts & CLI", icon: <Terminal className="w-4 h-4" />, count: categoryCounts.scripts },
      { id: "stacks", label: "Curated Stacks", icon: <Layers className="w-4 h-4" />, badge: "Featured" },
      { id: "favorites", label: "My Favorites", icon: <Heart className="w-4 h-4" />, count: favorites.length },
    ],
    [items.length, categoryCounts, favorites.length],
  );

  const anyModalOpen = showRoulette || showCompare || showShortcuts || mobileDrawerOpen;

  return (
    <div className="min-h-screen bg-canvas text-studio-navy font-sans antialiased flex flex-col selection:bg-[#9DF71F] selection:text-studio-ink">
      {/* Non-blocking Top Resource Progress Hairline */}
      <TopProgressBar progress={loadingProgress} />

      {/* Top Global Studio Navigation Bar (GPU-composited wordmark & actions morph) */}
      <header className="sticky top-0 z-40 bg-canvas border-b border-border-subtle px-4 md:px-8 py-1.5 sm:py-2 select-none">
        <div className="max-w-[1400px] mx-auto h-[54px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Otter Icon + GPU-composited RANDOM STUFF wordmark */}
          <button
            type="button"
            onClick={() => scrollToY(0)}
            aria-label="Random Stuff — Scroll to top"
            className="relative inline-flex items-center h-8 text-left shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue rounded-xl"
          >
            <span className="w-8 h-8 flex items-center justify-center shrink-0 relative z-10">
              <OtterLogo size={32} />
            </span>
            <m.span
              initial={false}
              animate={
                isNavDocked
                  ? { x: -16, opacity: 0, clipPath: "inset(0 100% 0 0)" }
                  : { x: 0, opacity: 1, clipPath: "inset(0 0% 0 0)" }
              }
              transition={navMorphTransition}
              aria-hidden={isNavDocked}
              className={`absolute left-10 min-[360px]:left-11 top-1/2 -translate-y-1/2 whitespace-nowrap font-phudu font-bold text-base min-[360px]:text-lg md:text-xl leading-none text-studio-navy tracking-tight will-change-transform ${
                isNavDocked ? "pointer-events-none" : ""
              }`}
            >
              RANDOM STUFF
            </m.span>
          </button>

          {/* Desktop Right Actions -> GPU-composited absorption into circular Hamburger trigger */}
          <HeaderRightActions
            isDocked={isNavDocked}
            isDarkMode={isDarkMode}
            soundOn={soundOn}
            menuOpen={dockedMenuOpen}
            onMenuOpenChange={setDockedMenuOpen}
            onToggleColorMode={handleToggleColorMode}
            onToggleSound={handleToggleSound}
          />

          {/* Mobile Actions: Theme + Sound glide right under Hamburger Menu via transforms only */}
          <div className="relative flex sm:hidden items-center justify-end gap-2 shrink-0 h-10">
            <m.div
              initial={false}
              animate={
                isNavDocked
                  ? { x: 92, scale: 0.68, opacity: 0 }
                  : { x: 0, scale: 1, opacity: 1 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, delay: isNavDocked ? 0 : 0.1, ease: NAV_MORPH_EASE }
              }
              aria-hidden={isNavDocked}
              className={`relative z-10 flex items-center justify-center shrink-0 will-change-transform ${
                isNavDocked ? "pointer-events-none" : ""
              }`}
            >
              <ColorModeToggle className="w-10 h-10" tabIndex={isNavDocked ? -1 : 0} />
            </m.div>

            <m.div
              initial={false}
              animate={
                isNavDocked
                  ? { x: 46, scale: 0.68, opacity: 0 }
                  : { x: 0, scale: 1, opacity: 1 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, delay: isNavDocked ? 0.08 : 0.04, ease: NAV_MORPH_EASE }
              }
              aria-hidden={isNavDocked}
              className={`relative z-20 flex items-center justify-center shrink-0 will-change-transform ${
                isNavDocked ? "pointer-events-none" : ""
              }`}
            >
              <button
                type="button"
                tabIndex={isNavDocked ? -1 : 0}
                onClick={handleToggleSound}
                className="w-10 h-10 shrink-0 rounded-full bg-surface shadow-xs border border-border-subtle text-studio-navy flex items-center justify-center hover:bg-studio-neutral-50 active:scale-95 transition-[background-color,border-color,transform] duration-200 cursor-pointer"
                title={soundOn ? "Disable Sound Effects" : "Enable Sound Effects"}
                aria-label={soundOn ? "Disable Sound Effects" : "Enable Sound Effects"}
              >
                {soundOn ? (
                  <Volume2 className="w-4 h-4 text-studio-blue" />
                ) : (
                  <VolumeX className="w-4 h-4 text-studio-neutral-400" />
                )}
              </button>
            </m.div>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="relative z-30 w-10 h-10 shrink-0 rounded-full bg-surface shadow-xs border border-border-subtle text-studio-navy flex items-center justify-center hover:bg-studio-neutral-50 active:scale-95 transition-[background-color,border-color,transform] duration-200 cursor-pointer"
              aria-label="Open mobile menu"
              aria-expanded={mobileDrawerOpen}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <Modal key="mobile-drawer" label="Mobile navigation" onClose={() => setMobileDrawerOpen(false)} className="fixed inset-0 z-50 flex justify-end select-none bg-transparent">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <m.div
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { type: "spring", damping: 28, stiffness: 280 }
              }
              className="relative w-full max-w-[320px] bg-surface h-full shadow-2xl flex flex-col justify-between p-6 z-10 overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-studio-neutral-100 mb-6">
                  <div className="flex items-center gap-2.5 text-left">
                    <div className="shrink-0">
                      <OtterLogo size={28} />
                    </div>
                    <span className="font-phudu font-bold text-base text-studio-navy">
                      RANDOM STUFF
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-9 h-9 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 transition-colors cursor-pointer"
                    aria-label="Close mobile menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1 mb-6">
                  <div className="px-3 text-[10px] font-mono uppercase tracking-widest font-bold text-studio-label/50 mb-2">
                    Catalog Categories
                  </div>
                  {navItems.map((item) => {
                    const isActive = item.id === activeCategory;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectCategory(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all duration-200 cursor-pointer ${
                          isActive
                            ? "bg-canvas text-studio-blue shadow-xs font-bold"
                            : "text-studio-muted hover:bg-studio-neutral-50 hover:text-studio-navy"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={isActive ? "text-studio-blue" : "text-studio-muted"}>
                            {item.icon}
                          </span>
                          <span>{item.label}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {item.badge && (
                            <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#9DF71F]/30 text-studio-navy font-bold">
                              {item.badge}
                            </span>
                          )}

                          {typeof item.count === "number" && (
                            <span
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                                isActive ? "bg-[#007BE5]/10 text-studio-blue" : "bg-studio-neutral-100 text-studio-neutral-500"
                              }`}
                            >
                              {item.count}
                            </span>
                          )}

                          {isActive && <ArrowRight className="w-3.5 h-3.5 text-studio-blue ml-1" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5 pt-4 border-t border-studio-neutral-100">
                  <div className="px-3 text-[10px] font-mono uppercase tracking-widest font-bold text-studio-label/50 mb-2">
                    Discovery & Utilities
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleColorMode}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {isDarkMode ? (
                        <Sun className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-studio-blue" />
                      )}
                      <span>{isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {soundOn ? (
                        <Volume2 className="w-4 h-4 text-studio-blue" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-studio-neutral-400" />
                      )}
                      <span>Sound Effects</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-studio-neutral-400">
                      {soundOn ? "On" : "Off"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      openRoulette();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Surprise Roulette</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-studio-blue">Roll</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      openCompare();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Scale className="w-4 h-4 text-emerald-500" />
                      <span>Compare Tools</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-studio-neutral-400">
                      {compareItems.length > 0 ? compareItems.length : "vs"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      openShortcuts();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Keyboard className="w-4 h-4 text-studio-muted" />
                      <span>Keyboard Shortcuts</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-studio-neutral-400">?</span>
                  </button>

                  <Link
                    href="/submit"
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Plus className="w-4 h-4 text-[#89E00F]" />
                      <span>Submit a Tool</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#89E00F]">+</span>
                  </Link>

                  <a
                    href="https://github.com/nipunyatawara-dev/random-stuff-site"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-muted hover:bg-canvas transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Github className="w-4 h-4 text-studio-navy" />
                      <span>GitHub Repository</span>
                    </div>
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-studio-neutral-100 text-[11px] font-mono text-studio-neutral-400 flex items-center justify-between">
                <span>{items.length} Curated Tools</span>
                <Link href="/about" onClick={() => setMobileDrawerOpen(false)} className="text-studio-blue hover:underline">
                  About
                </Link>
              </div>
            </m.div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Main Studio Viewport Container */}
      <main id="main-content" className="flex-1 w-full max-w-[1400px] mx-auto p-2 sm:p-6 flex flex-col items-center">
        <div className="w-full bg-surface rounded-[22px] sm:rounded-[36px] md:rounded-[40px] p-4 sm:p-8 md:p-12 shadow-studio-card border border-studio-neutral-200/80 overflow-x-clip">
          <HeroSection
            totalItemsCount={items.length}
            onExploreClick={scrollToCatalog}
            onRouletteClick={openRoulette}
          />

          <ContentSection
            onReady={handleCatalogReady}
            initialItems={items}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onOpenRoulette={openRoulette}
            onOpenCompare={openCompare}
            compareItemIds={compareItems.map((item) => item.id)}
            isNavDocked={isNavDocked}
            onNavDockChange={setIsNavDocked}
          />
        </div>
      </main>

      {/* Floating Back-to-Top Pill */}
      <AnimatePresence>
        {showBackToTop && !anyModalOpen && (
          <m.button
            type="button"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: NAV_MORPH_EASE }}
            onClick={() => {
              playClickSound();
              scrollToY(0);
            }}
            aria-label="Scroll back to top"
            className="fixed bottom-5 right-5 z-30 h-11 px-3.5 rounded-full bg-tile text-studio-navy border border-tile-border shadow-studio-popover hover:border-studio-blue/60 hover:-translate-y-0.5 active:scale-95 transition-[border-color,transform,background-color] duration-200 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue"
          >
            <ArrowUp className="w-4 h-4 text-studio-blue" aria-hidden="true" />
            <span className="hidden sm:inline">Top</span>
          </m.button>
        )}
      </AnimatePresence>

      {/* Global Modals (mounted on first open so dynamic chunks stay lazy) */}
      {hasOpenedRoulette && (
        <RandomRouletteModal
          isOpen={showRoulette}
          onClose={() => setShowRoulette(false)}
          items={items}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {hasOpenedCompare && (
        <CompareModal
          isOpen={showCompare}
          onClose={() => setShowCompare(false)}
          allItems={items}
          selectedItems={compareItems}
          onSelectedItemsChange={setCompareItems}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}

      {hasOpenedShortcuts && (
        <ShortcutsModal
          isOpen={showShortcuts}
          onClose={() => setShowShortcuts(false)}
        />
      )}

      {/* Studio Desk Footer */}
      <Footer />
    </div>
  );
}
