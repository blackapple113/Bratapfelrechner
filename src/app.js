"use strict";

const MAX_HISTORY_ENTRIES = 50;

const products = [
  {
    id: "punsch",
    name: "Bratapfelpunsch",
    shortName: "Punsch",
    priceCents: 400,
    depositId: "pfd_becher",
    allowedAddons: ["amaretto", "calvados"]
  },
  {
    id: "zapfel",
    name: "Zapfel",
    shortName: "Zapfel",
    priceCents: 300,
    depositId: "pfd_becher",
    allowedAddons: ["amaretto", "calvados"]
  },
  {
    id: "quittensaft",
    name: "Quittensaft",
    shortName: "Quittensaft",
    priceCents: 400,
    depositId: "pfd_becher",
    allowedAddons: ["amaretto", "calvados"]
  },
  {
    id: "likoer",
    name: "Bratapfellikör",
    shortName: "Likör",
    priceCents: 300,
    depositId: "pfd_glas",
    allowedAddons: []
  },
  {
    id: "apfel",
    name: "Bratapfel",
    shortName: "Bratapfel",
    priceCents: 400,
    depositId: "pfd_becher",
    allowedAddons: ["vanille", "zimtzucker"]
  },
  {
    id: "punschkarte",
    name: "10er-Karte Bratapfelpunsch",
    shortName: "10er-Karte",
    priceCents: 3500,
    depositId: null,
    allowedAddons: []
  }
];

const addons = [
  { id: "amaretto", name: "Amaretto", shortName: "Amaretto", priceCents: 100 },
  { id: "calvados", name: "Calvados", shortName: "Calvados", priceCents: 200 },
  { id: "vanille", name: "Vanillesoße", shortName: "Vanille", priceCents: 100 },
  { id: "zimtzucker", name: "Zimtzucker", shortName: "Zi&Zu", priceCents: 0 }
];

const depositTypes = [
  {
    id: "pfd_becher",
    name: "Becher / Schüssel",
    shortName: "Pfand B&S",
    priceCents: 500
  },
  {
    id: "pfd_glas",
    name: "Likörglas",
    shortName: "Pfand Glas",
    priceCents: 100
  }
];

const cashValues = [
  { label: "0,50", valueCents: 50, type: "coin" },
  { label: "1", valueCents: 100, type: "coin" },
  { label: "2", valueCents: 200, type: "coin" },
  { label: "5", valueCents: 500, type: "note" },
  { label: "10", valueCents: 1000, type: "note" },
  { label: "20", valueCents: 2000, type: "note" },
  { label: "50", valueCents: 5000, type: "note" },
  { label: "100", valueCents: 10000, type: "note" },
  { label: "200", valueCents: 20000, type: "note" }
];

const priceGroups = [
  { title: "Produkte", entries: products },
  { title: "Zusätze", entries: addons },
  { title: "Pfand", entries: depositTypes }
];
const defaultPrices = Object.fromEntries(priceGroups.flatMap(group =>
  group.entries.map(entry => [entry.id, entry.priceCents])));
const priceEntries = priceGroups.flatMap(group => group.entries);

const productById = new Map(products.map(item => [item.id, item]));
const addonById = new Map(addons.map(item => [item.id, item]));
const depositById = new Map(depositTypes.map(item => [item.id, item]));

const state = {
  items: [],
  activeItemUid: null,
  depositReturns: new Map(depositTypes.map(item => [item.id, 0])),
  cashCents: 0,
  cardCount: 0,
  history: [],
  tabs: [],
  nextSequence: 1
};

const productKeyElements = new Map();
const addonKeyElements = new Map();
const depositKeyElements = new Map();

const el = {
  posPage: document.getElementById("pos-page"),
  historyPage: document.getElementById("history-page"),
  historyButton: document.getElementById("history-button"),
  historyBack: document.getElementById("history-back"),
  historyClear: document.getElementById("history-clear"),
  historyList: document.getElementById("history-list"),
  historySubtitle: document.getElementById("history-subtitle"),

  mainGrid: document.getElementById("main-grid"),
  addonGrid: document.getElementById("addon-grid"),
  addonHint: document.getElementById("addon-hint"),
  depositGrid: document.getElementById("deposit-grid"),
  receipt: document.getElementById("receipt"),

  total: document.getElementById("total"),
  depositTotal: document.getElementById("deposit-total"),
  cashDisplay: document.getElementById("cash-display"),
  returnValue: document.getElementById("return"),

  cashSummary: document.getElementById("cash-summary"),
  cashToggle: document.getElementById("cash-toggle"),
  cashBackdrop: document.getElementById("cash-backdrop"),
  cashClose: document.getElementById("cash-close"),
  cashInput: document.getElementById("cash-input"),
  cashCoinsGrid: document.getElementById("cash-coins-grid"),
  cashNotesGrid: document.getElementById("cash-notes-grid"),
  cashClear: document.getElementById("cash-clear"),
  cashOk: document.getElementById("cash-ok"),

  resetButton: document.getElementById("reset-button"),
  completeButton: document.getElementById("complete-button"),
  fullscreenButton: document.getElementById("fullscreen-button")
};

function vibrate(duration = 12) {
  if (typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(duration);
    } catch (error) {
      console.debug("Vibration nicht verfügbar:", error);
    }
  }
}

function generateUid() {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const euroFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2
});

function formatMoney(cents) {
  return euroFormatter.format(cents / 100);
}

