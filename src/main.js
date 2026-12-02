import "./style.css";
import {
  ACHIEVEMENTS,
  EQUIPMENT,
  RANKS,
  SAVE_KEY,
  TEAM,
  createInitialState,
  earn,
  getAchievementBonus,
  getBulkCost,
  getClickPower,
  getCost,
  getMaxAffordable,
  getOfflineReward,
  getRank,
  getViewsPerSecond,
  sanitizeState,
  spend,
  unlockAchievements,
} from "./game.js";

const $ = (selector) => document.querySelector(selector);
const elements = {
  views: $("#views"),
  perSecond: $("#per-second"),
  perClick: $("#per-click"),
  totalViews: $("#total-views"),
  totalClicks: $("#total-clicks"),
  clickValue: $("#click-value"),
  rankName: $("#rank-name"),
  rankNext: $("#rank-next"),
  rankProgress: $("#rank-progress"),
  rankProgressLabel: $("#rank-progress-label"),
  publishButton: $("#publish-button"),
  clickStage: $("#click-stage"),
  upgradeList: $("#upgrade-list"),
  achievementsGrid: $("#achievements-grid"),
  achievementBonus: $("#achievement-bonus"),
  saveStatus: $("#save-status"),
  saveLabel: $("#save-label"),
  soundToggle: $("#sound-toggle"),
  soundIcon: $("#sound-icon"),
  toastStack: $("#toast-stack"),
  announcer: $("#announcer"),
  offlineModal: $("#offline-modal"),
  offlineReward: $("#offline-reward"),
  resetModal: $("#reset-modal"),
};

let state = loadGame();
let activeTab = "equipment";
let buyAmount = 1;
let shopDirty = true;
let lastFrame = performance.now();
let lastAutoSave = Date.now();
let audioContext = null;
let pendingOfflineReward = 0;

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

function saveGame() {
  state.lastSavedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    elements.saveStatus.classList.remove("is-saving");
    elements.saveLabel.textContent = "Progresso salvo";
  } catch {
    elements.saveLabel.textContent = "Save indisponível";
  }
}

function format(value, maximumFractionDigits = 0) {
  if (!Number.isFinite(value)) return "0";
  return value.toLocaleString("pt-BR", {
    maximumFractionDigits: maximumFractionDigits,
  });
}

