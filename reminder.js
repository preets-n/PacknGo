const REMINDER_LEAD_TIME_MS = 30 * 60 * 1000;
const REMINDER_SNOOZE_TIME_MS = 10 * 60 * 1000;

const reminderOverlay = document.querySelector("#reminder-overlay");
const reminderSheet = document.querySelector("#reminder-sheet");
const reminderTitle = document.querySelector("#reminder-title");
const reminderSubtitle = document.querySelector("#reminder-subtitle");
const reminderItems = document.querySelector("#reminder-items");
const reminderOkButton = document.querySelector("#reminder-ok");
const reminderShowButton = document.querySelector("#show-reminder");
const reminderCount = document.querySelector("#reminder-count");

const reminderState = {
  tripSchedules: new Map(),
  queue: [],
  current: null,
  snoozeTimerId: null
};

let reminderReturnFocus = null;

function getReminderScheduleKey(trip) {
  return `${trip.id}|${trip.departureISO}`;
}

function getReminderTrip(tripId, scheduleKey) {
  return trips.find((trip) => (
    trip.id === tripId
    && trip.status === "active"
    && getReminderScheduleKey(trip) === scheduleKey
  ));
}

function getReminderTripTitle(trip) {
  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  return trip.nickname && trip.nickname.trim() ? trip.nickname.trim() : checklist.name;
}

function getReminderTimeLeft(trip) {
  return new Date(trip.departureISO).getTime() - Date.now();
}

function getReminderTitle(trip) {
  const name = getReminderTripTitle(trip);
  const remaining = getReminderTimeLeft(trip);
  if (remaining <= -60000) {
    const minutes = Math.floor(-remaining / 60000);
    return `${name}: You left ${minutes} minute${minutes === 1 ? "" : "s"} ago.`;
  }
  if (remaining < 60000) return `${name}: Time to go!`;
  const unit = remaining < 3600000 ? "minute" : "hour";
  const amount = unit === "minute" ? Math.ceil(remaining / 60000) : Math.round(remaining / 3600000);
  return `${name}: ${amount} ${unit}${amount === 1 ? "" : "s"} to go!`;
}

function closeReminderSheet() {
  reminderOverlay.hidden = true;
  reminderItems.replaceChildren();
  reminderState.current = null;

  if (reminderReturnFocus && reminderReturnFocus.isConnected && !reminderReturnFocus.closest("[hidden]")) {
    reminderReturnFocus.focus();
  }
  reminderReturnFocus = null;
}

function getUncheckedReminderItems(trip, itemIds) {
  const checklist = checklists.find((entry) => entry.id === trip.checklistId);
  if (!checklist) {
    return [];
  }

  const checkedIds = new Set(trip.checkedIds);
  const availableItems = getChecklistItemsForTrip(checklist, trip)
    .filter(({ itemId }) => !checkedIds.has(itemId));
  if (!itemIds) {
    return availableItems;
  }

  const itemIdSet = new Set(itemIds);
  return availableItems.filter(({ itemId }) => itemIdSet.has(itemId));
}

function createReminderAction(action, label, className, itemId) {
  const button = document.createElement("button");
  button.className = `reminder-action ${className}`;
  button.type = "button";
  button.dataset.reminderAction = action;
  button.dataset.itemId = itemId;
  button.textContent = label;
  return button;
}

function showReminderItems(request, uncheckedItems) {
  if (reminderOverlay.hidden) {
    reminderReturnFocus = document.activeElement;
    pushAppHistoryRoute(Object.assign({}, getAppHistoryRoute() || {}, { sheet: "reminder" }));
  }

  reminderState.current = {
    tripId: request.tripId,
    scheduleKey: request.scheduleKey,
    mode: request.mode,
    activeItemIds: uncheckedItems.map(({ itemId }) => itemId)
  };
  reminderItems.replaceChildren();
  const trip = getReminderTrip(request.tripId, request.scheduleKey);
  const timeLeft = getReminderTimeLeft(trip);

  uncheckedItems.forEach(({ item, itemId }) => {
    const card = document.createElement("article");
    card.className = "reminder-item-card";
    card.dataset.reminderItemId = itemId;

    const itemName = document.createElement("p");
    itemName.className = "reminder-item-name";
    itemName.textContent = item.name;

    const actions = document.createElement("div");
    actions.className = "reminder-actions";
    actions.append(
      createReminderAction("packed", "Packed it", "reminder-action-packed", itemId),
      createReminderAction("not-bringing", "Not bringing it", "reminder-action-not-bringing", itemId)
    );
    if (timeLeft >= 60000) {
      const delay = Math.min(REMINDER_SNOOZE_TIME_MS, timeLeft);
      const minutes = Math.floor(delay / 60000);
      const snooze = createReminderAction("snooze", `Remind in ${minutes} min`, "reminder-action-snooze", itemId);
      if (delay < REMINDER_SNOOZE_TIME_MS) snooze.dataset.snoozeUntil = trip.departureISO;
      actions.append(snooze);
    }

    card.append(itemName, actions);
    reminderItems.append(card);
  });

  reminderTitle.textContent = getReminderTitle(trip);
  reminderSubtitle.textContent = "Still unchecked — did you grab these?";
  reminderSubtitle.hidden = false;
  reminderOkButton.hidden = true;
  reminderOverlay.hidden = false;
  reminderSheet.focus();
}

