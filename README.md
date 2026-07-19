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

1. Push this repo to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to `Deploy from a branch`.
4. Pick the branch (e.g. `main`) and folder `/ (root)`, then **Save**.
5. GitHub will publish the site at `https://<username>.github.io/<repo>/`.

## Files

- `index.html` — page markup and form
- `style.css` — styling
- `script.js` — dropdown population, date math, and calendar link/`.ics` generation
