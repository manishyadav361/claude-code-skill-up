# Hosting

## What people can do

- Add a home in six steps, saving each one. List, pause, list again, or delete a draft.
- Add, order, describe and remove photos.
- Change the price of single nights, or block them. See two weeks across all homes.
- Accept, decline or cancel bookings. See each month's numbers, and export them as a file.
- See earnings by month and by home.

## Conditions

- Signed in. Any member can start a draft. Only the owner sees or changes a home, and anyone else gets "not found".
- To be listed, a home needs an address, a photo, a title, a description and both prices.

## States

| From   | To      | When                                 |
| ------ | ------- | ------------------------------------ |
| none   | draft   | Host adds a home                     |
| draft  | listed  | Host lists it and nothing is missing |
| draft  | deleted | Host deletes it, photos included     |
| listed | paused  | Host pauses                          |
| paused | listed  | Host lists it again                  |

## Limits

| Limit                         | Value                           | Where                                                               |
| ----------------------------- | ------------------------------- | ------------------------------------------------------------------- |
| Drafts for each host          | 10                              | [hosting/homes.py](../../apps/api/app/modules/hosting/homes.py)     |
| Distance from a covered place | 30 km, from 13 places           | same                                                                |
| Photos for each home          | 20                              | [hosting/schemas.py](../../apps/api/app/modules/hosting/schemas.py) |
| Title, description            | 5 to 50, 20 to 2,000 characters | same                                                                |
| Price for a night             | ₹100 to ₹100,000                | same                                                                |
| Cleaning                      | ₹0 to ₹50,000                   | same                                                                |
| Free cancellation             | 1 to 60 days, or none           | same                                                                |
| Photo file                    | JPEG, up to 4 MB                | [core/photos.py](../../apps/api/app/core/photos.py)                 |

## Edge cases to keep

| Case                                                                        | Proof                                                                  |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| A listed home can't lose something guests need                              | `test_a_listed_home_keeps_what_guests_need`                            |
| Pausing keeps bookings already made                                         | Not tested                                                             |
| Nights a guest has can't be blocked                                         | Not tested                                                             |
| Opening one night inside a longer block keeps the rest                      | `test_opening_one_night_keeps_the_rest_of_a_block`                     |
| A night's own price reaches search, sorting and the quote                   | `test_a_night_price_reaches_the_quote_the_search_and_its_order`        |
| The public map point stays put for small corrections, so it can't be traced | `test_the_public_point_ignores_small_corrections`                      |
| Photos lose the place they were taken                                       | `test_removes_the_place_a_photo_was_taken`                             |
| Photos changed in two windows: the second is told to reload                 | `test_photos_can_be_ordered_and_removed`                               |
| Payouts leave out tax, and shrink after a part refund                       | `test_the_payout_leaves_out_tax_and_a_cancelled_guest_gets_everything` |
| Names in the exported file can't run as formulas                            | `helpers.test.ts`                                                      |
| Changes to a listed home reach guests at once                               | `host.spec.ts`, for pausing                                            |

## Where it lives

- **Pages:** `/hosting`, `/hosting/reservations`, `/hosting/reservations/[id]`, `/hosting/reservations/export`, `/hosting/calendar`, `/hosting/earnings`, `/hosting/homes`, `/hosting/homes/new`, `/hosting/homes/[id]`, `/photos/[name]`
- **API, homes:** `listHostHomes`, `createHome`, `getHostHome`, `changeHome`, `deleteDraftHome`, `listHome`, `pauseHome`, `addHomePhoto`, `changeHomePhotos`, `getPhoto`
- **API, bookings:** `listReservations`, `getReservation`, `cancelReservation`, `acceptBooking`, `declineBooking`, `getHostCalendar`, `changeNights`, `getEarnings`
- **Errors:** `not_ready`, `must_stay_complete`, `not_a_draft`, `too_many_drafts`, `too_far`, `too_many_photos`, `photos_changed`, `photo_not_found`, `bad_photo`, `photo_too_large`, `nights_taken`, `not_waiting`
- **Tables:** `listings`, `listing_photos`, `night_prices`, `calendar_entries`, `bookings`
- **Code:** `features/hosting`; API `hosting`, `bookings`

Payouts are pretend, and photos are kept in a local folder until hosted storage is added.
