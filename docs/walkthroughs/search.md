# Life of a search

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Next.js
  participant A as FastAPI
  participant D as Postgres
  B->>W: GET /search?place=kumarakom&check_in=…
  W->>W: Check the address, drop anything invalid
  par
    W->>A: GET /v1/homes (one page)
    W->>A: GET /v1/homes/pins (the whole map)
  end
  A->>D: Place, dates, guests, price and amenities in one query
  A-->>W: Cards and pins with ready-made price text
  W-->>B: Page streams in
  B->>B: Load the map library and draw prices
```

1. **The address is the search.** [`parseSearch`](../../apps/web/src/features/search/search-query.ts) checks it against the generated schema, so a shared or hand-edited link never breaks the page.
2. [`searchHomes` and `getPins`](../../apps/web/src/features/search/api.ts) are never cached, because a home can be booked at any moment. The list of places is cached for hours.
3. The [listings module](../../apps/api/app/modules/listings/repository.py) leaves out homes with taken nights inside the same query, so page counts are right.
4. [`HomeMap`](../../apps/web/src/features/search/components/HomeMap.tsx) gives prices to the best matches that fit. The others become dots.
5. Moving the map replaces `bounds` in the address, and the same steps run again.

**Private by design:** the API only sends a point near each home. The exact location never leaves the database.

**Map tiles** come from OpenFreeMap, which is free and needs no key. It has no uptime promise, so the list works without it. To change provider, edit [`map.ts`](../../apps/web/src/lib/map.ts).
