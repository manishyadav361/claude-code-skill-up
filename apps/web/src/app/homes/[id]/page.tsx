import { Rating } from "@tarry/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import {
  BookingPanel,
  HomeCarousel,
  HomeFacts,
  LocationMap,
  PhotoGrid,
  ReviewSection,
  StayPicker,
} from "@/features/home";
import { getHome, getQuote, getTaken } from "@/features/home/server";
import { SearchForm } from "@/features/search";
import { getPlaces, parseSearch, type RawParams } from "@/features/search/server";
import { readFlags } from "@/lib/flags";
import { SiteHeader } from "@/shared/components/SiteHeader";

interface HomePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawParams>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const home = await getHome((await params).id);
  if (!home) return { title: "Home not found" };
  return { title: `${home.title}, ${home.place}`, description: home.description };
}

async function Home({ params, searchParams }: HomePageProps): Promise<ReactElement> {
  // Prices and dates are live, so this must never run while a page is being prepared ahead.
  await connection();
  const [{ id }, raw] = await Promise.all([params, searchParams]);
  const home = await getHome(id);
  if (!home) notFound();
  const { check_in, check_out, guests = 1 } = parseSearch(raw);
  const dates = { checkIn: check_in ?? undefined, checkOut: check_out ?? undefined };
  const [places, taken, result] = await Promise.all([
    getPlaces(),
    getTaken(id),
    dates.checkIn && dates.checkOut
      ? getQuote(id, dates.checkIn, dates.checkOut, guests)
      : undefined,
  ]);
  if (!taken) notFound();
  return (
    <>
      <SiteHeader>
        <SearchForm compact places={places} query={{ check_in, check_out, guests }} />
      </SiteHeader>
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6">
        <h1 className="heading-lg text-balance">{home.title}</h1>
        <p className="mt-1 mb-4 flex flex-wrap items-center gap-x-3 text-text-secondary">
          <Rating value={home.rating} count={home.review_count} />
          {home.place}, {home.region}
        </p>
        {readFlags().enableImageCarousel ? (
          <HomeCarousel key={home.id} title={home.title} photos={home.photos} />
        ) : (
          <PhotoGrid photos={home.photos} />
        )}
        <div className="mt-8 grid items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="order-last divide-y divide-border-subtle *:py-8 *:first:pt-0 lg:order-first">
            <HomeFacts home={home} />
            <section id="dates" className="scroll-mt-4">
              <StayPicker homeId={home.id} dates={dates} guests={guests} taken={taken} />
            </section>
            <ReviewSection home={home} />
            <section className="space-y-3">
              <h2 className="heading-md">Where it is</h2>
              <p className="text-text-secondary">You'll get the exact address after booking.</p>
              <LocationMap point={home.point} place={home.place} />
            </section>
          </div>
          <div className="lg:sticky lg:top-6">
            <BookingPanel home={home} dates={dates} guests={guests} result={result} />
          </div>
        </div>
      </main>
    </>
  );
}

export default function HomeDetailPage(props: HomePageProps): ReactElement {
  return (
    <Suspense
      fallback={
        <>
          <SiteHeader />
          <p className="px-6 py-8 text-text-secondary">Opening the home…</p>
        </>
      }
    >
      <Home {...props} />
    </Suspense>
  );
}
