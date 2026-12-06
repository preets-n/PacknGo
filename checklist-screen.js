const USER_CHECKLIST_TEMPLATES_STORAGE_KEY = "packngoUserChecklistTemplates";
const MAX_ACTIVE_TRIPS = 5;
const APP_HISTORY_STATE_KEY = "packngoNavigation";

const checklistView = document.querySelector("#screen-checklist");
const checklistCategoryList = document.querySelector("#checklist-categories");
const checklistTripName = document.querySelector("#checklist-trip-name");
const checklistCountdownPill = document.querySelector("#checklist-countdown-pill");
const packedCount = document.querySelector("#packed-count");
const packedPercentage = document.querySelector("#packed-percentage");
const checklistProgressbar = document.querySelector("#checklist-progressbar");
const checklistProgressFill = document.querySelector("#checklist-progress-fill");
const backToDepartureButton = document.querySelector("#back-to-departure");
const donePackingButton = document.querySelector("#done-packing");
const startNewTripButton = document.querySelector("#start-new-trip");
const savedStatus = document.querySelector("#saved-status");
const myTripsButton = document.querySelector("#my-trips-button");
const myTripsCount = document.querySelector("#my-trips-count");
const tripsOverlay = document.querySelector("#trips-overlay");
const tripsSheet = document.querySelector("#trips-sheet");
const tripsList = document.querySelector("#trips-list");
const tripsEmptyState = document.querySelector("#trips-empty-state");
const closeTripsButton = document.querySelector("#close-trips");
const tripCapOverlay = document.querySelector("#trip-cap-overlay");
const manageTripsButton = document.querySelector("#manage-trips");

const userChecklistTemplates = loadUserChecklistTemplates();

const checklistState = {
  tripId: null,
  checkedItemIds: new Set()
};

let savedStatusTimeout = null;

function getAppHistoryRoute(state = window.history.state) {
  return state && state[APP_HISTORY_STATE_KEY] ? state[APP_HISTORY_STATE_KEY] : null;
}

function replaceAppHistoryRoute(route) {
  const state = Object.assign({}, window.history.state || {});
  state[APP_HISTORY_STATE_KEY] = route;
  window.history.replaceState(state, "", window.location.href);
}

function pushAppHistoryRoute(route) {
  const state = Object.assign({}, window.history.state || {});
  state[APP_HISTORY_STATE_KEY] = route;
  window.history.pushState(state, "", window.location.href);
}

function navigateBackInApp() {
  const route = getAppHistoryRoute();
  if (!route || (route.screen === "select" && !route.sheet)) {
    return false;
  }

  window.history.back();
  return true;
}

