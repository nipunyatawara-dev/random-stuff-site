"use client";

import type { PageLoadingProgress } from "@/lib/page-loading";

export default function TopProgressBar({
  progress,
}: {
  progress: PageLoadingProgress;
}) {
  const active = !progress.done && progress.known;
  const scale = Math.max(0.06, Math.min(1, progress.percent / 100));

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none transition-opacity duration-300 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full w-full origin-left bg-gradient-to-r from-[#007BE5] via-[#82CCFF] to-[#89E00F] transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress.done ? 1 : scale})` }}
      />
    </div>
  );
}