function formatCashInput(cents) {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function parseMoneyToCents(value) {
  let normalized = String(value ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(/€/g, "");

  if (normalized === "") {
    return 0;
  }

  // Deutsche Schreibweise: 1.000,50 -> 1000.50
  if (normalized.includes(",")) {
    normalized = normalized.replace(/\./g, "").replace(",", ".");
  } else {
    // Mehrere Punkte als Tausendertrenner behandeln, den letzten als Dezimalpunkt.
    const dotCount = (normalized.match(/\./g) || []).length;
    if (dotCount > 1) {
      const lastDot = normalized.lastIndexOf(".");
      normalized =
        normalized.slice(0, lastDot).replace(/\./g, "") +
        normalized.slice(lastDot);
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}

function applyRegister(data) {
  const prices = data.prices || defaultPrices;
  const pricesChanged = priceEntries.some(entry => entry.priceCents !== (prices[entry.id] ?? defaultPrices[entry.id]));
  for (const entry of priceEntries) entry.priceCents = prices[entry.id] ?? defaultPrices[entry.id];
  if (pricesChanged) {
    renderStaticKeys();
    render();
  }
  state.history = data.history;
  state.tabs = data.tabs;
  if (!el.historyPage.hidden) renderHistory();
  tabsButton.textContent = data.tabs.length ? `Deckel (${data.tabs.length})` : "Deckel";
}

function storageMessage(error) {
  return error instanceof RegisterConflict ? error.message :
    "Die Kasse konnte nicht auf den lokalen Speicher zugreifen. Bitte erneut versuchen.";
}

class RegisterConflict extends Error {}

async function refreshRegister() {
  applyRegister(await register.read());
}

function recordSale(data, order) {
  data.history.unshift(order);
  data.history = data.history.slice(0, MAX_HISTORY_ENTRIES);
}

function getActiveItem() {
  return state.items.find(item => item.uid === state.activeItemUid) ?? null;
}

function addProduct(productId) {
  const product = productById.get(productId);

  if (!product) {
    return;
  }

  const item = {
    uid: generateUid(),
    productId,
    addonIds: [],
    updatedSequence: state.nextSequence++
  };

  state.items.push(item);
  state.activeItemUid = item.uid;
  render();
  scrollReceiptToStart();
}

function selectItem(uid) {
  if (!state.items.some(item => item.uid === uid)) {
    return;
  }

  state.activeItemUid = uid;
  render();
}

function removeItem(uid) {
  const index = state.items.findIndex(item => item.uid === uid);

  if (index === -1) {
    return;
  }

  state.items.splice(index, 1);

  if (state.activeItemUid === uid) {
    const replacement = [...state.items].sort(
      (a, b) => (b.updatedSequence ?? 0) - (a.updatedSequence ?? 0)
    )[0];
    state.activeItemUid = replacement?.uid ?? null;
  }

  render();
}

function canAddAddon(product, addonId) {
  return product?.allowedAddons.includes(addonId) ?? false;
}

function toggleAddon(addonId) {
  const activeItem = getActiveItem();

  if (!activeItem || !canAddAddon(productById.get(activeItem.productId), addonId)) {
    vibrate(35);
    return;
  }

  const index = activeItem.addonIds.indexOf(addonId);

  if (index === -1) {
    activeItem.addonIds.push(addonId);
  } else {
    activeItem.addonIds.splice(index, 1);
  }

  // Eine geänderte Kombination gilt wieder als die aktuellste.
  activeItem.updatedSequence = state.nextSequence++;
  render();
  scrollReceiptToStart();
}

function changeDepositReturn(depositId, delta) {
  if (!depositById.has(depositId)) {
    return;
  }

  const current = state.depositReturns.get(depositId) ?? 0;
  state.depositReturns.set(depositId, Math.max(0, current + delta));
  render();
}

function calculateItemCents(item) {
  const product = productById.get(item.productId);

  if (!product) {
    return 0;
  }

  const addonTotal = item.addonIds.reduce(
    (sum, addonId) => sum + (addonById.get(addonId)?.priceCents ?? 0),
    0
  );

  return product.priceCents + addonTotal;
}

function calculateAutomaticDepositCents() {
  return state.items.reduce((sum, item) => {
    const product = productById.get(item.productId);

    if (!product?.depositId) {
      return sum;
    }

    return sum + (depositById.get(product.depositId)?.priceCents ?? 0);
  }, 0);
}

function calculateDepositReturnCents() {
  return depositTypes.reduce(
    (sum, deposit) =>
      sum + deposit.priceCents * (state.depositReturns.get(deposit.id) ?? 0),
    0
  );
}

function calculateNetDepositCents() {
  return calculateAutomaticDepositCents() - calculateDepositReturnCents();
}

function eligibleCardItems(items) {
  return items.filter(item => item.productId === "punsch" || item.productId === "quittensaft").length;
}

function cardValue(items, count) {
  return items.filter(item => item.productId === "punsch" || item.productId === "quittensaft")
    .slice(0, count)
    .reduce((sum, item) => sum + (item.basePriceCents ?? productById.get(item.productId)?.priceCents ?? 0), 0);
}

function calculateTotalCents() {
  const itemTotal = state.items.reduce(
    (sum, item) => sum + calculateItemCents(item),
    0
  );

  return itemTotal + calculateNetDepositCents() - cardValue(state.items, state.cardCount);
}

function hasCurrentOrder() {
  return state.items.length > 0 ||
    [...state.depositReturns.values()].some(count => count > 0);
}

function resetCurrentOrder() {
  state.items = [];
  state.activeItemUid = null;

  for (const deposit of depositTypes) {
    state.depositReturns.set(deposit.id, 0);
  }

  state.cashCents = 0;
  state.cardCount = 0;
  state.nextSequence = 1;
  el.cashInput.value = formatCashInput(0);
  closeCashSheet();
  render();
}

function createHistorySnapshot() {
  const totalCents = calculateTotalCents();
  const depositCents = calculateNetDepositCents();

  return {
    id: generateUid(),
    createdAt: new Date().toISOString(),
    items: state.items.map(item => ({
      productId: item.productId,
      addonIds: [...new Set(item.addonIds)].sort(),
      basePriceCents: productById.get(item.productId)?.priceCents ?? 0,
      unitPriceCents: calculateItemCents(item) + (depositById.get(productById.get(item.productId)?.depositId)?.priceCents ?? 0),
      depositUnitPriceCents: depositById.get(productById.get(item.productId)?.depositId)?.priceCents ?? 0
    })),
    depositReturnValueCents: Object.fromEntries(depositTypes.map(deposit =>
      [deposit.id, deposit.priceCents * (state.depositReturns.get(deposit.id) ?? 0)])),
    depositReturns: Object.fromEntries(state.depositReturns),
    automaticDepositCents: calculateAutomaticDepositCents(),
    depositCents,
    cardCount: state.cardCount,
    cardValueCents: cardValue(state.items, state.cardCount),
    totalCents,
    cashCents: state.cashCents,
    changeCents: state.cashCents > 0 ? state.cashCents - totalCents : null
  };
}

async function completeOrder() {
  if (!hasCurrentOrder()) {
    return;
  }

  if (el.posPage.inert) return;
  el.posPage.inert = true;
  try {
    const order = createHistorySnapshot();
    applyRegister(await register.update(data => recordSale(data, order)));
    resetCurrentOrder();
  } catch (error) {
    window.alert(storageMessage(error));
  } finally {
    el.posPage.inert = false;
  }
}

function setCash(cents) {
  state.cashCents = Math.max(0, cents);
  el.cashInput.value = formatCashInput(state.cashCents);
  renderSummary();
}

function readCashInput() {
  setCash(parseMoneyToCents(el.cashInput.value));
}

function addCash(cents) {
  setCash(state.cashCents + cents);
}

function openCashSheet() {
  el.posPage.inert = true;
  el.cashBackdrop.classList.add("open");
  el.cashBackdrop.setAttribute("aria-hidden", "false");
  el.cashClose.focus();
}

function closeCashSheet() {
  if (!el.cashBackdrop.classList.contains("open")) return;
  el.posPage.inert = false;
  el.cashToggle.focus();
  el.cashBackdrop.classList.remove("open");
  el.cashBackdrop.setAttribute("aria-hidden", "true");
}

const tabletLayout = window.matchMedia("(min-width: 900px) and (min-height: 550px) and (orientation: landscape)");
const historyPosition = document.getElementById("history-position");
const HISTORY_POSITION_KEY = "bratapfelrechner-history-position";
let historySide = "right";
let lastHistorySide = "right";
try {
  const last = localStorage.getItem(HISTORY_POSITION_KEY + "-last");
  if (last === "left" || last === "right") lastHistorySide = last;
  const saved = localStorage.getItem(HISTORY_POSITION_KEY);
  if (["left", "right", "hidden"].includes(saved)) historySide = saved;
} catch {
  // Die Ansicht kann auch ohne dauerhaft gespeicherte Einstellung genutzt werden.
}

function applyHistoryLayout() {
  const sidebar = tabletLayout.matches && historySide !== "hidden";
  document.body.classList.toggle("history-left", sidebar && historySide === "left");
  document.body.classList.toggle("history-right", sidebar && historySide === "right");
  historyPosition.value = historySide === "hidden" ? lastHistorySide : historySide;
  el.posPage.hidden = false;
  el.historyPage.hidden = !sidebar;
  el.historyBack.setAttribute("aria-label", tabletLayout.matches ? "Verlauf ausblenden" : "Zurück");
  el.historyButton.setAttribute("aria-label", sidebar ? "Verlauf ausblenden" : "Bestellprotokoll öffnen");
}

function setHistorySide(side) {
  historySide = side;
  if (side !== "hidden") lastHistorySide = side;
  try {
    localStorage.setItem(HISTORY_POSITION_KEY, side);
    localStorage.setItem(HISTORY_POSITION_KEY + "-last", lastHistorySide);
  } catch {
    // Die aktuelle Einstellung bleibt bis zum Schließen der Seite erhalten.
  }
  applyHistoryLayout();
}

async function openHistory() {
  try {
    await refreshRegister();
  } catch (error) {
    window.alert(storageMessage(error));
    return;
  }
  closeCashSheet();
  renderHistory();
  if (tabletLayout.matches) {
    setHistorySide(historySide === "hidden" ? lastHistorySide : "hidden");
  } else {
    el.posPage.hidden = true;
    el.historyPage.hidden = false;
    el.historyBack.focus();
  }
}

function closeHistory() {
  if (tabletLayout.matches) {
    setHistorySide("hidden");
  } else {
    el.historyPage.hidden = true;
    el.posPage.hidden = false;
  }
  el.historyButton.focus();
}

historyPosition.addEventListener("change", () => {
  setHistorySide(historyPosition.value);
});
tabletLayout.addEventListener("change", applyHistoryLayout);

async function clearHistory() {
  if (state.history.length === 0) {
    return;
  }

  const confirmDialog = document.getElementById("history-confirm");
  const confirmButton = document.getElementById("history-confirm-clear");
  confirmButton.disabled = true;
  try {
    applyRegister(await register.update(data => { data.history = []; }));
    renderHistory();
    confirmDialog.close();
  } catch (error) {
    document.getElementById("history-error").textContent = storageMessage(error);
  } finally {
    confirmButton.disabled = false;
  }
}

function isFullscreen() {
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement
  );
}

async function toggleFullscreen() {
  try {
    if (isFullscreen()) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } else {
      const root = document.documentElement;

      if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        root.webkitRequestFullscreen();
      }
    }
  } catch (error) {
    console.debug("Vollbildmodus nicht verfügbar:", error);
  }

  updateFullscreenButton();
}

function updateFullscreenButton() {
  const fullscreen = isFullscreen();
  el.fullscreenButton.textContent = fullscreen ? "×" : "⛶";
  el.fullscreenButton.setAttribute(
    "aria-label",
    fullscreen ? "Vollbild verlassen" : "Vollbild öffnen"
  );
}

function createProductKey(product) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "key key-primary";
  button.dataset.product = product.id;

  const name = document.createElement("span");
  name.className = "key-name";
  name.textContent = product.name;

  const price = document.createElement("span");
  price.className = "key-price";
  price.textContent = formatMoney(product.priceCents);

  const count = document.createElement("span");
  count.className = "key-count";
  count.textContent = "0";

  button.append(name, price, count);
  button.addEventListener("click", () => addProduct(product.id));

  productKeyElements.set(product.id, { count });
  return button;
}