function restoreAppHistoryRoute(route) {
  if ((!route || route.sheet !== "reminder") && !reminderOverlay.hidden) {
    minimizeReminderSheet();
  }

  if (!route || route.screen === "select") {
    const returningFromTripsSheet = !tripsOverlay.hidden;
    currentTrip = null;
    checklistState.tripId = null;
    departureDraft.checklistId = null;
    departureDraft.departureISO = null;
    dateInput.value = "";
    timeInput.value = "";
    updateDeparture();
    checklistCountdownPill.hidden = true;
    checklistCountdownText.textContent = "";
    departureForm.hidden = false;
    checklistView.hidden = true;
    departureScreen.hidden = true;
    selectScreen.hidden = false;
    tripCapOverlay.hidden = true;
    closeTripsSheet(false, true);
    window.dispatchEvent(new Event("packngo:leave-trip"));
    updateMyTripsButton();

    if (route && route.sheet === "trips") {
      showTripsSheet();
    } else if (returningFromTripsSheet) {
      myTripsButton.focus();
    } else {
      const selectedTitle = route && route.checklistId
        ? document.querySelector(`#${route.checklistId}-title`)
        : null;
      const selectedCard = selectedTitle
        ? selectedTitle.closest(".trip-card")
        : document.querySelector(".trip-card");
      if (selectedCard) {
        selectedCard.focus();
      }
    }
    return;
  }

  const checklist = checklists.find((entry) => entry.id === route.checklistId);
  if (route.screen === "departure" && checklist) {
    const trip = route.tripId ? trips.find((entry) => entry.id === route.tripId) : null;
    if (checklistState.tripId !== (trip ? trip.id : null)) {
      checklistState.tripId = null;
    }
    currentTrip = trip || null;
    selectedTrip = checklist;
    selectedTripName.textContent = checklist.name;
    departureDraft.checklistId = checklist.id;
    departureDraft.departureISO = route.departureISO || (trip ? trip.departureISO : null);
    const today = new Date();
    dateInput.min = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");
    if (departureDraft.departureISO) {
      setDepartureInputsFromISO(departureDraft.departureISO);
    } else {
      dateInput.value = "";
      timeInput.value = "";
      updateDeparture();
    }
    departureForm.hidden = false;
    checklistView.hidden = true;
    selectScreen.hidden = true;
    departureScreen.hidden = false;
    tripCapOverlay.hidden = true;
    closeTripsSheet(false, true);
    startPackingButton.focus();
    return;
  }

  if (route.screen === "checklist") {
    const trip = trips.find((entry) => entry.id === route.tripId);
    if (trip) {
      currentTrip = trip;
      checklistState.tripId = checklistState.tripId === trip.id ? trip.id : null;
      departureDraft.checklistId = trip.checklistId;
      departureDraft.departureISO = trip.departureISO;
      selectedTrip = checklists.find((entry) => entry.id === trip.checklistId);
      selectedTripName.textContent = selectedTrip.name;
      setDepartureInputsFromISO(trip.departureISO);
      tripCapOverlay.hidden = true;
      closeTripsSheet(false, true);
      displayChecklistScreen();
      return;
    }
  }

  const landingRoute = { screen: "select" };
  replaceAppHistoryRoute(landingRoute);
  restoreAppHistoryRoute(landingRoute);
}

function initializeAppHistory() {
  replaceAppHistoryRoute({ screen: "select" });
  window.addEventListener("popstate", (event) => {
    restoreAppHistoryRoute(getAppHistoryRoute(event.state));
  });
}

function loadUserChecklistTemplates() {
  const storedTemplates = readStoredObject(USER_CHECKLIST_TEMPLATES_STORAGE_KEY);
  const templatesByChecklist = {};

  checklists.forEach((checklist) => {
    const savedItems = storedTemplates[checklist.id];
    if (savedItems === undefined) {
      templatesByChecklist[checklist.id] = [];
      return;
    }

    if (!Array.isArray(savedItems)) {
      reportStorageError("parse", USER_CHECKLIST_TEMPLATES_STORAGE_KEY, new TypeError(`Invalid user template for ${checklist.id}.`));
      templatesByChecklist[checklist.id] = [];
      return;
    }

    const categoryIds = new Set(checklist.categories.map((category) => category.id));
    const validItems = savedItems.filter((item) => (
      item
      && typeof item.id === "string"
      && typeof item.name === "string"
      && item.name.trim().length > 0
      && typeof item.categoryId === "string"
      && categoryIds.has(item.categoryId)
    ));

    if (validItems.length !== savedItems.length) {
      reportStorageError("parse", USER_CHECKLIST_TEMPLATES_STORAGE_KEY, new TypeError(`Invalid user items for ${checklist.id}.`));
    }

    templatesByChecklist[checklist.id] = validItems;
  });

  return templatesByChecklist;
}

function getChecklistItemId(checklistId, item, itemIndex) {
  return item.id || `${checklistId}-${item.categoryId}-${itemIndex}`;
}

function getChecklistTemplateItems(checklist) {
  const builtInItems = checklist.items.map((item, itemIndex) => ({
    item,
    itemId: getChecklistItemId(checklist.id, item, itemIndex),
    userAdded: false
  }));
  const userItems = userChecklistTemplates[checklist.id].map((item) => ({
    item,
    itemId: item.id,
    userAdded: true
  }));

  return builtInItems.concat(userItems);
}

function getChecklistItems(checklist) {
  return getChecklistItemsForTrip(checklist, currentTrip);
}

