# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page static web app with no backend and no build step. A user enters
a flight number and picks a date (via day/month/year dropdowns), the app
looks up the real flight schedule from a flight-data API, and generates
one-click "add to calendar" links for Google Calendar and Outlook, plus an
`.ics` file download. All logic runs client-side in the browser — there is no
server-side code; GitHub Actions only injects a config value at deploy time
(see "API key handling" below).

## Running locally

There is no build step or package manager — just serve the static files:

```bash
python3 -m http.server 8811
```

Then open `http://localhost:8811/index.html`. Copy `config.example.js` to
`config.js` and put a real RapidAPI key in it first, or flight lookups will
fail with a "missing API key" error (`config.js` is gitignored).

There is no automated test suite. When verifying changes, drive the actual
form in a browser (headless Chromium via Playwright) rather than relying on
static inspection — and mock the AeroDataBox network call with
`page.route('**aerodatabox.p.rapidapi.com/**', ...)` rather than hitting the
real API, both to avoid burning quota and to avoid needing a real key. Check
scenarios beyond the single-flight happy path: zero results, multiple
results (the choice-list UI), and a 401/429 response from the mocked route.

## Architecture

The app is split into a provider-agnostic domain layer and a
provider-specific adapter, specifically so the flight-data source can be
swapped later without touching the UI or calendar-generation code:

- `index.html` / `style.css` — markup and presentation only, no logic.
- `providers/aerodatabox-provider.js` — the **only** file that knows
  AeroDataBox's request/response shape. Exposes `window.AeroDataBoxProvider.lookup(flightNumber, isoDate, apiKey)`,
  which calls `GET https://aerodatabox.p.rapidapi.com/flights/number/{number}/{date}?dateLocalRole=Departure`
  and maps the raw JSON into the app's normalized `FlightInfo` shape (see
  below). Returns an empty array when no flight matches; throws an `Error`
  with a `.code` of `unauthorized` / `rate_limited` / `request_failed` for
  actual failures, so callers can react without knowing provider internals.
- `flight-service.js` — the seam the rest of the app depends on:
  `window.FlightService.lookup(flightNumber, isoDate)`. Resolves the API key
  from `window.APP_CONFIG`, delegates to whichever provider is wired up as
  `ACTIVE_PROVIDER` (currently `AeroDataBoxProvider`), and caches results in
  `localStorage` for an hour keyed by `flightNumber|isoDate` — this exists
  specifically to avoid burning AeroDataBox's free-tier quota (2,400
  requests/month) on repeat submits of the same query. **To switch data
  providers**: write a new adapter module with the same `lookup()` signature
  and normalized return shape, then change `ACTIVE_PROVIDER` here — nothing
  in `script.js` or `calendar-links.js` needs to change.
- `calendar-links.js` — pure functions operating only on the normalized
  `FlightInfo` shape: `buildTitle`, `buildDescription`, `buildLocation`,
  `buildGoogleUrl`, `buildOutlookUrl`, `buildIcs`, `formatDuration`. No
  provider-specific knowledge lives here.
- `script.js` — UI orchestration only: populates the day/month/year dropdowns
  (year range generated dynamically as current year − 1 through + 2), wires
  the form submit handler to `FlightService.lookup`, renders the
  loading/error/multi-match/result states, and wires the result buttons to
  `CalendarLinks` functions and an `.ics` blob download.

### The normalized `FlightInfo` shape

```
{
  flightNumber: string,
  airlineName: string | null,
  aircraftModel: string | null,
  status: string | null,
  departure: { airportIata, airportName, city, timeZoneIana, terminal, gate, timeUtc: Date } | null,
  arrival:   { airportIata, airportName, city, timeZoneIana, terminal, gate, timeUtc: Date } | null,
}
```

`timeUtc` is always a real UTC instant (parsed defensively in the adapter,
since AeroDataBox's `scheduledTime.utc` strings aren't consistently
ISO-8601 — see `parseUtcDateTime` in the provider file). Calendar events are
built from these UTC instants directly (not all-day events), so Google,
Outlook, and `.ics` outputs are all timezone-unambiguous by construction.
The UI separately formats `timeUtc` into each airport's local time for
display using `timeZoneIana` + `Intl.DateTimeFormat`.

A flight number can resolve to more than one matching flight (e.g. multiple
legs same day); `FlightService.lookup` always returns an array, and
`script.js` shows a choice list when there's more than one result.

## API key handling

GitHub Pages is pure static hosting with no server to keep a secret on, so
the API key inevitably ends up shipped in the browser-facing JS and is
visible to any visitor who opens dev tools. The `RAPIDAPI_KEY` GitHub Actions
secret is injected into a generated `config.js` at deploy time purely to
keep the key out of git history/repo source — it is **not** hidden from site
visitors. Don't treat this as a real secret boundary; see README.md's "API
key setup" section for the full tradeoff and rotation notes.

## Deployment

Deployed via GitHub Pages, serving directly from the repository root — there
is no `dist` or build output directory. `.github/workflows/deploy.yml` runs
on push to `main` or manual `workflow_dispatch`, generates `config.js` from
the `RAPIDAPI_KEY` secret, then uploads and deploys the whole repo root as
the Pages artifact. See README.md for the one-time Pages/secret setup steps.

## Branch/PR policy

`main` is the default branch and is protected: never commit directly to it.
All changes go through a feature branch and a pull request.
