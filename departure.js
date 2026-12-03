const tripState = {
  tripId: null,
  departureDateTime: null
};

const checklistList = document.querySelector("#checklist-list");
const selectScreen = document.querySelector("#screen-select");
const departureScreen = document.querySelector("#screen-departure");
const selectedTripName = document.querySelector("#selected-trip-name");
const dateInput = document.querySelector("#departure-date");
const timeInput = document.querySelector("#departure-time");
const startPackingButton = document.querySelector("#start-packing");
const countdownPill = document.querySelector("#countdown-pill");
const countdownText = document.querySelector("#countdown-text");
const departureForm = document.querySelector("#departure-form");
const placeholderCard = document.querySelector("#checklist-placeholder");

let selectedTrip = null;

function openDepartureScreen(tripId) {
  const isSameTrip = tripState.tripId === tripId;
  selectedTrip = checklists.find((checklist) => checklist.id === tripId);
  if (!selectedTrip) {
    return;
  }

  if (!isSameTrip) {
    tripState.tripId = selectedTrip.id;
    tripState.departureDateTime = null;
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
  placeholderCard.hidden = true;
  selectScreen.hidden = true;
  departureScreen.hidden = false;
  updateDeparture();
  dateInput.focus();
}

function updateDeparture() {
  const date = dateInput.value;
  const time = timeInput.value;
  const departure = date && time ? new Date(`${date}T${time}`) : null;

  tripState.departureDateTime = departure && !Number.isNaN(departure.getTime())
    ? departure.toISOString()
    : null;

  startPackingButton.disabled = !tripState.departureDateTime;
  countdownPill.hidden = !tripState.departureDateTime;

  if (tripState.departureDateTime) {
    updateCountdown();
  }
}

function updateCountdown() {
  if (!tripState.departureDateTime) {
    return;
  }

  const remainingMinutes = Math.max(
    0,
    Math.floor((new Date(tripState.departureDateTime).getTime() - Date.now()) / 60000)
  );
  const days = Math.floor(remainingMinutes / 1440);
  const hours = Math.floor((remainingMinutes % 1440) / 60);
  const minutes = remainingMinutes % 60;

  countdownText.textContent = days > 0
    ? `Departing in ${days}d ${hours}h`
    : `Departing in ${hours}h ${minutes}m`;
}

function showChecklistPlaceholder() {
  if (!tripState.tripId || !tripState.departureDateTime) {
    return;
  }

  const departure = new Date(tripState.departureDateTime);
  document.querySelector("#placeholder-trip-name").textContent = selectedTrip.name;
  document.querySelector("#placeholder-departure").textContent = departure.toLocaleString();
  departureForm.hidden = true;
  placeholderCard.hidden = false;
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
  departureScreen.hidden = true;
  selectScreen.hidden = false;
  const selectedCard = document.querySelector(`#${selectedTrip.id}-title`).closest(".trip-card");
  selectedCard.focus();
});

dateInput.addEventListener("input", updateDeparture);
timeInput.addEventListener("input", updateDeparture);
startPackingButton.addEventListener("click", showChecklistPlaceholder);

window.setInterval(updateCountdown, 60000);
