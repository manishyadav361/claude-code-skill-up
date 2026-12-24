import type { ReactNode } from "react";

/**
 * A link that goes nowhere. Sign-in, sign-up and pages not built yet stay switched off, so nobody
 * can mistake this copy for the real service.
 */
export function Off({ className, children }: { className?: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/useValidAnchor: without an address it cannot be followed.
    <a className={className} aria-disabled="true">
      {children}
    </a>
  );
}