function showPackedCelebration(request, trip) {
  if (reminderOverlay.hidden) {
    reminderReturnFocus = document.activeElement;
    pushAppHistoryRoute(Object.assign({}, getAppHistoryRoute() || {}, { sheet: "reminder" }));
  }

  reminderState.current = {
    tripId: request.tripId,
    scheduleKey: request.scheduleKey,
    mode: "celebration",
    activeItemIds: []
  };
  reminderItems.replaceChildren();
  reminderTitle.textContent = `${getReminderTripTitle(trip)} — Everything's packed. Safe travels! 🎒`;
  reminderSubtitle.hidden = true;
  reminderOkButton.hidden = false;
  reminderOverlay.hidden = false;
  reminderOkButton.focus();
}

function minimizeReminderSheet() {
  if (reminderOverlay.hidden) return;
  const route = getAppHistoryRoute();
  if (route && route.sheet === "reminder") return window.history.back();
  const current = reminderState.current;
  const trip = current && getReminderTrip(current.tripId, current.scheduleKey);
  const count = trip ? getUncheckedReminderItems(trip, current.activeItemIds).length : 0;
  if (!count) return finishCurrentReminder();
  reminderCount.textContent = count;
  reminderOverlay.hidden = true;
  reminderShowButton.hidden = false;
}

function finishCurrentReminder() {
  reminderShowButton.hidden = true;
  const route = getAppHistoryRoute();
  if (route && route.sheet === "reminder") { window.history.back(); return; }
  closeReminderSheet();
  drainReminderQueue();
}

document.querySelector("#minimize-reminder").addEventListener("click", minimizeReminderSheet);
reminderShowButton.addEventListener("click", () => {
  const current = reminderState.current;
  const trip = current && getReminderTrip(current.tripId, current.scheduleKey);
  const items = trip ? getUncheckedReminderItems(trip, current.activeItemIds) : [];
  if (!items.length) return finishCurrentReminder();
  reminderShowButton.hidden = true;
  showReminderItems(current, items);
});

function removeReminderItem(itemId, card) {
  reminderState.current.activeItemIds = reminderState.current.activeItemIds.filter((activeId) => activeId !== itemId);
  card.remove();
  if (reminderState.current.activeItemIds.length === 0) {
    finishCurrentReminder();
  }
}

function enqueueReminder(request) {
  const existing = reminderState.queue.find((queued) => (
    queued.tripId === request.tripId
    && queued.scheduleKey === request.scheduleKey
    && queued.mode === request.mode
  ));
  if (existing) {
    existing.itemIds = Array.from(new Set(existing.itemIds.concat(request.itemIds)));
  } else {
    reminderState.queue.push(request);
  }
  drainReminderQueue();
}

function drainReminderQueue() {
  if (!reminderOverlay.hidden || !reminderShowButton.hidden) {
    return;
  }

  while (reminderState.queue.length > 0) {
    const request = reminderState.queue.shift();
    const trip = getReminderTrip(request.tripId, request.scheduleKey);
    if (!trip) {
      continue;
    }

    const uncheckedItems = getUncheckedReminderItems(
      trip,
      request.mode === "snoozed" ? request.itemIds : undefined
    );
    if (uncheckedItems.length === 0) {
      if (request.mode === "initial") {
        showPackedCelebration(request, trip);
        return;
      }
      continue;
    }

    showReminderItems(request, uncheckedItems);
    return;
  }
}

function processDueSnoozedItems() {
  const now = Date.now();
  reminderState.tripSchedules.forEach((schedule, tripId) => {
    const trip = getReminderTrip(tripId, schedule.scheduleKey);
    if (!trip) {
      return;
    }

    const dueItemIds = [];
    schedule.snoozedItemIds.forEach((dueTime, itemId) => {
      if (dueTime <= now) {
        schedule.snoozedItemIds.delete(itemId);
        dueItemIds.push(itemId);
      }
    });

    const uncheckedItems = getUncheckedReminderItems(trip, dueItemIds);
    if (uncheckedItems.length > 0) {
      enqueueReminder({
        tripId,
        scheduleKey: schedule.scheduleKey,
        mode: "snoozed",
        itemIds: uncheckedItems.map(({ itemId }) => itemId)
      });
    }
  });
}

