"use client";

import { Icon } from "@tarry/ui";
import type { ReactElement } from "react";

interface GuestStepperProps {
  value: number;
  max?: number;
  onChange: (value: number) => void;
}

export function GuestStepper({ value, max = 16, onChange }: GuestStepperProps): ReactElement {
  const button =
    "grid size-11 cursor-pointer place-items-center rounded-md border border-border-control disabled:cursor-not-allowed disabled:border-border-subtle disabled:text-text-secondary";
  return (
    <div className="flex items-center justify-between gap-6">
      <span className="label">Guests</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={button}
          aria-label="One guest fewer"
          disabled={value <= 1}
          onClick={() => onChange(value - 1)}
        >
          <Icon name="minus" />
        </button>
        <output className="min-w-6 text-center font-semibold">{value}</output>
        <button
          type="button"
          className={button}
          aria-label="One guest more"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}
