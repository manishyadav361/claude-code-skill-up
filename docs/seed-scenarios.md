# Sample data

`pnpm db:seed` loads made-up people and homes. `pnpm db:reset` starts again, and only works on a local database.
The same day always gives the same data. Dates are relative to today, so calendars never go stale.

| What     | Amount                                   |
| -------- | ---------------------------------------- |
| People   | 100: 65 guests, 25 hosts, 10 who do both |
| Homes    | 300 in 13 places                         |
| Bookings | About 9,400, in every state              |
| Reviews  | About 2,000, each after a finished stay  |

| To see                    | Open                                                          |
| ------------------------- | ------------------------------------------------------------- |
| The home from the designs | Search Kumarakom: "Lake house with a private deck"            |
| A home with no reviews    | Any card marked "New"                                         |
| Taken dates               | Any home's calendar: crossed-out days                         |
| Too many guests           | Any home, with `&guests=16` added to a dated address          |
| Nothing found             | Search any place, then choose several filters and a low price |

## Sign in as someone

The sign-in page lists these people, but only when the app runs at `localhost`.
Their passwords are worked out from your own secret, so there is nothing to look up or leak.

| Person     | What they show                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Asha Rao   | A guest who is staying now, booked, waiting, declined, cancelled (by either side), and completed |
| Anu Thomas | The host of the lake house and four other homes, with bookings and earnings                      |
| Meera Nair | A host who also travels, with two requests to answer until the evening after seeding             |
| Kabir Sen  | Someone new, with nothing yet                                                                    |

Sample homes share 13 photos, credited in the design system. Messages and wishlists join in a later phase.

The rules live in [`build.py`](../apps/api/seed/build.py) and the words in [`content.py`](../apps/api/seed/content.py).
