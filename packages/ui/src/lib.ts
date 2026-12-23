import type { ElementType, ReactNode } from "react";

/** Swap in the app's router link. Must accept `href`, `className` and `children`. */
export type LinkComponent = ElementType<{
  href: string;
  className?: string;
  children?: ReactNode;
}>;

export function joinClasses(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}