function createAddonKey(addon) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "key key-addon";

  const name = document.createElement("span");
  name.className = "key-name";
  name.textContent = addon.name;

  const price = document.createElement("span");
  price.className = "key-price";
  price.textContent =
    addon.priceCents === 0 ? "kostenlos" : `+ ${formatMoney(addon.priceCents)}`;

  const check = document.createElement("span");
  check.className = "key-check";
  check.textContent = "✓";

  button.append(name, price, check);
  button.addEventListener("click", () => toggleAddon(addon.id));

  addonKeyElements.set(addon.id, { button, check });
  return button;
}

function createDepositKey(deposit) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "key key-deposit";

  const name = document.createElement("span");
  name.className = "key-name";
  name.textContent = deposit.name;

  const price = document.createElement("span");
  price.className = "key-price";
  price.textContent = `− ${formatMoney(deposit.priceCents)}`;

  const count = document.createElement("span");
  count.className = "key-count";
  count.textContent = "0";

  button.append(name, price, count);
  button.addEventListener("click", () => changeDepositReturn(deposit.id, 1));

  depositKeyElements.set(deposit.id, { count });
  return button;
}

function renderStaticKeys() {
  const main = document.createDocumentFragment();
  const addonFragment = document.createDocumentFragment();
  const deposits = document.createDocumentFragment();

  for (const product of products) {
    main.appendChild(createProductKey(product));
  }

  for (const addon of addons) {
    addonFragment.appendChild(createAddonKey(addon));
  }

  for (const deposit of depositTypes) {
    deposits.appendChild(createDepositKey(deposit));
  }

  el.mainGrid.replaceChildren(main);
  el.addonGrid.replaceChildren(addonFragment);
  el.depositGrid.replaceChildren(deposits);
}

function renderProductCounts() {
  for (const product of products) {
    const ref = productKeyElements.get(product.id);
    const count = state.items.filter(item => item.productId === product.id).length;

    ref.count.textContent = count;
    ref.count.classList.toggle("visible", count > 0);
  }
}

function renderAddonState() {
  const activeItem = getActiveItem();
  const activeProduct = activeItem
    ? productById.get(activeItem.productId)
    : null;

  el.addonHint.textContent = activeProduct
    ? (activeProduct.allowedAddons.length ? `für ${activeProduct.shortName}` : `${activeProduct.shortName} · ohne Zusätze`)
    : "zuerst Produkt wählen";

  el.addonHint.classList.toggle("active-target", Boolean(activeProduct));

  for (const addon of addons) {
    const ref = addonKeyElements.get(addon.id);
    const selected = Boolean(activeItem?.addonIds.includes(addon.id));

    ref.button.disabled = !canAddAddon(activeProduct, addon.id);
    ref.button.setAttribute("aria-pressed", String(selected));
    ref.button.classList.toggle("selected", selected);
    ref.check.classList.toggle("visible", selected);
  }
}

function renderDepositCounts() {
  for (const deposit of depositTypes) {
    const ref = depositKeyElements.get(deposit.id);
    const count = state.depositReturns.get(deposit.id) ?? 0;

    ref.count.textContent = count;
    ref.count.classList.toggle("visible", count > 0);
  }
}

function groupItemsByCombination(items, { newestFirst = false } = {}) {
  const grouped = new Map();
  const safeItems = Array.isArray(items) ? items : [];

  safeItems.forEach((item, index) => {
    const addonIds = Array.isArray(item.addonIds)
      ? [...new Set(item.addonIds)].sort()
      : [];
    const key = JSON.stringify([item.productId, addonIds, Boolean(item.depositExcluded), item.unitPriceCents]);
    const sequence = Number.isFinite(item.updatedSequence)
      ? item.updatedSequence
      : index + 1;

    if (!grouped.has(key)) {
      grouped.set(key, {
        productId: item.productId,
        addonIds,
        depositExcluded: Boolean(item.depositExcluded),
        unitPriceCents: item.unitPriceCents,
        uids: [],
        newestUid: item.uid ?? null,
        newestSequence: sequence,
        firstIndex: index,
        count: 0
      });
    }

    const group = grouped.get(key);
    group.uids.push(item.uid);
    group.count += 1;

    if (sequence >= group.newestSequence) {
      group.newestSequence = sequence;
      group.newestUid = item.uid ?? group.newestUid;
    }
  });

  const groups = [...grouped.values()];

  if (newestFirst) {
    groups.sort((a, b) =>
      b.newestSequence - a.newestSequence ||
      b.firstIndex - a.firstIndex
    );
  }

  return groups;
}

