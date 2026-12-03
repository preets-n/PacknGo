const REMINDER_LEAD_TIME_MS = 30 * 60 * 1000;
const REMINDER_SNOOZE_TIME_MS = 10 * 60 * 1000;

const reminderOverlay = document.querySelector("#reminder-overlay");
const reminderSheet = document.querySelector("#reminder-sheet");
const reminderTitle = document.querySelector("#reminder-title");
const reminderSubtitle = document.querySelector("#reminder-subtitle");
const reminderItems = document.querySelector("#reminder-items");
const reminderOkButton = document.querySelector("#reminder-ok");

const reminderState = {
  scheduleKey: null,
  hasFired: false,
  snoozedItemIds: new Map(),
  snoozeTimerId: null,
  activeItemIds: [],
  deferredItemIds: [],
  mode: null
};

let reminderReturnFocus = null;

function getActiveReminderScheduleKey() {
  if (!currentTrip) {
    return null;
  }

  return `${currentTrip.id}|${currentTrip.departureISO}`;
}

function closeReminderSheet() {
  reminderOverlay.hidden = true;
  reminderItems.replaceChildren();
  reminderState.activeItemIds = [];
  reminderState.deferredItemIds = [];
  reminderState.mode = null;

  if (reminderReturnFocus && reminderReturnFocus.isConnected && !reminderReturnFocus.closest("[hidden]")) {
    reminderReturnFocus.focus();
  }
  reminderReturnFocus = null;
}

function resetReminderSchedule(scheduleKey) {
  if (reminderState.snoozeTimerId !== null) {
    window.clearTimeout(reminderState.snoozeTimerId);
  }

  reminderState.scheduleKey = scheduleKey;
  reminderState.hasFired = false;
  reminderState.snoozedItemIds.clear();
  reminderState.snoozeTimerId = null;
  reminderState.activeItemIds = [];
  reminderState.deferredItemIds = [];
  reminderState.mode = null;
  closeReminderSheet();
}

function syncReminderSchedule() {
  const scheduleKey = getActiveReminderScheduleKey();
  if (scheduleKey !== reminderState.scheduleKey) {
    resetReminderSchedule(scheduleKey);
  }
  return scheduleKey;
}

function getUncheckedReminderItems(itemIds) {
  const checklist = currentTrip && checklists.find((entry) => entry.id === currentTrip.checklistId);
  if (!currentTrip || !checklist) {
    return [];
  }

  const availableItems = getChecklistItems(checklist)
    .filter(({ itemId }) => !checklistState.checkedItemIds.has(itemId));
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

function showReminderItems(itemIds, mode) {
  const uncheckedItems = getUncheckedReminderItems(itemIds);
  if (uncheckedItems.length === 0) {
    closeReminderSheet();
    return;
  }

  if (reminderOverlay.hidden) {
    reminderReturnFocus = document.activeElement;
  }

  reminderState.mode = mode;
  reminderState.activeItemIds = uncheckedItems.map(({ itemId }) => itemId);
  reminderItems.replaceChildren();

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
      createReminderAction("not-bringing", "Not bringing it", "reminder-action-not-bringing", itemId),
      createReminderAction("snooze", "Remind in 10 min", "reminder-action-snooze", itemId)
    );

    card.append(itemName, actions);
    reminderItems.append(card);
  });

  reminderTitle.textContent = "⛰️ 30 minutes to go!";
  reminderSubtitle.textContent = "Still unchecked — did you grab these?";
  reminderSubtitle.hidden = false;
  reminderOkButton.hidden = true;
  reminderOverlay.hidden = false;
  reminderSheet.focus();
}

function showPackedCelebration() {
  if (reminderOverlay.hidden) {
    reminderReturnFocus = document.activeElement;
  }

  reminderState.mode = "celebration";
  reminderState.activeItemIds = [];
  reminderItems.replaceChildren();
  reminderTitle.textContent = "Everything's packed. Safe travels! 🎒";
  reminderSubtitle.hidden = true;
  reminderOkButton.hidden = false;
  reminderOverlay.hidden = false;
  reminderOkButton.focus();
}

