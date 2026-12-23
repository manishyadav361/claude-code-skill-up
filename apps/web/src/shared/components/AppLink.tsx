"use client";

import type { Route } from "next";
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

interface AppLinkProps {
  href: string;
  className?: string;
  children?: ReactNode;
}

/** Next's link in the shape `@tarry/ui` expects. A client file, so server pages can pass it along. */
export function AppLink({ href, ...rest }: AppLinkProps): ReactElement {
  return <Link href={href as Route} {...rest} />;
}
