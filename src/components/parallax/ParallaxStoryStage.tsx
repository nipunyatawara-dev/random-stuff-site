"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Plus, Scale, Sparkles } from "lucide-react";
import { OtterLogo } from "../studio/Icons";
import { scrollToY } from "@/lib/lenis";

export interface ParallaxStoryStageProps {
  totalItemsCount: number;
  websitesCount: number;
  softwaresCount: number;
  scriptsCount: number;
  onJumpToDirectory: (category?: string) => void;
  onOpenRoulette: () => void;
  onOpenCompare: () => void;
}

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a), 0, 1);
const smoothstep = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};

// Transition windows matching QA capture --transitions "0.14:0.20,0.36:0.42,0.58:0.64,0.80:0.86"
const T1_START = 0.14;
const T1_END = 0.20;
const T2_START = 0.36;
const T2_END = 0.42;
const T3_START = 0.58;
const T3_END = 0.64;
const T4_START = 0.80;
const T4_END = 0.86;

const OFFSCREEN_WARM_SRCS = [
  "/parallax/s2-scene.webp",
  "/parallax/s2-mid.webp",
  "/parallax/s2-near.webp",
  "/parallax/t1-wipe-column.webp",
  "/parallax/s3-scene.webp",
  "/parallax/s3-mid.webp",
  "/parallax/s3-near.webp",
  "/parallax/t2-wipe-counter.webp",
  "/parallax/t3-door-left.webp",
  "/parallax/t3-door-right.webp",
  "/parallax/s4-scene.webp",
  "/parallax/s4-mid.webp",
  "/parallax/s4-near.webp",
  "/parallax/t4-wipe-divider.webp",
  "/parallax/s5-scene.webp",
  "/parallax/s5-mid.webp",
  "/parallax/s5-near.webp",
];

function setLayerVisible(el: HTMLElement | null, visible: boolean, willChange = "transform") {
  if (!el) return;
  if (visible) {
    el.style.visibility = "visible";
    el.style.willChange = willChange;
  } else {
    el.style.visibility = "hidden";
    el.style.willChange = "auto";
    el.style.filter = "none";
  }
}

function setCopyVisibility(el: HTMLElement | null, opacity: number, translateY = 0) {
  if (!el) return;
  const shown = opacity > 0.015;
  el.style.opacity = shown ? opacity.toFixed(4) : "0";
  el.style.visibility = shown ? "visible" : "hidden";
  el.style.pointerEvents = opacity > 0.45 ? "auto" : "none";
  el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
  if (shown && opacity > 0.45) {
    el.removeAttribute("inert");
  } else {
    el.setAttribute("inert", "");
  }
}