function closeOrContinueReminder() {
  if (reminderState.activeItemIds.length > 0) {
    return;
  }

  if (reminderState.mode === "snoozed" && reminderState.deferredItemIds.length > 0) {
    const deferredItemIds = reminderState.deferredItemIds;
    reminderState.deferredItemIds = [];
    showReminderItems(deferredItemIds, "initial");
    return;
  }

  closeReminderSheet();
}

function removeReminderItem(itemId, card) {
  reminderState.activeItemIds = reminderState.activeItemIds.filter((activeId) => activeId !== itemId);
  reminderState.deferredItemIds = reminderState.deferredItemIds.filter((deferredId) => deferredId !== itemId);
  card.remove();
  closeOrContinueReminder();
}

function scheduleNextSnoozedReminder(scheduleKey) {
  if (reminderState.snoozeTimerId !== null) {
    window.clearTimeout(reminderState.snoozeTimerId);
    reminderState.snoozeTimerId = null;
  }

  if (reminderState.snoozedItemIds.size === 0) {
    return;
  }

  const earliestDueTime = Math.min(...reminderState.snoozedItemIds.values());
  reminderState.snoozeTimerId = window.setTimeout(() => {
    if (getActiveReminderScheduleKey() !== scheduleKey) {
      checkReminderClock();
      return;
    }

    reminderState.snoozeTimerId = null;
    processDueSnoozedItems(scheduleKey);
  }, Math.max(0, earliestDueTime - Date.now()));
}

function processDueSnoozedItems(scheduleKey) {
  const now = Date.now();
  const dueItemIds = [];

  reminderState.snoozedItemIds.forEach((dueTime, itemId) => {
    if (dueTime > now) {
      return;
    }
    reminderState.snoozedItemIds.delete(itemId);
    dueItemIds.push(itemId);
  });

  const validDueItemIds = getUncheckedReminderItems(dueItemIds).map(({ itemId }) => itemId);
  if (validDueItemIds.length > 0) {
    if (!reminderOverlay.hidden && reminderState.mode === "initial") {
      reminderState.deferredItemIds = reminderState.activeItemIds.slice();
    } else if (!reminderOverlay.hidden && reminderState.mode === "snoozed") {
      validDueItemIds.unshift(...reminderState.activeItemIds);
    }
    showReminderItems(validDueItemIds, "snoozed");
  }

  scheduleNextSnoozedReminder(scheduleKey);
}

function checkReminderClock() {
  const scheduleKey = syncReminderSchedule();
  if (!scheduleKey) {
    return;
  }

  processDueSnoozedItems(scheduleKey);
  if (reminderState.hasFired) {
    return;
  }

  const checklist = checklists.find((entry) => entry.id === currentTrip.checklistId);
  const departureTime = new Date(currentTrip.departureISO).getTime();
  const now = Date.now();
  if (now < departureTime - REMINDER_LEAD_TIME_MS || now > departureTime) {
    return;
  }

  reminderState.hasFired = true;
  const checklistItems = getChecklistItems(checklist);
  if (checklistItems.length === 0) {
    return;
  }

  const uncheckedItems = getUncheckedReminderItems();
  if (uncheckedItems.length === 0) {
    showPackedCelebration();
    return;
  }

  showReminderItems(uncheckedItems.map(({ itemId }) => itemId), "initial");
}

reminderItems.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-reminder-action]");
  if (!actionButton) {
    return;
  }

  const itemId = actionButton.dataset.itemId;
  const action = actionButton.dataset.reminderAction;
  const itemCard = actionButton.closest(".reminder-item-card");

  if (action === "packed") {
    setChecklistItemChecked(itemId, true);
  } else if (action === "not-bringing") {
    hideChecklistItemForTrip(itemId);
    reminderState.snoozedItemIds.delete(itemId);
    scheduleNextSnoozedReminder(reminderState.scheduleKey);
  } else if (action === "snooze") {
    reminderState.snoozedItemIds.set(itemId, Date.now() + REMINDER_SNOOZE_TIME_MS);
    scheduleNextSnoozedReminder(reminderState.scheduleKey);
  }

  removeReminderItem(itemId, itemCard);
});

reminderOkButton.addEventListener("click", closeReminderSheet);

window.addEventListener("packngo:leave-trip", () => {
  resetReminderSchedule(null);
});

window.setInterval(checkReminderClock, 30000);
checkReminderClock();
