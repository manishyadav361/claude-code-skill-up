# Booking

## What people can do

- Reserve dates, see the price by line, enter contact details and pay with a pretend payment.
- Get confirmed at once, or wait for the host, depending on the home.

## Conditions

- Signed in, the home is listed, the dates are free, the group fits, and it isn't your own home.

## States

See the [life of a booking](../walkthroughs/booking.md) for the picture. "Upcoming", "staying" and "completed" are not stored: they are a confirmed booking seen on different days, in India's time zone.

| From      | To                 | When                     | Money back                |
| --------- | ------------------ | ------------------------ | ------------------------- |
| held      | confirmed          | Paid, home books at once | None                      |
| held      | requested          | Paid, host answers first | None                      |
| held      | expired            | 15 minutes pass          | Nothing was taken         |
| requested | confirmed          | Host accepts             | None                      |
| requested | declined           | Host declines            | All                       |
| requested | expired            | 24 hours pass            | All                       |
| confirmed | cancelled by guest | Before check-in day      | [By the policy](trips.md) |
| confirmed | cancelled by host  | Before check-in day      | All                       |

## Limits

| Limit                        | Value                      | Where                                                                 |
| ---------------------------- | -------------------------- | --------------------------------------------------------------------- |
| Hold                         | 15 minutes                 | [bookings/service.py](../../apps/api/app/modules/bookings/service.py) |
| Host's time to answer        | 24 hours                   | same                                                                  |
| Holds on other homes at once | 3                          | same                                                                  |
| Tax                          | 5%                         | [pricing/service.py](../../apps/api/app/modules/pricing/service.py)   |
| Weekend price                | Friday and Saturday nights | same                                                                  |

## Edge cases to keep

| Case                                                            | Proof                                                                                        |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Fifty people reserving the same dates make one booking          | `test_fifty_people_reserving_at_once_makes_one_booking`                                      |
| The database itself refuses overlapping nights                  | `test_the_database_itself_refuses_an_overlap`                                                |
| Pressing Reserve or Pay twice does nothing extra                | `test_pressing_reserve_twice_keeps_one_hold`, `test_paying_twice_charges_once`               |
| Choosing new dates at the same home lets go of the old hold     | `test_changing_dates_lets_go_of_the_first_ones`                                              |
| A payment that lands late takes the nights back, or is refunded | `test_takes_the_nights_back_if_they_are_still_free`, `test_refunds_if_someone_else_has_them` |
| A declined payment can be tried again during the hold           | `test_a_declined_payment_can_be_tried_again`                                                 |
| Price and refund terms stay as they were when booked            | Not tested                                                                                   |
| Hearing about the same payment twice changes nothing            | `test_the_same_event_twice_changes_nothing`                                                  |

## Where it lives

- **Pages:** `/book/[id]`
- **API:** `createBooking`, `payForBooking`
- **Errors:** `own_home`, `too_many_holds`, `dates_taken`, `hold_ended`, `payment_declined`
- **Tables:** `bookings`, `calendar_entries`, `payments`, `payment_events`
- **Code:** `features/booking`; API `bookings`, `payments`, `pricing`, `availability`

Payments are pretend. A real provider is one more class in `payments/providers.py`.
