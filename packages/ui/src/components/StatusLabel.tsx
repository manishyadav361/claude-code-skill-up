import type { ReactElement, ReactNode } from "react";

export interface StatusLabelProps {
  tone?: "neutral" | "success" | "caution" | "info" | "danger";
  children: ReactNode;
}

export function StatusLabel({ tone = "neutral", children }: StatusLabelProps): ReactElement {
  return <span className={`ty-status ty-status--${tone}`}>{children}</span>;
}
