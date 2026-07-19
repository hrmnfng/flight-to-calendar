// AeroDataBox-specific adapter. Nothing outside this file should know the
// shape of AeroDataBox's JSON — it only ever hands back the normalized
// FlightInfo shape documented in flight-service.js. Swapping data providers
// means writing a new file like this one and pointing flight-service.js at it.
window.AeroDataBoxProvider = (function () {
  const API_HOST = "aerodatabox.p.rapidapi.com";

  function parseUtcDateTime(value) {
    if (!value) return null;
    let normalized = value.replace(" ", "T");
    if (!/[zZ]|[+-]\d\d:?\d\d$/.test(normalized)) {
      normalized += "Z";
    }
    return new Date(normalized);
  }

  function normalizeMovement(movement) {
    if (!movement) return null;
    const airport = movement.airport || {};
    return {
      airportIata: airport.iata || null,
      airportName: airport.name || airport.shortName || airport.iata || "Unknown airport",
      city: airport.municipalityName || null,
      timeZoneIana: airport.timeZone || null,
      terminal: movement.terminal || null,
      gate: movement.gate || null,
      timeUtc: parseUtcDateTime(movement.scheduledTime && movement.scheduledTime.utc)
    };
  }

  function normalizeFlight(raw) {
    return {
      flightNumber: (raw.number || "").replace(/\s+/g, ""),
      airlineName: (raw.airline && raw.airline.name) || null,
      aircraftModel: (raw.aircraft && raw.aircraft.model) || null,
      status: raw.status || null,
      departure: normalizeMovement(raw.departure),
      arrival: normalizeMovement(raw.arrival)
    };
  }

  // Returns a Promise<FlightInfo[]> (empty when no flight matches). Throws
  // an Error with a `code` property (`unauthorized` | `rate_limited` |
  // `request_failed`) for actual failures, so callers can show a specific
  // message without knowing provider internals.
  async function lookup(flightNumber, isoDate, apiKey) {
    const url =
      `https://${API_HOST}/flights/number/${encodeURIComponent(flightNumber)}/${isoDate}` +
      "?dateLocalRole=Departure";

    let response;
    try {
      response = await fetch(url, {
        headers: {
          "X-RapidAPI-Key": apiKey,
          "X-RapidAPI-Host": API_HOST
        }
      });
    } catch (networkError) {
      const err = new Error("Network error while contacting the flight data provider.");
      err.code = "request_failed";
      throw err;
    }

    if (response.status === 401 || response.status === 403) {
      const err = new Error("The flight data API key is missing or invalid.");
      err.code = "unauthorized";
      throw err;
    }
    if (response.status === 429) {
      const err = new Error("The flight data provider's request quota has been reached. Try again later.");
      err.code = "rate_limited";
      throw err;
    }
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      const err = new Error(`Flight data provider returned an unexpected error (HTTP ${response.status}).`);
      err.code = "request_failed";
      throw err;
    }

    const data = await response.json();
    const rawFlights = Array.isArray(data) ? data : data ? [data] : [];
    return rawFlights.map(normalizeFlight);
  }

  return { lookup };
})();
