import type { Earnings } from "@tarry/api-client";
import type { ReactElement } from "react";
import { formatMonth } from "@/lib/dates";
import { HomeThumb } from "./HomeThumb.tsx";

interface EarningsTablesProps {
  earnings: Earnings;
}

const NUMBER = "px-3 py-2.5 text-right";
const HEADING = "caption px-3 py-2 font-medium text-text-secondary";
const TABLE = "label w-full border-collapse font-normal";
const FRAME = "overflow-hidden rounded-lg border border-border-subtle";

export function EarningsTables({ earnings }: EarningsTablesProps): ReactElement {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <section className="space-y-3">
        <h2 className="heading-md">By month</h2>
        <div className={FRAME}>
          <table className={TABLE}>
            <thead className="bg-surface-sunken">
              <tr>
                <th className={`${HEADING} text-left`}>Month</th>
                <th className={`${HEADING} text-right`}>Bookings</th>
                <th className={`${HEADING} text-right`}>Nights</th>
                <th className={`${HEADING} text-right`}>Payout</th>
              </tr>
            </thead>
            <tbody>
              {earnings.months.map(({ month, bookings, nights, payout }) => (
                <tr
                  key={month}
                  className={`border-border-subtle border-t ${payout.minor === 0 ? "text-text-secondary" : ""}`}
                >
                  <th scope="row" className="px-3 py-2.5 text-left font-medium">
                    {formatMonth(month).split(" ")[0]}
                  </th>
                  <td className={NUMBER}>{bookings}</td>
                  <td className={NUMBER}>{nights}</td>
                  <td className={NUMBER}>{payout.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="heading-md">By home</h2>
        <div className={FRAME}>
          <table className={TABLE}>
            <thead className="bg-surface-sunken">
              <tr>
                <th className={`${HEADING} text-left`}>Home</th>
                <th className={`${HEADING} text-right`}>Nights</th>
                <th className={`${HEADING} text-right`}>Payout</th>
              </tr>
            </thead>
            <tbody>
              {earnings.homes.map(({ home, nights, payout }) => (
                <tr key={home.id} className="border-border-subtle border-t">
                  <th scope="row" className="px-3 py-2 text-left font-medium">
                    <span className="flex items-center gap-2.5">
                      <HomeThumb
                        photo={home.photo}
                        width={44}
                        height={36}
                        className="h-9 w-11 rounded-sm"
                      />
                      <span className="break-words">{home.title}</span>
                    </span>
                  </th>
                  <td className={NUMBER}>{nights}</td>
                  <td className={NUMBER}>{payout.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
