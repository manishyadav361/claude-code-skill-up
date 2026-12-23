import { joinClasses } from "../lib.ts";
import type { IconName } from "./Icon.tsx";

export interface ButtonLook {
  variant?: "primary" | "secondary" | "quiet";
  size?: "md" | "sm";
  wide?: boolean;
  icon?: IconName;
}

export function buttonClasses(
  { variant = "primary", size = "md", wide = false }: Omit<ButtonLook, "icon">,
  extra?: string,
): string {
  return joinClasses(
    "ty-button",
    `ty-button--${variant}`,
    size === "sm" && "ty-button--sm",
    wide && "ty-button--wide",
    extra,
  );
}
