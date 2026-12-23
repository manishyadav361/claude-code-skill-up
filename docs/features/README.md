# What Tarry supports

Every rule a change or a migration must keep. Plain words here; the code is the truth.
Change behaviour, and this changes with it: the `update-feature-map` skill explains how, and `pnpm check:docs` finds gaps.

| Area                      | In one line                                          | Ready |
| ------------------------- | ---------------------------------------------------- | ----- |
| [Browsing](browsing.md)   | Find homes by place, dates, map and filters          | Yes   |
| [Accounts](accounts.md)   | Join, sign in, sign out, demo people                 | Yes   |
| [Booking](booking.md)     | Hold dates, pay, wait for the host if needed         | Yes   |
| [Trips](trips.md)         | See stays, get arrival details, cancel for a refund  | Yes   |
| [Hosting](hosting.md)     | Add homes, set prices, answer requests, see earnings | Yes   |
| [Platform](platform.md)   | Settings, errors, health, themes                     | Yes   |
| Wishlists, messages, AI … | See the [roadmap](../roadmap.md)                     | No    |

## What decides behaviour

| Kind           | Where                   | Values                                                                    |
| -------------- | ----------------------- | ------------------------------------------------------------------------- |
| Signed in      | Session, then token     | Signed out, signed in                                                     |
| Role           | Worked out each time    | Guest and host are not account types: owning a home makes a host          |
| Home status    | `listings.status`       | draft, listed, paused                                                     |
| Booking status | `bookings.status`       | held, requested, confirmed, declined, expired, cancelled by guest or host |
| Booking style  | Each home               | Books at once, or the host answers first                                  |
| Settings       | [Platform](platform.md) | Addresses, database, environment                                          |
| Theme          | Device, or `data-theme` | Light, dark                                                               |

## Feature flags

There are none yet. Add a row for each new one.

| Flag | Default | On  | Off | Owner | Remove when |
| ---- | ------- | --- | --- | ----- | ----------- |
