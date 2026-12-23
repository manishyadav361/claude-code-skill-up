import type { HomeStatus, Reservation, Tab } from "@tarry/api-client";
import type { StatusLabelProps } from "@tarry/ui";

interface Label {
  text: string;
  tone: StatusLabelProps["tone"];
}

const stageLabels: Record<Reservation["stage"], Label> = {
  held: { text: "At checkout", tone: "neutral" },
  requested: { text: "Request", tone: "caution" },
  upcoming: { text: "Confirmed", tone: "success" },
  staying: { text: "Staying now", tone: "info" },
  completed: { text: "Completed", tone: "neutral" },
  declined: { text: "Declined", tone: "neutral" },
  expired: { text: "Not answered", tone: "neutral" },
  cancelled_by_guest: { text: "Cancelled by guest", tone: "neutral" },
  cancelled_by_host: { text: "Cancelled by you", tone: "neutral" },
};

export function describeStage({
  stage,
  arrives_today,
}: Pick<Reservation, "stage" | "arrives_today">): Label {
  return arrives_today ? { text: "Arriving today", tone: "info" } : stageLabels[stage];
}

export const tabLabels: Record<Tab, string> = {
  all: "All",
  requests: "Requests",
  upcoming: "Upcoming",
  staying: "Staying",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const homeStatusLabels: Record<HomeStatus, Label> = {
  draft: { text: "Draft", tone: "caution" },
  listed: { text: "Listed", tone: "success" },
  paused: { text: "Paused", tone: "neutral" },
};
