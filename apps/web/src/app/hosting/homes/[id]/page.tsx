import type { HostHome, Section } from "@tarry/api-client";
import { ButtonLink, Icon, StatusLabel } from "@tarry/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { type ComponentType, type ReactElement, Suspense } from "react";
import {
  AmenitiesStep,
  findStep,
  HomeThumb,
  homeStatusLabels,
  ListingButtons,
  LocationStep,
  PhotosStep,
  PricesStep,
  type RawParams,
  RoomsStep,
  RulesStep,
  steps,
} from "@/features/hosting";
import { getHostHome } from "@/features/hosting/server";
import { AppLink } from "@/shared/components/AppLink";

interface EditHomePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawParams>;
}

export const metadata: Metadata = { title: "Edit home" };

const FORMS: Record<Section, ComponentType<{ home: HostHome }>> = {
  location: LocationStep,
  rooms: RoomsStep,
  photos: PhotosStep,
  amenities: AmenitiesStep,
  prices: PricesStep,
  rules: RulesStep,
};

function StepNav({ home, current }: { home: HostHome; current: Section }): ReactElement {
  const unfinished = new Set(home.missing.map(({ section }) => section));
  return (
    <nav aria-label="Steps" className="flex gap-1 overflow-x-auto lg:flex-col">
      {steps.map(({ id, label }) => (
        <AppLink
          key={id}
          href={`/hosting/homes/${home.id}?step=${id}`}
          className={`label flex min-h-11 shrink-0 items-center justify-between gap-2 rounded-md px-3 ${
            id === current
              ? "bg-action-soft text-action-on-soft"
              : "text-text-primary hover:bg-surface-sunken"
          }`}
        >
          {label}
          {unfinished.has(id) && (
            <span className="size-2 rounded-full bg-caution-text">
              <span className="sr-only">Not finished</span>
            </span>
          )}
        </AppLink>
      ))}
    </nav>
  );
}

function SearchPreview({ home }: { home: HostHome }): ReactElement {
  return (
    <aside className="space-y-3">
      {home.missing.length > 0 && (
        <div className="rounded-lg border border-border-subtle p-4">
          <h2 className="heading-sm mb-1">Still to do</h2>
          <ul className="label space-y-1 font-normal text-text-secondary">
            {home.missing.map(({ message }) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}
      <h2 className="label text-text-secondary">In search results</h2>
      <HomeThumb
        photo={home.photos[0] ?? null}
        width={320}
        height={240}
        className="aspect-4/3 w-full rounded-lg"
      />
      <div>
        <p className="heading-sm break-words">{home.title || "Your title"}</p>
        <p className="label font-normal text-text-secondary">
          {home.place}, {home.region}
        </p>
        <p className="label font-normal text-text-secondary">
          {home.price ? (
            <>
              <b className="text-text-primary">{home.price.text}</b> a night
            </>
          ) : (
            "No price yet"
          )}
        </p>
      </div>
    </aside>
  );
}

async function EditHome({ params, searchParams }: EditHomePageProps): Promise<ReactElement> {
  await connection();
  const [{ id }, { step }] = await Promise.all([params, searchParams]);
  const home = await getHostHome(id);
  if (!home) notFound();
  const current = findStep(step);
  const Form = FORMS[current];
  const { text, tone } = homeStatusLabels[home.status];
  return (
    <div className="space-y-6">
      <div>
        <AppLink
          href="/hosting/homes"
          className="label -ml-1 inline-flex min-h-11 items-center gap-1 text-text-secondary hover:text-text-primary"
        >
          <Icon name="left" /> Your homes
        </AppLink>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="heading-lg break-words">{home.title || `New home in ${home.place}`}</h1>
            <StatusLabel tone={tone}>{text}</StatusLabel>
          </div>
          <div className="flex flex-wrap gap-2">
            {home.status === "listed" && (
              <ButtonLink variant="secondary" href={`/homes/${home.id}`} linkAs={AppLink}>
                View
              </ButtonLink>
            )}
            <ListingButtons home={home} />
          </div>
        </div>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)_260px] lg:gap-10">
        <StepNav home={home} current={current} />
        <Form key={current} home={home} />
        <SearchPreview home={home} />
      </div>
    </div>
  );
}

export default function EditHomePage(props: EditHomePageProps): ReactElement {
  return (
    <Suspense fallback={<p className="text-text-secondary">Opening your home…</p>}>
      <EditHome {...props} />
    </Suspense>
  );
}
