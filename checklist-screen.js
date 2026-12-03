const checklistView = document.querySelector("#screen-checklist");
const checklistCategoryList = document.querySelector("#checklist-categories");
const checklistTripName = document.querySelector("#checklist-trip-name");
const checklistCountdownPill = document.querySelector("#checklist-countdown-pill");
const packedCount = document.querySelector("#packed-count");
const packedPercentage = document.querySelector("#packed-percentage");
const checklistProgressbar = document.querySelector("#checklist-progressbar");
const checklistProgressFill = document.querySelector("#checklist-progress-fill");
const backToDepartureButton = document.querySelector("#back-to-departure");

const checklistState = {
  tripId: null,
  checkedItemIds: new Set()
};

function getChecklistItemId(tripId, item, itemIndex) {
  return `${tripId}-${item.categoryId}-${itemIndex}`;
}

function renderChecklistCategories(checklist) {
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

    checklist.items.forEach((item, itemIndex) => {
      if (item.categoryId !== category.id) {
        return;
      }

      const itemId = getChecklistItemId(checklist.id, item, itemIndex);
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
      categoryItems.append(itemRow);
    });

    categorySection.append(categoryHeader, categoryItems);
    checklistCategoryList.append(categorySection);
  });
}

function updateChecklistProgress(checklist) {
  const totalItems = checklist.items.length;
  const packedItems = checklist.items.reduce((packedCount, item, itemIndex) => {
    const itemId = getChecklistItemId(checklist.id, item, itemIndex);
    return packedCount + Number(checklistState.checkedItemIds.has(itemId));
  }, 0);
  const percentage = totalItems === 0 ? 0 : Math.round((packedItems / totalItems) * 100);

  packedCount.textContent = `${packedItems} of ${totalItems} packed`;
  packedPercentage.textContent = `${percentage}%`;
  checklistProgressFill.style.width = `${percentage}%`;
  checklistProgressbar.setAttribute("aria-valuemin", "0");
  checklistProgressbar.setAttribute("aria-valuemax", String(totalItems));
  checklistProgressbar.setAttribute("aria-valuenow", String(packedItems));
  checklistProgressbar.setAttribute("aria-valuetext", `${packedItems} of ${totalItems} packed (${percentage}%)`);
}

function openChecklistScreen() {
  const checklist = checklists.find((entry) => entry.id === tripState.tripId);
  if (!checklist || !tripState.departureDateTime) {
    return;
  }

  if (checklistState.tripId !== checklist.id) {
    checklistState.tripId = checklist.id;
    checklistState.checkedItemIds.clear();
    checklistTripName.textContent = checklist.name;
    renderChecklistCategories(checklist);
  }

  updateChecklistProgress(checklist);
  updateCountdown();
  checklistCountdownPill.hidden = false;
  departureScreen.hidden = true;
  checklistView.hidden = false;
  backToDepartureButton.focus();
}

function toggleChecklistItem(itemRow) {
  const itemId = itemRow.dataset.itemId;
  const isChecked = !checklistState.checkedItemIds.has(itemId);

  if (isChecked) {
    checklistState.checkedItemIds.add(itemId);
  } else {
    checklistState.checkedItemIds.delete(itemId);
  }

  itemRow.setAttribute("aria-checked", String(isChecked));
  itemRow.querySelector(".item-checkbox").textContent = isChecked ? "✓" : "";

  const checklist = checklists.find((entry) => entry.id === checklistState.tripId);
  updateChecklistProgress(checklist);
}

function toggleChecklistCategory(categoryHeader) {
  const isExpanded = categoryHeader.getAttribute("aria-expanded") === "true";
  const categoryItems = document.querySelector(`#${categoryHeader.getAttribute("aria-controls")}`);

  categoryHeader.setAttribute("aria-expanded", String(!isExpanded));
  categoryItems.hidden = isExpanded;
  categoryHeader.querySelector(".category-chevron").textContent = isExpanded ? "+" : "−";
}

checklistCategoryList.addEventListener("click", (event) => {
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

backToDepartureButton.addEventListener("click", () => {
  checklistView.hidden = true;
  departureScreen.hidden = false;
  startPackingButton.focus();
});

startPackingButton.addEventListener("click", openChecklistScreen);
