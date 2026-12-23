import type { ReservationDetail } from "@tarry/api-client";
import { Icon, type IconName, Notice, PriceSummary, StatusLabel } from "@tarry/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { CancelReservation, describeStage, HomeThumb, RequestActions } from "@/features/hosting";
import { getReservation } from "@/features/hosting/server";
import { formatFull, minutesUntil } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";

interface ReservationPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = { title: "Reservation" };

function listFacts(item: ReservationDetail): { icon: IconName; label: string; value: string }[] {
  const people = item.guests === 1 ? "1 guest" : `${item.guests} guests`;
  return [
    { icon: "calendar", label: "Check in", value: formatFull(item.check_in) },
    { icon: "clock", label: "Check out", value: formatFull(item.check_out) },
    { icon: "guests", label: "Booking", value: `${people}, reference ${item.reference}` },
    { icon: "phone", label: "Phone", value: item.contact_phone ?? "" },
    { icon: "chat", label: `Message from ${item.contact_name}`, value: item.message },
  ];
}

function formatWait(time: string): string {
  const hours = Math.floor(minutesUntil(time) / 60);
  if (hours < 1) return "less than an hour";
  return hours === 1 ? "about an hour" : `about ${hours} hours`;
}

async function Reservation({ params }: ReservationPageProps): Promise<ReactElement> {
  await connection();
  const item = await getReservation((await params).id);
  if (!item) notFound();
  const { text, tone } = describeStage(item);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AppLink
        href="/hosting/reservations"
        className="label -ml-1 inline-flex min-h-11 items-center gap-1 text-text-secondary hover:text-text-primary"
      >
        <Icon name="left" /> Reservations
      </AppLink>
      <div className="flex gap-4">
        <HomeThumb
          photo={item.home.photo}
          width={120}
          height={96}
          className="h-24 w-30 rounded-md"
        />
        <div className="min-w-0 space-y-1.5">
          <StatusLabel tone={tone}>{text}</StatusLabel>
          <h1 className="heading-md break-words">{item.guest_name}</h1>
          <p className="text-text-secondary">{item.home.title}</p>
        </div>
      </div>
      {item.stage === "requested" && item.answer_by && (
        <div className="space-y-3">
          <Notice
            tone="caution"
            icon="clock"
            title={`You have ${formatWait(item.answer_by)} to answer`}
          >
            After that, the guest gets their money back and the dates open again.
          </Notice>
          <RequestActions id={item.id} guestName={item.guest_name} />
        </div>
      )}
      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <dl className="divide-y divide-border-subtle border-border-subtle border-y">
          {listFacts(item)
            .filter(({ value }) => value)
            .map(({ icon, label, value }) => (
              <div key={label} className="relative py-3 pl-9">
                <dt className="caption text-text-secondary">
                  <span className="absolute top-5.5 left-0">
                    <Icon name={icon} />
                  </span>
                  {label}
                </dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
        </dl>
        <div className="space-y-4">
          <section
            aria-label="Payout"
            className="space-y-4 rounded-lg border border-border-subtle p-5"
          >
            <h2 className="heading-sm">Your payout</h2>
            <PriceSummary
              lines={[
                ...item.lines.map(({ label, amount }) => ({ label, amount: amount.text })),
                ...(item.refunded
                  ? [{ label: "Refunded to guest", amount: item.refunded.text }]
                  : []),
              ]}
              total={item.payout.text}
            />
            <p className="caption text-text-secondary">
              Tax is left out, because it isn't yours to keep.
            </p>
          </section>
          {item.can_cancel && <CancelReservation id={item.id} guestName={item.guest_name} />}
        </div>
      </div>
    </div>
  );
}

export default function ReservationPage(props: ReservationPageProps): ReactElement {
  return (
    <Suspense fallback={<p className="text-text-secondary">Opening the booking…</p>}>
      <Reservation {...props} />
    </Suspense>
  );
}
