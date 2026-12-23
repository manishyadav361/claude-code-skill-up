"use client";

import { type RefObject, useEffect, useEffectEvent, useRef } from "react";

/**
 * For a panel that opens from a button. Pass its name, or undefined while closed.
 * Focus moves in when it opens. Escape or a press outside
 * closes it, and Escape puts focus back where it was.
 */
export function useDismiss(
  openPanel: string | undefined,
  onClose: () => void,
): RefObject<HTMLDivElement | null> {
  const panel = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!openPanel) return;
    const opener = document.activeElement;
    panel.current?.focus();
    function handleKey(event: KeyboardEvent): void {
      if (event.key !== "Escape") return;
      close();
      if (opener instanceof HTMLElement) opener.focus();
    }
    function handlePress(event: PointerEvent): void {
      const target = event.target as Node;
      // The opener toggles the panel itself.
      if (!panel.current?.contains(target) && !opener?.contains(target)) close();
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", handlePress);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", handlePress);
    };
  }, [openPanel]);

  return panel;
}
