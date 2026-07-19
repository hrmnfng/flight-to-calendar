// Pure functions that turn a normalized FlightInfo (see flight-service.js)
// into calendar payloads. Knows nothing about AeroDataBox or any other
// provider — only the FlightInfo shape.
window.CalendarLinks = (function () {
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // "20260719T143000Z"
  function toCompactUtc(date) {
    return (
      `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
      `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
    );
  }

  // "2026-07-19T14:30:00Z"
  function toIsoUtc(date) {
    return date.toISOString().replace(/\.\d{3}Z$/, "Z");
  }

  // RFC 5545 §3.3.11: backslash, semicolon, comma, and newline must be
  // escaped in TEXT values (SUMMARY, DESCRIPTION, LOCATION).
  function escapeIcsText(value) {
    return String(value)
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\n/g, "\\n");
  }

  function formatDuration(startUtc, endUtc) {
    if (!startUtc || !endUtc) return null;
    const totalMinutes = Math.round((endUtc.getTime() - startUtc.getTime()) / 60000);
    if (totalMinutes <= 0) return null;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${pad(minutes)}m`;
  }

  function buildTitle(flight) {
    const from = flight.departure ? flight.departure.airportIata || flight.departure.airportName : "?";
    const to = flight.arrival ? flight.arrival.airportIata || flight.arrival.airportName : "?";
    return `Flight ${flight.flightNumber}: ${from} → ${to}`;
  }

  function buildDescription(flight) {
    const lines = [];
    if (flight.airlineName) lines.push(flight.airlineName);
    if (flight.aircraftModel) lines.push(`Aircraft: ${flight.aircraftModel}`);
    if (flight.departure) {
      const parts = [flight.departure.airportName];
      if (flight.departure.terminal) parts.push(`Terminal ${flight.departure.terminal}`);
      if (flight.departure.gate) parts.push(`Gate ${flight.departure.gate}`);
      lines.push(`Departs: ${parts.join(", ")}`);
    }
    if (flight.arrival) {
      const parts = [flight.arrival.airportName];
      if (flight.arrival.terminal) parts.push(`Terminal ${flight.arrival.terminal}`);
      if (flight.arrival.gate) parts.push(`Gate ${flight.arrival.gate}`);
      lines.push(`Arrives: ${parts.join(", ")}`);
    }
    const duration = flight.departure && flight.arrival
      ? formatDuration(flight.departure.timeUtc, flight.arrival.timeUtc)
      : null;
    if (duration) lines.push(`Duration: ${duration}`);
    return lines.join("\n");
  }

  function buildLocation(flight) {
    if (!flight.departure) return "";
    return flight.departure.terminal
      ? `${flight.departure.airportName}, Terminal ${flight.departure.terminal}`
      : flight.departure.airportName;
  }

  function buildGoogleUrl(flight) {
    const title = buildTitle(flight);
    const description = buildDescription(flight);
    const location = buildLocation(flight);
    const start = toCompactUtc(flight.departure.timeUtc);
    const end = toCompactUtc(flight.arrival.timeUtc);

    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      `&text=${encodeURIComponent(title)}` +
      `&dates=${start}/${end}` +
      `&details=${encodeURIComponent(description)}` +
      `&location=${encodeURIComponent(location)}`
    );
  }

  function buildOutlookUrl(flight) {
    const title = buildTitle(flight);
    const description = buildDescription(flight);
    const location = buildLocation(flight);
    const start = toIsoUtc(flight.departure.timeUtc);
    const end = toIsoUtc(flight.arrival.timeUtc);

    return (
      "https://outlook.live.com/calendar/0/deeplink/compose" +
      "?path=/calendar/action/compose&rru=addevent" +
      `&startdt=${encodeURIComponent(start)}&enddt=${encodeURIComponent(end)}` +
      `&subject=${encodeURIComponent(title)}` +
      `&body=${encodeURIComponent(description)}` +
      `&location=${encodeURIComponent(location)}`
    );
  }

  function buildIcs(flight) {
    const title = escapeIcsText(buildTitle(flight));
    const description = escapeIcsText(buildDescription(flight));
    const location = escapeIcsText(buildLocation(flight));
    const start = toCompactUtc(flight.departure.timeUtc);
    const end = toCompactUtc(flight.arrival.timeUtc);
    const now = new Date();
    const dtStamp = toCompactUtc(now);
    const uid = `${start}-${flight.flightNumber.replace(/\s+/g, "")}@flight-to-calendar`;

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Flight to Calendar//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${title}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
  }

  return { buildTitle, buildDescription, buildLocation, buildGoogleUrl, buildOutlookUrl, buildIcs, formatDuration };
})();
