const departureDraft = {
  checklistId: null,
  departureISO: null
};

const checklistList = document.querySelector("#checklist-list");
const selectScreen = document.querySelector("#screen-select");
const departureScreen = document.querySelector("#screen-departure");
const selectedTripName = document.querySelector("#selected-trip-name");
const dateInput = document.querySelector("#departure-date");
const timeInput = document.querySelector("#departure-time");
const startPackingButton = document.querySelector("#start-packing");
const saveCalendarButton = document.querySelector("#save-calendar");
const countdownPill = document.querySelector("#countdown-pill");
const countdownText = document.querySelector("#countdown-text");
const checklistCountdownText = document.querySelector("#checklist-countdown-text");
const departureForm = document.querySelector("#departure-form");

let selectedTrip = null;
let savedCalendarEventKey = null;

function createCalendarIcs() {
  const checklist = checklists.find((entry) => entry.id === departureDraft.checklistId);
  if (!checklist || !departureDraft.departureISO || !dateInput.value || !timeInput.value) {
    throw new Error("A trip and a valid departure date and time are required to create a calendar event.");
  }

  const [year, month, day] = dateInput.value.split("-").map(Number);
  const [hour, minute] = timeInput.value.split(":").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const formatDateTime = (date) => (
    `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(date.getUTCDate()).padStart(2, "0")}`
    + `T${String(date.getUTCHours()).padStart(2, "0")}${String(date.getUTCMinutes()).padStart(2, "0")}00`
  );
  const escapeText = (text) => text
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
  const dtstamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const eventId = `${departureDraft.checklistId}-${Date.now()}@packngo.local`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PacknGo//Calendar Event//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${eventId}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${formatDateTime(start)}`,
    `DTEND:${formatDateTime(end)}`,
    `SUMMARY:${escapeText(`PacknGo — ${checklist.name} departs`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT30M",
    `DESCRIPTION:${escapeText("30 minutes to go — finish packing!")}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];

  return `${lines.join("\r\n")}\r\n`;
}

function downloadCalendarEvent() {
  const calendarFile = new Blob([createCalendarIcs()], { type: "text/calendar;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(calendarFile);
  const downloadLink = document.createElement("a");
  const dateStamp = dateInput.value.replace(/-/g, "");

  downloadLink.href = downloadUrl;
  downloadLink.download = `packngo-${departureDraft.checklistId}-${dateStamp}.ics`;
  downloadLink.hidden = true;
  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

  savedCalendarEventKey = `${departureDraft.checklistId}|${departureDraft.departureISO}`;
  saveCalendarButton.textContent = "Saved to calendar ✓ set your 30-min alert there too";
  saveCalendarButton.classList.add("calendar-button--saved");
}

function openDepartureScreen(tripId) {
  selectedTrip = checklists.find((checklist) => checklist.id === tripId);
  if (!selectedTrip) {
    return;
  }

  if (currentTrip && currentTrip.checklistId !== selectedTrip.id) {
    currentTrip = null;
    checklistState.tripId = null;
  }

  if (currentTrip && currentTrip.checklistId === selectedTrip.id) {
    departureDraft.checklistId = currentTrip.checklistId;
    departureDraft.departureISO = currentTrip.departureISO;
    setDepartureInputsFromISO(currentTrip.departureISO);
    initializeChecklistStateForTrip(currentTrip);
  } else {
    departureDraft.checklistId = selectedTrip.id;
    departureDraft.departureISO = null;
    dateInput.value = "";
    timeInput.value = "";
  }

  selectedTripName.textContent = selectedTrip.name;
  const today = new Date();
  dateInput.min = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");
  departureForm.hidden = false;
  selectScreen.hidden = true;
  departureScreen.hidden = false;
  updateDeparture();
  replaceAppHistoryRoute({
    screen: "select",
    checklistId: selectedTrip.id
  });
  pushAppHistoryRoute({
    screen: "departure",
    checklistId: selectedTrip.id,
    tripId: currentTrip ? currentTrip.id : null,
    departureISO: departureDraft.departureISO
  });
  dateInput.focus();
}

function updateDeparture() {
  const date = dateInput.value;
  const time = timeInput.value;
  const departure = date && time ? new Date(`${date}T${time}`) : null;

  departureDraft.departureISO = departure && !Number.isNaN(departure.getTime())
    ? departure.toISOString()
    : null;

  startPackingButton.disabled = !departureDraft.departureISO;
  saveCalendarButton.disabled = !departureDraft.departureISO;
  countdownPill.hidden = !departureDraft.departureISO;

  const eventKey = departureDraft.departureISO
    ? `${departureDraft.checklistId}|${departureDraft.departureISO}`
    : null;
  if (savedCalendarEventKey !== eventKey) {
    savedCalendarEventKey = null;
    saveCalendarButton.textContent = "Save to calendar 📅";
    saveCalendarButton.classList.remove("calendar-button--saved");
  }

  if (departureDraft.departureISO) {
    updateCountdown();
  }

  const route = getAppHistoryRoute();
  if (route && route.screen === "departure" && route.checklistId === departureDraft.checklistId) {
    replaceAppHistoryRoute({
      screen: "departure",
      checklistId: route.checklistId,
      tripId: route.tripId,
      departureISO: departureDraft.departureISO
    });
  }
}

function setDepartureInputsFromISO(departureISO) {
  const departure = new Date(departureISO);
  dateInput.value = [
    departure.getFullYear(),
    String(departure.getMonth() + 1).padStart(2, "0"),
    String(departure.getDate()).padStart(2, "0")
  ].join("-");
  timeInput.value = `${String(departure.getHours()).padStart(2, "0")}:${String(departure.getMinutes()).padStart(2, "0")}`;
  updateDeparture();
}

function updateCountdown() {
  if (!departureDraft.departureISO) {
    return;
  }

  const remainingMinutes = Math.max(
    0,
    Math.floor((new Date(departureDraft.departureISO).getTime() - Date.now()) / 60000)
  );
  const days = Math.floor(remainingMinutes / 1440);
  const hours = Math.floor((remainingMinutes % 1440) / 60);
  const minutes = remainingMinutes % 60;

  const countdown = days > 0
    ? `Departing in ${days}d ${hours}h`
    : `Departing in ${hours}h ${minutes}m`;
  countdownText.textContent = countdown;
  checklistCountdownText.textContent = countdown;
}

checklistList.querySelectorAll(".trip-card").forEach((card) => {
  card.tabIndex = 0;
  card.setAttribute("role", "button");
});

checklistList.addEventListener("click", (event) => {
  const card = event.target.closest(".trip-card");
  if (!card) {
    return;
  }

  const trip = checklists.find((checklist) => card.getAttribute("aria-labelledby") === `${checklist.id}-title`);
  if (trip) {
    openDepartureScreen(trip.id);
  }
});

checklistList.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  const card = event.target.closest(".trip-card");
  if (!card) {
    return;
  }

  event.preventDefault();
  card.click();
});

document.querySelector("#back-to-select").addEventListener("click", () => {
  navigateBackInApp();
});

dateInput.addEventListener("input", updateDeparture);
timeInput.addEventListener("input", updateDeparture);
saveCalendarButton.addEventListener("click", downloadCalendarEvent);

window.setInterval(updateCountdown, 60000);
