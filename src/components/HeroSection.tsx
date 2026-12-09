"use client";

import React from 'react';
import {
  MagneticButton,
  InlineBadge,
} from './studio';
import { Sparkles, Plus } from 'lucide-react';

export interface HeroSectionProps {
  totalItemsCount?: number;
  headingAs?: "h1" | "h2";
  onExploreClick?: () => void;
  onRouletteClick?: () => void;
  onSubmitClick?: () => void;
}

export default function HeroSection({
  headingAs = "h1",
  onRouletteClick,
  onSubmitClick,
}: HeroSectionProps) {
  const HeadingTag = headingAs;
  return (
    <section className="relative w-full pt-3 pb-8 sm:pt-4 sm:pb-10 md:pb-12 flex flex-col items-center select-none">
      {/* Main Display Headline */}
      <div className="max-w-[860px] mx-auto text-center px-2 sm:px-4">
        <HeadingTag className="font-sans text-2xl sm:text-4xl md:text-5xl lg:text-[58px] font-semibold text-studio-slate leading-[1.2] sm:leading-[1.16] tracking-[-0.035em]">
          The <InlineBadge type="otter" /> directory{' '}
          <span className="text-studio-light-muted font-normal">for builders</span>{' '}
          <br className="hidden md:inline" />
          <span className="text-studio-light-muted font-normal">who simply</span> can&apos;t afford to waste time
        </HeadingTag>

        <p className="text-sm sm:text-base md:text-lg text-studio-muted font-medium max-w-xl mx-auto mt-3 sm:mt-4 leading-relaxed">
          Every essential bookmark, desktop software, and script you need.{' '}
          <span className="font-caveat text-xl sm:text-2xl md:text-3xl font-bold text-studio-blue underline decoration-wavy decoration-[#82CCFF]">
            Handpicked
          </span>
          . No sponsored noise, just craft.
        </p>
      </div>

      {/* Hero Magnetic CTA Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-6 sm:mt-8 px-2 sm:px-4">
        {onRouletteClick && (
          <MagneticButton
            variant="accent-lime"
            size="lg"
            icon={<Sparkles className="w-5 h-5 text-studio-navy" />}
            onClick={onRouletteClick}
          >
            Surprise Roulette
          </MagneticButton>
        )}

        <MagneticButton
          variant="primary-dark"
          size="lg"
          icon={<Plus className="w-5 h-5 text-white" />}
          href="/submit"
          onClick={onSubmitClick}
        >
          Submit a Tool
        </MagneticButton>
      </div>
    </section>
  );
}
