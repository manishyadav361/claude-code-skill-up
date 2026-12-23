import type { ReactElement, ReactNode } from "react";
import type { LinkComponent } from "../lib.ts";
import { type ButtonLook, buttonClasses } from "./button-look.ts";
import { Icon } from "./Icon.tsx";

export interface ButtonLinkProps extends ButtonLook {
  href: string;
  linkAs?: LinkComponent;
  className?: string;
  children: ReactNode;
}

/** Looks like a button but goes somewhere, so it stays a real link. */
export function ButtonLink({
  href,
  linkAs: Link = "a",
  variant,
  size,
  wide,
  icon,
  className,
  children,
}: ButtonLinkProps): ReactElement {
  return (
    <Link href={href} className={buttonClasses({ variant, size, wide }, className)}>
      {icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
    </Link>
  );
}
