import type { ComponentPropsWithRef, ReactElement } from "react";
import { type ButtonLook, buttonClasses } from "./button-look.ts";
import { Icon } from "./Icon.tsx";

export interface ButtonProps extends ButtonLook, ComponentPropsWithRef<"button"> {}

export function Button({
  variant,
  size,
  wide,
  icon,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps): ReactElement {
  return (
    <button {...rest} type={type} className={buttonClasses({ variant, size, wide }, className)}>
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
    </button>
  );
}
