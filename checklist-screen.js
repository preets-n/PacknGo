const CHECKLIST_PROGRESS_STORAGE_KEY = "packngoChecklistProgress";
const USER_CHECKLIST_TEMPLATES_STORAGE_KEY = "packngoUserChecklistTemplates";

const checklistView = document.querySelector("#screen-checklist");
const checklistCategoryList = document.querySelector("#checklist-categories");
const checklistTripName = document.querySelector("#checklist-trip-name");
const checklistCountdownPill = document.querySelector("#checklist-countdown-pill");
const checklistStorageError = document.querySelector("#checklist-storage-error");
const packedCount = document.querySelector("#packed-count");
const packedPercentage = document.querySelector("#packed-percentage");
const checklistProgressbar = document.querySelector("#checklist-progressbar");
const checklistProgressFill = document.querySelector("#checklist-progress-fill");
const backToDepartureButton = document.querySelector("#back-to-departure");
const startNewTripButton = document.querySelector("#start-new-trip");

const checkedItemIdsByChecklist = loadCheckedItemIdsByChecklist();
const userChecklistTemplates = loadUserChecklistTemplates();

const checklistState = {
  tripId: null,
  checkedItemIds: new Set(),
  hiddenItemIds: new Set()
};

function reportStorageError(operation, storageKey, error) {
  console.error(`PacknGo could not ${operation} ${storageKey} in localStorage.`, error);
  checklistStorageError.textContent = "Saved checklist data could not be accessed. Some changes may not persist.";
  checklistStorageError.hidden = false;
}

function readStoredObject(storageKey) {
  let serialized;
  try {
    serialized = window.localStorage.getItem(storageKey);
  } catch (error) {
    reportStorageError("read", storageKey, error);
    return {};
  }

  if (serialized === null) {
    return {};
  }

  try {
    const storedObject = JSON.parse(serialized);
    if (!storedObject || typeof storedObject !== "object" || Array.isArray(storedObject)) {
      throw new TypeError("Expected the saved value to be an object.");
    }
    return storedObject;
  } catch (error) {
    reportStorageError("parse", storageKey, error);
    return {};
  }
}

function writeStoredObject(storageKey, value) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch (error) {
    reportStorageError("save", storageKey, error);
  }
}