function createItemReceiptChip(group) {
  const product = productById.get(group.productId);
  const isActive = group.uids.includes(state.activeItemUid);
  const selectedUid = isActive ? state.activeItemUid : group.newestUid;

  const chip = document.createElement("div");
  chip.className = "receipt-chip";
  chip.classList.toggle("active", isActive);
  const main = document.createElement("button");
  main.type = "button";
  main.setAttribute("aria-pressed", String(isActive));
  main.setAttribute(
    "aria-label",
    `${group.count > 1 ? `${group.count} mal ` : ""}${product?.name ?? "Position"} für Zusätze auswählen`
  );

  main.className = "receipt-main";

  const text = document.createElement("div");
  text.className = "receipt-text";

  const name = document.createElement("span");
  name.className = "receipt-name";
  const productName = product?.shortName ?? group.productId;
  name.textContent = group.count > 1
    ? `${group.count}× ${productName}`
    : productName;

  const addonLine = document.createElement("span");
  addonLine.className = "receipt-addons";
  addonLine.textContent = group.addonIds
    .map(id => addonById.get(id)?.shortName ?? id)
    .join(" + ");

  text.append(name);

  if (group.addonIds.length > 0) {
    text.append(addonLine);
  }

  main.append(text);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "receipt-remove";
  remove.textContent = "−";
  remove.setAttribute(
    "aria-label",
    `${product?.name ?? "Position"} einmal entfernen`
  );
  remove.addEventListener("click", event => {
    event.stopPropagation();
    // Ist gerade eine konkrete Position dieser Gruppe aktiv, wird genau
    // diese entfernt. Andernfalls die neueste Position der Gruppe.
    removeItem(selectedUid);
  });

  chip.append(main, remove);

  main.addEventListener("click", () => selectItem(selectedUid));

  return chip;
}

function createDepositReceiptChip(deposit, count) {
  const chip = document.createElement("div");
  chip.className = "receipt-chip";

  const main = document.createElement("div");
  main.className = "receipt-main";

  const text = document.createElement("div");
  text.className = "receipt-text";

  const name = document.createElement("span");
  name.className = "receipt-name";
  name.textContent = `${count}× ${deposit.shortName}`;

  text.append(name);
  main.append(text);

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "receipt-remove";
  remove.textContent = "−";
  remove.setAttribute("aria-label", `${deposit.name} Rückgabe reduzieren`);
  remove.addEventListener("click", () => changeDepositReturn(deposit.id, -1));

  chip.append(main, remove);
  return chip;
}

function renderReceipt() {
  document.getElementById("sale-status").textContent = "";
  const fragment = document.createDocumentFragment();

  // Identische Kombinationen werden auch im aktuellen Bon zusammengefasst.
  // Die Gruppe mit der zuletzt angelegten Position steht immer ganz links.
  for (const group of groupItemsByCombination(state.items, { newestFirst: true })) {
    fragment.appendChild(createItemReceiptChip(group));
  }

  for (const deposit of depositTypes) {
    const count = state.depositReturns.get(deposit.id) ?? 0;

    if (count > 0) {
      fragment.appendChild(createDepositReceiptChip(deposit, count));
    }
  }

  el.receipt.replaceChildren(fragment);
}

function scrollReceiptToStart() {
  requestAnimationFrame(() => {
    el.receipt.scrollLeft = 0;
  });
}

function renderSummary() {
  const total = calculateTotalCents();
  const deposit = calculateNetDepositCents();
  const change = state.cashCents - total;

  el.total.textContent = formatMoney(total);
  el.depositTotal.textContent = formatMoney(deposit);
  el.cashDisplay.textContent = formatMoney(state.cashCents);
  el.cashSummary.textContent = `${formatMoney(state.cashCents)} ›`;
  if (state.cashCents <= 0) {
    el.returnValue.textContent = "—";
    el.returnValue.classList.remove("negative");
  } else {
    el.returnValue.textContent = formatMoney(change);
    el.returnValue.classList.toggle("negative", change < 0);
  }
  bookButton.disabled = !hasCurrentOrder();
  el.completeButton.disabled = bookButton.disabled;
  el.resetButton.disabled = !hasCurrentOrder() && state.cashCents === 0;
}

function renderCashKeys(coinsGrid, notesGrid, addValue) {
  const coinFragment = document.createDocumentFragment();
  const noteFragment = document.createDocumentFragment();

  for (const entry of cashValues) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cash-key";
    button.textContent = `${entry.label} €`;
    button.addEventListener("click", () => addValue(entry.valueCents));

    if (entry.type === "coin") {
      coinFragment.appendChild(button);
    } else {
      noteFragment.appendChild(button);
    }
  }

  coinsGrid.replaceChildren(coinFragment);
  notesGrid.replaceChildren(noteFragment);
}

