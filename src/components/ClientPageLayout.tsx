"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Item } from "@/data/items";
import { OtterLogo, LoadingScreen } from "./studio";
import HeaderRightActions from "./HeaderRightActions";
import HeroSection from "./HeroSection";
import ContentSection from "./ContentSection";
import Footer from "./Footer";
import Modal from "./Modal";
import ParallaxStoryStage from "./parallax/ParallaxStoryStage";
import { INITIAL_PAGE_LOADING, trackPageLoading } from "@/lib/page-loading";
import { COLOR_MODE_EVENT, setColorModeWithTransition } from "@/lib/color-mode";
import ColorModeToggle from "./ColorModeToggle";
import { useFavorites } from "@/hooks/useFavorites";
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
  Volume2,
  VolumeX,
  Moon,
  Sun,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { scrollToY, lockPageScroll } from "@/lib/lenis";
import { isSoundEnabled, toggleSound } from "@/lib/sound-fx";
const RandomRouletteModal = dynamic(() => import("./RandomRouletteModal"));
const CompareModal = dynamic(() => import("./CompareModal"));

const INTRO_SEEN_KEY = "random-stuff-intro-seen";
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

export default function ClientPageLayout({ items }: { items: Item[] }) {
  const router = useRouter();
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
  const [showRoulette, setShowRoulette] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [hasOpenedCompare, setHasOpenedCompare] = useState(false);
  const openCompare = () => {
    setHasOpenedCompare(true);
    setShowCompare(true);
  };
  const [isLoadingScreenVisible, setIsLoadingScreenVisible] = useState(true);
  const [isScreenshotMode, setIsScreenshotMode] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(INITIAL_PAGE_LOADING);
  const [isIntroDismissing, setIsIntroDismissing] = useState(false);
  const catalogReadyRef = useRef(false);
  const loadingTrackerRef = useRef<ReturnType<typeof trackPageLoading> | null>(null);
  const directoryShellRef = useRef<HTMLDivElement>(null);
  const handleCatalogReady = useCallback(() => {
    catalogReadyRef.current = true;
    loadingTrackerRef.current?.markCatalogReady();
  }, []);
  const [soundOn, setSoundOn] = useState(false);

  const navMorphTransition = useMemo(
    () =>
      prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.36, ease: NAV_MORPH_EASE },
    [prefersReducedMotion],
  );

  // Close the docked desktop popover when undocking back to the top
  useEffect(() => {
    if (!isNavDocked && dockedMenuOpen) {
      setDockedMenuOpen(false);
    }
  }, [isNavDocked, dockedMenuOpen]);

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

  const handleToggleSound = () => {
    const next = toggleSound();
    setSoundOn(next);
  };

  const handleToggleColorMode = () => {
    setColorModeWithTransition(isDarkMode ? "light" : "dark");
  };

  // Ensure scroll starts at the cover on fresh visits, or jumps directly into the directory for filtered deep links.
  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    const params = new URLSearchParams(window.location.search);
    if (params.has("screenshot") || params.has("p")) {
      return;
    }
    const hasDirectoryFilter =
      params.has("category") ||
      params.has("q") ||
      params.has("tag") ||
      params.has("stack") ||
      params.has("tool");
    if (hasDirectoryFilter && directoryShellRef.current) {
      window.scrollTo(0, directoryShellRef.current.offsetTop);
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  // Show the loading screen once per browser session so repeat loads feel instant (and never block ?screenshot=1 QA).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("screenshot") === "1") {
      setIsScreenshotMode(true);
      setIsLoadingScreenVisible(false);
      setIsIntroDismissing(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1") {
        setIsLoadingScreenVisible(false);
        setIsIntroDismissing(false);
        return;
      }
    } catch {
      // sessionStorage may be unavailable in strict privacy modes.
    }
    const tracker = trackPageLoading(document, window, setLoadingProgress);
    loadingTrackerRef.current = tracker;
    if (catalogReadyRef.current) tracker.markCatalogReady();
    return () => {
      tracker.dispose();
      loadingTrackerRef.current = null;
    };
  }, []);

  const handleLoadingComplete = () => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // Ignore storage failures.
    }
    setIsLoadingScreenVisible(false);
    setIsIntroDismissing(false);
  };

  useEffect(() => {
    if (isLoadingScreenVisible && !isIntroDismissing) return lockPageScroll();
  }, [isLoadingScreenVisible, isIntroDismissing]);

  const scrollToCatalog = () => {
    const el = document.getElementById("catalog-section");
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 70;
      scrollToY(top);
    }
  };

  const handleJumpToDirectory = (cat?: string) => {
    if (cat) {
      setActiveCategory(cat);
      setTimeout(() => {
        const el = document.getElementById("catalog-section") ?? directoryShellRef.current;
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 72;
          scrollToY(top);
        }
      }, 30);
    } else if (directoryShellRef.current) {
      scrollToY(directoryShellRef.current.offsetTop);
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

  return (
    <div className="min-h-screen bg-canvas text-studio-navy font-sans antialiased flex flex-col selection:bg-[#9DF71F] selection:text-studio-ink">
      {/* Charming Otter Animated Loading Screen */}
      <AnimatePresence>
        {isLoadingScreenVisible && (
          <LoadingScreen
            progress={loadingProgress}
            onComplete={handleLoadingComplete}
            onDismissStart={() => setIsIntroDismissing(true)}
          />
        )}
      </AnimatePresence>

      {/* 5-Scene 4K Multi-Plane 2.5D Scroll Storytelling Stage */}
      <ParallaxStoryStage
        totalItemsCount={items.length}
        websitesCount={categoryCounts.websites}
        softwaresCount={categoryCounts.softwares}
        scriptsCount={categoryCounts.scripts}
        onJumpToDirectory={handleJumpToDirectory}
        onOpenRoulette={() => setShowRoulette(true)}
        onOpenCompare={openCompare}
      />

      {/* Full Interactive Studio Directory (glides cleanly over the fixed parallax finale) */}
      <div
        id="directory-shell"
        ref={directoryShellRef}
        className={`relative z-20 bg-canvas flex-1 flex-col shadow-[0_-24px_60px_rgba(9,17,27,0.32)] ${
          isScreenshotMode ? "hidden" : "flex"
        }`}
      >
      {/* Top Global Studio Navigation Bar (clears left text & right buttons sequentially as PillTabs glides into the center) */}
      <header className="sticky top-0 z-40 bg-canvas border-b border-border-subtle px-4 md:px-8 py-1.5 sm:py-2 select-none">
        <div className="max-w-[1400px] mx-auto h-[54px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Otter Icon + RANDOM STUFF title that glides purely horizontally into the icon */}
          <button
            type="button"
            onClick={() => scrollToY(0)}
            aria-label="Random Stuff — Scroll to top"
            className="inline-flex items-center h-8 text-left shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-blue rounded-xl"
          >
            <span className="w-8 h-8 flex items-center justify-center shrink-0 relative z-10">
              <OtterLogo size={32} />
            </span>
            <motion.span
              initial={false}
              animate={
                isNavDocked
                  ? { width: 0, marginLeft: 0 }
                  : { width: "auto", marginLeft: 12 }
              }
              transition={navMorphTransition}
              aria-hidden={isNavDocked}
              className="h-8 inline-flex items-center overflow-hidden whitespace-nowrap"
            >
              <motion.span
                initial={false}
                animate={
                  isNavDocked
                    ? { x: -18, opacity: 0 }
                    : { x: 0, opacity: 1 }
                }
                transition={navMorphTransition}
                className="font-phudu font-bold text-lg md:text-xl leading-none text-studio-navy tracking-tight inline-block"
              >
                RANDOM STUFF
              </motion.span>
            </motion.span>
          </button>

          {/* Desktop Right Actions -> Sequential 4-button absorption into a circular Hamburger trigger */}
          <HeaderRightActions
            isDocked={isNavDocked}
            isDarkMode={isDarkMode}
            soundOn={soundOn}
            menuOpen={dockedMenuOpen}
            onMenuOpenChange={setDockedMenuOpen}
            onToggleColorMode={handleToggleColorMode}
            onToggleSound={handleToggleSound}
          />

          {/* Mobile Actions: Theme + Sound (equal 40x40) absorb into Hamburger Menu when docked */}
          <div className="flex sm:hidden items-center shrink-0">
            <motion.div
              initial={false}
              animate={
                isNavDocked
                  ? { width: 0, marginRight: 0, x: 40, scale: 0.72, opacity: 0 }
                  : { width: 40, marginRight: 8, x: 0, scale: 1, opacity: 1 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.2, delay: isNavDocked ? 0 : 0.14, ease: NAV_MORPH_EASE }
              }
              aria-hidden={isNavDocked}
              className={`relative z-10 flex items-center justify-center shrink-0 ${
                isNavDocked ? "pointer-events-none" : ""
              }`}
            >
              <ColorModeToggle className="w-10 h-10" tabIndex={isNavDocked ? -1 : 0} />
            </motion.div>

            <motion.div
              initial={false}
              animate={
                isNavDocked
                  ? { width: 0, marginRight: 0, x: 44, scale: 0.72, opacity: 0 }
                  : { width: 40, marginRight: 8, x: 0, scale: 1, opacity: 1 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.2, delay: isNavDocked ? 0.12 : 0.04, ease: NAV_MORPH_EASE }
              }
              aria-hidden={isNavDocked}
              className={`relative z-20 flex items-center justify-center shrink-0 ${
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
            </motion.div>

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
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            {/* Slide Drawer Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative w-full max-w-[320px] bg-surface h-full shadow-2xl flex flex-col justify-between p-6 z-10 overflow-y-auto"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between pb-5 border-b border-studio-neutral-100 mb-6">
                  <div
                    className="flex items-center gap-2.5 text-left"
                  >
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
                    className="w-8 h-8 rounded-full bg-studio-neutral-100 flex items-center justify-center text-studio-neutral-500 hover:text-studio-neutral-800 transition-colors"
                    aria-label="Close mobile menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Catalog Navigation Items */}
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

                {/* Discovery & Tools Actions */}
                <div className="space-y-1.5 pt-4 border-t border-studio-neutral-100">
                  <div className="px-3 text-[10px] font-mono uppercase tracking-widest font-bold text-studio-label/50 mb-2">
                    Discovery & Utilities
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleColorMode}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors"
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
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors"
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
                      setShowRoulette(true);
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors"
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
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold text-studio-navy bg-canvas/70 hover:bg-canvas transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Scale className="w-4 h-4 text-emerald-500" />
                      <span>Compare Tools</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-studio-neutral-400">vs</span>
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

              {/* Drawer Bottom Credit */}
              <div className="pt-4 border-t border-studio-neutral-100 text-[11px] font-mono text-studio-neutral-400 flex items-center justify-between">
                <span>{items.length} Curated Tools</span>
                <span className="text-[#89E00F] font-bold">100% Free</span>
              </div>
            </motion.div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Main Studio Viewport Container */}
      <main id="main-content" className="flex-1 w-full max-w-[1400px] mx-auto p-2 sm:p-6 flex flex-col items-center">
        {/* Main Rounded Studio Card Canvas */}
        <div className="w-full bg-surface rounded-[22px] sm:rounded-[36px] md:rounded-[40px] p-4 sm:p-8 md:p-12 shadow-studio-card border border-studio-neutral-200/80 overflow-x-clip">
          <HeroSection
            headingAs="h2"
            totalItemsCount={items.length}
            onExploreClick={scrollToCatalog}
            onRouletteClick={() => setShowRoulette(true)}
            onSubmitClick={() => {
              router.push("/submit");
            }}
          />

          <ContentSection
            onReady={handleCatalogReady}
            initialItems={items}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            onOpenRoulette={() => setShowRoulette(true)}
            onOpenCompare={openCompare}
            isNavDocked={isNavDocked}
            onNavDockChange={setIsNavDocked}
          />
        </div>
      </main>

      {/* Studio Desk Footer */}
      <Footer />
      </div>

      {/* Global Modals for Top & Parallax Actions */}
      {showRoulette && (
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
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
      )}
    </div>
  );
}