function loadCheckedItemIdsByChecklist() {
  const storedProgress = readStoredObject(CHECKLIST_PROGRESS_STORAGE_KEY);
  const progressByChecklist = {};

  checklists.forEach((checklist) => {
    const checkedItemIds = storedProgress[checklist.id];
    if (checkedItemIds === undefined) {
      progressByChecklist[checklist.id] = [];
      return;
    }

    if (!Array.isArray(checkedItemIds) || checkedItemIds.some((itemId) => typeof itemId !== "string")) {
      reportStorageError("parse", CHECKLIST_PROGRESS_STORAGE_KEY, new TypeError(`Invalid checked items for ${checklist.id}.`));
      progressByChecklist[checklist.id] = [];
      return;
    }

    progressByChecklist[checklist.id] = checkedItemIds;
  });

  return progressByChecklist;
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
  const templateItems = getChecklistTemplateItems(checklist);
  if (checklistState.tripId !== checklist.id) {
    return templateItems;
  }

  return templateItems.filter(({ itemId }) => !checklistState.hiddenItemIds.has(itemId));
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

function persistCheckedItems() {
  checkedItemIdsByChecklist[checklistState.tripId] = Array.from(checklistState.checkedItemIds);
  writeStoredObject(CHECKLIST_PROGRESS_STORAGE_KEY, checkedItemIdsByChecklist);
}

function initializeChecklistStateForTrip(tripId) {
  const checklist = checklists.find((entry) => entry.id === tripId);
  if (!checklist) {
    console.error(`Could not initialize checklist state for trip ${tripId}.`);
    return;
  }

  if (checklistState.tripId === checklist.id) {
    return;
  }

  checklistState.tripId = checklist.id;
  checklistState.checkedItemIds = new Set(checkedItemIdsByChecklist[checklist.id]);
  checklistState.hiddenItemIds = new Set();
  checklistTripName.textContent = checklist.name;
  renderChecklistCategories(checklist);
}

function openChecklistScreen() {
  const checklist = checklists.find((entry) => entry.id === tripState.tripId);
  if (!checklist || !tripState.departureDateTime) {
    return;
  }

  initializeChecklistStateForTrip(checklist.id);
  updateChecklistProgress(checklist);
  updateCountdown();
  checklistCountdownPill.hidden = false;
  departureScreen.hidden = true;
  checklistView.hidden = false;
  backToDepartureButton.focus();
}

function setChecklistItemChecked(itemId, isChecked) {
  const checklist = checklists.find((entry) => entry.id === checklistState.tripId);
  if (!checklist) {
    console.error(`Could not update checklist item ${itemId} without an active checklist.`);
    return;
  }

  if (isChecked) {
    checklistState.checkedItemIds.add(itemId);
  } else {
    checklistState.checkedItemIds.delete(itemId);
  }

  const itemRow = Array.from(document.querySelectorAll(".checklist-item"))
    .find((row) => row.dataset.itemId === itemId);
  if (itemRow) {
    itemRow.setAttribute("aria-checked", String(isChecked));
    itemRow.querySelector(".item-checkbox").textContent = isChecked ? "✓" : "";
  }

  persistCheckedItems();
  updateChecklistProgress(checklist);
}

function toggleChecklistItem(itemRow) {
  setChecklistItemChecked(itemRow.dataset.itemId, !checklistState.checkedItemIds.has(itemRow.dataset.itemId));
}

function hideChecklistItemForTrip(itemId) {
  const checklist = checklists.find((entry) => entry.id === checklistState.tripId);
  if (!checklist || !getChecklistItems(checklist).some((entry) => entry.itemId === itemId)) {
    return;
  }

  checklistState.hiddenItemIds.add(itemId);
  const itemRow = Array.from(document.querySelectorAll(".checklist-item"))
    .find((row) => row.dataset.itemId === itemId);
  if (itemRow) {
    itemRow.closest(".checklist-item-entry").remove();
  }

  updateChecklistProgress(checklist);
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
  writeStoredObject(USER_CHECKLIST_TEMPLATES_STORAGE_KEY, userChecklistTemplates);

  const categoryItems = form.closest(".category-items");
  categoryItems.insertBefore(createChecklistItemEntry(item, item.id, true), form);
  input.value = "";
  input.focus();
  updateChecklistProgress(checklist);
  updateTripCardItemCounts();
}

function deleteUserChecklistItem(deleteButton) {
  const checklistId = checklistState.tripId;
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
  persistCheckedItems();
  writeStoredObject(USER_CHECKLIST_TEMPLATES_STORAGE_KEY, userChecklistTemplates);
  deleteButton.closest(".checklist-item-entry").remove();

  const checklist = checklists.find((entry) => entry.id === checklistId);
  updateChecklistProgress(checklist);
  updateTripCardItemCounts();
}

function startNewTrip() {
  const checklist = checklists.find((entry) => entry.id === tripState.tripId);
  if (!checklist) {
    console.error("Could not start a new trip without an active checklist.");
    return;
  }

  if (!window.confirm("Start a new trip? Checked and removed items for this trip will be reset.")) {
    return;
  }

  checkedItemIdsByChecklist[checklist.id] = [];
  writeStoredObject(CHECKLIST_PROGRESS_STORAGE_KEY, checkedItemIdsByChecklist);
  checklistState.checkedItemIds.clear();
  checklistState.hiddenItemIds.clear();
  checklistState.tripId = null;
  tripState.tripId = null;
  tripState.departureDateTime = null;
  dateInput.value = "";
  timeInput.value = "";
  startPackingButton.disabled = true;
  countdownPill.hidden = true;
  checklistCountdownPill.hidden = true;
  countdownText.textContent = "";
  checklistCountdownText.textContent = "";
  departureForm.hidden = false;
  window.dispatchEvent(new Event("packngo:new-trip"));
  checklistView.hidden = true;
  departureScreen.hidden = true;
  selectScreen.hidden = false;

  document.getElementById(`${checklist.id}-title`).closest(".trip-card").focus();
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

backToDepartureButton.addEventListener("click", () => {
  checklistView.hidden = true;
  departureScreen.hidden = false;
  startPackingButton.focus();
});

startPackingButton.addEventListener("click", openChecklistScreen);
startNewTripButton.addEventListener("click", startNewTrip);
updateTripCardItemCounts();