function renderHistory() {
  const fragment = document.createDocumentFragment();

  el.historySubtitle.textContent = state.history.length === 0
    ? "Keine Bestellungen"
    : `${state.history.length} gespeicherte ${state.history.length === 1 ? "Bestellung" : "Bestellungen"}`;

  el.historyClear.disabled = state.history.length === 0;
  el.historyClear.style.opacity = state.history.length === 0 ? "0.4" : "1";

  if (state.history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent =
      "Abgeschlossene Bestellungen erscheinen hier mit ihren Produkt-Zusatz-Kombinationen.";
    fragment.appendChild(empty);
    el.historyList.replaceChildren(fragment);
    return;
  }

  state.history.forEach((order, index) => {
    const card = document.createElement("details");
    card.className = "history-card";

    if (index === 0) {
      card.open = true;
    }

    const summary = document.createElement("summary");

    const left = document.createElement("div");

    const time = document.createElement("div");
    time.className = "history-time";

    const date = new Date(order.createdAt);
    time.textContent = Number.isNaN(date.getTime())
      ? "Unbekannte Zeit"
      : new Intl.DateTimeFormat("de-DE", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        }).format(date);

    const count = document.createElement("div");
    count.className = "history-count";
    const itemCount = Array.isArray(order.items) ? order.items.length : 0;
    count.textContent =
      itemCount === 1 ? "1 Artikel" : `${itemCount} Artikel`;

    if (order.tabName) {
      const group = document.createElement("strong");
      group.textContent = `Deckel · ${order.tabName}`;
      left.append(group);
      count.textContent += ` · ${roundCount(order.roundCount)}`;
    }
    left.append(time, count);

    const total = document.createElement("div");
    total.className = "history-total";
    total.textContent = formatMoney(order.totalCents ?? 0);

    summary.append(left, total);

    const details = document.createElement("div");
    details.className = "history-details";

    for (const item of groupItemsByCombination(order.items ?? [])) {
      const product = productById.get(item.productId);

      const line = document.createElement("div");
      line.className = "history-line";

      const lineText = document.createElement("div");

      const lineName = document.createElement("div");
      lineName.className = "history-line-name";
      const productName = product?.name ?? item.productId;
      lineName.textContent = item.count > 1
        ? `${item.count}× ${productName}`
        : productName;

      lineText.append(lineName);

      if (item.addonIds.length > 0) {
        const addonLine = document.createElement("div");
        addonLine.className = "history-line-addons";
        addonLine.textContent =
          "+ " +
          item.addonIds
            .map(id => addonById.get(id)?.name ?? id)
            .join(" + ");
        lineText.append(addonLine);
      }

      const linePrice = document.createElement("div");
      linePrice.className = "history-line-price";

      const basePrice = product?.priceCents ?? 0;
      const addonPrice = item.addonIds.reduce(
        (sum, id) => sum + (addonById.get(id)?.priceCents ?? 0),
        0
      );
      const depositPrice = product?.depositId && !item.depositExcluded
        ? (depositById.get(product.depositId)?.priceCents ?? 0)
        : 0;
      const unitPrice = item.unitPriceCents ?? basePrice + addonPrice + depositPrice;

      linePrice.textContent = formatMoney(unitPrice * item.count);

      line.append(lineText, linePrice);
      details.appendChild(line);
    }

    if (Array.isArray(order.rounds) && order.rounds.length) {
      const rounds = document.createElement("details");
      rounds.className = "history-rounds";
      const heading = document.createElement("summary");
      heading.textContent = "Runden und separates Pfand";
      rounds.append(heading);
      order.rounds.forEach((round, index) => {
        const line = document.createElement("div");
        line.className = "history-line";
        const label = document.createElement("span");
        const date = new Date(round.createdAt);
        const time = Number.isNaN(date.getTime()) ? "" : ` · ${new Intl.DateTimeFormat("de-DE", {
          hour: "2-digit", minute: "2-digit"
        }).format(date)}`;
        label.textContent = `Runde ${index + 1}${time}`;
        const amount = document.createElement("span");
        amount.textContent = typeof round.separateDepositCents === "number"
          ? `Pfand separat ${formatMoney(round.separateDepositCents)}`
          : "Pfand in der Runde abgerechnet";
        line.append(label, amount);
        rounds.append(line);
      });
      details.append(rounds);
    }

    if (order.cardCount) {
      const line = document.createElement("div");
      line.className = "history-line";
      const label = document.createElement("span");
      label.textContent = `${order.cardCount}× mit 10er-Karte`;
      const value = document.createElement("strong");
      value.textContent = `− ${formatMoney(order.cardValueCents ?? order.cardCount * 400)}`;
      line.append(label, value);
      details.append(line);
    }

    for (const deposit of depositTypes) {
      const returnCount = Number(order.depositReturns?.[deposit.id] ?? 0);

      if (returnCount <= 0) {
        continue;
      }

      const line = document.createElement("div");
      line.className = "history-line";

      const lineName = document.createElement("div");
      lineName.className = "history-line-name";
      lineName.textContent = `${returnCount}× Pfandrückgabe ${deposit.name}`;

      const linePrice = document.createElement("div");
      linePrice.className = "history-line-price";
      linePrice.textContent = `− ${formatMoney(order.depositReturnValueCents?.[deposit.id] ?? deposit.priceCents * returnCount)}`;

      line.append(lineName, linePrice);
      details.appendChild(line);
    }

    const finance = document.createElement("div");
    finance.className = "history-finance";

    const financeValues = [
      ["Pfand netto", order.depositCents ?? 0],
      ["Bar", order.cashCents ?? 0],
      ["Rückgeld", order.changeCents]
    ];

    for (const [label, value] of financeValues) {
      const box = document.createElement("div");
      box.className = "history-finance-box";

      const labelEl = document.createElement("span");
      labelEl.className = "history-finance-label";
      labelEl.textContent = label;

      const valueEl = document.createElement("span");
      valueEl.className = "history-finance-value";
      valueEl.textContent =
        value === null || value === undefined ? "—" : formatMoney(value);

      box.append(labelEl, valueEl);
      finance.appendChild(box);
    }

    details.appendChild(finance);
    card.append(summary, details);
    fragment.appendChild(card);
  });

  el.historyList.replaceChildren(fragment);
}

function render() {
  state.cardCount = Math.min(state.cardCount, eligibleCardItems(state.items));
  renderCardCounter("card", state.cardCount, eligibleCardItems(state.items));
  renderProductCounts();
  renderAddonState();
  renderDepositCounts();
  renderReceipt();
  renderSummary();
}



function renderCardCounter(prefix, count, maximum) {
  document.getElementById(`${prefix}-payment`).hidden = maximum === 0;
  document.getElementById(`${prefix}-count`).textContent = count;
  document.getElementById(`${prefix}-hint`).textContent = `${count} von ${maximum} Getränken · älteste zuerst`;
  document.getElementById(`${prefix}-minus`).disabled = count <= 0;
  document.getElementById(`${prefix}-plus`).disabled = count >= maximum;
}

document.getElementById("card-minus").addEventListener("click", () => { state.cardCount--; render(); });
document.getElementById("card-plus").addEventListener("click", () => { state.cardCount++; render(); });

const priceDialog = document.getElementById("price-dialog");
const priceForm = document.getElementById("price-form");
const priceFields = document.getElementById("price-fields");
const priceError = document.getElementById("price-error");
const priceSave = document.getElementById("price-save");
let editingPrices = null;

for (const group of priceGroups) {
  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = group.title;
  section.append(heading);
  for (const entry of group.entries) {
    const label = document.createElement("label");
    label.className = "price-row";
    const name = document.createElement("span");
    name.textContent = entry.name;
    const input = document.createElement("input");
    input.name = entry.id;
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.required = true;
    input.addEventListener("focus", () => input.select());
    const currency = document.createElement("span");
    currency.textContent = "€";
    label.append(name, input, currency);
    section.append(label);
  }
  priceFields.append(section);
}

function preserveOrderPrices(order) {
  for (const item of order.items || []) {
    const product = productById.get(item.productId);
    if (!product) continue;
    const deposit = defaultPrices[product.depositId] ?? 0;
    item.basePriceCents ??= defaultPrices[item.productId];
    item.depositUnitPriceCents ??= deposit;
    item.unitPriceCents ??= item.basePriceCents +
      (item.addonIds || []).reduce((sum, id) => sum + (defaultPrices[id] ?? 0), 0) +
      (item.depositExcluded ? 0 : deposit);
  }
  order.depositReturnValueCents ??= Object.fromEntries(depositTypes.map(deposit =>
    [deposit.id, (order.depositReturns?.[deposit.id] ?? 0) * defaultPrices[deposit.id]]));
}

document.getElementById("settings-button").addEventListener("click", async () => {
  try {
    await refreshRegister();
  } catch (error) {
    window.alert(storageMessage(error));
    return;
  }
  editingPrices = Object.fromEntries(priceEntries.map(entry => [entry.id, entry.priceCents]));
  for (const entry of priceEntries) {
    priceForm.elements.namedItem(entry.id).value = formatCashInput(entry.priceCents);
  }
  priceError.textContent = "";
  priceDialog.showModal();
  document.getElementById("price-close").focus();
});
document.getElementById("price-close").addEventListener("click", () => priceDialog.close());
priceDialog.addEventListener("cancel", event => { if (priceSave.disabled) event.preventDefault(); });
priceForm.addEventListener("submit", async event => {
  event.preventDefault();
  const prices = {};
  for (const entry of priceEntries) {
    const input = priceForm.elements.namedItem(entry.id);
    const value = input.value.trim();
    if (!/^\d+(?:[,.]\d{1,2})?$/.test(value)) {
      priceError.textContent = `Bitte einen gültigen Preis für ${entry.name} eingeben.`;
      input.focus();
      return;
    }
    const cents = parseMoneyToCents(value);
    if (!Number.isSafeInteger(cents)) {
      priceError.textContent = `Der Preis für ${entry.name} ist zu groß.`;
      input.focus();
      return;
    }
    prices[entry.id] = cents;
  }
  priceSave.disabled = true;
  try {
    const updated = await register.update(data => {
      for (const entry of priceEntries) {
        if ((data.prices?.[entry.id] ?? defaultPrices[entry.id]) !== editingPrices[entry.id]) {
          throw new RegisterConflict("Die Preise wurden in einem anderen Fenster geändert. Bitte Einstellungen erneut öffnen.");
        }
      }
      for (const order of data.history) preserveOrderPrices(order);
      for (const tab of data.tabs) for (const order of tab.orders) preserveOrderPrices(order);
      data.prices = prices;
    });
    applyRegister(updated);
    priceDialog.close();
  } catch (error) {
    priceError.textContent = storageMessage(error);
  } finally {
    priceSave.disabled = false;
  }
});

