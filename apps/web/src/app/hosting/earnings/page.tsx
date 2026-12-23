import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { EarningsTables, type RawParams, StepLinks } from "@/features/hosting";
import { getEarnings } from "@/features/hosting/server";

interface EarningsPageProps {
  searchParams: Promise<RawParams>;
}

export const metadata: Metadata = { title: "Earnings" };

async function EarningsYear({ searchParams }: EarningsPageProps): Promise<ReactElement> {
  await connection();
  const wanted = Number((await searchParams).year);
  const isYear = Number.isInteger(wanted) && wanted >= 2000 && wanted <= 2100;
  const earnings = await getEarnings(isYear ? wanted : undefined);
  const { year } = earnings;
  return (
    <div className="space-y-6">
      <StepLinks
        title={String(year)}
        previous={{ href: `/hosting/earnings?year=${year - 1}`, label: String(year - 1) }}
        next={{ href: `/hosting/earnings?year=${year + 1}`, label: String(year + 1) }}
      />
      <dl className="flex flex-wrap gap-x-12 gap-y-4">
        {[
          { label: "Earned", amount: earnings.earned.text, note: "From finished stays" },
          { label: "Still to come", amount: earnings.expected.text, note: "From booked stays" },
        ].map(({ label, amount, note }) => (
          <div key={label} className="flex flex-col">
            <dt className="caption text-text-secondary">{label}</dt>
            <dd className="heading-lg">{amount}</dd>
            <dd className="caption text-text-secondary">{note}</dd>
          </div>
        ))}
      </dl>
      <EarningsTables earnings={earnings} />
      <p className="caption text-text-secondary">
        Each booking counts in the month it begins. Tax is left out. This is a test version, so no
        money is really paid.
      </p>
    </div>
  );
}

export default function EarningsPage(props: EarningsPageProps): ReactElement {
  return (
    <>
      <h1 className="heading-lg mb-3">Earnings</h1>
      <Suspense fallback={<p className="text-text-secondary">Adding it up…</p>}>
        <EarningsYear {...props} />
      </Suspense>
    </>
  );
}
