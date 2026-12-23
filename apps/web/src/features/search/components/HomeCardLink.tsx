import type { HomeCard } from "@tarry/api-client";
import { StayCard } from "@tarry/ui";
import Image from "next/image";
import type { ReactElement } from "react";
import { AppLink } from "@/shared/components/AppLink";
import { homePath, type SearchQuery } from "../search-path.ts";

interface HomeCardLinkProps {
  home: HomeCard;
  query: SearchQuery;
  layout?: "column" | "row";
  /** For pictures visible straight away. */
  isUrgent?: boolean;
}

function describe(home: HomeCard): string[] {
  const facts = [
    home.bedrooms === 1 ? "1 bedroom" : `${home.bedrooms} bedrooms`,
    home.guests === 1 ? "1 guest" : `${home.guests} guests`,
  ];
  if (home.amenities.includes("waterfront")) facts.push("by the water");
  return facts;
}

export function HomeCardLink({
  home,
  query,
  layout = "column",
  isUrgent = false,
}: HomeCardLinkProps): ReactElement {
  const isRow = layout === "row";
  return (
    <StayCard
      layout={layout}
      title={home.title}
      href={homePath(home.id, query)}
      linkAs={AppLink}
      place={`${home.place}, ${home.region}`}
      photo={
        <Image
          fill
          src={home.photo.url}
          alt={home.photo.alt}
          loading={isUrgent ? "eager" : "lazy"}
          sizes={isRow ? "(min-width: 1024px) 240px, 36vw" : "(min-width: 1024px) 25vw, 50vw"}
        />
      }
      price={home.price.amount.text}
      priceNote={home.price.note}
      rating={{ value: home.rating, count: home.review_count }}
      facts={isRow ? describe(home) : undefined}
      perk={isRow && home.free_cancellation ? "Free cancellation" : undefined}
    />
  );
}