const tabsButton = document.getElementById("tabs-button");
const bookButton = document.getElementById("book-button");
const tabsDialog = document.getElementById("tabs-dialog");
const tabName = document.getElementById("tab-name");
const tabCash = document.getElementById("tab-cash");
const tabNotice = document.getElementById("tab-notice");
const tabBook = document.getElementById("tab-book");
const tabSettle = document.getElementById("tab-settle");
let selectedTabId = null;
let savingTab = false;
let tabCardCount = 0;
const tabDepositReturns = new Map(depositTypes.map(deposit => [deposit.id, 0]));
let pickingTab = false;

function roundCount(count) {
  return `${count} ${count === 1 ? "Runde" : "Runden"}`;
}

function tabTotal(tab) {
  return tab.orders.reduce((sum, order) => sum + order.totalCents, 0);
}

function outstandingTabDeposits(tab, depositId) {
  const given = tab.orders.reduce((sum, order) => sum + (order.items || []).filter(item =>
    !item.depositExcluded && productById.get(item.productId)?.depositId === depositId).length, 0);
  const returned = tab.orders.reduce((sum, order) =>
    sum + Number(order.depositReturns?.[depositId] ?? 0), 0);
  return Math.max(0, given - returned);
}

function outstandingDepositPrices(tab, depositId) {
  const prices = [];
  let returned = 0;
  for (const order of tab.orders) {
    for (const item of order.items || []) {
      if (!item.depositExcluded && productById.get(item.productId)?.depositId === depositId) {
        prices.push(item.depositUnitPriceCents ?? defaultPrices[depositId]);
      }
    }
    returned += Number(order.depositReturns?.[depositId] ?? 0);
  }
  return prices.slice(returned);
}

function additionalTabDepositCents() {
  const tab = selectedTab();
  if (!tab) return 0;
  return depositTypes.reduce((sum, deposit) =>
    sum + outstandingDepositPrices(tab, deposit.id)
      .slice(0, tabDepositReturns.get(deposit.id) ?? 0)
      .reduce((subtotal, price) => subtotal + price, 0), 0);
}

function tabCardValue(tab, count) {
  const eligible = tab.orders.flatMap(order =>
    (order.items || []).filter(item => item.productId === "punsch" || item.productId === "quittensaft")
      .slice(order.cardCount || 0));
  return cardValue(eligible, count);
}

function payableTabTotal(tab) {
  return tabTotal(tab) - tabCardValue(tab, tabCardCount) - additionalTabDepositCents();
}

function selectedTab() {
  return state.tabs.find(tab => tab.id === selectedTabId);
}

function requireTab(data, id) {
  const tab = data.tabs.find(entry => entry.id === id);
  if (!tab) throw new RegisterConflict("Dieser Deckel wurde bereits geschlossen.");
  return tab;
}

function renderTabPayment() {
  const tab = selectedTab();
  if (!tab) return;
  const total = payableTabTotal(tab);
  const input = tabCash.value.trim();
  const valid = !input || /^\d+(?:[,.]\d{1,2})?$/.test(input);
  const change = input ? parseMoneyToCents(input) - total : 0;
  tabSettle.disabled = !valid || change < 0 || !tab.orders.length;
  const feedback = document.getElementById("tab-change");
  if (!valid) feedback.textContent = "Bitte einen gültigen Barbetrag eingeben.";
  else if (change < 0) feedback.textContent = `Es fehlen ${formatMoney(-change)}.`;
  else if (input) feedback.textContent = `Rückgeld ${formatMoney(change)}`;
  else feedback.textContent = total < 0 ? `Auszahlen: ${formatMoney(-total)}` : "";
}

function showTab(id) {
  selectedTabId = id;
  tabCardCount = 0;
  for (const deposit of depositTypes) tabDepositReturns.set(deposit.id, 0);
  tabCash.value = "";
  tabNotice.textContent = "";
  renderTabs();
}

function renderTabList() {
  const list = document.getElementById("tab-list");
  list.replaceChildren();
  if (!state.tabs.length) {
    if (!pickingTab) list.textContent = "Aktuell sind keine Deckel offen.";
    return;
  }
  for (const tab of state.tabs) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "tab-entry";
    const name = document.createElement("strong");
    name.textContent = tab.name;
    const balance = document.createElement("small");
    balance.textContent = `${roundCount(tab.orders.length)} · ${formatMoney(tabTotal(tab))}`;
    row.append(name, balance);
    if (pickingTab) {
      row.setAttribute("aria-label", `Bon auf ${tab.name} buchen`);
      row.addEventListener("click", () => bookOrder(tab.id));
    } else {
      row.addEventListener("click", () => showTab(tab.id));
    }
    list.append(row);
  }
}

function renderTabDeposits(tab) {
  const section = document.getElementById("tab-deposit-return");
  const controls = document.getElementById("tab-deposit-controls");
  const available = depositTypes.map(deposit => ({
    ...deposit,
    outstanding: outstandingTabDeposits(tab, deposit.id)
  }));
  section.hidden = !available.some(deposit => deposit.outstanding);
  const allButton = document.getElementById("tab-deposit-all");
  allButton.disabled = available.every(deposit =>
    (tabDepositReturns.get(deposit.id) ?? 0) >= deposit.outstanding);

  for (const deposit of available) {
    const row = controls.querySelector(`[data-deposit-id="${deposit.id}"]`);
    row.hidden = deposit.outstanding === 0;
    const prices = outstandingDepositPrices(tab, deposit.id);
    const samePrice = prices.every(price => price === prices[0]);
    row.querySelector("span").textContent = samePrice
      ? `${deposit.name} · ${formatMoney(prices[0] ?? 0)}`
      : `${deposit.name} · unterschiedliche Pfandbeträge`;
    const count = Math.min(tabDepositReturns.get(deposit.id) ?? 0, deposit.outstanding);
    tabDepositReturns.set(deposit.id, count);
    row.querySelector("output").textContent = `${count} / ${deposit.outstanding}`;
    row.querySelector(".deposit-minus").disabled = count === 0;
    row.querySelector(".deposit-plus").disabled = count === deposit.outstanding;
  }
}

