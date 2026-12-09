"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export interface ToolIconProps {
  id: string;
  title: string;
  src?: string;
  size?: number;
  eager?: boolean;
  className?: string;
  decorative?: boolean;
}

export default function ToolIcon({
  id,
  title,
  src,
  size = 44,
  eager = false,
  className = "",
  decorative = false,
}: ToolIconProps) {
  const monogramSrc = `/tool-icons/${id}.svg`;
  const primarySrc = src || monogramSrc;
  const [activeSrc, setActiveSrc] = useState(primarySrc);
  const [failedAll, setFailedAll] = useState(false);

  useEffect(() => {
    setActiveSrc(primarySrc);
    setFailedAll(false);
  }, [primarySrc]);

  if (failedAll) {
    return (
      <span
        aria-hidden={decorative || undefined}
        className={`font-phudu font-bold text-studio-blue flex items-center justify-center w-full h-full ${className}`}
      >
        {title.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <Image
      src={activeSrc}
      alt={decorative ? "" : title}
      width={size}
      height={size}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      unoptimized
      onError={() => {
        if (activeSrc !== monogramSrc) {
          setActiveSrc(monogramSrc);
        } else {
          setFailedAll(true);
        }
      }}
      className={`w-full h-full object-contain ${className}`}
    />
  );
}