function getChecklistItemsForTrip(checklist, trip) {
  const templateItems = getChecklistTemplateItems(checklist);
  if (!trip || trip.checklistId !== checklist.id) {
    return templateItems;
  }

  const removedIds = new Set(trip.removedIds);
  return templateItems.filter(({ itemId }) => !removedIds.has(itemId));
}

function updateTripCardItemCounts() {
  checklists.forEach((checklist) => {
    const title = document.getElementById(`${checklist.id}-title`);
    const subtitle = title.closest(".trip-card").querySelector(".trip-subtitle");
    const categoryCount = checklist.categories.length;
    const itemCount = getChecklistTemplateItems(checklist).length;
    const categoryLabel = categoryCount === 1 ? "category" : "categories";
    const itemLabel = itemCount === 1 ? "item" : "items";

    subtitle.textContent = `${categoryCount} ${categoryLabel} · ${itemCount} ${itemLabel}`;
  });
}

function getTripProgress(trip) {
  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  if (!checklist) {
    return { packed: 0, total: 0, percentage: 0 };
  }

  const removedIds = new Set(trip.removedIds);
  const items = getChecklistTemplateItems(checklist).filter(({ itemId }) => !removedIds.has(itemId));
  const checkedIds = new Set(trip.checkedIds);
  const packed = items.reduce((count, { itemId }) => count + Number(checkedIds.has(itemId)), 0);

  return {
    packed,
    total: items.length,
    percentage: items.length === 0 ? 0 : Math.round((packed / items.length) * 100)
  };
}

function formatTripDeparture(departureISO) {
  const departure = new Date(departureISO);
  const parts = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).formatToParts(departure);
  const part = (type) => parts.find((entry) => entry.type === type).value;

  return `${part("weekday")} ${part("month")} ${part("day")}, ${part("hour")}:${part("minute")} ${part("dayPeriod")}`;
}

function isPastTrip(trip) {
  return trip.status === "done" || new Date(trip.departureISO).getTime() <= Date.now();
}

function getActiveTrips() {
  return trips.filter((trip) => trip.status === "active" && !isPastTrip(trip));
}

function getActiveTripCount() {
  return trips.filter((trip) => trip.status === "active").length;
}

function getTripTitle(trip) {
  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  return trip.nickname && trip.nickname.trim() ? trip.nickname.trim() : checklist.name;
}

function updateMyTripsButton() {
  myTripsCount.textContent = String(getActiveTripCount());
}

function createTripHistoryRow(trip, past) {
  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  const title = getTripTitle(trip);
  const progress = getTripProgress(trip);
  const row = document.createElement("article");
  row.className = past ? "trip-history-row trip-history-row--past" : "trip-history-row";
  row.style.setProperty("--trip-color", checklist.color);

  const resumeButton = document.createElement("button");
  resumeButton.className = "trip-history-resume";
  resumeButton.type = "button";
  resumeButton.dataset.tripId = trip.id;
  resumeButton.setAttribute("aria-label", `Resume ${title}, departing ${formatTripDeparture(trip.departureISO)}`);

  const stripe = document.createElement("span");
  stripe.className = "trip-history-stripe";
  stripe.setAttribute("aria-hidden", "true");

  const copy = document.createElement("span");
  copy.className = "trip-history-copy";

  const name = document.createElement("span");
  name.className = "trip-history-name";
  name.textContent = title;

  const date = document.createElement("span");
  date.className = "trip-history-date";
  date.textContent = formatTripDeparture(trip.departureISO);

  const progressText = document.createElement("span");
  progressText.className = "trip-history-progress";
  progressText.textContent = `${progress.packed} of ${progress.total} · ${progress.percentage}%`;

  copy.append(name, date, progressText);
  resumeButton.append(stripe, copy);

  const deleteButton = document.createElement("button");
  deleteButton.className = "trip-history-delete";
  deleteButton.type = "button";
  deleteButton.dataset.deleteTripId = trip.id;
  deleteButton.setAttribute("aria-label", `Delete ${title}`);
  deleteButton.textContent = "✕";

  row.append(resumeButton, deleteButton);
  return row;
}

