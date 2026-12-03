const TRIPS_STORAGE_KEY = "packngo.trips";

let trips = loadTrips();
let currentTrip = null;

function reportStorageError(operation, storageKey, error) {
  console.error(`PacknGo could not ${operation} ${storageKey} in localStorage.`, error);
  const storageError = document.querySelector("#checklist-storage-error");
  if (storageError) {
    storageError.textContent = "Saved data could not be accessed. Some changes may not persist.";
    storageError.hidden = false;
  }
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
    return true;
  } catch (error) {
    reportStorageError("save", storageKey, error);
    return false;
  }
}

function isValidTrip(trip) {
  return Boolean(
    trip
    && typeof trip.id === "string"
    && trip.id.length > 0
    && typeof trip.checklistId === "string"
    && checklists.some((checklist) => checklist.id === trip.checklistId)
    && typeof trip.departureISO === "string"
    && Number.isFinite(new Date(trip.departureISO).getTime())
    && Array.isArray(trip.checkedIds)
    && trip.checkedIds.every((itemId) => typeof itemId === "string")
    && Array.isArray(trip.removedIds)
    && trip.removedIds.every((itemId) => typeof itemId === "string")
    && (trip.nickname === undefined || typeof trip.nickname === "string")
    && (trip.status === "active" || trip.status === "done")
  );
}

function loadTrips() {
  let serialized;
  try {
    serialized = window.localStorage.getItem(TRIPS_STORAGE_KEY);
  } catch (error) {
    reportStorageError("read", TRIPS_STORAGE_KEY, error);
    return [];
  }

  if (serialized === null) {
    return [];
  }

  let storedTrips;
  try {
    storedTrips = JSON.parse(serialized);
    if (!Array.isArray(storedTrips)) {
      throw new TypeError("Expected saved trips to be an array.");
    }
  } catch (error) {
    reportStorageError("parse", TRIPS_STORAGE_KEY, error);
    return [];
  }

  const loadedTrips = [];
  const seenTripIds = new Set();
  storedTrips.forEach((trip, index) => {
    if (!isValidTrip(trip) || seenTripIds.has(trip.id)) {
      reportStorageError("parse", TRIPS_STORAGE_KEY, new TypeError(`Invalid trip at index ${index}.`));
      return;
    }
    loadedTrips.push(trip);
    seenTripIds.add(trip.id);
  });
  return loadedTrips;
}

function saveTrips() {
  try {
    window.localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
    return true;
  } catch (error) {
    reportStorageError("save", TRIPS_STORAGE_KEY, error);
    return false;
  }
}

function createTripId() {
  let id;
  do {
    id = `trip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  } while (trips.some((trip) => trip.id === id));
  return id;
}

function createTrip(checklistId, departureISO) {
  const checklistExists = checklists.some((checklist) => checklist.id === checklistId);
  if (!checklistExists || !Number.isFinite(new Date(departureISO).getTime())) {
    throw new Error("A valid checklist and departure time are required to create a trip.");
  }

  const trip = {
    id: createTripId(),
    checklistId,
    departureISO,
    checkedIds: [],
    removedIds: [],
    status: "active"
  };
  trips.push(trip);
  if (!saveTrips()) {
    trips.pop();
    return null;
  }
  return trip;
}

function updateTripDeparture(trip, checklistId, departureISO) {
  const checklistExists = checklists.some((checklist) => checklist.id === checklistId);
  if (!trips.includes(trip) || !checklistExists || !Number.isFinite(new Date(departureISO).getTime())) {
    throw new Error("A saved trip, valid checklist, and departure time are required to update a trip.");
  }

  const previousChecklistId = trip.checklistId;
  const previousDepartureISO = trip.departureISO;
  trip.checklistId = checklistId;
  trip.departureISO = departureISO;
  if (!saveTrips()) {
    trip.checklistId = previousChecklistId;
    trip.departureISO = previousDepartureISO;
    return false;
  }
  return true;
}

function deleteTripById(tripId) {
  const tripIndex = trips.findIndex((trip) => trip.id === tripId);
  if (tripIndex < 0) {
    return false;
  }

  const [trip] = trips.splice(tripIndex, 1);
  if (!saveTrips()) {
    trips.splice(tripIndex, 0, trip);
    return false;
  }
  return true;
}
