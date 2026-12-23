# Life of a hosted home

```mermaid
stateDiagram-v2
  [*] --> draft: Add a home
  draft --> listed: List this home, once nothing is missing
  draft --> [*]: Delete draft
  listed --> paused: Pause
  paused --> listed: List again
```

Only a **listed** home can be found, opened, priced or booked. Pausing keeps the bookings already made.

1. **Adding a home** asks for its kind and nearest place, then [`createHome`](../../apps/api/app/modules/hosting/homes.py) makes a private draft.
2. **Each step saves on its own.** [`StepForm`](../../apps/web/src/features/hosting/components/StepForm.tsx) sends only that step's fields. The API answers with what is still missing, and refuses to list a home until nothing is.
3. **Changes to a listed home apply at once.** There is no separate publish button. The web app clears its saved copy of the home, so guests see the change on their next visit.
4. **Photos** are made smaller in the browser and sent one at a time. [`photos.py`](../../apps/api/app/core/photos.py) then checks each one and removes hidden details, such as where it was taken.
5. **The exact spot stays private.** Guests see an approximate point until their booking is confirmed.
6. **The calendar** changes the price of single nights, or blocks them. Nights a guest has can't be blocked.
7. **Requests** wait 24 hours for an answer. Accepting, declining and cancelling follow the [booking rules](booking.md).
8. **Payouts** are the stay and cleaning, without tax. The API works them out, including after a part refund.

**Who may do what.** Every host route checks that the home belongs to the person signed in. Anyone else gets "not found", so the answer doesn't reveal that the home exists.

**Not real yet**

- Payouts are pretend, like payments.
- Photos are kept in a local folder, `apps/api/.data/photos`. Hosted storage needs another `PhotoStore` before launch.
- A home must be within 30 km of one of the 13 places.