function renderMyTrips() {
  const activeTrips = getActiveTrips().slice().reverse();
  const pastTrips = trips.filter((trip) => isPastTrip(trip)).slice().reverse();
  tripsList.replaceChildren();
  tripsEmptyState.hidden = trips.length > 0;
  tripsList.hidden = trips.length === 0;

  const activeTitle = document.createElement("h3");
  activeTitle.className = "trips-section-title";
  activeTitle.textContent = "Active";
  tripsList.append(activeTitle);
  activeTrips.forEach((trip) => tripsList.append(createTripHistoryRow(trip, false)));

  const pastTitle = document.createElement("h3");
  pastTitle.className = "trips-section-title trips-section-title--past";
  pastTitle.textContent = "Past";
  tripsList.append(pastTitle);
  pastTrips.forEach((trip) => tripsList.append(createTripHistoryRow(trip, true)));
}

function showSavedStatus() {
  window.clearTimeout(savedStatusTimeout);
  savedStatus.textContent = "Saved ✓";
  savedStatus.classList.remove("saved-status--visible");
  void savedStatus.offsetWidth;
  savedStatus.classList.add("saved-status--visible");
  savedStatusTimeout = window.setTimeout(() => {
    savedStatus.classList.remove("saved-status--visible");
  }, 1000);
}

function createChecklistItemEntry(item, itemId, userAdded) {
  const entry = document.createElement("div");
  entry.className = "checklist-item-entry";

  const isChecked = checklistState.checkedItemIds.has(itemId);
  const itemRow = document.createElement("div");
  itemRow.className = "checklist-item";
  itemRow.id = `checkbox-${itemId}`;
  itemRow.dataset.itemId = itemId;
  itemRow.tabIndex = 0;
  itemRow.setAttribute("role", "checkbox");
  itemRow.setAttribute("aria-checked", String(isChecked));
  itemRow.setAttribute("aria-labelledby", `label-${itemId}`);

  const checkboxMark = document.createElement("span");
  checkboxMark.className = "item-checkbox";
  checkboxMark.setAttribute("aria-hidden", "true");
  checkboxMark.textContent = isChecked ? "✓" : "";

  const itemLabel = document.createElement("span");
  itemLabel.className = "item-label";
  itemLabel.id = `label-${itemId}`;
  itemLabel.textContent = item.name;

  itemRow.append(checkboxMark, itemLabel);
  entry.append(itemRow);

  if (userAdded) {
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-user-item";
    deleteButton.type = "button";
    deleteButton.dataset.itemId = itemId;
    deleteButton.setAttribute("aria-label", `Delete ${item.name}`);
    deleteButton.textContent = "✕";
    entry.append(deleteButton);
  }

  return entry;
}

function createAddItemField(checklist, category) {
  const form = document.createElement("form");
  form.className = "add-item-form";
  form.dataset.checklistId = checklist.id;
  form.dataset.categoryId = category.id;

  const inputId = `add-item-${checklist.id}-${category.id}`;
  const label = document.createElement("label");
  label.className = "visually-hidden";
  label.htmlFor = inputId;
  label.textContent = `Add an item to ${category.name}`;

  const input = document.createElement("input");
  input.className = "add-item-input";
  input.id = inputId;
  input.type = "text";
  input.placeholder = "Add anything else you think you'll need…";

  const addButton = document.createElement("button");
  addButton.className = "add-item-button";
  addButton.type = "submit";
  addButton.setAttribute("aria-label", `Add item to ${category.name}`);
  addButton.textContent = "＋";

  form.append(label, input, addButton);
  return form;
}

