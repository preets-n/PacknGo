const checklists = [
  {
    id: "road-trip",
    name: "Road Trip Packing",
    icon: "🚙",
    color: "#EE7752",
    categories: [
      { id: "trip-needs", name: "Trip Needs", color: "#EE7752" },
      { id: "personal-comfort-kit", name: "Personal Comfort Kit", color: "#F2B134" },
      { id: "safety-kit", name: "Safety Kit", color: "#4E79C7" },
      { id: "entertainment-electronics", name: "Entertainment & Electronics", color: "#8D5B9E" },
      { id: "car-care", name: "Car Care", color: "#5FAF8D" }
    ],
    items: [
      { categoryId: "trip-needs", name: "Personal ID + vehicle documents (passport if applicable)" },
      { categoryId: "trip-needs", name: "Clothing (packing cubes)" },
      { categoryId: "trip-needs", name: "Food & snacks (healthy)" },
      { categoryId: "trip-needs", name: "Cash & coins (tolls, unmanned park gates)" },
      { categoryId: "trip-needs", name: "Drinking water (bottles + 5-gal reserve, plan refill stops)" },
      { categoryId: "trip-needs", name: "Cooler" },
      { categoryId: "trip-needs", name: "Photography/video gear (+ batteries, tripod, SD cards, cables)" },
      { categoryId: "trip-needs", name: "Offline maps downloaded + apps (Gasbuddy, FreeRoam, Waze, Rest Stop)" },
      { categoryId: "personal-comfort-kit", name: "Pillows & blankets" },
      { categoryId: "personal-comfort-kit", name: "Versatile clothing for all weathers" },
      { categoryId: "personal-comfort-kit", name: "Flip flops, sunglasses, hat, umbrella" },
      { categoryId: "personal-comfort-kit", name: "Glovebox kit (lip balm, sanitizer, sunscreen, moisturizer, comb, tissues, pen, gum/candy)" },
      { categoryId: "personal-comfort-kit", name: "Toiletry kit (face wash, wet wipes, toothbrushes, travel-size bathing)" },
      { categoryId: "personal-comfort-kit", name: "Seat-belt sponge" },
      { categoryId: "safety-kit", name: "Medicines + first-aid kit" },
      { categoryId: "safety-kit", name: "Flashlight, headlamp, whistle" },
      { categoryId: "safety-kit", name: "Mosquito repellent (cream/spray/bands)" },
      { categoryId: "safety-kit", name: "Bear spray (backcountry)" },
      { categoryId: "entertainment-electronics", name: "12V inverter (charge only while engine runs)" },
      { categoryId: "entertainment-electronics", name: "Phone holder + charging cables" },
      { categoryId: "entertainment-electronics", name: "Playlists, audiobooks, games/cards" },
      { categoryId: "car-care", name: "Tire maintenance kit (pressure gauge, tire-change kit, jumper cables, air compressor, basic tools, gloves)" },
      { categoryId: "car-care", name: "Extra gas plan + full spare tire" },
      { categoryId: "car-care", name: "Trash bin + garbage bags" },
      { categoryId: "car-care", name: "Duct tape + multi-tool/Swiss knife" },
      { categoryId: "car-care", name: "Foil sunshade/window insulation" },
      { categoryId: "car-care", name: "Disinfecting wipes & paper towels" }
    ]
  },
  {
    id: "car-camping",
    name: "Car Camping Essentials",
    icon: "⛺",
    color: "#5FAF8D",
    categories: [
      { id: "sleeping-kit", name: "Sleeping kit", color: "#EE7752" },
      { id: "shower-toilet-kit", name: "Shower & toilet kit", color: "#5FAF8D" },
      { id: "cooking-kit", name: "Cooking kit", color: "#F2B134" },
      { id: "cooler", name: "Cooler", color: "#4E79C7" },
      { id: "inverter-chargers", name: "Inverter & chargers", color: "#8D5B9E" },
      { id: "medicine-kit", name: "Medicine kit", color: "#EE7752" },
      { id: "lighting", name: "Lighting", color: "#5FAF8D" },
      { id: "window-shades", name: "Window shades", color: "#F2B134" },
      { id: "camping-chairs", name: "Camping chairs", color: "#4E79C7" },
      { id: "other-essentials", name: "Other essentials", color: "#8D5B9E" }
    ],
    items: [
      { categoryId: "sleeping-kit", name: "Mattress/foam pad" },
      { categoryId: "sleeping-kit", name: "Blankets/comforters" },
      { categoryId: "sleeping-kit", name: "Sleeping bag" },
      { categoryId: "sleeping-kit", name: "Pillows" },
      { categoryId: "shower-toilet-kit", name: "Face wash, wet wipes, water bottle" },
      { categoryId: "shower-toilet-kit", name: "Hangable toiletry kit" },
      { categoryId: "shower-toilet-kit", name: "Bucket potty + garbage bags (remote sites)" },
      { categoryId: "cooking-kit", name: "Portable stove + gas refills" },
      { categoryId: "cooking-kit", name: "5-gal + 1-gal water cans" },
      { categoryId: "cooking-kit", name: "Mini spice box" },
      { categoryId: "cooking-kit", name: "Cutting board, knife, pan, pot, spatula, serving spoon" },
      { categoryId: "cooking-kit", name: "Plates, bowls, garbage bags" },
      { categoryId: "cooking-kit", name: "Dish soap + scrub + tissues" },
      { categoryId: "cooking-kit", name: "Foldable table (boondocking)" },
      { categoryId: "cooler", name: "Drinks, snacks, cooking ingredients" },
      { categoryId: "inverter-chargers", name: "12V inverter" },
      { categoryId: "inverter-chargers", name: "Phone chargers" },
      { categoryId: "inverter-chargers", name: "(Charge only while vehicle running)" },
      { categoryId: "medicine-kit", name: "Cold/fever/nausea/digestion meds, cough drops" },
      { categoryId: "medicine-kit", name: "Basic first-aid kit" },
      { categoryId: "lighting", name: "Chargeable/solar lantern" },
      { categoryId: "lighting", name: "Flashlight" },
      { categoryId: "lighting", name: "Headlamp" },
      { categoryId: "lighting", name: "(Optional LED string light)" },
      { categoryId: "window-shades", name: "Reflectix/insulation shades (privacy + warmth)" },
      { categoryId: "other-essentials", name: "Campfire starter + wood (per local rules)" },
      { categoryId: "other-essentials", name: "Food & snacks" },
      { categoryId: "other-essentials", name: "Garbage bags" },
      { categoryId: "other-essentials", name: "Footwear bag" },
      { categoryId: "other-essentials", name: "Bug spray/mosquito repellent" },
      { categoryId: "other-essentials", name: "Comfort extras (fan, eye mask, ear plugs, hand warmers)" },
      { categoryId: "other-essentials", name: "Day/night entertainment" }
    ]
  }
];

// Render one trip card for each checklist in the data above.
function renderChecklistCards() {
  const checklistList = document.querySelector("#checklist-list");

  checklists.forEach((checklist) => {
    const card = document.createElement("article");
    card.className = "trip-card";
    card.style.setProperty("--trip-color", checklist.color);

    const headingId = `${checklist.id}-title`;
    const itemLabel = checklist.items.length === 1 ? "item" : "items";
    const categoryLabel = checklist.categories.length === 1 ? "category" : "categories";

    card.setAttribute("aria-labelledby", headingId);
    card.innerHTML = `
      <span class="trip-icon" aria-hidden="true">${checklist.icon}</span>
      <span class="trip-copy">
        <h2 class="trip-title" id="${headingId}">${checklist.name}</h2>
        <span class="trip-subtitle">${checklist.categories.length} ${categoryLabel} · ${checklist.items.length} ${itemLabel}</span>
      </span>
      <span class="trip-chevron" aria-hidden="true">›</span>
    `;

    checklistList.appendChild(card);
  });
}

renderChecklistCards();
