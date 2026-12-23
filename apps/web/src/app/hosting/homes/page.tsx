import { ButtonLink, StatusLabel } from "@tarry/ui";
import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { HomeThumb, homeStatusLabels } from "@/features/hosting";
import { getHostHomes } from "@/features/hosting/server";
import { AppLink } from "@/shared/components/AppLink";

export const metadata: Metadata = { title: "Your homes" };

async function Homes(): Promise<ReactElement> {
  await connection();
  const homes = await getHostHomes();
  if (homes.length === 0) {
    return (
      <p className="max-w-xl text-text-secondary">
        Nothing here yet. Have your address, a few photos and a price in mind. You can stop at any
        point and come back.
      </p>
    );
  }
  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {homes.map((home) => {
        const { text, tone } = homeStatusLabels[home.status];
        return (
          <li key={home.id} className="relative space-y-3">
            <HomeThumb
              photo={home.photo}
              width={400}
              height={300}
              className="aspect-4/3 w-full rounded-lg"
            />
            <div className="space-y-1">
              <StatusLabel tone={tone}>{text}</StatusLabel>
              <h2 className="heading-sm break-words">
                <AppLink
                  className="after:absolute after:inset-0"
                  href={`/hosting/homes/${home.id}`}
                >
                  {home.title || `New home in ${home.place}`}
                </AppLink>
              </h2>
              <p className="label font-normal text-text-secondary">
                {home.place}, {home.region}
              </p>
              <p className="label font-normal text-text-secondary">
                {home.status === "draft" && home.missing > 0
                  ? `${home.missing} ${home.missing === 1 ? "thing" : "things"} left to add`
                  : `From ${home.price?.text} a night`}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function HomesPage(): ReactElement {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="heading-lg">Your homes</h1>
        <ButtonLink icon="plus" href="/hosting/homes/new" linkAs={AppLink}>
          Add a home
        </ButtonLink>
      </div>
      <Suspense fallback={<p className="text-text-secondary">Loading your homes…</p>}>
        <Homes />
      </Suspense>
    </>
  );
}
