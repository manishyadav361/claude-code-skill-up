# Life of a booking

```mermaid
stateDiagram-v2
  [*] --> held: Reserve
  held --> confirmed: Paid, books instantly
  held --> requested: Paid, host decides
  held --> expired: 15 minutes pass
  requested --> confirmed: Host accepts
  requested --> declined: Host declines, full refund
  requested --> expired: 24 hours pass, full refund
  confirmed --> cancelled_by_guest: Refund by the home's policy
  confirmed --> cancelled_by_host: Full refund
```

1. **Reserve** calls [`reserve`](../../apps/web/src/features/booking/actions.ts). Someone signed out signs in first, then returns to the same home and dates.
2. **The API holds the nights.** [`bookings/service.py`](../../apps/api/app/modules/bookings/service.py) locks the home, ends old holds, works out the price and claims the dates. Postgres refuses overlapping dates, so two people can never hold the same night.
3. **The price is kept with the booking.** If the host changes prices later, this booking doesn't change.
4. **Paying** goes through [`payments`](../../apps/api/app/modules/payments/service.py). Only `receive_payment` can confirm a booking, and hearing about the same payment twice changes nothing.
5. **A late payment** takes the nights back if they are still free. If not, it is refunded.
6. **The address, door notes and wifi** are sent only while a booking is confirmed. Before that, and after cancelling, the API leaves them out.
7. **Cancelling** shows the refund first. The web app sends that amount back, and the API stops if it has changed.

**No scheduler needed.** Old holds and requests end when someone next looks at the home or their trips.
`pnpm jobs:daily` ends the rest. Nothing runs it automatically yet.

**Payments are pretend.** The test provider in [`providers.py`](../../apps/api/app/modules/payments/providers.py) lets you choose the result. A real one, such as Stripe, is another provider there.

**Lock order:** always the home, then the booking. Any other order can make two requests wait for each other.
