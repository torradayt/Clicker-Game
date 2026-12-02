import test from "node:test";
import assert from "node:assert/strict";
import {
  ACHIEVEMENTS,
  EQUIPMENT,
  RANKS,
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

test("new games start with a usable publish action and no team", () => {
  const state = createInitialState(123);
  assert.equal(state.views, 0);
  assert.equal(state.totalViews, 0);
  assert.equal(getClickPower(state), 1);
  assert.equal(getViewsPerSecond(state), 0);
  assert.deepEqual(state.equipment, {});
  assert.deepEqual(state.team, {});
});

test("earning increases spendable and lifetime views", () => {
  const state = createInitialState();
  earn(state, 125);
  assert.equal(state.views, 125);
  assert.equal(state.totalViews, 125);
});

test("spending cannot make the balance negative", () => {
  const state = createInitialState();
  earn(state, 100);
  assert.equal(spend(state, 101), false);
  assert.equal(state.views, 100);
  assert.equal(spend(state, 60), true);
  assert.equal(state.views, 40);
});

test("upgrade prices scale and bulk prices equal individual purchases", () => {
  const phone = EQUIPMENT[0];
  assert.equal(getCost(phone, 0), 25);
  assert.equal(getCost(phone, 1), Math.ceil(25 * phone.growth));
  assert.equal(
    getBulkCost(phone, 0, 3),
    getCost(phone, 0) + getCost(phone, 1) + getCost(phone, 2),
  );
});

test("max affordable never exceeds the available balance", () => {
  const editor = TEAM[1];
  const result = getMaxAffordable(editor, 0, 1_000);
  assert.ok(result.count > 0);
  assert.ok(result.total <= 1_000);
  assert.ok(getBulkCost(editor, 0, result.count) <= 1_000);
  assert.ok(getBulkCost(editor, 0, result.count + 1) > 1_000);
});

test("equipment improves clicks and team generates passive views", () => {
  const state = createInitialState();
  const baseClick = getClickPower(state);
  const baseRate = getViewsPerSecond(state);
  state.equipment.phone = 3;
  state.team.intern = 2;
  assert.ok(getClickPower(state) > baseClick);
  assert.ok(getViewsPerSecond(state) > baseRate);
});

test("each achievement grants a permanent production bonus", () => {
  const state = createInitialState();
  state.team.editor = 1;
  const baseRate = getViewsPerSecond(state);
  state.achievements = [ACHIEVEMENTS[0].id, ACHIEVEMENTS[1].id];
  assert.equal(getAchievementBonus(state), 1.1);
  assert.ok(Math.abs(getViewsPerSecond(state) - baseRate * 1.1) < 1e-9);
});

test("achievements only unlock once", () => {
  const state = createInitialState();
  state.totalClicks = 1;
  const first = unlockAchievements(state);
  const second = unlockAchievements(state);
  assert.deepEqual(first.map((item) => item.id), ["first-post"]);
  assert.deepEqual(second, []);
});

test("rank progression follows lifetime views", () => {
  assert.equal(getRank(0).name, RANKS[0].name);
  assert.equal(getRank(2_500).name, "Criador em Alta");
  assert.equal(getRank(500_000_000).name, "Lenda do Feed");
  assert.equal(getRank(500_000_000).next, null);
});

test("offline rewards are half production and capped at four hours", () => {
  const now = 10_000_000;
  const state = createInitialState(now);
  state.team.intern = 10;
  state.lastSavedAt = now - 60 * 60 * 1000;
  const oneHour = getOfflineReward(state, now);
  assert.equal(oneHour.elapsedSeconds, 3_600);
  assert.equal(oneHour.reward, Math.floor(getViewsPerSecond(state) * 3_600 * 0.5));

  state.lastSavedAt = now - 24 * 60 * 60 * 1000;
  const capped = getOfflineReward(state, now);
  assert.equal(capped.elapsedSeconds, 4 * 60 * 60);
});

test("loading malformed data is safe and retains valid purchases", () => {
  const raw = {
    views: "muitas",
    totalViews: -10,
    totalClicks: 12.8,
    equipment: { phone: 4, fake: 999 },
    team: { intern: 2 },
    achievements: ["first-post", "fake", "first-post"],
    sound: false,
  };
  const state = sanitizeState(raw);
  assert.equal(state.views, 0);
  assert.equal(state.totalViews, 0);
  assert.equal(state.totalClicks, 12);
  assert.deepEqual(state.equipment, { phone: 4 });
  assert.deepEqual(state.team, { intern: 2 });
  assert.deepEqual(state.achievements, ["first-post"]);
  assert.equal(state.sound, false);
});

test("saved click power includes the achievement bonus", () => {
  const state = createInitialState();
  state.equipment.phone = 1;
  const withoutBonus = getClickPower(state);
  state.achievements = [ACHIEVEMENTS[0].id];
  assert.equal(getClickPower(state), withoutBonus * 1.05);
});
