# Flight to Calendar

A tiny static web app: enter a flight number and pick a date, and it looks up
the real flight schedule (departure/arrival airport, terminal, gate, times,
aircraft) and lets you add it to your calendar in one click. Works with
Google Calendar (Gmail) and Outlook, plus an `.ics` download for Apple
Calendar and everything else.

No backend server and no build step — the page calls the flight data API
directly from the browser, and GitHub Actions injects the API key at deploy
time (see [API key setup](#api-key-setup) — there's an important caveat).

## Usage

Open `index.html` (locally or via GitHub Pages), enter a flight number,
choose the day/month/year from the dropdowns, and click **Look Up Flight**.
If more than one matching flight is found, pick the right one from the list.
Then click **Add to Google Calendar**, **Add to Outlook**, or **Download
.ics**.

## Flight data

Flight schedules come from [AeroDataBox](https://rapidapi.com/aedbx-aedbx/api/aerodatabox)
via RapidAPI. The free tier has a hard cap of **2,400 requests/month**; the
app caches lookups in `localStorage` for an hour so repeat submissions of the
same flight/date don't count against the quota twice, but it's still worth
keeping an eye on usage in your RapidAPI dashboard.

### API key setup

**Important caveat:** GitHub Pages only serves static files — there is no
server to keep a secret on. The app's JavaScript has to call AeroDataBox
directly from the visitor's browser, so the API key ends up in the shipped
JS and is visible to anyone who opens dev tools / the network tab on the
live site. Injecting it via a GitHub Actions secret keeps it out of git
history and the repo source, but **does not** hide it from site visitors.
If you're concerned about that, the key can be rotated any time from your
RapidAPI dashboard.

To set it up:

1. Sign up at [RapidAPI](https://rapidapi.com/) and subscribe to the
   [AeroDataBox](https://rapidapi.com/aedbx-aedbx/api/aerodatabox) API
   (there's a free tier).
2. Copy your RapidAPI key.
3. In this repo, go to **Settings → Secrets and variables → Actions → New
   repository secret**, name it `RAPIDAPI_KEY`, and paste the key.
4. The deploy workflow generates `config.js` with that key baked in every
   time it runs — nothing else to do.

For local development, copy `config.example.js` to `config.js` and put your
own key in it. `config.js` is gitignored, so it's never committed.

## Hosting on GitHub Pages

Deployment is automated via `.github/workflows/deploy.yml`, which runs on
every push to `main` and can also be triggered manually.

One-time setup:

1. Go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to `GitHub Actions`.
3. Set up the `RAPIDAPI_KEY` secret (see above).
4. The workflow will publish the site at `https://<username>.github.io/<repo>/`
   on the next push to `main`, or immediately via **Actions → Deploy GitHub
   Pages → Run workflow**.

## Files

- `index.html` — page markup and form
- `style.css` — styling
- `script.js` — UI only: dropdown population, form handling, rendering
  results/errors/choices
- `flight-service.js` — provider-agnostic lookup service (caching, error
  normalization); the only thing `script.js` talks to for flight data
- `providers/aerodatabox-provider.js` — the AeroDataBox-specific adapter
  (API call + mapping its JSON into the app's normalized flight shape). To
  switch data providers later, write a new adapter here and point
  `flight-service.js` at it — nothing else needs to change.
- `calendar-links.js` — pure functions that turn a normalized flight into
  Google/Outlook links and `.ics` content
- `config.example.js` — template for `config.js` (gitignored), which holds
  the RapidAPI key
- `.github/workflows/deploy.yml` — deploys to GitHub Pages on push to `main`
  or manual dispatch, generating `config.js` from the `RAPIDAPI_KEY` secret

## Contributing

`main` is the default branch and is protected — all changes go through a
feature branch and a pull request, no direct commits to `main`.