function scheduleNextSnoozedReminder() {
  if (reminderState.snoozeTimerId !== null) {
    window.clearTimeout(reminderState.snoozeTimerId);
    reminderState.snoozeTimerId = null;
  }

  const dueTimes = [];
  reminderState.tripSchedules.forEach((schedule) => {
    dueTimes.push(...schedule.snoozedItemIds.values());
  });
  if (dueTimes.length === 0) {
    return;
  }

  const earliestDueTime = Math.min(...dueTimes);
  reminderState.snoozeTimerId = window.setTimeout(() => {
    reminderState.snoozeTimerId = null;
    processDueSnoozedItems();
    checkReminderClock();
  }, Math.max(0, earliestDueTime - Date.now()));
}

function syncReminderSchedules() {
  const activeTrips = trips.filter((trip) => trip.status === "active");
  const activeTripIds = new Set(activeTrips.map((trip) => trip.id));

  activeTrips.forEach((trip) => {
    const scheduleKey = getReminderScheduleKey(trip);
    const existing = reminderState.tripSchedules.get(trip.id);
    if (existing && existing.scheduleKey === scheduleKey) {
      return;
    }

    reminderState.tripSchedules.set(trip.id, {
      scheduleKey,
      hasFired: false,
      snoozedItemIds: new Map()
    });
    reminderState.queue = reminderState.queue.filter((request) => request.tripId !== trip.id);
    if (reminderState.current && reminderState.current.tripId === trip.id) {
      closeReminderSheet();
    }
  });

  Array.from(reminderState.tripSchedules.keys()).forEach((tripId) => {
    if (activeTripIds.has(tripId)) {
      return;
    }
    reminderState.tripSchedules.delete(tripId);
    reminderState.queue = reminderState.queue.filter((request) => request.tripId !== tripId);
    if (reminderState.current && reminderState.current.tripId === tripId) {
      closeReminderSheet();
    }
  });
}

function checkReminderClock() {
  if (!reminderShowButton.hidden) {
    const current = reminderState.current;
    const trip = current && getReminderTrip(current.tripId, current.scheduleKey);
    const items = trip && getUncheckedReminderItems(trip, current.activeItemIds);
    if (!trip || Date.now() >= new Date(trip.departureISO).getTime() || !items.length) {
      reminderShowButton.hidden = true;
      closeReminderSheet();
    } else reminderCount.textContent = items.length;
  }
  syncReminderSchedules();
  processDueSnoozedItems();

  const now = Date.now();
  trips.forEach((trip) => {
    if (trip.status !== "active") {
      return;
    }

    const schedule = reminderState.tripSchedules.get(trip.id);
    const departureTime = new Date(trip.departureISO).getTime();
    if (
      schedule.hasFired
      || now < departureTime - REMINDER_LEAD_TIME_MS
      || now > departureTime
    ) {
      return;
    }

    schedule.hasFired = true;
    enqueueReminder({
      tripId: trip.id,
      scheduleKey: schedule.scheduleKey,
      mode: "initial",
      itemIds: []
    });
  });

  scheduleNextSnoozedReminder();
  drainReminderQueue();
}

reminderItems.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-reminder-action]");
  if (!actionButton || !reminderState.current) {
    return;
  }

  const trip = getReminderTrip(reminderState.current.tripId, reminderState.current.scheduleKey);
  if (!trip) {
    finishCurrentReminder();
    return;
  }

  const itemId = actionButton.dataset.itemId;
  const action = actionButton.dataset.reminderAction;
  const itemCard = actionButton.closest(".reminder-item-card");
  const schedule = reminderState.tripSchedules.get(trip.id);

  if (action === "packed") {
    setChecklistItemChecked(itemId, true, trip);
  } else if (action === "not-bringing") {
    hideChecklistItemForTrip(itemId, trip);
    schedule.snoozedItemIds.delete(itemId);
    scheduleNextSnoozedReminder();
  } else if (action === "snooze") {
    const snoozeUntil = actionButton.dataset.snoozeUntil;
    schedule.snoozedItemIds.set(itemId, snoozeUntil ? new Date(snoozeUntil).getTime() : Date.now() + REMINDER_SNOOZE_TIME_MS);
    scheduleNextSnoozedReminder();
  }

  removeReminderItem(itemId, itemCard);
});

reminderOkButton.addEventListener("click", finishCurrentReminder);
document.addEventListener("visibilitychange", () => {
  if (document.hidden || reminderShowButton.hidden) return;
  checkReminderClock();
  if (reminderShowButton.hidden) return;
  const current = reminderState.current;
  const trip = getReminderTrip(current.tripId, current.scheduleKey);
  reminderShowButton.hidden = true;
  showReminderItems(current, getUncheckedReminderItems(trip, current.activeItemIds));
});
window.setInterval(checkReminderClock, 30000);
checkReminderClock();
