"use client";

import React, { useState } from "react";
import { Share2 } from "lucide-react";
import { CURATED_STACKS, type CuratedStack } from "@/data/stacks";
import { stackShareUrl } from "@/lib/catalog-url";
import { playClickSound, playSuccessSound } from "@/lib/sound-fx";
import { MagneticButton, TiltCard } from "../studio";

export interface StacksViewProps {
  activeStack: CuratedStack | null;
  onSelectStack: (stack: CuratedStack | null) => void;
}

const STACK_VARIANTS: Array<"blue" | "green" | "amber" | "slate"> = [
  "blue",
  "green",
  "slate",
  "amber",
];

export default function StacksView({
  activeStack,
  onSelectStack,
}: StacksViewProps) {
  const [stackCopied, setStackCopied] = useState(false);

  return (
    <div className="mb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-6 pb-2 border-b border-studio-neutral-100">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-studio-blue font-bold">
            Tailored Toolkits
          </span>
          <h2 className="font-phudu text-2xl md:text-3xl font-black text-studio-navy">
            Curated Builder Stacks
          </h2>
        </div>
        {activeStack && (
          <button
            type="button"
            onClick={() => onSelectStack(null)}
            className="text-xs font-bold text-studio-blue hover:underline"
          >
            ← View All Stacks
          </button>
        )}
      </div>

      {!activeStack ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
          {CURATED_STACKS.map((stack, idx) => (
            <TiltCard
              key={stack.id}
              variant={STACK_VARIANTS[idx % STACK_VARIANTS.length]}
              title={stack.title}
              category="CURATED STACK"
              countOrPrice={`${stack.itemIds.length} Tools`}
              description={stack.description}
              onClick={() => {
                playClickSound();
                onSelectStack(stack);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-canvas border border-studio-neutral-200/80 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-surface text-studio-blue font-bold border border-studio-neutral-200">
              Active Stack
            </span>
            <h3 className="font-phudu text-2xl font-black text-studio-navy mt-1">
              {activeStack.title}
            </h3>
            <p className="text-xs text-studio-muted mt-1 max-w-xl">
              {activeStack.description}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <MagneticButton
              variant="primary-light"
              size="sm"
              icon={<Share2 className="w-3.5 h-3.5" />}
              onClick={() => {
                const shareUrl = stackShareUrl(window.location.origin, activeStack);
                navigator.clipboard.writeText(shareUrl);
                setStackCopied(true);
                playSuccessSound();
                setTimeout(() => setStackCopied(false), 2000);
              }}
            >
              {stackCopied ? "Link Copied!" : "Share Stack"}
            </MagneticButton>
          </div>
        </div>
      )}
    </div>
  );
}
