import type { HomeDetail } from "@tarry/api-client";
import type { ReactElement } from "react";
import { formatMonth } from "@/lib/dates";
import { Initials } from "./Initials.tsx";

interface ReviewSectionProps {
  home: Pick<HomeDetail, "rating" | "review_count" | "reviews">;
}

export function ReviewSection({ home }: ReviewSectionProps): ReactElement {
  const { scores, latest } = home.reviews;
  if (!scores) {
    return (
      <section className="space-y-2">
        <h2 className="heading-md">No reviews yet</h2>
        <p className="text-text-secondary">This home is new. You could be its first guest.</p>
      </section>
    );
  }
  const count = home.review_count === 1 ? "1 review" : `${home.review_count} reviews`;
  return (
    <section className="space-y-6">
      <h2 className="heading-md">
        {home.rating.toFixed(2)} from {count}
      </h2>
      <dl className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
        {Object.entries(scores).map(([name, score]) => (
          <div key={name} className="label flex items-center gap-4">
            <dt className="w-24 capitalize">{name}</dt>
            <dd className="flex flex-1 items-center gap-3">
              <span aria-hidden="true" className="h-1 flex-1 rounded-full bg-border-subtle">
                <span
                  className="block h-full rounded-full bg-text-primary"
                  style={{ width: `${(score / 5) * 100}%` }}
                />
              </span>
              {score.toFixed(1)}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="grid gap-8 sm:grid-cols-2">
        {latest.map((review) => (
          <li key={review.id} className="space-y-2">
            <div className="flex items-center gap-3">
              <Initials name={review.author} />
              <div className="min-w-0">
                <p className="label truncate">{review.author}</p>
                <p className="caption text-text-secondary">
                  {formatMonth(review.written_on)}, {review.rating} out of 5
                </p>
              </div>
            </div>
            <p>{review.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
