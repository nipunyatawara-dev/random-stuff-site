"use client";

import React, { useState } from "react";
import Link from "next/link";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ExternalLink,
  Github,
  Globe,
  Heart,
  Monitor,
  Terminal,
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { InlineBadge, MagneticButton } from "@/components/studio";
import { playSuccessSound, playTabSound } from "@/lib/sound-fx";

const TOOL_NAME_MAX_LENGTH = 80;
const LINK_MAX_LENGTH = 500;
const DESCRIPTION_MAX_LENGTH = 500;

type CategoryValue = "Websites" | "Softwares" | "Scripts";

const CATEGORIES: {
  value: CategoryValue;
  label: string;
  namePlaceholder: string;
  linkPlaceholder: string;
  descPlaceholder: string;
  Icon: typeof Globe;
}[] = [
  {
    value: "Websites",
    label: "Website",
    namePlaceholder: "Excalidraw",
    linkPlaceholder: "https://excalidraw.com",
    descPlaceholder: "Hand-drawn whiteboard in the browser.",
    Icon: Globe,
  },
  {
    value: "Softwares",
    label: "Software",
    namePlaceholder: "Raycast",
    linkPlaceholder: "https://raycast.com",
    descPlaceholder: "Fast macOS launcher that replaces Spotlight.",
    Icon: Monitor,
  },
  {
    value: "Scripts",
    label: "Script",
    namePlaceholder: "ffmpeg-script",
    linkPlaceholder: "https://github.com/user/repo",
    descPlaceholder: "Batch compress videos to MP4 from the terminal.",
    Icon: Terminal,
  },
];

function normalizeDraftUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function parsePreviewLink(raw: string): { host: string; isGithub: boolean } | null {
  const candidate = normalizeDraftUrl(raw);
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    const host = parsed.hostname.replace(/^www\./, "");
    const isGithub = host === "github.com";
    const path = isGithub
      ? parsed.pathname.split("/").filter(Boolean).slice(0, 2).join("/")
      : "";
    return {
      host: path ? `${host}/${path}` : host,
      isGithub,
    };
  } catch {
    return null;
  }
}

