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
| Feature flags  | [Below](#feature-flags) | On, off                                                                   |
| Theme          | Device, or `data-theme` | Light, dark                                                               |

## Feature flags

Read in one place, [flags.ts](../../apps/web/src/lib/flags.ts), from the web app's settings. Changing one needs a restart, not a new build. Browser tests ending in `.flag.spec.ts` run with every flag on.

| Flag                                            | Default | On                             | Off                                                                | Owner | Remove when                                                                |
| ----------------------------------------------- | ------- | ------------------------------ | ------------------------------------------------------------------ | ----- | -------------------------------------------------------------------------- |
| `enableImageCarousel` (`ENABLE_IMAGE_CAROUSEL`) | Off     | A home's photos are a carousel | A home's photos are a grid of five, or one photo when it has fewer | Web   | The carousel has been on for everyone for a month. Then delete `PhotoGrid` |
