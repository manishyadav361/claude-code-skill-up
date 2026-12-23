import type { ReactElement, ReactNode } from "react";
import { HostHeader } from "@/features/hosting";

interface HostingLayoutProps {
  children: ReactNode;
}

export default function HostingLayout({ children }: HostingLayoutProps): ReactElement {
  return (
    <>
      <HostHeader />
      <main className="mx-auto max-w-[1440px] px-4 py-8 md:px-6">{children}</main>
    </>
  );
}
