"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useIsPresent } from "framer-motion";
import { getScrollbarMetrics, lockPageScroll } from "@/lib/lenis";
import { ModalLockedScrollbar } from "./CustomScrollbar";
import { registerModalToastHost } from "./StudioToast";

type ModalProps = {
  children: ReactNode;
  label: string;
  onClose: () => void;
  className: string;
};

// Native modal dialogs supply focus containment, an inert background, and
// Escape-to-close without duplicating keyboard handlers in every feature.
export default function Modal({ children, label, onClose, className }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isPresent = useIsPresent();
  const [isTopLayerReady, setIsTopLayerReady] = useState(false);
  const [scrollbarSnapshot] = useState(() => getScrollbarMetrics());

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const unlock = lockPageScroll();
    if (!dialog.open) {
      dialog.showModal();
    }
    setIsTopLayerReady(true);
    return () => {
      if (dialog.open) {
        dialog.close();
      }
      unlock();
    };
  }, []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isTopLayerReady || !isPresent) return;
    return registerModalToastHost(dialog);
  }, [isTopLayerReady, isPresent]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`studio-modal ${isPresent ? "" : "pointer-events-none"} ${className}`}
    >
      {isTopLayerReady && (
        <>
          {children}
          <ModalLockedScrollbar
            initialMetrics={scrollbarSnapshot}
            isClosing={!isPresent}
          />
        </>
      )}
    </dialog>
  );
}