export default function SubmitPage() {
  const prefersReducedMotion = useReducedMotion();

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [receipt, setReceipt] = useState("");

  const [toolName, setToolName] = useState("");
  const [link, setLink] = useState("");
  const [category, setCategory] = useState<CategoryValue>("Websites");
  const [description, setDescription] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const activeCategoryIndex = Math.max(
    0,
    CATEGORIES.findIndex((item) => item.value === category),
  );
  const activeCategory = CATEGORIES[activeCategoryIndex] ?? CATEGORIES[0];
  const ActiveCategoryIcon = activeCategory.Icon;

  const trimmedName = toolName.trim();
  const trimmedDescription = description.trim();
  const previewLink = parsePreviewLink(link);
  const isFormPopulated = Boolean(trimmedName && previewLink && trimmedDescription);

  const handleCategoryChange = (next: CategoryValue) => {
    if (next === category) return;
    setCategory(next);
    playTabSound();
  };

  const handleLinkBlur = () => {
    const normalized = normalizeDraftUrl(link);
    if (normalized !== link) {
      setLink(normalized);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage("");
    setReceipt("");

    const normalizedLink = normalizeDraftUrl(link);
    if (normalizedLink !== link) {
      setLink(normalizedLink);
    }

    const body = {
      toolName: toolName.trim(),
      link: normalizedLink,
      category,
      description: description.trim(),
      honeypot: honeypot.trim(),
    };

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setErrorMessage(data.error || "Something went wrong.");
        return;
      }

      if (typeof data.receipt === "string") {
        setReceipt(data.receipt);
      }
      playSuccessSound();
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Network error. Please try again.");
    }
  };

  const resetForm = () => {
    setStatus("idle");
    setErrorMessage("");
    setReceipt("");
    setToolName("");
    setLink("");
    setCategory("Websites");
    setDescription("");
  };

  return (
    <div className="min-h-screen bg-canvas text-studio-navy font-sans antialiased flex flex-col selection:bg-[#9DF71F] selection:text-studio-ink">
      <SiteHeader />

      <main
        id="main-content"
        className="flex-1 w-full max-w-[1060px] mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16 flex items-center"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Heading + Form / Confirmation */}
          <div className="lg:col-span-7">
            <h1 className="font-sans text-3xl sm:text-[40px] font-semibold text-studio-slate leading-[1.15] tracking-[-0.035em]">
              Suggest a <InlineBadge type="otter" /> tool
            </h1>
            <p className="mt-2.5 text-[15px] text-studio-muted leading-relaxed">
              Websites, desktop apps, or scripts. Reviewed by hand.
            </p>

            <div className="mt-6 bg-surface rounded-[28px] p-5 sm:p-7 shadow-studio-card border border-studio-neutral-200/80">
              <AnimatePresence mode="wait" initial={false}>
                {status === "success" ? (
                  <m.div
                    key="success"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="py-4 sm:py-6"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-studio-emerald-100 text-studio-emerald-600 flex items-center justify-center mb-4">
                      <Check className="w-6 h-6" strokeWidth={2.5} />
                    </div>
                    <h2 className="font-sans text-2xl font-semibold text-studio-slate tracking-[-0.03em]">
                      Sent for review
                    </h2>
                    <p className="mt-2 text-sm text-studio-muted leading-relaxed max-w-md">
                      ShockaGG checks every link by hand before adding it to the directory.
                    </p>
                    {receipt && (
                      <p className="mt-3 text-[13px] font-mono tabular-nums text-studio-muted">
                        Ref #{receipt}
                      </p>
                    )}

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <MagneticButton variant="accent-lime" size="md" onClick={resetForm}>
                        Submit another
                      </MagneticButton>
                      <Link
                        href="/"
                        className="inline-flex items-center min-h-[44px] px-2 text-sm font-medium text-studio-muted hover:text-studio-navy transition-colors"
                      >
                        Back to directory
                      </Link>
                    </div>
                  </m.div>
                ) : (
                  <m.form
                    key="form"
                    onSubmit={handleSubmit}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5"
                  >
                    {/* Invisible Honeypot to Catch Spam Bots */}
                    <input
                      type="text"
                      name="company_website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      style={{ display: "none" }}
                      aria-hidden="true"
                    />

                    {status === "error" && (
                      <div
                        role="alert"
                        className="p-3.5 rounded-2xl bg-studio-red-50 border border-studio-red-200 text-studio-red-700 text-[13px] font-medium flex items-center gap-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    {/* Category Segmented Control */}
                    <fieldset>
                      <legend className="text-sm font-medium text-studio-navy mb-2">
                        Category
                      </legend>
                      <div className="relative p-1 rounded-2xl bg-canvas border border-border-subtle">
                        <div className="relative grid grid-cols-3">
                          <span
                            aria-hidden="true"
                            style={{ transform: `translateX(${activeCategoryIndex * 100}%)` }}
                            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-xl bg-surface shadow-studio-button border border-border-subtle transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                          />
                          {CATEGORIES.map((item) => {
                            const Icon = item.Icon;
                            const isSelected = category === item.value;
                            return (
                              <label
                                key={item.value}
                                className={`relative z-10 flex items-center justify-center gap-1.5 min-h-[44px] px-1.5 sm:px-3 rounded-xl text-[13px] sm:text-sm font-medium cursor-pointer select-none transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-studio-blue/40 ${
                                  isSelected
                                    ? "text-studio-navy"
                                    : "text-studio-muted hover:text-studio-navy"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="category"
                                  value={item.value}
                                  checked={isSelected}
                                  onChange={() => handleCategoryChange(item.value)}
                                  className="sr-only"
                                />
                                <Icon className="hidden min-[360px]:block w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                                <span>{item.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </fieldset>

                    {/* Name & Link Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="tool-name"
                          className="block text-sm font-medium text-studio-navy mb-1.5"
                        >
                          Name
                        </label>
                        <input
                          id="tool-name"
                          type="text"
                          required
                          maxLength={TOOL_NAME_MAX_LENGTH}
                          placeholder={activeCategory.namePlaceholder}
                          value={toolName}
                          onChange={(e) => setToolName(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-canvas border border-border-subtle text-base sm:text-sm text-studio-navy placeholder:text-studio-muted/55 focus:outline-hidden focus:bg-surface focus:border-studio-blue focus:ring-2 focus:ring-studio-blue/20 transition-[background-color,border-color,box-shadow] duration-150"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tool-link"
                          className="block text-sm font-medium text-studio-navy mb-1.5"
                        >
                          Link
                        </label>
                        <input
                          id="tool-link"
                          type="url"
                          required
                          maxLength={LINK_MAX_LENGTH}
                          placeholder={activeCategory.linkPlaceholder}
                          value={link}
                          onChange={(e) => setLink(e.target.value)}
                          onBlur={handleLinkBlur}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-canvas border border-border-subtle text-base sm:text-sm text-studio-navy placeholder:text-studio-muted/55 focus:outline-hidden focus:bg-surface focus:border-studio-blue focus:ring-2 focus:ring-studio-blue/20 transition-[background-color,border-color,box-shadow] duration-150"
                        />
                      </div>
                    </div>

                    {/* Short Description */}
                    <div>
                      <div className="flex items-baseline justify-between mb-1.5">
                        <label
                          htmlFor="tool-description"
                          className="block text-sm font-medium text-studio-navy"
                        >
                          What does it do?
                        </label>
                        <span
                          className={`text-[13px] tabular-nums transition-colors duration-150 ${
                            description.length > DESCRIPTION_MAX_LENGTH - 40
                              ? "text-studio-red-700 font-medium"
                              : "text-studio-muted"
                          }`}
                        >
                          {description.length}/{DESCRIPTION_MAX_LENGTH}
                        </span>
                      </div>
                      <textarea
                        id="tool-description"
                        required
                        rows={3}
                        maxLength={DESCRIPTION_MAX_LENGTH}
                        placeholder={activeCategory.descPlaceholder}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-border-subtle text-base sm:text-sm text-studio-navy placeholder:text-studio-muted/55 focus:outline-hidden focus:bg-surface focus:border-studio-blue focus:ring-2 focus:ring-studio-blue/20 transition-[background-color,border-color,box-shadow] duration-150 resize-none leading-relaxed"
                      />
                    </div>

                    {/* Submit Row */}
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                      <MagneticButton
                        variant="accent-lime"
                        size="md"
                        type="submit"
                        disabled={status === "submitting"}
                        icon={<ArrowUpRight className="w-4 h-4 text-studio-ink" />}
                        className="w-full sm:w-auto"
                      >
                        {status === "submitting" ? "Sending..." : "Send suggestion"}
                      </MagneticButton>

                      <Link
                        href="/about"
                        className="text-[13px] text-studio-muted hover:text-studio-navy transition-colors underline underline-offset-4 decoration-border-subtle hover:decoration-studio-navy py-2"
                      >
                        How picks are reviewed
                      </Link>
                    </div>
                  </m.form>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Native Directory Card Live Preview */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[360px]">
              <div
                aria-label="Directory card preview"
                className={`bg-tile rounded-[24px] p-6 shadow-studio-tile border transition-[border-color,transform] duration-200 flex flex-col justify-between min-h-[258px] select-none ${
                  status === "success"
                    ? "border-studio-emerald-600/50"
                    : isFormPopulated
                      ? "border-studio-blue/45"
                      : "border-tile-border"
                }`}
              >
                <div>
                  {/* Card Top Row: Avatar + Category */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="relative w-11 h-11 rounded-2xl bg-canvas border border-studio-neutral-200/80 flex items-center justify-center shrink-0">
                      {trimmedName ? (
                        <span className="font-phudu font-bold text-lg text-studio-blue">
                          {trimmedName.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <ActiveCategoryIcon className="w-5 h-5 text-studio-muted" />
                      )}

                      {status === "success" && (
                        <span
                          aria-hidden="true"
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#9DF71F] text-studio-ink flex items-center justify-center border-2 border-surface"
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                    </div>

                    <span className="text-[13px] font-medium text-studio-muted pt-1">
                      {activeCategory.value}
                    </span>
                  </div>

                  {/* Card Title + Domain */}
                  <div className="mb-3">
                    {trimmedName ? (
                      <div className="font-phudu text-xl font-bold text-studio-navy tracking-tight inline-flex items-center gap-1.5 max-w-full">
                        <span className="truncate">{trimmedName}</span>
                        <ArrowUpRight className="w-4 h-4 text-studio-muted shrink-0" />
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="h-6 w-36 rounded-lg bg-studio-neutral-100"
                      />
                    )}

                    <div className="mt-1 min-h-[20px]">
                      {previewLink ? (
                        <span className="text-[13px] font-mono text-studio-muted block truncate">
                          {previewLink.host}
                        </span>
                      ) : (
                        <div
                          aria-hidden="true"
                          className="h-3.5 w-24 rounded-md bg-studio-neutral-100/80 mt-1"
                        />
                      )}
                    </div>
                  </div>

                  {/* Card Description */}
                  <div className="min-h-[66px]">
                    {trimmedDescription ? (
                      <p className="text-sm text-studio-muted leading-relaxed line-clamp-3 break-words">
                        {trimmedDescription}
                      </p>
                    ) : (
                      <div aria-hidden="true" className="space-y-2.5 pt-1">
                        <div className="h-3.5 w-full rounded-md bg-studio-neutral-100/80" />
                        <div className="h-3.5 w-3/4 rounded-md bg-studio-neutral-100/80" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Row (matches DirectoryCard) */}
                <div className="mt-5 pt-3.5 border-t border-studio-neutral-100 flex items-center justify-between gap-2">
                  <div>
                    {previewLink?.isGithub && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-canvas text-studio-navy text-[13px] font-medium">
                        <Github className="w-3.5 h-3.5" />
                        <span>Source</span>
                      </span>
                    )}
                  </div>

                  <div aria-hidden="true" className="flex items-center gap-1.5">
                    <span className="w-9 h-9 rounded-full bg-canvas flex items-center justify-center text-studio-muted/60">
                      <Heart className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-full bg-canvas flex items-center justify-center text-studio-muted/60">
                      <ExternalLink className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-center text-[13px] text-studio-muted">
                Directory card preview
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