function renderChecklistCategories(checklist) {
  const checklistItems = getChecklistItems(checklist);
  checklistCategoryList.replaceChildren();

  checklist.categories.forEach((category, categoryIndex) => {
    const categorySection = document.createElement("section");
    categorySection.className = "checklist-category";

    const categoryItemsId = `items-${checklist.id}-${category.id}`;
    const categoryHeader = document.createElement("button");
    categoryHeader.className = "category-header";
    categoryHeader.type = "button";
    categoryHeader.setAttribute("aria-expanded", String(categoryIndex === 0));
    categoryHeader.setAttribute("aria-controls", categoryItemsId);

    const categoryDot = document.createElement("span");
    categoryDot.className = "category-dot";
    categoryDot.setAttribute("aria-hidden", "true");
    categoryDot.style.setProperty("--category-color", category.color);

    const categoryName = document.createElement("span");
    categoryName.className = "category-name";
    categoryName.textContent = category.name;

    const categoryChevron = document.createElement("span");
    categoryChevron.className = "category-chevron";
    categoryChevron.setAttribute("aria-hidden", "true");
    categoryChevron.textContent = categoryIndex === 0 ? "−" : "+";

    categoryHeader.append(categoryDot, categoryName, categoryChevron);

    const categoryItems = document.createElement("div");
    categoryItems.className = "category-items";
    categoryItems.id = categoryItemsId;
    categoryItems.hidden = categoryIndex !== 0;

    checklistItems.forEach(({ item, itemId, userAdded }) => {
      if (item.categoryId === category.id) {
        categoryItems.append(createChecklistItemEntry(item, itemId, userAdded));
      }
    });

    categoryItems.append(createAddItemField(checklist, category));
    categorySection.append(categoryHeader, categoryItems);
    checklistCategoryList.append(categorySection);
  });
}

function updateChecklistProgress(checklist) {
  const checklistItems = getChecklistItems(checklist);
  const totalItems = checklistItems.length;
  const packedItems = checklistItems.reduce(
    (count, { itemId }) => count + Number(checklistState.checkedItemIds.has(itemId)),
    0
  );
  const percentage = totalItems === 0 ? 0 : Math.round((packedItems / totalItems) * 100);

  packedCount.textContent = `${packedItems} of ${totalItems} packed`;
  packedPercentage.textContent = `${percentage}%`;
  checklistProgressFill.style.width = `${percentage}%`;
  checklistProgressbar.setAttribute("aria-valuemin", "0");
  checklistProgressbar.setAttribute("aria-valuemax", String(totalItems));
  checklistProgressbar.setAttribute("aria-valuenow", String(packedItems));
  checklistProgressbar.setAttribute("aria-valuetext", `${packedItems} of ${totalItems} packed (${percentage}%)`);
}

function persistCurrentTripState(showStatus = true) {
  if (!currentTrip) {
    console.error("Could not save checklist progress without an active trip.");
    return false;
  }

  currentTrip.checkedIds = Array.from(checklistState.checkedItemIds);
  const saved = saveTrips();
  if (saved && showStatus) {
    showSavedStatus();
  }
  return saved;
}

function initializeChecklistStateForTrip(trip) {
  const checklist = trip && checklists.find((entry) => entry.id === trip.checklistId);
  if (!checklist) {
    console.error(`Could not initialize checklist state for trip ${trip ? trip.id : "unknown"}.`);
    return;
  }

  if (checklistState.tripId === trip.id) {
    return;
  }

  checklistState.tripId = trip.id;
  checklistState.checkedItemIds = new Set(trip.checkedIds);
  checklistTripName.textContent = checklist.name;
  renderChecklistCategories(checklist);
}

function displayChecklistScreen() {
  if (!currentTrip) {
    return;
  }

  const checklist = checklists.find((entry) => entry.id === currentTrip.checklistId);
  if (!checklist) {
    console.error(`Could not open checklist for trip ${currentTrip.id}.`);
    return;
  }

  initializeChecklistStateForTrip(currentTrip);
  updateChecklistProgress(checklist);
  updateCountdown();
  checklistCountdownPill.hidden = false;
  selectScreen.hidden = true;
  departureScreen.hidden = true;
  checklistView.hidden = false;
  closeTripsSheet(false, true);
  backToDepartureButton.focus();
}

