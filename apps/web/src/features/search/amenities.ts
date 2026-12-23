import type { Amenity, HomeKind } from "@tarry/api-client";
import type { IconName } from "@tarry/ui";

export const amenityLabels: Record<Amenity, { label: string; icon: IconName }> = {
  wifi: { label: "Wifi", icon: "wifi" },
  waterfront: { label: "By the water", icon: "water" },
  air_conditioning: { label: "Air conditioning", icon: "cool" },
  parking: { label: "Parking", icon: "parking" },
  pets: { label: "Pets allowed", icon: "pet" },
  kitchen: { label: "Kitchen", icon: "food" },
  meals: { label: "Meals on request", icon: "food" },
  desk: { label: "Desk to work at", icon: "desk" },
};

export const kindLabels: Record<HomeKind, string> = {
  house: "House",
  cottage: "Cottage",
  villa: "Villa",
  houseboat: "Houseboat",
  apartment: "Apartment",
  room: "Room",
};
