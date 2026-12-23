# Browsing

## What people can do

- See places and homes on the front page, then search by place, dates and guests.
- Filter by kind of home, amenities, highest nightly price and free cancellation. Sort by best, price or rating.
- See results as a list and on a map. Moving the map searches that area.
- Open a home: photos, facts, reviews, taken dates, rough location, and the full price for chosen dates.
- Move through a home's photos by swiping, dragging, arrows, dots or arrow keys, when [`enableImageCarousel`](README.md#feature-flags) is on. "All photos" opens every photo either way.

## Conditions

- No sign-in needed.
- Only **listed** homes appear. A draft, paused or missing home shows "We can't find that page".
- Prices are the full total once dates are chosen, and the lowest nightly price before that.

## Limits

| Limit                      | Value                              | Where                                                                       |
| -------------------------- | ---------------------------------- | --------------------------------------------------------------------------- |
| Length of stay             | 1 to 60 nights                     | [listings/schemas.py](../../apps/api/app/modules/listings/schemas.py)       |
| Guests                     | 1 to 16, and the home's own limit  | same                                                                        |
| Homes on a page, and pages | 20 (50 at most), 100 pages         | same                                                                        |
| "In this place" reaches    | 20 km                              | [listings/repository.py](../../apps/api/app/modules/listings/repository.py) |
| Pins on the map            | 300                                | same                                                                        |
| Dots on the photo carousel | 5 at once; the row slides for more | [PhotoCarousel.tsx](../../packages/ui/src/components/PhotoCarousel.tsx)     |
| Calendar shown             | 365 days                           | [listings/service.py](../../apps/api/app/modules/listings/service.py)       |

## Edge cases to keep

| Case                                                         | Proof                                                 |
| ------------------------------------------------------------ | ----------------------------------------------------- |
| Check-out day is free for the next guest to arrive           | `test_taken_homes_are_left_out_until_checkout_day`    |
| Sorting by price uses the same totals people see             | `test_price_order_matches_the_totals_people_see`      |
| A map area replaces the place                                | `test_a_map_area_replaces_the_place`                  |
| The exact address and point never leave the public API       | `test_private_details_never_leave_the_public_api`     |
| Taken dates don't say whether it was a booking or a block    | `test_the_calendar_does_not_say_why_nights_are_taken` |
| One perfect review doesn't beat many good ones in "best"     | Not tested                                            |
| Filters live in the address, so a link or reload keeps them  | `browse.spec.ts`                                      |
| With the carousel flag off, a home keeps its photo grid      | `browse.spec.ts`                                      |
| The carousel stops at both ends and never plays by itself    | `components.test.tsx`                                 |
| A finger moving up or down over the photos scrolls the page  | `carousel.flag.spec.ts`                               |
| Only the first two photos load before anyone moves           | `carousel.flag.spec.ts`                               |
| Nothing slides when reduced motion is on                     | `carousel.flag.spec.ts`                               |
| A home taken off while its page was cached shows "not found" | `host.spec.ts`                                        |

## Where it lives

- **Pages:** `/`, `/search`, `/homes/[id]`
- **API:** `searchHomes`, `listHomePins`, `listPlaces`, `getHome`, `getHomeCalendar`, `getHomeQuote`
- **Errors:** `place_not_found`, `home_not_found`, `dates_taken`, `too_many_guests`
- **Tables:** `places`, `listings`, `listing_photos`, `reviews`
- **Code:** `features/search`, `features/home`; API `listings`, `reviews`