function openChecklistScreen() {
  const checklist = checklists.find((entry) => entry.id === departureDraft.checklistId);
  if (!checklist || !departureDraft.departureISO) {
    return;
  }

  if (currentTrip && currentTrip.checklistId === checklist.id) {
    if (!updateTripDeparture(currentTrip, checklist.id, departureDraft.departureISO)) {
      return;
    }
  } else {
    if (getActiveTripCount() >= MAX_ACTIVE_TRIPS) {
      tripCapOverlay.hidden = false;
      manageTripsButton.focus();
      return;
    }
    currentTrip = createTrip(checklist.id, departureDraft.departureISO);
    if (!currentTrip) {
      return;
    }
  }

  replaceAppHistoryRoute({
    screen: "departure",
    checklistId: currentTrip.checklistId,
    tripId: currentTrip.id,
    departureISO: currentTrip.departureISO
  });
  pushAppHistoryRoute({
    screen: "checklist",
    tripId: currentTrip.id
  });
  displayChecklistScreen();
  updateMyTripsButton();
  showSavedStatus();
}

function resumeTrip(tripId) {
  const trip = trips.find((entry) => entry.id === tripId);
  if (!trip) {
    console.error(`Could not resume trip ${tripId}.`);
    return;
  }

  currentTrip = trip;
  departureDraft.checklistId = trip.checklistId;
  departureDraft.departureISO = trip.departureISO;
  selectedTrip = checklists.find((entry) => entry.id === trip.checklistId);
  selectedTripName.textContent = selectedTrip.name;
  setDepartureInputsFromISO(trip.departureISO);
  closeTripsSheet(false, true);
  replaceAppHistoryRoute({
    screen: "departure",
    checklistId: trip.checklistId,
    tripId: trip.id,
    departureISO: trip.departureISO
  });
  pushAppHistoryRoute({
    screen: "checklist",
    tripId: trip.id
  });
  displayChecklistScreen();
}

function setChecklistItemChecked(itemId, isChecked, trip = currentTrip) {
  const checklist = trip && checklists.find((entry) => entry.id === trip.checklistId);
  if (!trip || !checklist) {
    console.error(`Could not update checklist item ${itemId} without a valid trip.`);
    return;
  }

  const checkedItemIds = new Set(trip.checkedIds);
  if (isChecked) {
    checkedItemIds.add(itemId);
  } else {
    checkedItemIds.delete(itemId);
  }
  trip.checkedIds = Array.from(checkedItemIds);

  const isCurrentTrip = currentTrip && currentTrip.id === trip.id;
  if (isCurrentTrip) {
    checklistState.checkedItemIds = checkedItemIds;
    const itemRow = Array.from(document.querySelectorAll(".checklist-item"))
      .find((row) => row.dataset.itemId === itemId);
    if (itemRow) {
      itemRow.setAttribute("aria-checked", String(isChecked));
      itemRow.querySelector(".item-checkbox").textContent = isChecked ? "✓" : "";
    }
  }

  const saved = saveTrips();
  if (saved && isCurrentTrip) {
    showSavedStatus();
    updateChecklistProgress(checklist);
  }
}

function toggleChecklistItem(itemRow) {
  setChecklistItemChecked(itemRow.dataset.itemId, !checklistState.checkedItemIds.has(itemRow.dataset.itemId));
}

function hideChecklistItemForTrip(itemId, trip = currentTrip) {
  const checklist = trip && checklists.find((entry) => entry.id === trip.checklistId);
  if (!trip || !checklist || !getChecklistItemsForTrip(checklist, trip).some((entry) => entry.itemId === itemId)) {
    return;
  }

  if (!trip.removedIds.includes(itemId)) {
    trip.removedIds.push(itemId);
  }
  const isCurrentTrip = currentTrip && currentTrip.id === trip.id;
  if (isCurrentTrip) {
    const itemRow = Array.from(document.querySelectorAll(".checklist-item"))
      .find((row) => row.dataset.itemId === itemId);
    if (itemRow) {
      itemRow.closest(".checklist-item-entry").remove();
    }
  }

  const saved = saveTrips();
  if (saved && isCurrentTrip) {
    showSavedStatus();
    updateChecklistProgress(checklist);
  }
}

