# 1. Two services, one database, one contract

**Status:** accepted

## Decision

- Next.js serves the interface and owns sign-in. FastAPI owns business rules, AI and data.
- The web app calls the API with a five-minute signed token. The API checks it against the web app's public keys and never sees a password or session cookie.
- TypeScript types are generated from the API's OpenAPI document.
- Both deploy as services in one Vercel project. The API is reachable privately, apart from chosen public paths.

## Why

Python has the richest AI tooling, and React with Next.js gives fast, server-rendered pages. Generated types remove the usual cost of using two languages.

## Trade-offs

- Two runtimes to install, and an extra network hop on each request.
- Vercel Services is in beta. The fallback is two Vercel projects, or the API's Dockerfile on any container host.
- A revoked session can keep API access until its token expires, at most five minutes.
