export const EQUIPMENT = [
  {
    id: "phone",
    name: "Celular de Entrada",
    description: "Sua primeira câmera, seu primeiro hit.",
    icon: "smartphone",
    baseCost: 25,
    growth: 1.16,
    click: 1,
  },
  {
    id: "camera",
    name: "Câmera Mirrorless",
    description: "Imagem boa muda o jogo.",
    icon: "camera",
    baseCost: 250,
    growth: 1.17,
    click: 8,
  },
  {
    id: "microphone",
    name: "Estúdio de Podcast",
    description: "Voz limpa, opinião afiada.",
    icon: "mic",
    baseCost: 2_500,
    growth: 1.18,
    click: 45,
  },
  {
    id: "studio",
    name: "Estúdio 4K",
    description: "Cenário, luz e presença de sobra.",
    icon: "clapper",
    baseCost: 25_000,
    growth: 1.19,
    click: 260,
  },
  {
    id: "headquarters",
    name: "Central de Criação",
    description: "Uma máquina de conteúdo por clique.",
    icon: "building",
    baseCost: 250_000,
    growth: 1.2,
    click: 1_500,
  },
];

export const TEAM = [
  {
    id: "intern",
    name: "Estagiário Curioso",
    description: "Posta, corta e aprende rápido.",
    icon: "user",
    baseCost: 20,
    growth: 1.15,
    rate: 0.5,
  },
  {
    id: "editor",
    name: "Editor de Vídeo",
    description: "Transforma bruto em retenção.",
    icon: "scissors",
    baseCost: 150,
    growth: 1.16,
    rate: 3,
  },
  {
    id: "writer",
    name: "Roteirista",
    description: "Ganchos que prendem até o fim.",
    icon: "sparkles",
    baseCost: 1_000,
    growth: 1.17,
    rate: 15,
  },
  {
    id: "social",
    name: "Social Media",
    description: "Seu canal nunca sai do assunto.",
    icon: "megaphone",
    baseCost: 7_500,
    growth: 1.18,
    rate: 70,
  },
  {
    id: "producer",
    name: "Produtora Parceira",
    description: "Produção grande, toda semana.",
    icon: "camera",
    baseCost: 50_000,
    growth: 1.19,
    rate: 350,
  },
  {
    id: "network",
    name: "Rede Average",
    description: "Uma rede inteira criando por você.",
    icon: "network",
    baseCost: 350_000,
    growth: 1.2,
    rate: 2_000,
  },
];

export const RANKS = [
  { name: "Canal de Garagem", threshold: 0 },
  { name: "Criador em Alta", threshold: 2_500 },
  { name: "Fenômeno da Internet", threshold: 50_000 },
  { name: "Mídia em Expansão", threshold: 1_000_000 },
  { name: "Império Digital", threshold: 25_000_000 },
  { name: "Lenda do Feed", threshold: 500_000_000 },
];

export const ACHIEVEMENTS = [
  {
    id: "first-post",
    name: "Primeiro Post",
    description: "Publique seu primeiro conteúdo",
    icon: "play",
    check: (state) => state.totalClicks >= 1,
  },
  {
    id: "hundred-posts",
    name: "Mão na Massa",
    description: "Publique 100 vezes",
    icon: "mouse",
    check: (state) => state.totalClicks >= 100,
  },
  {
    id: "thousand-views",
    name: "Primeiro Milhar",
    description: "Alcance 1 mil views no total",
    icon: "eye",
    check: (state) => state.totalViews >= 1_000,
  },
  {
    id: "hundred-thousand-views",
    name: "Fora da Bolha",
    description: "Alcance 100 mil views no total",
    icon: "trending",
    check: (state) => state.totalViews >= 100_000,
  },
  {
    id: "ten-million-views",
    name: "Assunto do Momento",
    description: "Alcance 10 milhões de views",
    icon: "globe",
    check: (state) => state.totalViews >= 10_000_000,
  },
  {
    id: "first-hire",
    name: "Agora É Empresa",
    description: "Tenha sua primeira pessoa no time",
    icon: "users",
    check: (state) => totalItems(state.team) >= 1,
  },
  {
    id: "full-crew",
    name: "Time dos Sonhos",
    description: "Tenha 25 pessoas na equipe",
    icon: "network",
    check: (state) => totalItems(state.team) >= 25,
  },
  {
    id: "equipped",
    name: "Setup Completo",
    description: "Compre 10 equipamentos",
    icon: "camera",
    check: (state) => totalItems(state.equipment) >= 10,
  },
  {
    id: "viral",
    name: "Caiu na Rede",
    description: "Tenha um conteúdo viral",
    icon: "zap",
    check: (state) => state.viralCount >= 1,
  },
  {
    id: "hall-of-fame",
    name: "Lenda do Feed",
    description: "Alcance 500 milhões de views",
    icon: "trophy",
    check: (state) => state.totalViews >= 500_000_000,
  },
];

