# Trips

## What people can do

- See every booking they made, in every state, with its price and payment.
- Before and during a confirmed stay: the address, exact map point, door notes and wifi.
- Cancel, after seeing exactly what comes back.

## Conditions

- Only the guest who booked. Anyone else gets "not found", never "not allowed", so ids can't be tested.
- A trip can be cancelled while held, requested or upcoming. Not from check-in day on.

## Refunds

| When the guest cancels                           | Gets back                     |
| ------------------------------------------------ | ----------------------------- |
| Still waiting for the host                       | All                           |
| Up to the home's free cancellation day           | All                           |
| After that, but 2 or more days before check-in   | Half, rounded to whole rupees |
| Later, or the home gives no refunds              | Nothing                       |
| Free cancellation is 1 or 2 days: after that day | Nothing, with no half step    |

The home's rule at the time of booking counts, not today's.

## Edge cases to keep

| Case                                                                | Proof                                                          |
| ------------------------------------------------------------------- | -------------------------------------------------------------- |
| If the refund changed since it was shown, stop and show the new one | `test_stops_if_the_refund_is_not_what_was_shown`               |
| Arrival details go away when a booking ends                         | `test_arrival_details_go_away_with_the_booking`                |
| Cancelling frees the nights at once                                 | `test_early_enough_gives_everything_back_and_frees_the_nights` |
| Nobody else can see or change a trip                                | `test_nobody_else_can_see_or_change_a_trip`                    |
| A trip still opens when its home was paused later                   | Not tested                                                     |

## Where it lives

- **Pages:** `/trips`, `/trips/[id]`
- **API:** `listTrips`, `getTrip`, `cancelBooking`
- **Errors:** `booking_not_found`, `cannot_cancel`, `refund_changed`
- **Tables:** `bookings`, `payments`
- **Code:** `features/trips`; API `bookings`, `pricing/refunds.py`
