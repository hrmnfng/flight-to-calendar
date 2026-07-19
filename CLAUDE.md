# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page static web app with no backend and no build step. A user enters a
flight number and picks a date (via day/month/year dropdowns), and the app
generates one-click "add to calendar" links for Google Calendar and Outlook,
plus an `.ics` file download for other calendar clients. All logic runs
client-side in the browser; there is no server, API key, or flight-data lookup.

## Running locally

There is no build step or package manager — just serve the three static files:

```bash
python3 -m http.server 8811
```

Then open `http://localhost:8811/index.html`. Opening `index.html` directly via
`file://` also works since there are no server-side dependencies.

There is no automated test suite. When verifying changes, drive the actual
form in a browser (e.g. headless Chromium via Playwright) rather than relying
on static inspection: fill in the flight number and date dropdowns, submit,
and check that the generated Google/Outlook links and `.ics` content contain
the expected date and title.

## Architecture

- `index.html` — form markup only (flight number input + day/month/year
  `<select>` elements). No inline logic.
- `style.css` — presentation only.
- `script.js` — all behavior, in a single IIFE:
  - `populateDropdowns()` fills the day/month/year selects on load and
    defaults them to today's date. The year range is generated dynamically
    (current year − 1 through + 2), not hardcoded.
  - The form submit handler builds a title/description from the flight
    number and selected date, then constructs three outputs from that same
    date data: a Google Calendar `render` URL, an Outlook `deeplink/compose`
    URL, and an in-memory `.ics` file (via `Blob` + `URL.createObjectURL`,
    triggered through a synthetic anchor click).
  - All three calendar formats are **all-day events**, so date math
    consistently uses an exclusive end date (`nextDay()` computes
    start + 1 day) — Google and `.ics` both expect `DTEND`/`dates` end to be
    exclusive; Outlook's deeplink is given the same start/end day with
    `allday=true`.
  - Date components are handled as zero-padded strings/numbers throughout
    (`pad()`) rather than relying on `Date` object formatting, to keep the
    three output formats (Google's `YYYYMMDD`, Outlook's `YYYY-MM-DD`, and
    ICS's `YYYYMMDD`) trivially derivable from the same `{year, month, day}`
    shape.

## Deployment

Deployed via GitHub Pages, serving directly from the repository root — there
is no `dist` or build output directory. See README.md for the Pages setup
steps.

## Branch/PR policy

`main` is the default branch and is protected: never commit directly to it.
All changes go through a feature branch and a pull request.
