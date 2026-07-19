(function () {
  const daySelect = document.getElementById("day");
  const monthSelect = document.getElementById("month");
  const yearSelect = document.getElementById("year");
  const form = document.getElementById("flight-form");
  const flightInput = document.getElementById("flight-number");
  const result = document.getElementById("result");
  const resultFlight = document.getElementById("result-flight");
  const googleLink = document.getElementById("google-link");
  const outlookLink = document.getElementById("outlook-link");
  const icsButton = document.getElementById("ics-button");

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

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

  function nextDay(year, month, day) {
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + 1);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate()
    };
  }

  function buildIcs(flightNumber, start, end, description) {
    const dtStart = `${start.year}${pad(start.month)}${pad(start.day)}`;
    const dtEnd = `${end.year}${pad(end.month)}${pad(end.day)}`;
    const now = new Date();
    const dtStamp =
      `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
      `T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
    const uid = `${dtStart}-${flightNumber.replace(/\s+/g, "")}@flight-to-calendar`;

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Flight to Calendar//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:Flight ${flightNumber}`,
      `DESCRIPTION:${description}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const flightNumber = flightInput.value.trim().toUpperCase();
    if (!flightNumber) return;

    const year = Number(yearSelect.value);
    const month = Number(monthSelect.value);
    const day = Number(daySelect.value);

    const start = { year, month, day };
    const end = nextDay(year, month, day);

    const humanDate = `${MONTHS[month - 1]} ${day}, ${year}`;
    const title = `Flight ${flightNumber}`;
    const description = `Flight ${flightNumber} on ${humanDate}`;

    const startCompact = `${start.year}${pad(start.month)}${pad(start.day)}`;
    const endCompact = `${end.year}${pad(end.month)}${pad(end.day)}`;
    const startIso = `${start.year}-${pad(start.month)}-${pad(start.day)}`;

    const googleUrl =
      "https://calendar.google.com/calendar/render" +
      "?action=TEMPLATE" +
      `&text=${encodeURIComponent(title)}` +
      `&dates=${startCompact}/${endCompact}` +
      `&details=${encodeURIComponent(description)}`;

    const outlookUrl =
      "https://outlook.live.com/calendar/0/deeplink/compose" +
      "?path=/calendar/action/compose&rru=addevent" +
      `&startdt=${startIso}&enddt=${startIso}` +
      "&allday=true" +
      `&subject=${encodeURIComponent(title)}` +
      `&body=${encodeURIComponent(description)}`;

    googleLink.href = googleUrl;
    outlookLink.href = outlookUrl;
    resultFlight.textContent = title;

    icsButton.onclick = function () {
      const icsContent = buildIcs(flightNumber, start, end, description);
      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `flight-${flightNumber}-${startCompact}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    result.classList.remove("hidden");
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  populateDropdowns();
})();
