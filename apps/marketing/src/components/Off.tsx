import type { ReactNode } from "react";

/**
 * A link that goes nowhere. Sign-in, sign-up and pages not built yet stay switched off, so nobody
 * can mistake this copy for the real service.
 */
export function Off({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a className={className} href="#top" aria-disabled="true">
      {children}
    </a>
  );
}
