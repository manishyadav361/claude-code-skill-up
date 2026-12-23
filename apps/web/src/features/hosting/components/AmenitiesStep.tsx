"use client";

import type { Amenity, HostHome } from "@tarry/api-client";
import { Field, Icon } from "@tarry/ui";
import { type ReactElement, useState } from "react";
import { amenityLabels } from "@/features/search";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

const AMENITIES = Object.entries(amenityLabels) as [Amenity, (typeof amenityLabels)[Amenity]][];

export function AmenitiesStep({ home }: StepProps): ReactElement {
  const [hasWifi, setHasWifi] = useState(home.amenities.includes("wifi"));
  return (
    <StepForm
      home={home}
      step="amenities"
      read={(form) => ({
        amenities: form.getAll("amenities") as Amenity[],
        wifi_mbps: Number(form.get("wifi_mbps")) || null,
      })}
    >
      <fieldset>
        <legend className="label mb-2">What guests can use</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {AMENITIES.map(([value, { label, icon }]) => (
            <label
              key={value}
              className="label flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border-subtle px-3 hover:border-border-control has-checked:border-action-primary has-checked:bg-action-soft has-checked:text-action-on-soft"
            >
              <Icon name={icon} />
              <span className="flex-1">{label}</span>
              <input
                type="checkbox"
                name="amenities"
                value={value}
                className="size-5 accent-(--action-primary)"
                defaultChecked={home.amenities.includes(value)}
                onChange={(event) => value === "wifi" && setHasWifi(event.target.checked)}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {hasWifi && (
        <Field
          type="number"
          inputMode="numeric"
          label="Wifi speed in Mbps (optional)"
          name="wifi_mbps"
          min={1}
          max={10000}
          defaultValue={home.wifi_mbps ?? ""}
          hint="People who work while travelling look for this"
        />
      )}
    </StepForm>
  );
}
