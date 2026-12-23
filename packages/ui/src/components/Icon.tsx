import type { ReactElement } from "react";
import { iconPaths } from "../themes/icons.ts";

export type IconName = keyof typeof iconPaths;

export interface IconProps {
  name: IconName;
  size?: number;
  /** Needed only when no visible words say the same thing. */
  label?: string;
}

export function Icon({ name, size = 20, label }: IconProps): ReactElement {
  const shape = <path d={iconPaths[name]} />;
  const shared = {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "ty-icon",
  } as const;
  return label ? (
    <svg {...shared} role="img" aria-label={label}>
      {shape}
    </svg>
  ) : (
    <svg {...shared} aria-hidden="true">
      {shape}
    </svg>
  );
}
