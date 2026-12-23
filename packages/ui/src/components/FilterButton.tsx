import type { ComponentPropsWithRef, ReactElement } from "react";
import { joinClasses } from "../lib.ts";
import { Icon, type IconName } from "./Icon.tsx";

export interface FilterButtonProps extends ComponentPropsWithRef<"button"> {
  selected?: boolean;
  /** Opens a panel instead of switching on and off. */
  menu?: boolean;
  /** Whether the panel is open. Only used with `menu`. */
  expanded?: boolean;
  icon?: IconName;
}

export function FilterButton({
  selected = false,
  menu = false,
  expanded = false,
  icon,
  className,
  children,
  ...rest
}: FilterButtonProps): ReactElement {
  const state = menu
    ? ({ "aria-haspopup": "dialog", "aria-expanded": expanded } as const)
    : { "aria-pressed": selected };
  return (
    <button
      {...rest}
      {...state}
      type="button"
      className={joinClasses("ty-filter", className)}
      data-on={selected ? "" : undefined}
    >
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
      {menu && <Icon name="down" size={16} />}
    </button>
  );
}
