"use client";

import { Notice } from "@tarry/ui";
import { useRouter } from "next/navigation";
import { type ReactElement, useEffect, useState } from "react";
import { minutesUntil } from "@/lib/dates";

interface HoldNoticeProps {
  expiresAt: string;
  /** From the server, so the first picture matches in the browser. */
  startMinutes: number;
}

export function HoldNotice({ expiresAt, startMinutes }: HoldNoticeProps): ReactElement {
  const router = useRouter();
  const [minutes, setMinutes] = useState(startMinutes);

  useEffect(() => {
    const timer = setInterval(() => {
      const left = minutesUntil(expiresAt);
      setMinutes(left);
      if (left > 0) return;
      clearInterval(timer);
      router.refresh();
    }, 5_000);
    return () => clearInterval(timer);
  }, [expiresAt, router]);

  return (
    <Notice
      icon="clock"
      title={`Your dates are held for ${minutes === 1 ? "1 minute" : `${minutes} minutes`}`}
    >
      Pay before then to keep them.
    </Notice>
  );
}