function compact(value) {
  if (!Number.isFinite(value)) return "0";
  const units = [
    { value: 1e12, suffix: " tri" },
    { value: 1e9, suffix: " bi" },
    { value: 1e6, suffix: " mi" },
    { value: 1e3, suffix: " mil" },
  ];
  const unit = units.find((item) => Math.abs(value) >= item.value);
  if (!unit) return format(Math.floor(value));
  const scaled = value / unit.value;
  const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${format(scaled, digits)}${unit.suffix}`;
}

function precise(value) {
  if (value >= 100_000) return compact(value);
  if (value >= 1_000) return format(value, 0);
  if (value >= 100) return format(value, 0);
  if (value >= 10) return format(value, 1);
  return format(value, 2).replace(/,00$/, "");
}

function itemCount(collection, id) {
  return state[collection][id] || 0;
}

function definitions() {
  return activeTab === "equipment" ? EQUIPMENT : TEAM;
}

function quote(definition) {
  const owned = itemCount(activeTab, definition.id);
  if (buyAmount === "max") {
    const result = getMaxAffordable(definition, owned, state.views);
    return { count: result.count, cost: result.total };
  }
  return {
    count: buyAmount,
    cost: getBulkCost(definition, owned, buyAmount),
  };
}

function renderStats() {
  const perSecond = getViewsPerSecond(state);
  const perClick = getClickPower(state);
  const rank = getRank(state.totalViews);

  elements.views.textContent = compact(state.views);
  elements.views.title = `${format(Math.floor(state.views))} views`;
  elements.perSecond.textContent = precise(perSecond);
  elements.perClick.textContent = precise(perClick);
  elements.totalViews.textContent = compact(state.totalViews);
  elements.totalViews.title = `${format(Math.floor(state.totalViews))} views`;
  elements.totalClicks.textContent = `${format(state.totalClicks)} ${
    state.totalClicks === 1 ? "publicação" : "publicações"
  }`;
  elements.clickValue.textContent = `+${precise(perClick)} ${
    perClick === 1 ? "view" : "views"
  }`;
  elements.rankName.textContent = rank.name;

  if (rank.next) {
    const currentThreshold = RANKS[rank.index].threshold;
    const span = rank.next.threshold - currentThreshold;
    const progress = Math.max(
      0,
      Math.min(100, ((state.totalViews - currentThreshold) / span) * 100),
    );
    elements.rankNext.textContent = `Próximo: ${rank.next.name}`;
    elements.rankProgress.style.width = `${progress}%`;
    elements.rankProgressLabel.textContent = `${compact(
      state.totalViews,
    )} / ${compact(rank.next.threshold)} views`;
  } else {
    elements.rankNext.textContent = "Nível máximo alcançado";
    elements.rankProgress.style.width = "100%";
    elements.rankProgressLabel.textContent = `${compact(
      state.totalViews,
    )} views — você dominou o feed`;
  }

  elements.achievementBonus.textContent = `+${Math.round(
    (getAchievementBonus(state) - 1) * 100,
  )}% produção`;
}

function achievementTemplate(achievement) {
  const unlocked = state.achievements.includes(achievement.id);
  return `
    <article class="achievement ${unlocked ? "is-unlocked" : "is-locked"}" title="${
      achievement.description
    }${unlocked ? " — conquista desbloqueada" : " — bloqueada"}">
      <span class="achievement__icon"><svg class="icon" aria-hidden="true"><use href="#icon-${
        unlocked ? achievement.icon : "trophy"
      }"></use></svg></span>
      <strong>${achievement.name}</strong>
      <small>${unlocked ? "Desbloqueada" : achievement.description}</small>
    </article>`;
}

function renderAchievements() {
  elements.achievementsGrid.innerHTML = ACHIEVEMENTS.map(achievementTemplate).join("");
}

function upgradeTemplate(definition) {
  const owned = itemCount(activeTab, definition.id);
  const currentQuote = quote(definition);
  const effect =
    activeTab === "equipment"
      ? `+${precise(definition.click * getAchievementBonus(state))} por clique`
      : `+${precise(definition.rate * getAchievementBonus(state))}/s por pessoa`;
  return `
    <button class="upgrade" type="button" data-upgrade="${definition.id}" data-category="${activeTab}">
      <span class="upgrade__icon"><svg class="icon" aria-hidden="true"><use href="#icon-${definition.icon}"></use></svg></span>
      <span class="upgrade__body">
        <span class="upgrade__title"><strong>${definition.name}</strong><span class="upgrade__level">Nv. ${owned}</span></span>
        <span class="upgrade__description">${definition.description}</span>
        <span class="upgrade__effect">${effect}</span>
      </span>
      <span class="upgrade__price" data-price>${compact(currentQuote.cost)}<small data-quantity>${
        currentQuote.count > 1 ? `${currentQuote.count}x • ` : ""
      }views</small></span>
    </button>`;
}

function refreshShopAvailability() {
  elements.upgradeList.querySelectorAll("[data-upgrade]").forEach((button) => {
    const definition = definitions().find((item) => item.id === button.dataset.upgrade);
    if (!definition) return;
    const currentQuote = quote(definition);
    const canBuy = currentQuote.count > 0 && state.views + 1e-9 >= currentQuote.cost;
    button.disabled = !canBuy;
    button.classList.toggle("is-unaffordable", !canBuy);
    button.setAttribute(
      "aria-label",
      `${definition.name}, nível ${itemCount(activeTab, definition.id)}. ${
        currentQuote.count
      } por ${compact(currentQuote.cost)} views. ${
        canBuy ? "Comprar" : "Views insuficientes"
      }`,
    );
    const price = button.querySelector("[data-price]");
    const quantity = button.querySelector("[data-quantity]");
    if (price?.firstChild) price.firstChild.textContent = compact(currentQuote.cost);
    if (quantity) {
      quantity.textContent = `${currentQuote.count > 1 ? `${currentQuote.count}x • ` : ""}views`;
    }
  });
}

function renderShop() {
  if (shopDirty) {
    elements.upgradeList.innerHTML = definitions().map(upgradeTemplate).join("");
    shopDirty = false;
  }
  refreshShopAvailability();
}

function renderAll() {
  renderStats();
  renderShop();
}

function playTone(frequency = 440, duration = 0.05, volume = 0.02, type = "sine") {
  if (!state.sound) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    // Audio is optional; the game remains fully playable without it.
  }
}

function spawnClickFeedback(clientX, clientY, amount, viral) {
  const label = document.createElement("span");
  label.className = `float-text${viral ? " float-text--viral" : ""}`;
  label.textContent = `${viral ? "VIRAL! " : "+"}${compact(amount)}`;
  label.style.left = `${clientX}px`;
  label.style.top = `${clientY}px`;
  document.body.append(label);
  label.addEventListener("animationend", () => label.remove(), { once: true });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = viral ? 18 : 7;
  for (let index = 0; index < count; index += 1) {
    const particle = document.createElement("span");
    const angle = (Math.PI * 2 * index) / count + Math.random() * 0.3;
    const distance = 45 + Math.random() * (viral ? 110 : 50);
    particle.className = "particle";
    particle.style.left = `${clientX}px`;
    particle.style.top = `${clientY}px`;
    particle.style.background = viral
      ? index % 2
        ? "#9c7bff"
        : "#c8ff4d"
      : "#c8ff4d";
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    document.body.append(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }
}

function toast(title, message, icon = "check", variant = "") {
  const item = document.createElement("div");
  item.className = `toast ${variant ? `toast--${variant}` : ""}`;
  item.innerHTML = `<span class="toast__icon"><svg class="icon" aria-hidden="true"><use href="#icon-${icon}"></use></svg></span><span><strong></strong><small></small></span>`;
  item.querySelector("strong").textContent = title;
  item.querySelector("small").textContent = message;
  elements.toastStack.append(item);
  while (elements.toastStack.children.length > 4) {
    elements.toastStack.firstElementChild.remove();
  }
  setTimeout(() => {
    item.classList.add("is-leaving");
    item.addEventListener("animationend", () => item.remove(), { once: true });
  }, 4_000);
}

function processAchievements() {
  const unlocked = unlockAchievements(state);
  if (!unlocked.length) return;
  renderAchievements();
  shopDirty = true;
  for (const achievement of unlocked) {
    toast(
      `Conquista: ${achievement.name}`,
      "Bônus permanente de +5% na produção.",
      achievement.icon,
    );
    playTone(740, 0.15, 0.025, "triangle");
  }
  elements.announcer.textContent = `Conquista desbloqueada: ${unlocked
    .map((item) => item.name)
    .join(", ")}`;
}

function publish(event) {
  const basePower = getClickPower(state);
  const viral = Math.random() < 0.05;
  const amount = basePower * (viral ? 10 : 1);
  earn(state, amount);
  state.totalClicks += 1;
  if (viral) state.viralCount += 1;
  processAchievements();
  renderAll();

  const rect = elements.publishButton.getBoundingClientRect();
  const x = event?.clientX || rect.left + rect.width / 2;
  const y = event?.clientY || rect.top + rect.height / 2;
  spawnClickFeedback(x, y, amount, viral);
  playTone(viral ? 720 : 340 + Math.random() * 60, viral ? 0.18 : 0.045, viral ? 0.035 : 0.012);
  if (viral) {
    toast(
      "Seu conteúdo viralizou!",
      `O algoritmo entregou +${compact(amount)} views.`,
      "zap",
      "viral",
    );
  }
}

function buyUpgrade(id) {
  const definition = definitions().find((item) => item.id === id);
  if (!definition) return;
  const currentQuote = quote(definition);
  if (currentQuote.count < 1 || !spend(state, currentQuote.cost)) {
    playTone(120, 0.08, 0.015, "square");
    return;
  }
  state[activeTab][id] = itemCount(activeTab, id) + currentQuote.count;
  shopDirty = true;
  processAchievements();
  renderAll();
  playTone(520, 0.08, 0.02, "triangle");
}

function setTab(tab) {
  if (tab === activeTab) return;
  activeTab = tab;
  document.querySelectorAll("[data-tab]").forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  elements.upgradeList.setAttribute(
    "aria-labelledby",
    tab === "equipment" ? "tab-equipment" : "tab-team",
  );
  shopDirty = true;
  renderShop();
}

function setBuyAmount(amount) {
  buyAmount = amount === "max" ? "max" : Number(amount);
  document.querySelectorAll("[data-amount]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.amount === String(amount));
  });
  shopDirty = true;
  renderShop();
}

function updateSoundButton() {
  elements.soundIcon.setAttribute(
    "href",
    state.sound ? "#icon-volume" : "#icon-volume-x",
  );
  elements.soundToggle.setAttribute(
    "aria-label",
    state.sound ? "Desativar som" : "Ativar som",
  );
}

function showOfflineReward() {
  const { elapsedSeconds, reward } = getOfflineReward(state);
  if (elapsedSeconds < 60 || reward < 1) return;
  pendingOfflineReward = reward;
  elements.offlineReward.textContent = `+${compact(reward)} views`;
  elements.offlineModal.showModal();
}

elements.publishButton.addEventListener("click", publish);
elements.upgradeList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-upgrade]");
  if (button) buyUpgrade(button.dataset.upgrade);
});
document.querySelector(".shop-tabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-tab]");
  if (button) setTab(button.dataset.tab);
});
document.querySelector(".buy-amount").addEventListener("click", (event) => {
  const button = event.target.closest("[data-amount]");
  if (button) setBuyAmount(button.dataset.amount);
});
elements.soundToggle.addEventListener("click", () => {
  state.sound = !state.sound;
  updateSoundButton();
  if (state.sound) playTone(520, 0.08, 0.02, "triangle");
  saveGame();
});
$("#reset-open").addEventListener("click", () => elements.resetModal.showModal());
$("#reset-cancel").addEventListener("click", () => elements.resetModal.close());
$("#reset-confirm").addEventListener("click", () => {
  localStorage.removeItem(SAVE_KEY);
  state = createInitialState();
  pendingOfflineReward = 0;
  elements.resetModal.close();
  shopDirty = true;
  renderAchievements();
  updateSoundButton();
  renderAll();
  saveGame();
  toast("Um novo começo", "Seu novo canal está pronto para decolar.", "sparkles");
});
$("#offline-claim").addEventListener("click", () => {
  if (pendingOfflineReward > 0) {
    earn(state, pendingOfflineReward);
    processAchievements();
    pendingOfflineReward = 0;
  }
  elements.offlineModal.close();
  state.lastSavedAt = Date.now();
  renderAll();
  saveGame();
});

document.addEventListener("keydown", (event) => {
  if (
    event.code !== "Space" ||
    event.repeat ||
    event.target.closest("button, input, textarea, select, dialog")
  ) {
    return;
  }
  event.preventDefault();
  elements.publishButton.classList.add("is-pressed");
  publish();
});
document.addEventListener("keyup", (event) => {
  if (event.code === "Space") elements.publishButton.classList.remove("is-pressed");
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveGame();
  lastFrame = performance.now();
});
window.addEventListener("pagehide", saveGame);

function frame(now) {
  const delta = Math.min(1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  const passive = getViewsPerSecond(state) * delta;
  if (passive > 0) {
    earn(state, passive);
    processAchievements();
    renderAll();
  }
  if (Date.now() - lastAutoSave >= 10_000) {
    saveGame();
    lastAutoSave = Date.now();
  }
  requestAnimationFrame(frame);
}

$("#year").textContent = new Date().getFullYear();
renderAchievements();
updateSoundButton();
renderAll();
showOfflineReward();
state.lastSavedAt = Date.now();
requestAnimationFrame(frame);
