"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { homePath, type StayDates } from "@/features/search";

/** The address holds the stay, so the server prices it and the link can be shared. */
export function useStayAddress(homeId: string): (dates: StayDates, guests: number) => void {
  const router = useRouter();
  return ({ checkIn, checkOut }, guests) => {
    const path = homePath(homeId, { check_in: checkIn, check_out: checkOut, guests });
    router.replace(path as Route, { scroll: false });
  };
}