export const SAVE_KEY = "zero-percent-ai-media-clicker-v1";
export const MAX_OFFLINE_SECONDS = 4 * 60 * 60;

export function createInitialState(now = Date.now()) {
  return {
    views: 0,
    totalViews: 0,
    totalClicks: 0,
    viralCount: 0,
    equipment: {},
    team: {},
    achievements: [],
    sound: true,
    lastSavedAt: now,
    createdAt: now,
  };
}

export function totalItems(items) {
  return Object.values(items).reduce((sum, count) => sum + count, 0);
}

export function getCost(definition, owned) {
  return Math.ceil(definition.baseCost * definition.growth ** owned);
}

export function getBulkCost(definition, owned, quantity) {
  let total = 0;
  for (let index = 0; index < quantity; index += 1) {
    total += getCost(definition, owned + index);
  }
  return Math.ceil(total);
}

export function getMaxAffordable(definition, owned, available) {
  let count = 0;
  let total = 0;
  while (count < 500) {
    const nextCost = getCost(definition, owned + count);
    if (total + nextCost > available) break;
    total += nextCost;
    count += 1;
  }
  return { count, total: Math.ceil(total) };
}

export function getAchievementBonus(state) {
  return 1 + state.achievements.length * 0.05;
}

export function getClickPower(state) {
  const equipmentPower = EQUIPMENT.reduce(
    (sum, item) => sum + (state.equipment[item.id] || 0) * item.click,
    0,
  );
  return Math.max(1, 1 + equipmentPower) * getAchievementBonus(state);
}

export function getViewsPerSecond(state) {
  const baseRate = TEAM.reduce(
    (sum, item) => sum + (state.team[item.id] || 0) * item.rate,
    0,
  );
  return baseRate * getAchievementBonus(state);
}

export function getRank(totalViews) {
  let index = 0;
  for (let cursor = 0; cursor < RANKS.length; cursor += 1) {
    if (totalViews >= RANKS[cursor].threshold) index = cursor;
  }
  return { ...RANKS[index], index, next: RANKS[index + 1] || null };
}

export function earn(state, amount) {
  state.views += amount;
  state.totalViews += amount;
}

export function spend(state, amount) {
  if (state.views + 1e-9 < amount) return false;
  state.views = Math.max(0, state.views - amount);
  return true;
}

export function unlockAchievements(state) {
  const unlocked = [];
  for (const achievement of ACHIEVEMENTS) {
    if (
      !state.achievements.includes(achievement.id) &&
      achievement.check(state)
    ) {
      state.achievements.push(achievement.id);
      unlocked.push(achievement);
    }
  }
  return unlocked;
}

export function sanitizeState(raw) {
  const initial = createInitialState();
  if (!raw || typeof raw !== "object") return initial;

  const finite = (value, fallback = 0) =>
    Number.isFinite(value) && value >= 0 ? value : fallback;

  const state = {
    ...initial,
    views: finite(raw.views),
    totalViews: finite(raw.totalViews),
    totalClicks: Math.floor(finite(raw.totalClicks)),
    viralCount: Math.floor(finite(raw.viralCount)),
    sound: typeof raw.sound === "boolean" ? raw.sound : true,
    lastSavedAt: finite(raw.lastSavedAt, Date.now()),
    createdAt: finite(raw.createdAt, Date.now()),
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements.filter(
          (id, index, list) =>
            typeof id === "string" &&
            ACHIEVEMENTS.some((item) => item.id === id) &&
            list.indexOf(id) === index,
        )
      : [],
    equipment: {},
    team: {},
  };

  for (const item of EQUIPMENT) {
    const count = Math.floor(finite(raw.equipment?.[item.id]));
    if (count > 0) state.equipment[item.id] = Math.min(count, 10_000);
  }
  for (const item of TEAM) {
    const count = Math.floor(finite(raw.team?.[item.id]));
    if (count > 0) state.team[item.id] = Math.min(count, 10_000);
  }
  return state;
}

export function getOfflineReward(state, now = Date.now()) {
  const elapsedSeconds = Math.max(
    0,
    Math.min(MAX_OFFLINE_SECONDS, (now - state.lastSavedAt) / 1000),
  );
  const reward = getViewsPerSecond(state) * elapsedSeconds * 0.5;
  return { elapsedSeconds, reward: Math.floor(reward) };
}
