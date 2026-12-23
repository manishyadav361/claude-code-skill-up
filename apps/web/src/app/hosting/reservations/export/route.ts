import type { NextRequest } from "next/server";
import { parseReservationView } from "@/features/hosting";
import { getReservations, toCsv } from "@/features/hosting/server";

/** The bookings on screen, as a file for a spreadsheet. */
export async function GET(request: NextRequest): Promise<Response> {
  const view = parseReservationView(Object.fromEntries(request.nextUrl.searchParams));
  const { month, items } = await getReservations(view);
  return new Response(toCsv(items), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reservations-${month.slice(0, 7)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