function renderTabDetail(tab) {
  const rounds = document.getElementById("tab-rounds");
  rounds.replaceChildren();
  tab.orders.forEach((order, index) => {
    const round = document.createElement("details");
    round.className = "tab-round";
    const summary = document.createElement("summary");
    const time = new Date(order.createdAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    summary.textContent = `Runde ${index + 1} · ${time} · ${formatMoney(order.totalCents)}`;
    if (typeof order.separateDepositCents === "number") {
      summary.textContent += ` · Pfand separat ${formatMoney(order.separateDepositCents)}`;
    } else if (order.depositCents) {
      summary.textContent += " · enthält Pfand";
    }
    const list = document.createElement("ul");
    const lines = groupItemsByCombination(order.items).map(group => {
      const extras = group.addonIds.map(id => addonById.get(id)?.name ?? id);
      return [`${group.count}× ${productById.get(group.productId)?.name ?? group.productId}`, ...extras].join(" + ");
    });
    for (const deposit of depositTypes) {
      const count = order.depositReturns[deposit.id];
      if (count) lines.push(`${count}× Pfandrückgabe ${deposit.name}`);
    }
    for (const line of lines) {
      const item = document.createElement("li");
      item.textContent = line;
      list.append(item);
    }
    if (order.cardCount) {
      const item = document.createElement("li");
      item.textContent = `${order.cardCount}× mit 10er-Karte`;
      list.append(item);
    }
    round.append(summary, list);
    rounds.append(round);
  });
  const remaining = tab.orders.reduce((sum, order) =>
    sum + eligibleCardItems(order.items || []) - (order.cardCount || 0), 0);
  tabCardCount = Math.min(tabCardCount, remaining);
  renderCardCounter("tab-card", tabCardCount, remaining);
  renderTabDeposits(tab);
  document.getElementById("tab-total").textContent = formatMoney(payableTabTotal(tab));
  tabBook.hidden = !hasCurrentOrder();
  renderBookingPreview(document.getElementById("tab-detail-preview"), hasCurrentOrder());
  tabBook.textContent = `Auf Deckel · ${formatMoney(calculateTotalCents() - calculateNetDepositCents())}`;
  document.getElementById("tab-payment").hidden = !tab.orders.length;
  document.getElementById("tab-discard").hidden = Boolean(tab.orders.length);
  renderTabPayment();
}

function renderTabs() {
  const tab = selectedTab();
  const pickerHint = document.getElementById("tab-pick-hint");
  document.getElementById("tabs-title").textContent = pickingTab ? "Auf welchen Deckel?" : tab?.name ?? "Offene Deckel";
  pickerHint.hidden = !pickingTab;
  if (pickingTab) {
    pickerHint.textContent = state.tabs.length
      ? "Gruppe zum Buchen antippen."
      : "Neue Gruppe für den Bon anlegen.";
  }
  renderBookingPreview(document.getElementById("tab-book-preview"), pickingTab);
  document.getElementById("tab-create-action").textContent = pickingTab ? "Anlegen & buchen" : "Öffnen";
  document.getElementById("tab-overview").hidden = Boolean(tab);
  document.getElementById("tab-detail").hidden = !tab;
  if (tab) renderTabDetail(tab);
  else renderTabList();
}

async function changeTab(change, afterSave) {
  if (savingTab) return;
  savingTab = true;
  tabsDialog.inert = true;
  try {
    applyRegister(await register.update(change));
    afterSave();
  } catch (error) {
    await refreshRegister().catch(() => {});
    renderTabs();
    tabNotice.textContent = storageMessage(error);
  } finally {
    tabsDialog.inert = false;
    savingTab = false;
  }
}

function renderBookingPreview(container, visible) {
  container.hidden = !visible;
  if (!visible) return;
  container.replaceChildren();
  const amount = document.createElement("strong");
  amount.textContent = `Auf den Deckel ${formatMoney(calculateTotalCents() - calculateNetDepositCents())}`;
  const deposit = document.createElement("span");
  deposit.textContent = `Pfand separat ${formatMoney(calculateAutomaticDepositCents())}`;
  container.append(amount, deposit);
  if (calculateDepositReturnCents() > 0) {
    const hint = document.createElement("span");
    hint.textContent = "Pfandrückgaben bitte separat abrechnen und vom Bon entfernen.";
    container.append(hint);
  }
}

function bookOrder(id, newGroupName) {
  if (!hasCurrentOrder()) return;
  if (calculateDepositReturnCents() > 0) {
    tabNotice.textContent = "Bitte Pfandrückgaben separat abrechnen und vom Bon entfernen.";
    return;
  }
  const order = createHistorySnapshot();
  order.separateDepositCents = order.automaticDepositCents;
  order.totalCents -= order.automaticDepositCents;
  order.automaticDepositCents = 0;
  order.depositCents = 0;
  order.items = order.items.map(item => ({
    ...item, depositExcluded: true,
    unitPriceCents: item.unitPriceCents - item.depositUnitPriceCents
  }));
  order.cashCents = 0;
  order.changeCents = null;
  changeTab(data => {
    const tab = newGroupName ? createTab(data, id, newGroupName) : requireTab(data, id);
    tab.orders.push(order);
  }, () => {
    resetCurrentOrder();
    tabsDialog.close();
    const tab = requireTab(state, id);
    document.getElementById("sale-status").textContent =
      `${formatMoney(order.totalCents)} auf ${tab.name} gebucht · Deckelstand ${formatMoney(tabTotal(tab))}`;
  });
}

function createTab(data, id, name) {
  if (data.tabs.some(tab => tab.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"))) {
    throw new RegisterConflict("Für diese Gruppe ist bereits ein Deckel offen.");
  }
  const tab = { id, name, orders: [] };
  data.tabs.push(tab);
  return tab;
}

function settleTab(event) {
  event.preventDefault();
  const tab = selectedTab();
  if (!tab || tabSettle.disabled) return;
  const total = payableTabTotal(tab);
  const cash = tabCash.value.trim() ? parseMoneyToCents(tabCash.value) : Math.max(0, total);
  changeTab(data => {
    const current = requireTab(data, tab.id);
    if (current.orders.length !== tab.orders.length) {
      throw new RegisterConflict("Eine Runde ist dazugekommen. Bitte die neue Summe prüfen.");
    }
    const orders = current.orders;
    const depositReturns = Object.fromEntries(depositTypes.map(({id}) =>
      [id, orders.reduce((sum, order) => sum + Number(order.depositReturns?.[id] ?? 0), 0)
        + (tabDepositReturns.get(id) ?? 0)]));
    recordSale(data, {
      id: generateUid(), createdAt: new Date().toISOString(), tabName: current.name,
      roundCount: orders.length,
      rounds: orders.map(order => ({
        createdAt: order.createdAt,
        totalCents: order.totalCents,
        separateDepositCents: order.separateDepositCents
      })),
      items: orders.flatMap(order => order.items), depositReturns,
      depositReturnValueCents: Object.fromEntries(depositTypes.map(deposit =>
        [deposit.id, orders.reduce((sum, order) => sum + (order.depositReturnValueCents?.[deposit.id] ??
          (order.depositReturns?.[deposit.id] ?? 0) * defaultPrices[deposit.id]), 0) +
          outstandingDepositPrices(tab, deposit.id).slice(0, tabDepositReturns.get(deposit.id) ?? 0)
            .reduce((sum, price) => sum + price, 0)])),
      automaticDepositCents: orders.reduce((sum, order) => sum + order.automaticDepositCents, 0),
      depositCents: orders.reduce((sum, order) => sum + order.depositCents, 0) - additionalTabDepositCents(),
      cardCount: orders.reduce((sum, order) => sum + (order.cardCount || 0), 0) + tabCardCount,
      cardValueCents: orders.reduce((sum, order) => sum + (order.cardValueCents || 0), 0) + tabCardValue(tab, tabCardCount),
      totalCents: total, cashCents: cash, changeCents: cash - total
    });
    data.tabs = data.tabs.filter(entry => entry.id !== tab.id);
  }, () => {
    tabsDialog.close();
    document.getElementById("sale-status").textContent = `${tab.name} abgerechnet · ${formatMoney(total)}`;
  });
}

async function openTabs(forBooking) {
  pickingTab = forBooking;
  tabName.value = "";
  showTab(null);
  tabsDialog.showModal();
  try {
    await refreshRegister();
    renderTabs();
  } catch (error) {
    tabNotice.textContent = storageMessage(error);
  }
}
tabsButton.addEventListener("click", () => openTabs(false));
bookButton.addEventListener("click", () => openTabs(true));
tabsDialog.addEventListener("cancel", event => { if (savingTab) event.preventDefault(); });
document.getElementById("tabs-close").addEventListener("click", () => tabsDialog.close());
document.getElementById("tabs-back").addEventListener("click", () => showTab(null));
document.getElementById("tab-create").addEventListener("submit", event => {
  event.preventDefault();
  const name = tabName.value.trim();
  if (!name) {
    tabNotice.textContent = "Bitte einen Gruppennamen eingeben.";
    tabName.focus();
    return;
  }
  const id = generateUid();
  if (pickingTab) {
    bookOrder(id, name);
  } else {
    changeTab(data => createTab(data, id, name), () => { tabName.value = ""; showTab(id); });
  }
});
const tabDepositControls = document.getElementById("tab-deposit-controls");
for (const deposit of depositTypes) {
  const row = document.createElement("div");
  row.className = "tab-deposit-row";
  row.dataset.depositId = deposit.id;

  const name = document.createElement("span");
  name.textContent = deposit.name;
  const minus = document.createElement("button");
  minus.type = "button";
  minus.className = "deposit-minus";
  minus.textContent = "−";
  minus.setAttribute("aria-label", `Eine Rückgabe ${deposit.name} weniger`);
  const count = document.createElement("output");
  count.setAttribute("aria-label", `Ausgewählte Rückgaben ${deposit.name}`);
  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "deposit-plus";
  plus.textContent = "+";
  plus.setAttribute("aria-label", `Eine Rückgabe ${deposit.name} mehr`);

  minus.addEventListener("click", () => {
    tabDepositReturns.set(deposit.id, tabDepositReturns.get(deposit.id) - 1);
    renderTabDetail(selectedTab());
  });
  plus.addEventListener("click", () => {
    tabDepositReturns.set(deposit.id, tabDepositReturns.get(deposit.id) + 1);
    renderTabDetail(selectedTab());
  });
  row.append(name, minus, count, plus);
  tabDepositControls.append(row);
}
document.getElementById("tab-deposit-all").addEventListener("click", () => {
  const tab = selectedTab();
  for (const deposit of depositTypes) {
    tabDepositReturns.set(deposit.id, outstandingTabDeposits(tab, deposit.id));
  }
  renderTabDetail(tab);
});

document.getElementById("tab-card-minus").addEventListener("click", () => {
  tabCardCount--;
  renderTabDetail(selectedTab());
});
document.getElementById("tab-card-plus").addEventListener("click", () => {
  tabCardCount++;
  renderTabDetail(selectedTab());
});
tabBook.addEventListener("click", () => bookOrder(selectedTabId));
tabCash.addEventListener("input", renderTabPayment);
for (const input of [el.cashInput, tabCash]) {
  input.addEventListener("focus", () => input.select());
  input.addEventListener("click", () => input.select());
}
document.getElementById("tab-payment").addEventListener("submit", settleTab);
document.getElementById("tab-discard").addEventListener("click", () => {
  const id = selectedTabId;
  changeTab(data => {
    if (requireTab(data, id).orders.length) throw new RegisterConflict("Dieser Deckel enthält inzwischen eine Runde.");
    data.tabs = data.tabs.filter(tab => tab.id !== id);
  }, () => showTab(null));
});

document.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (button && !button.disabled) {
    vibrate();
  }
}, true);

