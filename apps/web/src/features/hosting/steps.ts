import type { Section } from "@tarry/api-client";

export const steps: { id: Section; label: string }[] = [
  { id: "location", label: "Location" },
  { id: "rooms", label: "Rooms and beds" },
  { id: "photos", label: "Photos and description" },
  { id: "amenities", label: "Amenities" },
  { id: "prices", label: "Prices" },
  { id: "rules", label: "Booking and arrival" },
];

export function findStep(value: unknown): Section {
  return steps.find(({ id }) => id === value)?.id ?? "location";
}

export function stepAfter(step: Section): Section | undefined {
  return steps[steps.findIndex(({ id }) => id === step) + 1]?.id;
}
