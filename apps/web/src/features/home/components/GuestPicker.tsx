"use client";

import { type ReactElement, useState } from "react";
import { GuestStepper, type StayDates } from "@/features/search";
import { useStayAddress } from "../use-stay-address.ts";

interface GuestPickerProps {
  homeId: string;
  dates: StayDates;
  guests: number;
  max: number;
}

export function GuestPicker({ homeId, dates, guests, max }: GuestPickerProps): ReactElement {
  const goTo = useStayAddress(homeId);
  const [value, setValue] = useState(guests);
  return (
    <GuestStepper
      value={value}
      max={Math.max(max, value)}
      onChange={(next) => {
        setValue(next);
        goTo(dates, next);
      }}
    />
  );
}
