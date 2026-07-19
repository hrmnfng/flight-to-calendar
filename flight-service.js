// Provider-agnostic seam. Everything else in the app (UI in script.js,
// calendar-links.js) only ever deals with the normalized FlightInfo shape
// below and never touches a specific provider's API or field names.
//
// FlightInfo:
// {
//   flightNumber: string,
//   airlineName: string | null,
//   aircraftModel: string | null,
//   status: string | null,
//   departure: { airportIata, airportName, city, timeZoneIana, terminal, gate, timeUtc: Date } | null,
//   arrival:   { airportIata, airportName, city, timeZoneIana, terminal, gate, timeUtc: Date } | null,
// }
//
// To switch flight-data providers: implement a `lookup(flightNumber, isoDate, apiKey)`
// module like providers/aerodatabox-provider.js that resolves to FlightInfo[],
// then point ACTIVE_PROVIDER at it below.
window.FlightService = (function () {
  const ACTIVE_PROVIDER = window.AeroDataBoxProvider;
  const CACHE_KEY_PREFIX = "flight-lookup-cache:";
  const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour — avoids burning API quota on repeat lookups

  function cacheKey(flightNumber, isoDate) {
    return `${CACHE_KEY_PREFIX}${flightNumber}|${isoDate}`;
  }

  function readCache(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (Date.now() - entry.cachedAt > CACHE_TTL_MS) return null;
      return entry.flights.map((flight) => ({
        ...flight,
        departure: flight.departure && { ...flight.departure, timeUtc: new Date(flight.departure.timeUtc) },
        arrival: flight.arrival && { ...flight.arrival, timeUtc: new Date(flight.arrival.timeUtc) }
      }));
    } catch (e) {
      return null;
    }
  }

  function writeCache(key, flights) {
    try {
      localStorage.setItem(key, JSON.stringify({ cachedAt: Date.now(), flights }));
    } catch (e) {
      // localStorage unavailable or full — caching is a best-effort optimization, not required.
    }
  }

  // Returns a Promise<FlightInfo[]>.
  async function lookup(flightNumber, isoDate) {
    const key = cacheKey(flightNumber, isoDate);
    const cached = readCache(key);
    if (cached) return cached;

    const apiKey = window.APP_CONFIG && window.APP_CONFIG.RAPIDAPI_KEY;
    if (!apiKey || apiKey === "YOUR_RAPIDAPI_KEY_HERE") {
      const err = new Error(
        "No flight data API key is configured. See README.md for local dev setup."
      );
      err.code = "missing_key";
      throw err;
    }

    const flights = await ACTIVE_PROVIDER.lookup(flightNumber, isoDate, apiKey);
    writeCache(key, flights);
    return flights;
  }

  return { lookup };
})();