function toggleChecklistCategory(categoryHeader) {
  const isExpanded = categoryHeader.getAttribute("aria-expanded") === "true";
  const categoryItems = document.getElementById(categoryHeader.getAttribute("aria-controls"));

  categoryHeader.setAttribute("aria-expanded", String(!isExpanded));
  categoryItems.hidden = isExpanded;
  categoryHeader.querySelector(".category-chevron").textContent = isExpanded ? "+" : "−";
}

function createUserItemId(checklistItems) {
  let itemId;
  do {
    itemId = `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  } while (checklistItems.some((item) => item.id === itemId));
  return itemId;
}

function addUserChecklistItem(form) {
  const checklist = checklists.find((entry) => entry.id === form.dataset.checklistId);
  const category = checklist.categories.find((entry) => entry.id === form.dataset.categoryId);
  const input = form.querySelector(".add-item-input");
  const itemName = input.value.trim();

  if (!itemName) {
    input.focus();
    return;
  }

  const userItems = userChecklistTemplates[checklist.id];
  const item = {
    id: createUserItemId(userItems),
    categoryId: category.id,
    name: itemName
  };
  userItems.push(item);
  const saved = writeStoredObject(USER_CHECKLIST_TEMPLATES_STORAGE_KEY, userChecklistTemplates);

  const categoryItems = form.closest(".category-items");
  categoryItems.insertBefore(createChecklistItemEntry(item, item.id, true), form);
  input.value = "";
  input.focus();
  updateChecklistProgress(checklist);
  updateTripCardItemCounts();
  if (saved) {
    showSavedStatus();
  }
}

function deleteUserChecklistItem(deleteButton) {
  const checklistId = currentTrip && currentTrip.checklistId;
  if (!checklistId) {
    console.error("Could not delete a user item without an active trip.");
    return;
  }

  const itemId = deleteButton.dataset.itemId;
  const userItems = userChecklistTemplates[checklistId];
  const itemIndex = userItems.findIndex((item) => item.id === itemId);

  if (itemIndex < 0) {
    console.error(`Could not find user-added checklist item ${itemId} to delete.`);
    return;
  }

  const item = userItems[itemIndex];
  if (!window.confirm(`Delete "${item.name}" permanently?`)) {
    return;
  }

  userItems.splice(itemIndex, 1);
  checklistState.checkedItemIds.delete(itemId);
  currentTrip.removedIds = currentTrip.removedIds.filter((removedId) => removedId !== itemId);
  const tripSaved = persistCurrentTripState(false);
  const templateSaved = writeStoredObject(USER_CHECKLIST_TEMPLATES_STORAGE_KEY, userChecklistTemplates);
  deleteButton.closest(".checklist-item-entry").remove();

  const checklist = checklists.find((entry) => entry.id === checklistId);
  updateChecklistProgress(checklist);
  updateTripCardItemCounts();
  if (tripSaved && templateSaved) {
    showSavedStatus();
  }
}

function startNewTrip() {
  if (!currentTrip) {
    console.error("Could not leave the current trip because no trip is active.");
    return;
  }

  const landingRoute = { screen: "select" };
  pushAppHistoryRoute(landingRoute);
  restoreAppHistoryRoute(landingRoute);
}

function completeCurrentTrip() {
  if (!currentTrip) {
    console.error("Could not complete a trip because no trip is active.");
    return;
  }

  if (!window.confirm("Mark this trip as done?")) {
    return;
  }

  const trip = currentTrip;
  const previousStatus = trip.status;
  trip.status = "done";
  if (!saveTrips()) {
    trip.status = previousStatus;
    return;
  }

  const landingRoute = { screen: "select" };
  pushAppHistoryRoute(landingRoute);
  restoreAppHistoryRoute(landingRoute);
}

function showTripsSheet() {
  renderMyTrips();
  tripsOverlay.hidden = false;
  tripsSheet.focus();
}

function openTripsSheet() {
  pushAppHistoryRoute({ screen: "select", sheet: "trips" });
  showTripsSheet();
}

function closeTripsSheet(restoreFocus = true, skipHistory = false) {
  const route = getAppHistoryRoute();
  if (!skipHistory && route && route.screen === "select" && route.sheet === "trips") {
    window.history.back();
    return;
  }

  tripsOverlay.hidden = true;
  if (restoreFocus) {
    myTripsButton.focus();
  }
}

function closeTripCapPanel() {
  tripCapOverlay.hidden = true;
}

function deleteMyTrip(tripId) {
  const trip = trips.find((entry) => entry.id === tripId);
  if (!trip) {
    console.error(`Could not find trip ${tripId} to delete.`);
    return;
  }

  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  if (!checklist) {
    console.error(`Could not delete trip ${tripId} because its checklist is missing.`);
    return;
  }
  const title = trip.nickname && trip.nickname.trim() ? trip.nickname.trim() : checklist.name;
  if (!window.confirm(`Delete "${title}" permanently?`)) {
    return;
  }

  if (!deleteTripById(tripId)) {
    return;
  }
  if (currentTrip && currentTrip.id === tripId) {
    currentTrip = null;
    checklistState.tripId = null;
    departureDraft.checklistId = null;
    departureDraft.departureISO = null;
    window.dispatchEvent(new Event("packngo:leave-trip"));
  }
  renderMyTrips();
  updateMyTripsButton();
}

checklistCategoryList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-user-item");
  if (deleteButton) {
    deleteUserChecklistItem(deleteButton);
    return;
  }

  const categoryHeader = event.target.closest(".category-header");
  if (categoryHeader) {
    toggleChecklistCategory(categoryHeader);
    return;
  }

  const itemRow = event.target.closest(".checklist-item");
  if (itemRow) {
    toggleChecklistItem(itemRow);
  }
});

checklistCategoryList.addEventListener("keydown", (event) => {
  if (event.key !== " " && event.key !== "Enter") {
    return;
  }

  const itemRow = event.target.closest(".checklist-item");
  if (!itemRow) {
    return;
  }

  event.preventDefault();
  toggleChecklistItem(itemRow);
});

checklistCategoryList.addEventListener("submit", (event) => {
  const form = event.target.closest(".add-item-form");
  if (!form) {
    return;
  }

  event.preventDefault();
  addUserChecklistItem(form);
});

myTripsButton.addEventListener("click", openTripsSheet);
closeTripsButton.addEventListener("click", () => closeTripsSheet());
tripsOverlay.addEventListener("click", (event) => {
  if (event.target === tripsOverlay) {
    closeTripsSheet();
  }
});
tripCapOverlay.addEventListener("click", (event) => {
  if (event.target === tripCapOverlay) {
    closeTripCapPanel();
    startPackingButton.focus();
  }
});
manageTripsButton.addEventListener("click", () => {
  closeTripCapPanel();
  openTripsSheet();
});
tripsList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-trip-id]");
  if (deleteButton) {
    deleteMyTrip(deleteButton.dataset.deleteTripId);
    return;
  }

  const resumeButton = event.target.closest(".trip-history-resume");
  if (resumeButton) {
    resumeTrip(resumeButton.dataset.tripId);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !tripsOverlay.hidden) {
    closeTripsSheet();
  } else if (event.key === "Escape" && !tripCapOverlay.hidden) {
    closeTripCapPanel();
    startPackingButton.focus();
  }
});

backToDepartureButton.addEventListener("click", navigateBackInApp);

startPackingButton.addEventListener("click", openChecklistScreen);
donePackingButton.addEventListener("click", completeCurrentTrip);
startNewTripButton.addEventListener("click", startNewTrip);
updateTripCardItemCounts();
updateMyTripsButton();
initializeAppHistory();

if (
  "serviceWorker" in navigator
  && window.location.protocol === "https:"
  && window.location.hostname === "preets-n.github.io"
) {
  navigator.serviceWorker.register("./sw.js").catch((error) => {
    console.error("PacknGo could not register its service worker.", error);
  });
}