el.cashToggle.addEventListener("click", openCashSheet);
el.cashClose.addEventListener("click", closeCashSheet);
el.cashOk.addEventListener("click", () => {
  readCashInput();
  closeCashSheet();
});

el.cashBackdrop.addEventListener("click", event => {
  if (event.target === el.cashBackdrop) {
    closeCashSheet();
  }
});

el.cashInput.addEventListener("change", readCashInput);
el.cashInput.addEventListener("blur", readCashInput);
el.cashInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    readCashInput();
    el.cashInput.blur();
  }
});

el.cashClear.addEventListener("click", () => setCash(0));
el.resetButton.addEventListener("click", resetCurrentOrder);
el.completeButton.addEventListener("click", completeOrder);

el.historyButton.addEventListener("click", openHistory);
el.historyBack.addEventListener("click", closeHistory);
const historyConfirm = document.getElementById("history-confirm");
el.historyClear.addEventListener("click", () => {
  document.getElementById("history-error").textContent = "";
  historyConfirm.showModal();
  document.getElementById("history-cancel").focus();
});
document.getElementById("history-cancel").addEventListener("click", () => historyConfirm.close());
document.getElementById("history-confirm-clear").addEventListener("click", clearHistory);

el.fullscreenButton.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || tabsDialog.open || historyConfirm.open || priceDialog.open) {
    return;
  }

  if (el.cashBackdrop.classList.contains("open")) {
    closeCashSheet();
  } else if (!el.historyPage.hidden) {
    closeHistory();
  }
});

// Die sichtbare Fläche verkleinert sich beim Öffnen der Bildschirmtastatur.
function updateVisibleViewport() {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  root.style.setProperty("--visible-top", `${viewport?.offsetTop ?? 0}px`);
  root.style.setProperty("--visible-height", `${viewport?.height ?? window.innerHeight}px`);

  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement)) return;
  const container = input.closest("#tabs-dialog, .cash-sheet, #price-dialog");
  if (!container) return;

  requestAnimationFrame(() => {
    const field = input.getBoundingClientRect();
    const area = container.getBoundingClientRect();
    const bottom = Math.min(area.bottom, (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight));
    if (field.bottom > bottom - 12) container.scrollTop += field.bottom - bottom + 12;
    if (field.top < area.top + 12) container.scrollTop -= area.top + 12 - field.top;
  });
}

window.visualViewport?.addEventListener("resize", updateVisibleViewport);
window.visualViewport?.addEventListener("scroll", updateVisibleViewport);
window.addEventListener("resize", updateVisibleViewport);
document.addEventListener("focusin", event => {
  if (event.target instanceof HTMLInputElement) {
    updateVisibleViewport();
    setTimeout(updateVisibleViewport, 350);
  }
});
updateVisibleViewport();

applyHistoryLayout();
refreshRegister().catch(error => { tabsButton.title = storageMessage(error); });
renderStaticKeys();
renderCashKeys(el.cashCoinsGrid, el.cashNotesGrid, addCash);
renderCashKeys(
  document.getElementById("tab-coins-grid"),
  document.getElementById("tab-notes-grid"),
  cents => {
    const input = tabCash.value.trim();
    if (input && !/^\d+(?:[,.]\d{1,2})?$/.test(input)) {
      renderTabPayment();
      return;
    }
    tabCash.value = formatCashInput(parseMoneyToCents(input) + cents);
    renderTabPayment();
  }
);
render();
renderHistory();
updateFullscreenButton();
