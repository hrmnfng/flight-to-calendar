(function () {
  const daySelect = document.getElementById("day");
  const monthSelect = document.getElementById("month");
  const yearSelect = document.getElementById("year");
  const form = document.getElementById("flight-form");
  const flightInput = document.getElementById("flight-number");
  const submitButton = document.getElementById("submit-button");
  const statusEl = document.getElementById("status");
  const choicesSection = document.getElementById("choices");
  const choicesList = document.getElementById("choices-list");
  const result = document.getElementById("result");
  const resultTitle = document.getElementById("result-title");
  const detailDeparture = document.getElementById("detail-departure");
  const detailArrival = document.getElementById("detail-arrival");
  const detailDuration = document.getElementById("detail-duration");
  const detailAircraft = document.getElementById("detail-aircraft");
  const googleLink = document.getElementById("google-link");
  const outlookLink = document.getElementById("outlook-link");
  const icsButton = document.getElementById("ics-button");

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // IATA flight number: 2-3 letter/digit airline code + 1-4 digit number + optional trailing letter suffix.
  const FLIGHT_NUMBER_PATTERN = /^[A-Z0-9]{2,3}[0-9]{1,4}[A-Z]?$/;

  const ERROR_MESSAGES = {
    missing_key: "No flight data API key is configured. See README.md for setup.",
    unauthorized: "The flight data API key is missing or invalid.",
    rate_limited: "The flight data provider's monthly quota has been reached. Try again later.",
    request_failed: "Couldn't reach the flight data provider. Check your connection and try again."
  };

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function populateDropdowns() {
    const today = new Date();

    for (let d = 1; d <= 31; d++) {
      const opt = document.createElement("option");
      opt.value = pad(d);
      opt.textContent = d;
      daySelect.appendChild(opt);
    }

    MONTHS.forEach((name, index) => {
      const opt = document.createElement("option");
      opt.value = pad(index + 1);
      opt.textContent = name;
      monthSelect.appendChild(opt);
    });

    const startYear = today.getFullYear() - 1;
    const endYear = today.getFullYear() + 2;
    for (let y = startYear; y <= endYear; y++) {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = String(y);
      yearSelect.appendChild(opt);
    }

    daySelect.value = pad(today.getDate());
    monthSelect.value = pad(today.getMonth() + 1);
    yearSelect.value = String(today.getFullYear());
  }

  function setStatus(message, kind) {
    if (!message) {
      statusEl.classList.add("hidden");
      statusEl.textContent = "";
      return;
    }
    statusEl.textContent = message;
    statusEl.className = `status ${kind || ""}`.trim();
  }

  function formatLocalTime(movement) {
    if (!movement || !movement.timeUtc) return "Unknown time";
    const opts = {
      weekday: "short", month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit"
    };
    if (movement.timeZoneIana) opts.timeZone = movement.timeZoneIana;
    try {
      return new Intl.DateTimeFormat(undefined, opts).format(movement.timeUtc);
    } catch (e) {
      return movement.timeUtc.toUTCString();
    }
  }

  function describeMovement(movement) {
    if (!movement) return "Unknown";
    const place = movement.airportIata
      ? `${movement.airportIata} — ${movement.airportName}`
      : movement.airportName;
    const extra = movement.terminal ? ` (Terminal ${movement.terminal})` : "";
    return `${place}${extra} · ${formatLocalTime(movement)}`;
  }

  function renderResult(flight) {
    choicesSection.classList.add("hidden");
    resultTitle.textContent = window.CalendarLinks.buildTitle(flight);
    detailDeparture.textContent = describeMovement(flight.departure);
    detailArrival.textContent = describeMovement(flight.arrival);

    const duration = window.CalendarLinks.formatDuration(
      flight.departure && flight.departure.timeUtc,
      flight.arrival && flight.arrival.timeUtc
    );
    detailDuration.textContent = duration || "Unknown";
    detailAircraft.textContent = flight.aircraftModel || "Unknown";

    googleLink.href = window.CalendarLinks.buildGoogleUrl(flight);
    outlookLink.href = window.CalendarLinks.buildOutlookUrl(flight);
    icsButton.onclick = function () {
      const icsContent = window.CalendarLinks.buildIcs(flight);
      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `flight-${flight.flightNumber}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    result.classList.remove("hidden");
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderChoices(flights) {
    result.classList.add("hidden");
    choicesList.innerHTML = "";
    flights.forEach((flight, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      const from = flight.departure ? (flight.departure.airportIata || flight.departure.airportName) : "?";
      const to = flight.arrival ? (flight.arrival.airportIata || flight.arrival.airportName) : "?";
      button.textContent = `${from} → ${to} · departs ${formatLocalTime(flight.departure)}`;
      button.addEventListener("click", function () {
        renderResult(flights[index]);
      });
      choicesList.appendChild(button);
    });
    choicesSection.classList.remove("hidden");
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const flightNumber = flightInput.value.trim().toUpperCase().replace(/\s+/g, "");
    if (!flightNumber) return;

    if (!FLIGHT_NUMBER_PATTERN.test(flightNumber)) {
      setStatus(`"${flightNumber}" doesn't look like a valid flight number (e.g. AA123).`, "error");
      return;
    }

    const isoDate = `${yearSelect.value}-${monthSelect.value}-${daySelect.value}`;

    result.classList.add("hidden");
    choicesSection.classList.add("hidden");
    setStatus(`Looking up ${flightNumber} on ${isoDate}…`);
    submitButton.disabled = true;

    try {
      const flights = await window.FlightService.lookup(flightNumber, isoDate);

      if (flights.length === 0) {
        setStatus(`No flight found for ${flightNumber} on ${isoDate}. Double check the flight number and date.`, "error");
      } else if (flights.length === 1) {
        setStatus(null);
        renderResult(flights[0]);
      } else {
        setStatus(`Found ${flights.length} matches — pick the right one below.`);
        renderChoices(flights);
      }
    } catch (err) {
      const message = ERROR_MESSAGES[err.code] || err.message || "Something went wrong looking up that flight.";
      setStatus(message, "error");
    } finally {
      submitButton.disabled = false;
    }
  });

  populateDropdowns();
})();