export default function ParallaxStoryStage({
  totalItemsCount,
  websitesCount,
  softwaresCount,
  scriptsCount,
  onJumpToDirectory,
  onOpenRoulette,
  onOpenCompare,
}: ParallaxStoryStageProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cornerHeaderRef = useRef<HTMLElement>(null);

  // Scene wrappers
  const s1WrapRef = useRef<HTMLDivElement>(null);
  const s2WrapRef = useRef<HTMLDivElement>(null);
  const s3WrapRef = useRef<HTMLDivElement>(null);
  const s4WrapRef = useRef<HTMLDivElement>(null);
  const s5WrapRef = useRef<HTMLDivElement>(null);

  // Layer images
  const s1SceneRef = useRef<HTMLImageElement>(null);
  const s1MidRef = useRef<HTMLImageElement>(null);
  const s1NearRef = useRef<HTMLImageElement>(null);
  const coverTitleWrapRef = useRef<HTMLDivElement>(null);

  const s2SceneRef = useRef<HTMLImageElement>(null);
  const s2MidRef = useRef<HTMLImageElement>(null);
  const s2NearRef = useRef<HTMLImageElement>(null);

  const s3SceneRef = useRef<HTMLImageElement>(null);
  const s3MidRef = useRef<HTMLImageElement>(null);
  const s3NearRef = useRef<HTMLImageElement>(null);

  const s4SceneRef = useRef<HTMLImageElement>(null);
  const s4MidRef = useRef<HTMLImageElement>(null);
  const s4NearRef = useRef<HTMLImageElement>(null);

  const s5SceneRef = useRef<HTMLImageElement>(null);
  const s5MidRef = useRef<HTMLImageElement>(null);
  const s5NearRef = useRef<HTMLImageElement>(null);

  // Transition wipe images
  const t1WipeRef = useRef<HTMLImageElement>(null);
  const t2WipeRef = useRef<HTMLImageElement>(null);
  const t3LeftRef = useRef<HTMLImageElement>(null);
  const t3RightRef = useRef<HTMLImageElement>(null);
  const t4WipeRef = useRef<HTMLImageElement>(null);

  // Copy overlays
  const copy2Ref = useRef<HTMLDivElement>(null);
  const copy3Ref = useRef<HTMLDivElement>(null);
  const copy4Ref = useRef<HTMLDivElement>(null);
  const copy5Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const screenshotMode = params.get("screenshot") === "1";
    const paramP = params.get("p");
    const forcedP =
      paramP !== null && Number.isFinite(Number(paramP)) ? clamp(Number(paramP), 0, 1) : null;
    const forcedReduced = params.get("reducedMotion") === "1";

    const mediaReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mediaCoarse = window.matchMedia("(pointer: coarse)");

    let isReduced = forcedReduced || mediaReduced.matches;
    let isCoarse = mediaCoarse.matches;

    let currentP = forcedP ?? 0;
    let targetP = currentP;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let rafId: number | null = null;
    let stageCulled = false;

    const getScrollProgress = (): { p: number; coveredByCatalog: boolean } => {
      if (forcedP !== null && screenshotMode) {
        return { p: forcedP, coveredByCatalog: false };
      }
      const track = trackRef.current;
      if (!track) return { p: 0, coveredByCatalog: false };
      const vh = window.innerHeight || 900;
      const trackHeight = track.offsetHeight;
      const scrollRange = Math.max(1, trackHeight - vh);
      const y = window.scrollY;
      // Once the user scrolls completely past the parallax track so #directory-shell covers the viewport,
      // cull all fixed 4K textures to keep directory scrolling effortless.
      const coveredByCatalog = y >= trackHeight + 4;
      return { p: clamp(y / scrollRange, 0, 1), coveredByCatalog };
    };

    const applyStage = (p: number, px: number, py: number, covered: boolean) => {
      const stage = stageRef.current;
      const header = cornerHeaderRef.current;

      if (covered) {
        if (!stageCulled && stage) {
          stage.style.visibility = "hidden";
          stage.style.pointerEvents = "none";
          stageCulled = true;
        }
        if (header) {
          header.style.opacity = "0";
          header.style.visibility = "hidden";
          header.style.pointerEvents = "none";
          header.setAttribute("inert", "");
        }
        // Cull all scene wrappers so zero 4K textures stay active
        setLayerVisible(s1WrapRef.current, false);
        setLayerVisible(s2WrapRef.current, false);
        setLayerVisible(s3WrapRef.current, false);
        setLayerVisible(s4WrapRef.current, false);
        setLayerVisible(s5WrapRef.current, false);
        setLayerVisible(t1WipeRef.current, false);
        setLayerVisible(t2WipeRef.current, false);
        setLayerVisible(t3LeftRef.current, false);
        setLayerVisible(t3RightRef.current, false);
        setLayerVisible(t4WipeRef.current, false);
        return;
      }

      if (stageCulled && stage) {
        stage.style.visibility = "visible";
        stage.style.pointerEvents = "auto";
        stageCulled = false;
      }

      const motionScale = isReduced ? 0 : 1;
      const mx = isReduced || isCoarse ? 0 : px;
      const my = isReduced || isCoarse ? 0 : py;

      // ---- Corner Header (strictly hidden at p = 0, revealed crisply once scrolling starts) ----
      if (header) {
        const headerIn = smoothstep(invLerp(0.02, 0.05, p));
        // Fade header softly out right as the directory enters from below
        const track = trackRef.current;
        let headerOut = 1;
        if (!screenshotMode && track) {
          const vh = window.innerHeight || 900;
          const overScroll = Math.max(0, window.scrollY - (track.offsetHeight - vh));
          headerOut = 1 - smoothstep(invLerp(vh * 0.15, vh * 0.65, overScroll));
        }
        const headerOp = headerIn * headerOut;
        const headerShown = headerOp > 0.02;
        header.style.opacity = headerShown ? headerOp.toFixed(4) : "0";
        header.style.visibility = headerShown ? "visible" : "hidden";
        header.style.pointerEvents = headerOp > 0.5 ? "auto" : "none";
        if (headerOp > 0.5) header.removeAttribute("inert");
        else header.setAttribute("inert", "");
        // Switch header contrast tone cleanly right behind the closed acoustic doors (p = 0.61)
        const darkHeader = p >= 0.61;
        header.dataset.tone = darkHeader ? "dark" : "light";
      }

      // ---- Scene 1: Opening Cover (p: 0.00 -> T1_END 0.20) ----
      const s1Active = p <= T1_END;
      setLayerVisible(s1WrapRef.current, s1Active, "auto");
      if (s1Active) {
        const u1 = invLerp(0, T1_END, p);
        if (s1SceneRef.current) {
          const sc = lerp(1.0, 1.07, u1 * motionScale);
          const ty = lerp(0, -1.8, u1 * motionScale);
          s1SceneRef.current.style.transform = `translate3d(${(-mx * 6).toFixed(2)}px, calc(${ty.toFixed(2)}% + ${(-my * 4).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
        }
        // Z-Sandwiched Monumental Cover Title (sandwiched between s1-scene and s1-mid / s1-near)
        if (coverTitleWrapRef.current) {
          const titleFade = 1 - smoothstep(invLerp(0.085, 0.135, p));
          const titleDriftY = lerp(0, -11, u1 * motionScale);
          const titleScale = lerp(1.0, 1.045, u1 * motionScale);
          const shown = titleFade > 0.015;
          coverTitleWrapRef.current.style.opacity = shown ? titleFade.toFixed(4) : "0";
          coverTitleWrapRef.current.style.visibility = shown ? "visible" : "hidden";
          coverTitleWrapRef.current.style.transform = `translate3d(${(mx * 4).toFixed(2)}px, calc(${titleDriftY.toFixed(2)}% + ${(my * 3).toFixed(2)}px), 0) scale(${titleScale.toFixed(4)})`;
        }
        // s1-mid (coastal limestone right pavilion pillar + bottom terrace rail)
        if (s1MidRef.current) {
          const midVisible = p < T1_START + (T1_END - T1_START) * 0.72;
          setLayerVisible(s1MidRef.current, midVisible);
          if (midVisible) {
            const tx = lerp(0.5, 5.5, u1 * motionScale);
            const ty = lerp(0.5, 4.5, u1 * motionScale);
            const sc = lerp(1.01, 1.08, u1 * motionScale);
            s1MidRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 10).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 7).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
          }
        }
        // s1-near (coastal pine branches, top-left — overlaps upper-left of RANDOM STUFF!)
        if (s1NearRef.current) {
          const nearVisible = p < T1_START + (T1_END - T1_START) * 0.65;
          setLayerVisible(s1NearRef.current, nearVisible);
          if (nearVisible) {
            // Outward top-left tuck (-tx, -ty) keeps cut edges safely offscreen while kissing upper-left of RANDOM STUFF
            const tx = lerp(-7.5, -20, u1 * motionScale);
            const ty = lerp(-6.5, -18, u1 * motionScale);
            const sc = lerp(1.02, 1.16, u1 * motionScale);
            s1NearRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 18).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 12).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
            const blurPx = u1 > 0.45 && motionScale > 0 ? lerp(0, 3.2, invLerp(0.45, 0.9, u1)) : 0;
            s1NearRef.current.style.filter = blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : "none";
          }
        }
      } else {
        setLayerVisible(s1MidRef.current, false);
        setLayerVisible(s1NearRef.current, false);
      }

      // ---- Transition 1: Solid Vertical Plaster & Birch Studio Pier (Right -> Left, p: 0.14 -> 0.20) ----
      const t1Active = p >= T1_START && p <= T1_END;
      setLayerVisible(t1WipeRef.current, t1Active);
      let s2Clip = "none";
      if (t1Active) {
        const t = invLerp(T1_START, T1_END, p);
        const tx = lerp(72, -72, t);
        const centerPct = clamp(50 + tx, 0, 100);
        if (t1WipeRef.current) {
          t1WipeRef.current.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0)`;
        }
        s2Clip = `inset(0 0 0 ${centerPct.toFixed(3)}%)`;
      }

      // ---- Scene 2: Desktop Craft (strictly hidden for p < T1_START, active T1_START..T2_END) ----
      const s2Active = p >= T1_START && p <= T2_END;
      setLayerVisible(s2WrapRef.current, s2Active, "auto");
      if (s2WrapRef.current) {
        s2WrapRef.current.style.clipPath = t1Active ? s2Clip : "none";
      }
      if (s2Active) {
        const u2 = invLerp(T1_END, T2_START, p);
        if (s2SceneRef.current) {
          const sc = lerp(1.0, 1.07, u2 * motionScale);
          const tx = lerp(-1.4, 1.4, u2 * motionScale);
          s2SceneRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(-mx * 6).toFixed(2)}px), ${(-my * 4).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
        }
        if (s2MidRef.current) {
          const midOn = p >= T1_START + (T1_END - T1_START) * 0.3 && p <= T2_START + (T2_END - T2_START) * 0.7;
          setLayerVisible(s2MidRef.current, midOn);
          if (midOn) {
            const tx = lerp(-2.5, -10.5, u2 * motionScale);
            const ty = lerp(2.5, 9.5, u2 * motionScale);
            s2MidRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 11).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 7).toFixed(2)}px), 0) scale(1.03)`;
          }
        }
        if (s2NearRef.current) {
          const nearOn = p >= T1_START + (T1_END - T1_START) * 0.35 && p <= T2_START + (T2_END - T2_START) * 0.65;
          setLayerVisible(s2NearRef.current, nearOn);
          if (nearOn) {
            const tx = lerp(2.0, 10.5, u2 * motionScale);
            s2NearRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 17).toFixed(2)}px), ${(my * 9).toFixed(2)}px, 0) scale(1.04)`;
          }
        }
        const c2In = smoothstep(invLerp(0.195, 0.23, p));
        const c2Out = 1 - smoothstep(invLerp(0.33, 0.36, p));
        const c2Op = c2In * c2Out;
        setCopyVisibility(copy2Ref.current, c2Op, lerp(16, -12, u2) * motionScale);
      } else {
        setLayerVisible(s2MidRef.current, false);
        setLayerVisible(s2NearRef.current, false);
        setCopyVisibility(copy2Ref.current, 0);
      }

      // ---- Transition 2: Horizontal Pale-Birch Drafting Slab (Bottom -> Top, p: 0.36 -> 0.42) ----
      const t2Active = p >= T2_START && p <= T2_END;
      setLayerVisible(t2WipeRef.current, t2Active);
      let s3Clip = "none";
      if (t2Active) {
        const t = invLerp(T2_START, T2_END, p);
        const ty = lerp(72, -72, t);
        const centerY = clamp(50 + ty, 0, 100);
        if (t2WipeRef.current) {
          t2WipeRef.current.style.transform = `translate3d(0, ${ty.toFixed(3)}%, 0)`;
        }
        s3Clip = `inset(${centerY.toFixed(3)}% 0 0 0)`;
      }

      // ---- Scene 3: Web Tools & Verified Facts (strictly hidden for p < T2_START, swaps out at T3 mid 0.61) ----
      const s3Active = p >= T2_START && p < 0.61;
      setLayerVisible(s3WrapRef.current, s3Active, "auto");
      if (s3WrapRef.current) {
        s3WrapRef.current.style.clipPath = t2Active ? s3Clip : "none";
      }
      if (s3Active) {
        const u3 = invLerp(T2_END, T3_START, p);
        if (s3SceneRef.current) {
          const sc = lerp(1.0, 1.07, u3 * motionScale);
          const tx = lerp(1.4, -1.4, u3 * motionScale);
          s3SceneRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(-mx * 6).toFixed(2)}px), ${(-my * 4).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
        }
        if (s3MidRef.current) {
          const midOn = p >= T2_START + (T2_END - T2_START) * 0.35;
          setLayerVisible(s3MidRef.current, midOn);
          if (midOn) {
            // Outward right/bottom tuck keeps swatch stool cleanly below right-hand copy pocket
            const tx = lerp(2.0, 8.5, u3 * motionScale);
            const ty = lerp(6.0, 13.5, u3 * motionScale);
            s3MidRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 11).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 7).toFixed(2)}px), 0) scale(1.02)`;
          }
        }
        if (s3NearRef.current) {
          const nearOn = p >= T2_START + (T2_END - T2_START) * 0.4;
          setLayerVisible(s3NearRef.current, nearOn);
          if (nearOn) {
            // Outward top-left tuck frames the birch eucalyptus shelf cleanly without colliding with the corner brand mark
            const tx = lerp(-2.5, -10.5, u3 * motionScale);
            const ty = lerp(2.5, -5.5, u3 * motionScale);
            s3NearRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 17).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 11).toFixed(2)}px), 0) scale(1.03)`;
          }
        }
        const c3In = smoothstep(invLerp(0.415, 0.45, p));
        const c3Out = 1 - smoothstep(invLerp(0.55, 0.58, p));
        const c3Op = c3In * c3Out;
        setCopyVisibility(copy3Ref.current, c3Op, lerp(16, -12, u3) * motionScale);
      } else {
        setLayerVisible(s3MidRef.current, false);
        setLayerVisible(s3NearRef.current, false);
        setCopyVisibility(copy3Ref.current, 0);
      }

      // ---- Transition 3: Symmetrical Parting Dark-Navy Ribbed Acoustic Doors (p: 0.58 -> 0.64) ----
      const t3Active = p >= T3_START && p <= T3_END;
      setLayerVisible(t3LeftRef.current, t3Active);
      setLayerVisible(t3RightRef.current, t3Active);
      if (t3Active) {
        const t = invLerp(T3_START, T3_END, p);
        let doorOffset = 58;
        if (t < 0.44) {
          doorOffset = lerp(58, 0, smoothstep(t / 0.44));
        } else if (t <= 0.56) {
          doorOffset = 0; // Sealed shut across seam during Scene 3 -> Scene 4 swap at p = 0.61
        } else {
          doorOffset = lerp(0, 58, smoothstep((t - 0.56) / 0.44));
        }
        if (t3LeftRef.current) {
          t3LeftRef.current.style.transform = `translate3d(${(-doorOffset).toFixed(3)}%, 0, 0)`;
        }
        if (t3RightRef.current) {
          t3RightRef.current.style.transform = `translate3d(${doorOffset.toFixed(3)}%, 0, 0)`;
        }
      }

      // ---- Scene 4: Scripts, Local AI & Curated Stacks (swaps in cleanly behind closed doors at p >= 0.61) ----
      const s4Active = p >= 0.61 && p <= T4_END;
      setLayerVisible(s4WrapRef.current, s4Active, "auto");
      if (s4Active) {
        const u4 = invLerp(T3_END, T4_START, p);
        if (s4SceneRef.current) {
          const sc = lerp(1.0, 1.07, u4 * motionScale);
          const ty = lerp(0, -1.6, u4 * motionScale);
          s4SceneRef.current.style.transform = `translate3d(${(-mx * 6).toFixed(2)}px, calc(${ty.toFixed(2)}% + ${(-my * 4).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
        }
        if (s4MidRef.current) {
          const midOn = p <= T4_START + (T4_END - T4_START) * 0.7;
          setLayerVisible(s4MidRef.current, midOn);
          if (midOn) {
            // Outward bottom-left tuck keeps rotary macro pad gracefully below y=63% so left copy pocket stays wide open
            const tx = lerp(-4.5, -11.5, u4 * motionScale);
            const ty = lerp(17.5, 23.5, u4 * motionScale);
            s4MidRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 11).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 7).toFixed(2)}px), 0) scale(1.02)`;
          }
        }
        if (s4NearRef.current) {
          const nearOn = p <= T4_START + (T4_END - T4_START) * 0.65;
          setLayerVisible(s4NearRef.current, nearOn);
          if (nearOn) {
            const tx = lerp(1.5, 10.5, u4 * motionScale);
            s4NearRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 17).toFixed(2)}px), ${(my * 9).toFixed(2)}px, 0) scale(1.04)`;
          }
        }
        const c4In = smoothstep(invLerp(0.635, 0.67, p));
        const c4Out = 1 - smoothstep(invLerp(0.77, 0.80, p));
        const c4Op = c4In * c4Out;
        setCopyVisibility(copy4Ref.current, c4Op, lerp(16, -12, u4) * motionScale);
      } else {
        setLayerVisible(s4MidRef.current, false);
        setLayerVisible(s4NearRef.current, false);
        setCopyVisibility(copy4Ref.current, 0);
      }

      // ---- Transition 4: Solid Vertical Smoked-Walnut & Brass Divider (Left -> Right, p: 0.80 -> 0.86) ----
      const t4Active = p >= T4_START && p <= T4_END;
      setLayerVisible(t4WipeRef.current, t4Active);
      let s5Clip = "none";
      if (t4Active) {
        const t = invLerp(T4_START, T4_END, p);
        const tx = lerp(-72, 72, t);
        const centerPct = clamp(50 + tx, 0, 100);
        if (t4WipeRef.current) {
          t4WipeRef.current.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0)`;
        }
        s5Clip = `inset(0 ${(100 - centerPct).toFixed(3)}% 0 0)`;
      }

      // ---- Scene 5: Finale — Coastal Twilight Terrace Overlook (strictly hidden for p < T4_START) ----
      const s5Active = p >= T4_START;
      setLayerVisible(s5WrapRef.current, s5Active, "auto");
      if (s5WrapRef.current) {
        s5WrapRef.current.style.clipPath = t4Active ? s5Clip : "none";
      }
      if (s5Active) {
        const u5 = invLerp(T4_END, 1.0, p);
        if (s5SceneRef.current) {
          const sc = lerp(1.0, 1.06, u5 * motionScale);
          const ty = lerp(0, -1.5, u5 * motionScale);
          s5SceneRef.current.style.transform = `translate3d(${(-mx * 6).toFixed(2)}px, calc(${ty.toFixed(2)}% + ${(-my * 4).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
        }
        if (s5MidRef.current) {
          const midOn = p >= T4_START + (T4_END - T4_START) * 0.35;
          setLayerVisible(s5MidRef.current, midOn);
          if (midOn) {
            // Outward right/bottom tuck places glowing lantern gracefully along the lower-right horizon
            const tx = lerp(3.0, 7.5, u5 * motionScale);
            const ty = lerp(11.0, 15.5, u5 * motionScale);
            s5MidRef.current.style.transform = `translate3d(calc(${tx.toFixed(2)}% + ${(mx * 10).toFixed(2)}px), calc(${ty.toFixed(2)}% + ${(my * 6).toFixed(2)}px), 0) scale(1.02)`;
          }
        }
        if (s5NearRef.current) {
          const nearOn = p >= T4_START + (T4_END - T4_START) * 0.4;
          setLayerVisible(s5NearRef.current, nearOn);
          if (nearOn) {
            // Outward top/outer-flank framing leaves center 56% twilight sky completely unobstructed
            const ty = lerp(-6.5, -13.0, u5 * motionScale);
            const sc = lerp(1.04, 1.12, u5 * motionScale);
            s5NearRef.current.style.transform = `translate3d(${(mx * 17).toFixed(2)}px, calc(${ty.toFixed(2)}% + ${(my * 11).toFixed(2)}px), 0) scale(${sc.toFixed(4)})`;
          }
        }
        const c5In = smoothstep(invLerp(0.855, 0.895, p));
        setCopyVisibility(copy5Ref.current, c5In, lerp(14, 0, u5) * motionScale);
      } else {
        setLayerVisible(s5MidRef.current, false);
        setLayerVisible(s5NearRef.current, false);
        setCopyVisibility(copy5Ref.current, 0);
      }
    };

    const tick = () => {
      rafId = null;
      const { p, coveredByCatalog } = getScrollProgress();
      targetP = p;

      if (screenshotMode || isReduced) {
        currentP = targetP;
        pointerX = 0;
        pointerY = 0;
      } else {
        currentP += (targetP - currentP) * 0.18;
        if (Math.abs(targetP - currentP) < 0.00015) currentP = targetP;
        pointerX += (targetPointerX - pointerX) * 0.1;
        pointerY += (targetPointerY - pointerY) * 0.1;
        if (Math.abs(targetPointerX - pointerX) < 0.001) pointerX = targetPointerX;
        if (Math.abs(targetPointerY - pointerY) < 0.001) pointerY = targetPointerY;
      }

      applyStage(currentP, pointerX, pointerY, coveredByCatalog);

      const needsMore =
        !screenshotMode &&
        !isReduced &&
        (Math.abs(targetP - currentP) >= 0.00015 ||
          Math.abs(targetPointerX - pointerX) >= 0.001 ||
          Math.abs(targetPointerY - pointerY) >= 0.001);
      if (needsMore) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => scheduleTick();
    const onResize = () => scheduleTick();
    const onPointerMove = (e: PointerEvent) => {
      if (isReduced || isCoarse || screenshotMode) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetPointerX = clamp((e.clientX / vw - 0.5) * 2, -1, 1);
      targetPointerY = clamp((e.clientY / vh - 0.5) * 2, -1, 1);
      scheduleTick();
    };
    const onPointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
      scheduleTick();
    };
    const onMediaChange = () => {
      isReduced = forcedReduced || mediaReduced.matches;
      isCoarse = mediaCoarse.matches;
      scheduleTick();
    };

    // Apply immediately on mount for frame-0 determinism
    const initial = getScrollProgress();
    currentP = initial.p;
    applyStage(currentP, 0, 0, initial.coveredByCatalog);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    mediaReduced.addEventListener("change", onMediaChange);
    mediaCoarse.addEventListener("change", onMediaChange);

    // Deterministic ?screenshot=1 readiness handshake for Playwright QA
    let qaCancelled = false;
    if (screenshotMode) {
      const waitImage = (img: HTMLImageElement) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => {
            img.removeEventListener("load", done);
            img.removeEventListener("error", done);
            resolve();
          };
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          setTimeout(done, 8000);
        });

      const waitReady = async () => {
        const imgs = Array.from(stageRef.current?.querySelectorAll("img") ?? []).filter((img) => {
          const cs = getComputedStyle(img);
          return cs.visibility !== "hidden" && cs.display !== "none";
        });
        await Promise.all(imgs.map(waitImage));
        if (document.fonts) {
          await document.fonts.ready.catch(() => {});
        }
        await new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        );
        if (!qaCancelled) {
          document.body.id = "screenshot-ready";
        }
      };
      void waitReady();
    } else {
      // Asynchronously warm-decode offscreen 4K layers after Beat 0 boots
      const warmTimer = setTimeout(() => {
        for (const src of OFFSCREEN_WARM_SRCS) {
          const img = new Image();
          img.src = src;
          if (typeof img.decode === "function") {
            img.decode().catch(() => {});
          }
        }
      }, 650);
      return () => {
        qaCancelled = true;
        clearTimeout(warmTimer);
        if (rafId !== null) cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerleave", onPointerLeave);
        mediaReduced.removeEventListener("change", onMediaChange);
        mediaCoarse.removeEventListener("change", onMediaChange);
      };
    }

    return () => {
      qaCancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      mediaReduced.removeEventListener("change", onMediaChange);
      mediaCoarse.removeEventListener("change", onMediaChange);
    };
  }, []);

  return (
    <section aria-label="Random Stuff visual story" className="relative w-full">
      {/* Tall scroll-height spacer driving the fixed 2.5D parallax stage */}
      <div
        id="parallax-track"
        ref={trackRef}
        aria-hidden="true"
        className="w-full h-[560vh] min-h-[4200px] max-h-[6200px] pointer-events-none"
      />

      {/* Fixed full-viewport 2.5D multi-plane stage */}
      <div
        ref={stageRef}
        className="fixed inset-0 z-10 overflow-hidden bg-[#0F2238] studio-art select-none"
      >
        {/* Shared 16:9 cover-sized overscan layer stack */}
        <div className="parallax-overscan-frame">
          {/* ==================== SCENE 1: OPENING COVER ==================== */}
          <div ref={s1WrapRef} className="parallax-scene-group z-[1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s1SceneRef}
              src="/parallax/s1-scene.webp"
              alt="Sunlit coastal studio terrace overlooking a calm morning bay"
              className="parallax-layer z-[1]"
              fetchPriority="high"
            />

            {/* Monumental Z-Sandwiched Cover Title (between z-scene behind and z-mid / z-near in front) */}
            <div
              ref={coverTitleWrapRef}
              className="parallax-cover-title-wrap z-[2]"
            >
              <h1
                className="cover-title font-phudu font-extrabold uppercase text-[#14334D] text-center"
                data-qa-label="cover-title: RANDOM STUFF"
              >
                RANDOM STUFF
              </h1>
              <p
                className="parallax-cover-subtitle font-sans font-semibold text-[#14334D] text-center mt-1 sm:mt-2"
                data-qa-label="cover-subtitle"
              >
                {totalItemsCount} handpicked apps, websites, and scripts for people who build.
              </p>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s1MidRef}
              src="/parallax/s1-mid.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[3]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s1NearRef}
              src="/parallax/s1-near.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[4]"
            />
          </div>

          {/* ==================== SCENE 2: DESKTOP SOFTWARE ==================== */}
          <div
            ref={s2WrapRef}
            className="parallax-scene-group z-[2]"
            style={{ visibility: "hidden" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s2SceneRef}
              src="/parallax/s2-scene.webp"
              alt="Minimalist sunlit builder workstation with silver display and birch desk"
              className="parallax-layer z-[1]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s2MidRef}
              src="/parallax/s2-mid.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[2]"
              style={{ visibility: "hidden" }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s2NearRef}
              src="/parallax/s2-near.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[3]"
              style={{ visibility: "hidden" }}
            />
          </div>

          {/* ==================== SCENE 3: WEB TOOLS & VERIFIED FACTS ==================== */}
          <div
            ref={s3WrapRef}
            className="parallax-scene-group z-[3]"
            style={{ visibility: "hidden" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s3SceneRef}
              src="/parallax/s3-scene.webp"
              alt="Scandinavian design studio drafting table with color swatches and glass prism"
              className="parallax-layer z-[1]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s3MidRef}
              src="/parallax/s3-mid.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[2]"
              style={{ visibility: "hidden" }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s3NearRef}
              src="/parallax/s3-near.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[3]"
              style={{ visibility: "hidden" }}
            />
          </div>

          {/* ==================== SCENE 4: SCRIPTS, LOCAL AI & CURATED STACKS ==================== */}
          <div
            ref={s4WrapRef}
            className="parallax-scene-group z-[4]"
            style={{ visibility: "hidden" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s4SceneRef}
              src="/parallax/s4-scene.webp"
              alt="Nocturnal hardware and terminal workbench with dark acoustic wall and brass task lamp"
              className="parallax-layer z-[1]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s4MidRef}
              src="/parallax/s4-mid.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[2]"
              style={{ visibility: "hidden" }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s4NearRef}
              src="/parallax/s4-near.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[3]"
              style={{ visibility: "hidden" }}
            />
          </div>

          {/* ==================== SCENE 5: FINALE — TWILIGHT HARBOR OVERLOOK ==================== */}
          <div
            ref={s5WrapRef}
            className="parallax-scene-group z-[5]"
            style={{ visibility: "hidden" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s5SceneRef}
              src="/parallax/s5-scene.webp"
              alt="Expansive blue-hour coastal studio terrace overlooking a dark tranquil harbor"
              className="parallax-layer z-[1]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s5MidRef}
              src="/parallax/s5-mid.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[2]"
              style={{ visibility: "hidden" }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={s5NearRef}
              src="/parallax/s5-near.webp"
              alt=""
              aria-hidden="true"
              className="parallax-layer z-[3]"
              style={{ visibility: "hidden" }}
            />
          </div>

          {/* ==================== PHYSICAL ONE-WAY TRANSITION WIPES ==================== */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={t1WipeRef}
            src="/parallax/t1-wipe-column.webp"
            alt=""
            aria-hidden="true"
            className="parallax-layer z-[10]"
            style={{ visibility: "hidden" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={t2WipeRef}
            src="/parallax/t2-wipe-counter.webp"
            alt=""
            aria-hidden="true"
            className="parallax-layer z-[11]"
            style={{ visibility: "hidden" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={t3LeftRef}
            src="/parallax/t3-door-left.webp"
            alt=""
            aria-hidden="true"
            className="parallax-layer z-[12]"
            style={{ visibility: "hidden" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={t3RightRef}
            src="/parallax/t3-door-right.webp"
            alt=""
            aria-hidden="true"
            className="parallax-layer z-[12]"
            style={{ visibility: "hidden" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={t4WipeRef}
            src="/parallax/t4-wipe-divider.webp"
            alt=""
            aria-hidden="true"
            className="parallax-layer z-[13]"
            style={{ visibility: "hidden" }}
          />
        </div>

        {/* ==================== VIEWPORT-SAFE CHAPTER COPY OVERLAYS ==================== */}

        {/* Scene 2 Copy: Upper-left calm sunlit plaster wall */}
        <div
          ref={copy2Ref}
          className="parallax-copy parallax-copy-left"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <h2 className="parallax-heading text-[#14334D]">
            Desktop apps built to stay out of your way
          </h2>
          <p className="parallax-body text-[#1A3954]">
            Browse {softwaresCount} handpicked macOS, Windows, and Linux tools, from instant
            launchers like Raycast to modern terminals like Tabby. Every pick earns its spot on
            real utility, never paid placement.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => onJumpToDirectory("Softwares")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#14334D] text-[#F4F7FA] hover:bg-[#1E4769] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Browse {softwaresCount} Desktop Apps</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scene 3 Copy: Upper-right calm sunlit cool-stone gallery wall */}
        <div
          ref={copy3Ref}
          className="parallax-copy parallax-copy-right"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <h2 className="parallax-heading text-[#14334D]">
            Web tools and verified facts side by side
          </h2>
          <p className="parallax-body text-[#1A3954]">
            Explore {websitesCount} browser utilities for interface design, icons, and quick
            workflows. Open side-by-side comparisons where pricing, licenses, and offline notes
            cite official sources.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => onJumpToDirectory("Websites")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#14334D] text-[#F4F7FA] hover:bg-[#1E4769] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Explore {websitesCount} Web Tools</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F4F7FA] text-[#14334D] border border-[#14334D]/25 hover:bg-[#E7EEF4] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>Compare Tools</span>
            </button>
          </div>
        </div>

        {/* Scene 4 Copy: Upper-left deep nocturnal navy acoustic wall */}
        <div
          ref={copy4Ref}
          className="parallax-copy parallax-copy-left"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <h2 className="parallax-heading text-[#F2F6FA]">
            Scripts, local AI, and ready-made stacks
          </h2>
          <p className="parallax-body text-[#D8E5F2]">
            Pair {scriptsCount} focused CLI scripts with four curated stacks for calmer Mac setups,
            web interfaces, terminal kits, and private local AI models.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => onJumpToDirectory("stacks")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#9DF71F] text-[#14334D] hover:bg-[#B2FF47] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <span>View Curated Stacks</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onJumpToDirectory("Scripts")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#152940] text-[#F2F6FA] border border-[#4D7296] hover:bg-[#1E3958] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Browse {scriptsCount} Scripts</span>
            </button>
          </div>
        </div>

        {/* Scene 5 Finale Copy: Centered calm twilight sky */}
        <div
          ref={copy5Ref}
          className="parallax-copy parallax-copy-center"
          style={{ opacity: 0, visibility: "hidden" }}
        >
          <h2 className="parallax-heading text-[#F2F6FA] text-center text-balance">
            Your private toolkit, ready when you are
          </h2>
          <p className="parallax-body text-[#DDE8F3] text-center mx-auto">
            Save favorites right in your browser with plain-text, Markdown, HTML, and JSON backups.
            Roll Surprise Roulette, press Command-K anywhere, or step straight into all{" "}
            {totalItemsCount} tools below.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-5 sm:mt-6">
            <button
              type="button"
              onClick={() => onJumpToDirectory()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#9DF71F] text-[#14334D] hover:bg-[#B2FF47] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <span>Enter the Directory</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenRoulette}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#152940] text-[#F2F6FA] border border-[#4D7296] hover:bg-[#1E3958] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Surprise Roulette</span>
            </button>
            <Link
              href="/submit"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#152940] text-[#F2F6FA] border border-[#4D7296] hover:bg-[#1E3958] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Submit a Tool</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Minimal, bar-free transparent corner header: hidden at p = 0, revealed once scrolling starts */}
      <header
        ref={cornerHeaderRef}
        data-tone="light"
        className="parallax-corner-header fixed top-0 inset-x-0 z-[25] flex items-center justify-between px-4 sm:px-8 md:px-10 pt-4 sm:pt-6 md:pt-7 pointer-events-none select-none"
        style={{ opacity: 0, visibility: "hidden" }}
      >
        <button
          type="button"
          onClick={() => scrollToY(0)}
          aria-label="Random Stuff - Return to top"
          className="parallax-brand-btn inline-flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-2 rounded-lg whitespace-nowrap shrink-0 transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BE5]"
        >
          <OtterLogo size={24} />
          <span className="font-phudu font-extrabold text-sm sm:text-base tracking-tight leading-none">
            RANDOM STUFF
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onJumpToDirectory()}
            className="parallax-cta-primary inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BE5]"
          >
            <span>Directory</span>
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <Link
            href="/submit"
            className="parallax-cta-secondary hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007BE5]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Submit Tool</span>
          </Link>
        </div>
      </header>
    </section>
  );
}
