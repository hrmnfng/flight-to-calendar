# Flight to Calendar

A tiny static web app: enter a flight number and pick a date, then add it to
your calendar in one click. Works with Google Calendar (Gmail) and Outlook,
plus an `.ics` download for Apple Calendar and everything else.

No backend, no build step, no data collection — everything runs client-side
in the browser.

## Usage

Open `index.html` (locally or via GitHub Pages), enter a flight number,
choose the day/month/year from the dropdowns, and click **Create Calendar
Event**. Then click **Add to Google Calendar**, **Add to Outlook**, or
**Download .ics**.

## Hosting on GitHub Pages

Deployment is automated via `.github/workflows/deploy.yml`, which runs on
every push to `main` and can also be triggered manually.

One-time setup:

1. Go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to `GitHub Actions`.
3. The workflow will publish the site at `https://<username>.github.io/<repo>/`
   on the next push to `main`, or immediately via **Actions → Deploy GitHub
   Pages → Run workflow**.

## Files

- `index.html` — page markup and form
- `style.css` — styling
- `script.js` — dropdown population, date math, and calendar link/`.ics` generation
- `.github/workflows/deploy.yml` — deploys to GitHub Pages on push to `main` or manual dispatch

## Contributing

`main` is the default branch and is protected — all changes go through a
feature branch and a pull request, no direct commits to `main`.
