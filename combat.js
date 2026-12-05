"use strict";

const dieTypes = {
  strike: { label: "攻击", mark: "攻" },
  guard: { label: "防御", mark: "防" },
};

function strike(min, max) { return { type: "strike", min, max }; }
function guard(min, max) { return { type: "guard", min, max }; }

function card(id, name, tone, glyph, cost, ...dice) {
  return { id, name, tone, glyph, cost, dice };
}

const playerCards = [
  card("edge", "定锋", "steel", "◈", 1, strike(7, 10), guard(5, 8)),
  card("opening", "突隙", "mint", "⟐", 1, guard(5, 8), strike(5, 8)),
  card("ember", "余烬", "gold", "◉", 2, strike(8, 11), strike(5, 8)),
  card("fault", "断层", "violet", "≋", 3, guard(6, 9), strike(5, 14), strike(5, 8)),
  { ...card("probe", "试锋", "steel", "◇", 0, strike(4, 7)), respite: 1 },
  { ...card("parry-tap", "轻拨", "mint", "⟐", 0, guard(4, 6), strike(3, 5)), respite: 1 },
  card("iron-guard", "铁壁招架", "blue", "◆", 3, guard(8, 12), guard(9, 13), guard(10, 14)),
].map(entry => ({ ...entry, type: "pursuit" }));

const areaCards = [
  card("wide-arc", "横风", "blue", "", 2, strike(13, 17)),
  card("wind-cut", "风切", "mint", "", 1, strike(8, 12)),
  card("sky-break", "断空", "ember", "", 3, strike(16, 22)),
].map(entry => ({ ...entry, type: "area" })).concat([
  card("double-tap", "点射", "gold", "", 1, strike(4, 6), strike(4, 6)),
  card("burst-fire", "连发", "violet", "", 2, strike(4, 6), strike(4, 6), strike(4, 7)),
  card("full-volley", "齐射", "ember", "", 3, strike(4, 7), strike(4, 7), strike(4, 7), strike(5, 8)),
].map(entry => ({ ...entry, type: "area", weapon: "gun", angle: 5 })));

const enemyCards = [
  card("pounce", "猛扑", "ember", "⟡", 2, strike(4, 9), strike(4, 7)),
  card("sweep", "横扫", "steel", "∿", 1, guard(3, 6), strike(5, 8)),
  card("hoof", "铁蹄", "gold", "⬟", 2, strike(6, 10), guard(3, 6)),
  card("bite", "逆咬", "violet", "◥", 2, guard(3, 7), strike(3, 12)),
  card("sunder", "破甲", "ember", "⟐", 3, strike(5, 11), strike(3, 7)),
  card("tremor", "震荡", "steel", "◎", 2, guard(5, 8), strike(6, 9)),
  card("ash", "残火", "gold", "✸", 1, strike(6, 9), guard(3, 6)),
  card("ambush", "伏击", "violet", "◒", 3, strike(4, 12), strike(3, 6), guard(2, 4)),
];

const enemyGunCards = [
  card("warning-shot", "警戒射击", "steel", "", 1, strike(5, 8)),
  card("crossfire", "压制连射", "violet", "", 2, strike(4, 7), strike(4, 7)),
  card("heavy-burst", "重火力", "ember", "", 3, strike(5, 8), strike(5, 8), strike(5, 9)),
].map(entry => ({ ...entry, type: "area", weapon: "gun", angle: 8 }));

const characterCardNames = {
  "blue-swordfighter": {
    edge: ["定锋", "Steady Edge"],
    opening: ["拨锋反刺", "Parry and Riposte"],
    ember: ["交错双斩", "Crossed Cuts"],
    fault: ["错步破阵", "Off-Step Break"],
    probe: ["试锋", "Probing Cut"],
    "parry-tap": ["轻拨回锋", "Light Riposte"],
    "iron-guard": ["铁壁招架", "Iron Guard"],
    "wide-arc": ["罗盘横扫", "Compass Sweep"],
    "wind-cut": ["侧步横切", "Sidestep Slash"],
    "sky-break": ["断空重斩", "Skybreak"],
    "double-tap": ["侧身双响", "Sidearm Double Tap"],
    "burst-fire": ["错位三连", "Off-Angle Burst"],
    "full-volley": ["截路齐射", "Cutoff Volley"],
  },
  "lavender-dragon": {
    edge: ["冻锋", "Frozen Edge"],
    opening: ["踏霜", "Frost Step"],
    ember: ["双生冰棱", "Twin Icicles"],
    fault: ["霜裂", "Frost Fracture"],
    probe: ["凝霜刺", "Rime Thrust"],
    "parry-tap": ["反手霜刃", "Backhand Frostblade"],
    "iron-guard": ["冰壁招架", "Ice Wall Guard"],
    "wide-arc": ["霜翼横扫", "Frostwing Sweep"],
    "wind-cut": ["凛风切", "Biting Gale"],
    "sky-break": ["白霜崩落", "White Frost Avalanche"],
    "warning-shot": ["寒星一闪", "Cold Star"],
    crossfire: ["双星寒射", "Twin Starfire"],
    "heavy-burst": ["霜火压制", "Frostfire Suppression"],
  },
  deepseek: {
    edge: ["潜流直刺", "Undercurrent Thrust"],
    opening: ["回潮反刺", "Ebbtide Riposte"],
    ember: ["涌潮双刺", "Twin Surge"],
    fault: ["海沟裂斩", "Trenchbreaker"],
    probe: ["探渊", "Sound the Depths"],
    "parry-tap": ["拨浪回刺", "Wave-Turn Riposte"],
    "iron-guard": ["静海壁垒", "Stillwater Bastion"],
    "wide-arc": ["横潮", "Crosscurrent"],
    "wind-cut": ["回流切", "Backwash Cut"],
    "sky-break": ["深渊崩潮", "Abyssal Breaker"],
    "double-tap": ["潜潮双响", "Undertow Double Tap"],
    "burst-fire": ["涡流连发", "Vortex Burst"],
    "full-volley": ["海沟齐射", "Trench Volley"],
  },
};

const characterDecks = Object.fromEntries(Object.entries(characterCardNames).map(([character, names]) => {
  const frost = character === "lavender-dragon";
  const cards = frost ? [...playerCards, ...areaCards.filter(entry => !entry.weapon), ...enemyGunCards]
    : [...playerCards, ...areaCards];
  return [character, cards.map(entry => ({
    ...entry,
    id: frost && !entry.weapon ? `frost-${entry.id}` : entry.id,
    name: names[entry.id][0],
  }))];
}));
characterDecks.claude = [...playerCards, ...areaCards];
characterDecks.gemini = [...playerCards, ...areaCards];

function takeEnemyCards(deck, attention, limit) {
  const cards = [];
  while (cards.length < limit) {
    const index = deck.findIndex(card => card.cost <= attention);
    if (index === -1) break;
    const [card] = deck.splice(index, 1);
    cards.push(card);
    attention -= card.cost;
  }
  return { cards, attention };
}

function judgeDice(left, right) {
  if (left && right && left.points === right.points) return { winner: null };
  const winner = !right || (left && left.points > right.points) ? left : right;
  const loser = winner === left ? right : left;
  const margin = winner.points - (loser?.points ?? 0);

  if (winner.spec.type === "strike") {
    const damage = loser?.spec.type === "guard" ? margin : winner.points;
    return { winner, damage, pressure: Math.max(1, Math.floor(damage / 2)) };
  }
  return { winner, pressure: margin };
}
