"use strict";

const handSize = 6;
const handLimit = 7;
const speedSlots = ["①", "②", "③", "④"];
const battleParams = new URLSearchParams(window.__expeditionQuery ?? location.search);
const nativeProbeParam = battleParams.get("battle") ?? battleParams.get("probeBattle");
const nativeProbe = nativeProbeParam && parent !== window ? normalizeBattleConfig(JSON.parse(nativeProbeParam)) : null;
if (nativeProbe) document.documentElement.dataset.probeBattle = "true";
let nativeProbeSuspended = false;
const opposedArrows = "<span></span><span></span>";
const attentionCap = 8;
const roundDrawCount = 3;
const movementDurationScale = .75;
const attentionRecovery = 3;
const enemyAttentionRecovery = 2;
const standardPlayerStats = { health: 200, balance: 160, applicationBonus: 1 };
const difficultyLevels = {
  training: { health: 99999, enemyCardsDisabled: true },
  easy: { health: 1750 },
  normal: { health: 2275, attackBonus: 20 },
  hard: { health: 3150, attackBonus: 50, applicationBonus: 1 },
  fear: { health: 3500, attackBonus: 50, applicationBonus: 1, playerDicePenalty: 1, enemyDicePenalty: 0 },
};
const settingsKey = "aig-demo-settings";
const deepSeaCap = 20;
const seaPressureCap = 5;
const oppressionCap = 4;
const frostSalvoThreshold = 40;
const deepseekUltimate = {
  ...card("abyssal-deluge", "万顷沉渊", "ultimate", "", 0, { ...strike(55, 56), ultimateFirst: true },
    { ...strike(6, 9), rerolls: 10 }),
  type: "pursuit",
  ultimate: "deepsea",
};
const hexinFeint = {
  ...card("sundered-guard", "弃锋", "ultimate", "", 0, { ...strike(2, 3), hexinFeint: true }),
  type: "pursuit", ultimate: true, hexinStage: "feint",
};
const hexinRecall = {
  ...card("returning-edge", "回锋", "ultimate", "", 0, { ...strike(20, 35), hexinFlank: true },
    { ...strike(50, 55), hexinRecall: true }),
  type: "pursuit", ultimate: true, hexinStage: "recall",
};
const gptUltimate = {
  ...card("frost-salvo", "霜陨三响", "ultimate", "", 0, strike(50, 50), strike(50, 50), strike(50, 50)),
  type: "pursuit", ultimate: "chill",
};
const claudeTomeThreshold = 8;
const claudeTomeCap = 10;
const claudeUltimate = {
  ...card("crossed-axiom", "交刃断章", "ultimate", "", 0, strike(30, 75)),
  type: "pursuit", ultimate: "tome",
};
const geminiStarCap = 6;
const geminiUltimate = {
  ...card("starfall", "群星坠落", "ultimate", "✦", 0, { ...strike(45, 55), rerolls: 5 }),
  type: "area", angle: 360, ultimate: "star",
};
const ultimateCards = {
  gemini: [geminiUltimate],
  claude: [claudeUltimate],
  "blue-swordfighter": [hexinFeint, hexinRecall],
  "lavender-dragon": [gptUltimate],
  deepseek: [deepseekUltimate],
};
const influenceNames = { star: "星", knowledge: "学识", tome: "古籍", respite: "喘息", chill: "寒意", offset: "偏移", deepSea: "深海", seaPressure: "海压", oppression: "压迫", attackBonus: "攻击强化", applicationBonus: "施加强化", shield: "护盾", dicePenalty: "拼点削弱", persistence: "持恒" };
const influenceDetails = {
  star: [
    "近战、枪械与范围攻击交替命中时，本牌的攻击骰体力伤害提高 40%，首次命中获得 1 星。首张命中牌建立类型记录。每回合最多获得 3 星，上限 6 星，跨回合保留。满 6 星后，下回合获得 0 费范围牌「群星坠落」。结算时消耗 6 星，掷一枚 45–55 点攻击骰，重投 5 次，每次独立结算一波覆盖全场的落星，骰点同时作为体力和状态基础伤害。",
    "Switch between melee, firearm and area cards to gain 40% HP damage on every strike die of the new card and 1 Star on its first hit. The first successful card sets your attack type. Gain at most 3 Stars per round and hold up to 6 across rounds. At 6, gain the free Starfall next round. It spends all 6 Stars and rolls one 45–55 strike die with 5 rerolls, each resolving a separate arena-wide wave whose roll is the base damage for both HP and poise.",
  ],
  knowledge: ["每次命中敌方获得 2 层。每层常态增伤 5%，每满 30 层，拼点威力 +1。每回合结束减少 3 层。", "Gain 2 stacks per hit. Each stack adds 5% damage. Gain +1 clash power per 30 stacks. Lose 3 stacks at round end."],
  tome: ["每打出一张非大招牌获得 1 层，最多 10 层。回合结束时，未满 10 层则减少 1 层，满 10 层则保留。达到 8 层时获得零费追击牌「交刃断章」。单枚攻击骰为 30–75。命中时消耗全部古籍，每层古籍使伤害提高 25%，再追加命中前学识层数的一半，同时结算为体力和状态伤害。", "Gain 1 Ancient Tome stack whenever you play a non-ultimate card, up to 10. At round end, lose 1 stack unless already at the 10-stack cap. At 8 stacks, gain Crossed Axiom, a free pursuit with one 30–75 Strike die. On hit, spend all Ancient Tome stacks; each stack adds 25% damage, then add half the pre-hit Knowledge stacks. The result deals both HP and poise damage."],
  oppression: [
    "敌方每次进入无措，赫辛获得 1 层压迫，最多 4 层。满 4 层后，下回合获得 0 费追击牌「弃锋」。开始结算时消耗 4 层。\n弃锋只有一枚 2–3 点攻击骰。拼点平局时重投。拼赢或单方面攻击时正常结算。拼输时获得 100 点护盾，本回合尚未使用的骰子全部作废，下回合获得「回锋」。\n回锋是 0 费追击牌。首骰 20–35，拼赢时使敌方本回合尚未使用的骰子全部作废。第二骰 50–55，体力伤害增加 600%，命中施加 10 层偏移。",
    "Hexin gains 1 Oppression each time the enemy becomes staggered, up to 4. At 4 stacks, gain the free pursuit card Sundered Guard next round. Resolving it consumes all 4 stacks.\nSundered Guard has one 2–3 Strike die. Reroll ties. A win or unopposed attack resolves normally. On a clash loss, gain 100 shield, forfeit all unused dice this round, and gain Returning Edge next round.\nReturning Edge is free. Its first die rolls 20–35 and destroys all enemy unused dice on a clash win. Its second die rolls 50–55, deals 600% more HP damage, and applies 10 Displacement on hit.",
  ],
  seaPressure: [
    "Deepseek 每引爆一次深海，自己获得 1 层海压，最多 5 层。海压跨回合保留。\n每层增加 15% 攻击体力伤害，与深海增伤直接相加。\n攒满 5 层时获得零费追击牌「万顷沉渊」。开始结算这张牌时消耗全部海压，后续引爆可以重新攒层。\n首骰命中时将敌方深海补到 20 层，这一骰不能引爆。首骰拼赢时，敌方本回合尚未使用的骰子全部作废。\n第二骰投出后再重投 10 次，每次独立结算。最后一次重投命中时额外施加 10 层深海。如果引爆，先引爆再补层。",
    "Deepseek gains 1 Sea Pressure each time she detonates Deep Sea, up to 5. Stacks carry over between rounds.\nEach stack adds 15% attack HP damage, added directly to the Deep Sea damage bonus.\nAt 5 stacks, gain the free pursuit card Abyssal Deluge. It consumes all stacks when it starts resolving. Later detonations can build new stacks.\nThe first die cannot detonate Deep Sea. On hit, it fills the enemy to 20 stacks. If it wins a clash, the enemy forfeits all unused dice this round.\nRoll the second die once, then reroll it 10 times. Resolve each roll separately. The final reroll adds 10 extra Deep Sea stacks on hit, after any detonation.",
  ],
  persistence: [
    "持恒在整场战斗中有效。\n回合结束时，先按敌方当前深海层数的一半回复体力，向下取整。\n然后，本回合每命中一枚攻击骰，就给敌方补 1 层深海，最多叠到 20 层。",
    "Persistence lasts the whole fight.\nAt round end, first heal for half the enemy’s current Deep Sea stacks, rounded down.\nThen add 1 Deep Sea stack for each attack die that hit this round, up to 20.",
  ],
  deepSea: [
    "叠层｜Deepseek 的追击每有一枚攻击骰打出伤害，付费牌加 3 层，零费牌加 2 层。上限 20 层，回合结束时保留。\n增伤｜敌方带有深海时，我方攻击体力伤害提高（50＋层数）%。例如 10 层时加 60%。这个倍率取代敌方无措及偏移带来的增伤。\n引爆｜目标已经有 20 层时，Deepseek 下一枚打出伤害的追击、范围或枪械攻击骰会清空深海，造成该击体力伤害的 20 倍，并额外造成 40 点状态伤害。",
    "Stacks — Each damaging Deepseek pursuit die adds 3 stacks on a paid card or 2 on a free card. Stacks carry over between rounds and cap at 20.\nDamage boost — Against an enemy with Deep Sea, your attacks deal (50 + stacks)% more HP damage. At 10 stacks, that’s +60%. This replaces stagger and stagger-based Displacement bonuses.\nDetonation — If the target is already at 20 stacks, Deepseek’s next damaging pursuit, area, or gun die clears them and deals 20 times the hit’s HP damage plus 40 poise damage.",
  ],
  dicePenalty: [
    "每层让攻击骰和防御骰的点数下限、上限各减 1。例如 7–10 的骰子受到 2 层削弱后，变成 5–8。速度骰照常投掷。",
    "Each stack lowers both ends of a Strike or Defense die’s range by 1. With 2 stacks, a 7–10 die becomes 5–8. Speed dice roll as usual.",
  ],
  shield: [
    "图标上的数字就是剩余护盾值。受到体力伤害时先扣护盾，挡不住的部分再扣体力。回合结束时，剩余护盾清空。",
    "The icon shows your remaining shield. It absorbs incoming HP damage first. Any damage left over reduces HP. The shield expires at round end.",
  ],
  respite: [
    "每层让你在下回合开始时多回复 1 点注意力，仍受注意力上限限制。回合结束时清空本回合的层数。",
    "Each stack gives you 1 extra focus at the start of the next round, up to the focus cap. Current stacks clear at round end.",
  ],
  chill: [
    "每次打出伤害或被打出伤害时，寒意持有者额外损失等于当前层数的体力，随后减少 2 层。例如 6 层会造成 6 点寒意伤害，然后剩 4 层。无措时也按同样的层数结算。\n霜陨三响｜敌方寒意达到 40 层，下回合获得此 0 费追击牌。三枚攻击骰各为 50–50。每枚命中共触发 3 次寒意，保留敌方层数。结算结束后，敌方寒意减少 20 层，最低为 0。",
    "Whenever a fighter with Chill deals or takes damage, they take extra HP damage equal to their current stacks, then lose 2 stacks. At 6 stacks, that’s 6 Chill damage with 4 stacks left. Stagger doesn’t change the stack-based damage.\nFrostfall Salvo — At 40 enemy Chill, gain this free pursuit next round. It has three 50–50 Strike dice. Each hit triggers Chill three times while keeping the enemy’s stacks. After the card resolves, remove up to 20 stacks.",
  ],
  offset: [
    "持有者受击时，每层额外扣 1 点状态。\n持有者已经无措时，改为每层让受到的骰子体力伤害在无措双倍伤害的基础上再提高 3.5%。\n回合结束时保留 80% 的层数，向下取整。",
    "When the affected fighter takes a damaging hit, each stack adds 1 poise damage.\nIf they’re already staggered, each stack instead adds 3.5% to the doubled HP damage from attack dice.\nAt round end, keep 80% of the stacks, rounded down.",
  ],
  attackBonus: [
    "剑形图标显示敌方攻击的体力增伤。普通为 +20%，困难和恐惧为 +50%，整场有效。",
    "The sword icon shows the enemy’s HP damage bonus. It is +20% on Normal and +50% on Hard and Fear, and lasts the whole fight.",
  ],
  applicationBonus: [
    "每枚攻击骰命中并打出伤害时，额外施加 1 层寒意或偏移。玩家方常驻，困难和恐惧的敌方也拥有这个效果。",
    "Each damaging attack die adds 1 extra stack of Chill or Displacement. The player has this bonus throughout the fight, and enemies also have it on Hard and Fear.",
  ],
};
const enemyGunPlans = [
  { name: "小步稳射", en: "Short-step fire", distance: null, step: 0, lane: .09, lead: 0 },
  { name: "进逼射击", en: "Advancing fire", distance: .22, step: .16, lane: .10, lead: 0 },
  { name: "后撤掩护", en: "Covering retreat", distance: .64, step: .15, lane: .07, lead: 0 },
  { name: "横移点射", en: "Strafing fire", distance: null, step: 0, lane: .30, lead: 0 },
  { name: "封锁侧翼", en: "Cut off the flank", distance: .44, step: .12, lane: .18, lead: .35 },
  { name: "交错封位", en: "Staggered coverage", distance: .38, step: .10, lane: .24, lead: -.35, spread: true },
];
const characters = {
  gemini: {
    name: "Gemini", facing: 1, attackSprite: "thrust", clashSprite: "guard", hurtSprite: "hit",
    shoot: "ranged", areaSprite: "attack-horizontal", ultimateSprite: "ultimate",
    secondAttackSprite: "attack-horizontal", secondAttackChance: .65,
    thrustSound: "deepseek-thrust", slashSound: "enemy-strike", muzzle: [.84, .23],
    portrait: "portraits/gemini.webp", victoryPortrait: "portraits/gemini-victory.webp",
  },
  claude: {
    name: "Claude", facing: -1, shoot: "ranged", areaSprite: "ranged", clashSprite: "guard",
    secondAttackSprite: "thrust", thrustSound: "deepseek-thrust", slashSound: "deepseek-slash",
    muzzle: [.048, .232], portrait: "portraits/claude.png", victoryPortrait: "portraits/claude-victory.png",
  },
  "blue-swordfighter": { name: "赫辛", facing: 1, areaSprite: "compass", shoot: "fire-pistol", slashSound: "player-slash", muzzle: [1066 / 1199, 300 / 1312], portrait: "portraits/hexin.png" },
  "lavender-dragon": { name: "ChatGPT", facing: -1, shoot: "shoot", slashSound: "enemy-strike", muzzle: [335 / 1536, 292 / 1024], portrait: "portraits/lavender-dragon.webp", displayPortrait: "portraits/lavender-dragon-display.webp", victoryPortrait: "portraits/lavender-dragon-victory.webp", victorySprite: "victory" },
  deepseek: {
    name: "Deepseek", facing: 1, shoot: "fire-revolver",
    thrustSound: "deepseek-thrust", slashSound: "deepseek-slash",
    muzzle: [1211 / 1536, 239 / 1024], portrait: "portraits/deepseek-reaching-stockings.png",
    victoryPortrait: "portraits/deepseek-victory.png",
    attackSprite: "attack-thrust", secondAttackSprite: "attack-horizontal", secondAttackChance: .3,
    areaSprite: "attack-horizontal", clashSprite: "guard",
  },
};
const characterPassives = {
  gemini: [
    "星辉｜交替使用近战、枪械和范围攻击。命中类型与上一张成功命中的牌不同时，本牌每枚攻击骰的体力伤害提高 40%，首次命中获得 1 颗星。详情见影响点。",
    "Starlight — Alternate between melee, firearm and area attacks. A card of a different type from the last successful card deals 40% more HP damage on all its strike dice and grants 1 Star on its first hit.",
  ],
  claude: ["每次命中获得 2 层学识，每回合结束失去 3 层。每层学识使伤害增加 5%，每满 30 层使拼点威力 +1。每打出一张非大招牌获得 1 层古籍，最多 10 层。回合结束时，未满 10 层则减少 1 层，满 10 层则保留。达到 8 层时获得「交刃断章」。", "Gain 2 Knowledge per hit and lose 3 at round end. Each stack adds 5% damage and every 30 stacks add 1 clash power. Gain 1 Ancient Tome stack whenever you play a non-ultimate card, up to 10. At round end, lose 1 stack unless already at the 10-stack cap. At 8 stacks, gain Crossed Axiom."],
  deepseek: [
    "深海｜追击打出伤害时，付费牌每骰加 3 层，零费牌每骰加 2 层。叠满 20 层后，下一枚打出伤害的追击、范围或枪械攻击骰会引爆。\n海压｜开局体力和体力上限从 200 提高到 230。受到的影响点体力、状态伤害降低 35%，最终伤害向下取整。每次引爆还会积攒海压，每层增伤 15%，攒满 5 层获得「万顷沉渊」。\n持恒｜回合结束时，先回复敌方当前深海层数的一半体力，再按本回合命中的攻击骰数量补深海。",
    "Deep Sea — Each damaging pursuit die adds 3 stacks on paid cards or 2 on free cards. At 20 stacks, the next damaging pursuit, area, or gun die detonates Deep Sea.\nSea Pressure — Start with 230 HP instead of 200, with a maximum of 230. Take 35% less HP and poise damage from influences, rounded down after the reduction. Detonations also build Sea Pressure. Each stack adds 15% damage, and 5 stacks unlock Abyssal Deluge.\nPersistence — At round end, first heal for half the enemy’s current Deep Sea stacks. Then add 1 stack for each attack die that hit this round.",
  ],
  "blue-swordfighter": [
    "偏移｜攻击骰打出伤害时，按牌面给敌方叠偏移。它会加速打掉敌方状态，并提高对无措敌方的骰子伤害。\n护盾｜每回合开始时，按敌方当前偏移层数的 15% 获得护盾，向下取整。例如敌方有 20 层时获得 3 点护盾。剩余护盾在回合结束时清空。\n压迫｜敌方每次进入无措，获得 1 层压迫。满 4 层时，下回合获得「弃锋」。这张牌拼输会作废本回合剩余的我方骰子，立即获得 100 点护盾，并在下回合获得「回锋」。回锋首骰拼赢会作废敌方剩余骰子。第二骰伤害提高 600%，命中施加 10 层偏移。",
    "Displacement — Damaging attack dice apply the stacks shown on the card. These drain enemy poise and boost dice damage against staggered enemies.\nShield — At the start of each round, gain shield equal to 15% of the enemy’s current Displacement stacks, rounded down. At 20 stacks, you gain 3 shield. Any shield left expires at round end.\nOppression — Gain 1 stack whenever the enemy becomes staggered. At 4 stacks, gain Sundered Guard next round. Losing its clash forfeits your remaining dice, grants 100 shield immediately, and grants Returning Edge next round. Its first die destroys unused enemy dice on a clash win. Its second die deals 600% more HP damage and applies 10 Displacement on hit.",
  ],
  "lavender-dragon": [
    "寒意｜攻击骰打出伤害时，按牌面给敌方叠寒意。付费追击每枚打出伤害的攻击骰额外叠 1 层，这一层已计入牌面。\n回复｜任一方实际受到寒意体力伤害时，ChatGPT 同时回复体力和状态，各回复该次伤害的 10%，每次单独向下取整。\n霜陨三响｜敌方寒意达到 40 层时，下回合获得这张 0 费追击牌。每枚攻击骰命中总共触发 3 次寒意，触发时保留敌方层数。整张牌结算后，敌方失去 20 层寒意。",
    "Chill — Damaging attack dice apply the stacks shown on the card. ChatGPT adds 1 extra stack per damaging die on paid pursuit cards. That stack is included in the card text.\nRecovery — Whenever either fighter loses HP to Chill, ChatGPT restores both HP and poise equal to 10% of that loss. Round down each trigger separately.\nFrostfall Salvo — At 40 enemy Chill, gain this free pursuit next round. Each damaging die triggers Chill three times without reducing enemy stacks. After the card resolves, remove up to 20 enemy Chill.",
  ],
};
const galleryPoseLabels = { ultimate: ["大招", "Ultimate"],
  "claude-cross": ["双剑前冲", "Twin Sword Dash"],
  victory: ["胜利姿势", "Victory pose"],
  idle: ["待机", "Idle"], move: ["移动", "Move"], clash: ["交锋", "Clash"],
  attack: ["纵斩", "Vertical slash"], hurt: ["受击", "Hit reaction"],
  thrust: ["悬浮直刺", "Hovering thrust"],
  slash: ["蓝色剑气斩", "Blue wave slash"],
  area: ["范围攻击", "Area attack"],
  guard: ["高位格挡", "High guard"], shoot: ["射击", "Shoot"],
  "hexin-hurt-unarmed": ["空手受击", "Unarmed recoil"],
  "hexin-move-unarmed": ["无剑移动", "Unarmed movement"],
  "hexin-clash-unarmed": ["无剑拼点", "Unarmed clash"],
  "hexin-idle-unarmed": ["空手站立", "Unarmed idle"],
  "hexin-summon": ["召剑", "Summon sword"],
  "hexin-catch": ["接剑", "Catch sword"],
  "hexin-recovered": ["收招", "Recovery stance"],
  "frost-salvo": ["悬浮寒冰射击", "Hovering frost shot"],
};
const settings = { language: "zh", difficulty: "normal", character: "blue-swordfighter", opponent: null, ageRating: "16" };
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey));
  if (saved?.language === "en") settings.language = "en";
  if (saved?.ageRating === "13" || saved?.ageRating === "16") settings.ageRating = saved.ageRating;
  if (Object.hasOwn(difficultyLevels, saved?.difficulty)) settings.difficulty = saved.difficulty;
  if (Object.hasOwn(characters, saved?.character)) settings.character = saved.character;
  if (Object.hasOwn(characters, saved?.opponent)) settings.opponent = saved.opponent;
} catch {
  // The menu also works when browser storage is unavailable.
}

const ui = Object.fromEntries(
  ["arena", "world", "impact", "aim", "move-marker", "round", "round-banner", "allies", "enemy", "hand", "hand-panel", "prompt", "links", "clash",
    "tutorial-guide", "tutorial-heading", "tutorial-message",
    "result", "result-title", "log", "advance", "auto-plan", "reset", "history", "history-button", "menu", "menu-toggle",
    "hand-title", "retarget", "unequip-card", "battle-pause"]
    .map(id => [id, document.getElementById(id)])
);
const profile = document.getElementById("fighter-profile");
const profileClose = document.getElementById("profile-close");
const victory = document.getElementById("victory");
const influenceHelpDialog = document.getElementById("influence-help-dialog");
const profileStage = profile.querySelector(".profile-stage");
const profileArt = profile.querySelector(".profile-art img");
const profileTabs = document.getElementById("profile-tabs");
const profilePanels = document.getElementById("profile-panels");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let game;
let pointer;
let aimDrag;
let suppressAimClick = false;
let sceneCamera = null;
const playerCamera = { zoom: 1, x: 0, y: 0 };
let cameraDrag;
const effects = [];
const actionSounds = Object.fromEntries([...document.querySelectorAll("audio[data-sound]")]
  .map(audio => [audio.dataset.sound, { audio }]));
let actionAudioContext;
let pausedAt = null;
let pausedDuration = 0;
const battlePauseChanged = new EventTarget();
let pausedAnimations = [];

function battleTime(now = performance.now()) {
  return (pausedAt ?? now) - pausedDuration;
}

function setBattlePaused(paused) {
  if (paused === (pausedAt !== null)) return;
  const button = ui["battle-pause"];
  if (paused) {
    pausedAt = performance.now();
    pausedAnimations = ui.arena.getAnimations({ subtree: true })
      .filter(animation => animation.playState === "running");
    for (const animation of pausedAnimations) animation.pause();
    actionAudioContext?.suspend().catch(() => {});
    for (const { audio, playback } of Object.values(actionSounds)) {
      if (playback && !audio.paused) {
        playback.resumeMedia = true;
        audio.pause();
      }
    }
  } else {
    pausedDuration += performance.now() - pausedAt;
    pausedAt = null;
    for (const animation of pausedAnimations) {
      if (animation.playState === "paused") animation.play();
    }
    pausedAnimations = [];
    actionAudioContext?.resume().catch(() => {});
    for (const { audio, playback } of Object.values(actionSounds)) {
      if (playback?.resumeMedia) {
        playback.resumeMedia = false;
        audio.play().catch(playback.finish);
      }
    }
  }
  for (const element of ui.arena.children) {
    if (element !== button) element.inert = paused;
  }
  const label = battleText(paused ? "继续战斗" : "暂停战斗");
  button.setAttribute("aria-pressed", String(paused));
  button.setAttribute("aria-label", label);
  button.title = label;
  battlePauseChanged.dispatchEvent(new Event("change"));
}

function prepareActionSounds() {
  if (!window.AudioContext) return;
  actionAudioContext ??= new AudioContext();
  actionAudioContext.resume().catch(() => {});
  for (const sound of Object.values(actionSounds)) {
    if (sound.buffer || sound.loading) continue;
    sound.loading = fetch(sound.audio.src, { signal: AbortSignal.timeout(6000) })
      .then(response => {
        if (!response.ok) throw Error("Audio fetch failed");
        return response.arrayBuffer();
      })
      .then(bytes => actionAudioContext.decodeAudioData(bytes))
      .then(buffer => { sound.buffer = buffer; })
      .catch(() => {})
      .finally(() => { sound.loading = null; });
  }
}

function playActionSound(id, fallbackId) {
  const sound = actionSounds[id];
  if (!sound || !game || game.controller.signal.aborted) return;
  stopActionSound(sound);
  const { audio } = sound;
  const signal = game.controller.signal;
  const playback = { finish };
  let startupTimer;
  sound.playback = playback;

  function finish() {
    window.clearTimeout(startupTimer);
    audio.removeEventListener("ended", finish);
    audio.removeEventListener("error", failed);
    if (sound.playback === playback) sound.playback = null;
  }
  function failed() {
    if (sound.playback !== playback) return;
    finish();
    audio.pause();
    if (fallbackId && !signal.aborted && pausedAt === null) playActionSound(fallbackId);
  }

  if (sound.buffer && actionAudioContext?.state === "running") {
    const source = actionAudioContext.createBufferSource();
    playback.source = source;
    source.buffer = sound.buffer;
    source.connect(actionAudioContext.destination);
    source.onended = () => { source.disconnect(); finish(); };
    source.start();
    return;
  }

  audio.addEventListener("ended", finish, { once: true });
  audio.addEventListener("error", failed, { once: true });
  if (audio.error) audio.load();
  try {
    audio.currentTime = 0;
    startupTimer = window.setTimeout(failed, 550);
    audio.play().then(() => window.clearTimeout(startupTimer), failed);
  } catch {
    failed();
  }
}

function stopActionSound(sound) {
  sound.playback?.source?.stop();
  sound.playback?.finish();
  sound.audio.pause();
}

function stopActionSounds() {
  for (const sound of Object.values(actionSounds)) stopActionSound(sound);
}

const battleTerms = {
  "赫辛": "Hosin",
  "已选这颗敌方骰，请选择另一颗。": "has already picked this enemy die. Choose the other die.",
  "选择回合结束后的移动目的地": "Set a destination for the end of this round",
  "点击高亮路径选释放点，或在触屏上从路径拖出范围。": "Click the highlighted path for a cast point, or drag from it on a touchscreen.",
  "从竖线顶端瞄准，点击或松手锁定范围。": "Aim from the top of the marker. Click or release to lock the sector.",
  "敌方处于无措状态，本回合无法出牌。": "The enemy is staggered and cannot play cards this round.",
  "无须与该行动对掷": "does not clash with this action",
  "点击敌方速度骰，或拖向目标后松手。": "Tap or click an enemy speed die, or drag to it and release.",
  "已设定移动目的地": "Movement destination set",
  "更改移动目的地": "Change destination", "移动到指定位置": " reached the destination",
  "平点，双方无伤": "Tie, no damage", "骰点持平": "Tie", "双方重整姿态": "Both recover their stance",
  "防御成功": "Defense succeeded", "保留一颗": " retains a ",
  "无预定用牌": "No card planned",
  "先设定移动": "Set a destination first", "注意力不足": "Not enough focus",
  "追击卡牌": "Pursuit card", "范围卡牌": "Area card", "我方手牌": "Your hand",
  "学识": "Knowledge", "古籍": "Ancient Tome", "交刃断章": "Crossed Axiom",
  "追击卡": "Pursuit", "范围卡": "Area", "枪卡": "Firearm", "强化卡牌": "Enhanced Cards", "暂无卡牌": "No cards",
  "警戒射击": "Warning Shot", "压制连射": "Suppressive Fire", "重火力": "Heavy Burst",
  "锁定回合开始时的位置": "Aims at your starting position",
  "调整了站位": "repositioned",
  "脱离边缘，跑向场地中心": "moved away from the edge toward the center",
  "查看角色详情": "Inspect character", "返回战斗": "Return to battle", "血量": "HP",
  "返回主菜单": "Return to Menu", "重新开始": "Restart", "战斗记录": "Battle Log", "战斗菜单": "Battle menu",
  "开始交锋": "Resolve Turn", "取消瞄准": "Cancel Aim", "改选目标": "Retarget", "卸下卡牌": "Unequip Card",
  "暂停战斗": "Pause Battle", "继续战斗": "Resume Battle",
  "开始交锋（空格）": "Resolve Turn (Space)",
  "自动排牌": "Auto-plan", "自动排牌（P）": "Auto-plan (P)",
  "我方行动": "Player actions", "敌方行动": "Enemy actions", "移动骰": "Move die", "移动接敌": "Approaching",
  "我方获胜": "Victory", "敌方获胜": "Defeat", "双方阵亡": "Draw", "敌方": "Enemy",
  "掷骰中": "Rolling", "未命中": "Miss", "已分配": "Assigned", "已选定": "Taken",
  "单方面攻击": "Unopposed", "拼点": "Clash", "无措": "Staggered", "倒下": "Down",
  "注意力": "Focus", "体力": "HP", "状态": "Poise", "攻击": "Attack", "防御": "Defense",
  "速度": "Speed", "目标": "Target", "手牌": "Hand", "留守": "Reserve",
  "菜单": "Menu", "战场": "Arena", "关闭": "Close", "预览": "Preview", "胜出": " wins",
  "消耗": "Costs", "对": " vs. ", "由": "By", "应对": "", "点": "", "攻": " ATK", "挡": " BLK", "闪": " DGE",
  "回合末结算，下回合额外恢复": "Settles at round end. Next round, recover an extra ",
  "使用后获得 1 层喘息，下回合额外恢复 1 点注意力": "Gain 1 Respite when used. Recover 1 extra focus next round.",
  "影响点": "Influence", "喘息": "Respite", "持恒": "Persistence",
  "寒意": "Chill", "偏移": "Displacement", "深海引爆": "Deep Sea Detonation", "深海": "Deep Sea",
  "海压": "Sea Pressure", "万顷沉渊": "Abyssal Deluge", "获得卡牌": "Card gained", "剩余骰子作废": "Unused dice destroyed", "重投": "Reroll",
  "压迫": "Oppression", "弃锋": "Sundered Guard", "回锋": "Returning Edge",
  "霜陨三响": "Frostfall Salvo",
  "群星坠落": "Starfall",
  "星": "Star",
  "攻击强化": "Attack Boost", "护盾": "Shield", "拼点削弱": "Dice Penalty",
  "施加强化": "Application Boost",
  "枪械": "Firearm",
  "猛扑": "Pounce", "横扫": "Sweep", "铁蹄": "Iron Hoof", "逆咬": "Counterbite", "破甲": "Sunder",
  "震荡": "Tremor", "残火": "Ash", "伏击": "Ambush", "骰": " die",
};

const battleTranslations = [
  ...Object.values(characterCardNames).flatMap(names => Object.values(names)),
  ...Object.entries(battleTerms),
].sort(([first], [second]) => second.length - first.length);

function battleText(text) {
  if (settings.language !== "en") return text;
  return battleTranslations.reduce((line, [from, to]) => line.replaceAll(from, to),
    text.replace(/第\s*(\d+)\s*骰/g, "Die $1")).replaceAll("，", ", ").replaceAll("。", ".").replaceAll("｜", " | ");
}

function battleLabels(root) {
  if (settings.language !== "en") return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (/[\u3400-\u9fff]/.test(node.data)) node.data = battleText(node.data);
  }
  for (const element of root.querySelectorAll("[title], [aria-label], [aria-valuetext]")) {
    for (const name of ["title", "aria-label", "aria-valuetext"]) {
      if (element.hasAttribute(name)) element.setAttribute(name, battleText(element.getAttribute(name)));
    }
  }
}

function roll(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function financialNumber(number) {
  const digits = "零壹贰叁肆伍陆柒捌玖";
  for (const [place, label] of [[1e12, "兆"], [1e8, "亿"], [1e4, "万"], [1000, "仟"], [100, "佰"], [10, "拾"]]) {
    if (number < place) continue;
    const rest = number % place;
    const suffix = rest ? (rest < place / 10 ? "零" : "") + financialNumber(rest) : "";
    return financialNumber(Math.floor(number / place)) + label + suffix;
  }
  return digits[number];
}

function shuffle(cards) {
  const deck = [...cards];
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = roll(0, index);
    [deck[index], deck[swap]] = [deck[swap], deck[index]];
  }
  return deck;
}

function unit(character, mark, { health: hp, balance, attackBonus = 0, applicationBonus = 0, dicePenalty = 0 }, x, y, facing) {
  return {
    character, name: characters[character].name, mark, hp, maxHp: hp, shield: 0, balance, maxBalance: balance,
    staggerThrough: 0, reserve: [], influences: { star: 0, knowledge: 0, tome: 0, respite: 0, chill: 0, offset: 0, deepSea: 0, seaPressure: 0, oppression: 0, attackBonus, applicationBonus, dicePenalty, persistence: mark === "A" && character === "deepseek" ? 1 : 0 }, focusBonus: 0,
    position: { x, y }, facing,
  };
}

function staggered(unit) {
  return unit.staggerThrough >= game.round && unit.staggerThrough > 0;
}

function diceDamageScale(actor, target, boostedGun, ignoreStagger = false, pressure = actor.influences.seaPressure) {
  const seaPressureBonus = pressure * 15;
  const attackPercent = 100 + actor.influences.attackBonus + 5 * actor.influences.knowledge;
  const enemyDeepSea = actor.character === "deepseek" ? target.influences.deepSea : 0;
  let targetPercent = 100;
  if (enemyDeepSea) targetPercent = 150 + enemyDeepSea + seaPressureBonus;
  else if (!ignoreStagger && staggered(target)) targetPercent = 2 * (100 + 3.5 * target.influences.offset);
  return (attackPercent + (enemyDeepSea ? 0 : seaPressureBonus)) * targetPercent * (boostedGun ? 3 : 2);
}

function nativeProbeHitPoints(die, spec, contested = false) {
  let points = roll(spec.min, spec.max) + (probeParty ? probeRelicPoints(die,spec,contested) : 0);
  if (die.unit === "e" && spec.type === "strike") points += nativeProbe?.boostEffects?.points ?? 0;
  points = Math.max(0,points);
  if (!nativeProbe || die.unit !== "a" || spec.type !== "strike") return points;
  const effects = game.probeEffects;
  if (die.card?.weapon && !effects.sight && game.probeRelics.has("brass-sight")) {
    effects.sight = true;
    points += 2;
  }
  if (effects.linked > 0) { effects.linked--; points += 2; }
  return points;
}

function claudeClashPower(unit) {
  return Math.floor(unit.influences.knowledge / 30);
}

function claudeUltimateDamage(unroundedDamage, actor) {
  return Math.floor(unroundedDamage * (1 + actor.influences.tome * .25))
    + Math.floor(actor.influences.knowledge * .5);
}

function grantClaudeUltimate() {
  const player = game.units.a;
  if (player.character !== "claude" || player.influences.tome < claudeTomeThreshold ||
      game.hand.some(card => card.id === claudeUltimate.id)) return;
  game.hand.push(penalizeCard(claudeUltimate, player.influences.dicePenalty));
  record(`获得卡牌 · ${claudeUltimate.name}`);
}

function enemyUltimateCard() {
  if (game.tutorial || difficultyLevels[game.difficulty].enemyCardsDisabled) return null;
  const enemy = game.units.e;
  const { tome, seaPressure, oppression, star } = enemy.influences;
  if (enemy.character === "claude" && (enemy.tomeUltimateReady || tome >= claudeTomeThreshold)) return claudeUltimate;
  if (enemy.character === "deepseek" && seaPressure >= seaPressureCap) return deepseekUltimate;
  if (enemy.character === "lavender-dragon" && game.enemyFrostSalvoPending) return gptUltimate;
  if (enemy.character === "gemini" && star >= geminiStarCap) return geminiUltimate;
  if (enemy.character === "blue-swordfighter") {
    if (enemy.recallPending) return hexinRecall;
    if (oppression >= oppressionCap) return hexinFeint;
  }
  return null;
}

function canAct(die) {
  const unit = die.owner?.unit ?? game.units[die.unit];
  return unit.hp > 0 && !staggered(unit);
}

function penalizeCard(card, penalty) {
  return penalty ? { ...card, dice: card.dice.map(spec => ({ ...spec, min: spec.min - penalty, max: spec.max - penalty })) } : card;
}

function combatDiceFor(card) {
  return card?.dice.flatMap(spec => {
    if (!spec.rerolls) return [spec];
    return Array.from({ length: spec.rerolls + 1 }, (_, reroll) => ({
      ...spec, reroll, ultimateLast: reroll === spec.rerolls,
    }));
  }) ?? [];
}

function attentionLeft() {
  if (probeParty) return probeRelicAttention();
  const discount = game.probeEffects?.discount && game.allies.some(die => die.card?.cost && die.card.dice.some(spec => spec.type === "strike")) ? 1 : 0;
  return game.attention - game.allies.reduce((spent, die) => spent + (die.card?.cost ?? 0), 0) + discount;
}

function renderNativeProbe() {
  ui.arena.querySelector(".native-probe")?.remove();
  const details = document.createElement("details");
  details.className = "native-probe";
  const title = document.createElement("summary");
  title.textContent = "探针";
  const effects = [
    "最大体力 +"+Math.round((nativeProbe.stats.hp-1)*100)+"%",
    "生命伤害 +"+Math.round((nativeProbe.stats.damage-1)*100)+"%",
    "失衡伤害 +"+Math.round((nativeProbe.stats.pressure-1)*100)+"%",
  ];
  if (nativeProbe.stage > 1) effects.push("每回合额外获得 "+(nativeProbe.stage-1)+" 点注意力");
  if (nativeProbe.opening) effects.push("开场获得 "+nativeProbe.opening[1]+" 层"+influenceNames[nativeProbe.opening[0]]);
  if (nativeProbe.enemy === "lavender-dragon") effects.push("每张攻击牌首次命中额外施加 "+nativeProbe.stage+" 层寒意");
  if (nativeProbe.stage > 1 && nativeProbe.enemy === "blue-swordfighter") effects.push("回锋失衡伤害额外 +"+(nativeProbe.stage === 2 ? 15 : 25)+"%");
  if (nativeProbe.stage > 1 && nativeProbe.enemy === "gemini") effects.push("每回合首次得星额外 +1 星");
  if (nativeProbe.stage > 1 && nativeProbe.enemy === "claude") effects.push("每回合首次获得古籍额外 +1 层");
  if (nativeProbe.stage > 1 && nativeProbe.enemy === "deepseek") effects.push("每回合首次连发命中额外 +1 层海压");
  if (nativeProbe.stage === 3 && nativeProbe.enemy === "deepseek") effects.push("万顷沉渊额外返还 1 层海压");
  if (nativeProbe.stage === 3 && nativeProbe.enemy === "lavender-dragon") effects.push("霜陨三响结算后额外保留 10 层寒意");
  const boostEffects = nativeProbe.boostEffects;
  const boost = {
    fortify:boostEffects && `加固 · 最大体力额外 +${Math.round(boostEffects.health*100)}%`,
    assault:boostEffects && `强攻 · 生命伤害额外 +${Math.round(boostEffects.damage*100)}%`,
    initiative:boostEffects && `抢先 · 首回合额外 +${boostEffects.attention} 注意力`,
    bulwark:boostEffects && `壁垒 · 开场获得 ${boostEffects.shield} 点护盾`,
    precision:boostEffects && `校准 · 攻击骰点数 +${boostEffects.points}`,
    corrosion:boostEffects && `侵蚀 · 状态伤害 +${Math.round(boostEffects.pressure*100)}%`,
    tempo:boostEffects && `回速 · 第二回合起每回合额外 +${boostEffects.attention} 注意力`,
    enrage:boostEffects && `狂化 · 第三回合起生命伤害 +${Math.round(boostEffects.damage*100)}%`,
  }[nativeProbe.boost];
  if (boost) effects.push(boost);
  const list = document.createElement("ul");
  for (const effect of effects) {
    const item = document.createElement("li");
    item.textContent = effect;
    list.append(item);
  }
  details.append(title,list);
  ui.arena.append(details);
}

function sendNativeProbeResult(won) {
  if (!nativeProbe || !game) return;
  const allies = probeParty ? probeParty.allies.map(member => member.unit) : [game.units.a];
  parent.postMessage({type:"aig-battle-result",mode:nativeProbe.mode ?? null,won,
    party:allies.map(({character,hp}) => ({character,hp:Math.max(0,Math.round(hp))}))},"*");
}

function createOpponent(character, level, tutorial) {
  const dicePenalty = level.enemyDicePenalty ?? 2;
  const enemyCatalog = characterDecks[character].map(card => penalizeCard(card, dicePenalty));
  const enemyPool = level.enemyCardsDisabled ? [] : tutorial ? enemyCards.map(card => penalizeCard(card, dicePenalty))
    : enemyCatalog.filter(card => card.type === "pursuit" || card.weapon === "gun");
  return {
    enemyCatalog, enemyPool,
    enemyDeck: tutorial ? [...enemyPool.slice(0, 2), ...shuffle(enemyPool.slice(2))] : shuffle(enemyPool),
    enemyAttention: 2,
    enemyRetreated: false,
    enemy: unit(character, "E", { ...level, dicePenalty, balance: 140, health: tutorial ? 200 : level.health }, .86, .54, -1),
  };
}

function battleOpponent(player, tutorial) {
  const opponents = Object.keys(characters).filter(character => character !== player);
  return tutorial ? shuffle(opponents)[0] : opponents.includes(settings.opponent) ? settings.opponent : opponents[0];
}

function battleSceneId(arenaImage) {
  if (nativeProbe?.scene) return nativeProbe.scene;
  const background = nativeProbe?.background ?? "";
  for (const scene of ["archive","maintenance","core"]) {
    if (background.includes(scene+"-battle")) return scene;
  }
  if (arenaImage === "claude-infinite-library.png") return "library";
  if (arenaImage === "gpt-frostcrystal-sanctuary.png") return "sanctuary";
  if (arenaImage === "gemini-star-orbit-observatory.png") return "observatory";
  return "office";
}

function reset(tutorial = game?.tutorial ?? false, opponent = battleOpponent(settings.character, tutorial)) {
  game?.controller.abort();
  stopActionSounds();
  setBattlePaused(false);
  clearScene({ clearPopups: true });
  Object.assign(playerCamera, { zoom: 1, x: 0, y: 0 });
  const difficulty = tutorial || nativeProbe ? "easy" : settings.difficulty;
  const level = nativeProbe ? {...difficultyLevels.easy,health:nativeProbe.maxEnemyHP,enemyDicePenalty:0} : difficultyLevels[difficulty];
  const training = difficulty === "training";
  const playerDicePenalty = level.playerDicePenalty ?? 0;
  const player = nativeProbe?.player.character ?? settings.character;
  const playerHealth = player === "deepseek" ? Math.floor(standardPlayerStats.health * 115 / 100) : standardPlayerStats.health;
  const arenaImage = nativeProbe?.background ?? {
    claude: "claude-infinite-library.png",
    gemini: "gemini-star-orbit-observatory.png",
    "lavender-dragon": "gpt-frostcrystal-sanctuary.png",
  }[opponent];
  ui.world.classList.toggle("character-arena", Boolean(arenaImage));
  if (arenaImage) ui.world.style.setProperty("--arena-image", `url("${imageUrl(arenaImage)}")`);
  else ui.world.style.removeProperty("--arena-image");
  const sceneId = battleSceneId(arenaImage);
  const cards = nativeProbe ? probePlayerDeck(player) : characterDecks[player].map(card => penalizeCard(card, playerDicePenalty));
  const lessonHand = [...cards.filter(card => card.type === "pursuit").slice(0, handSize - 2),
    ...cards.filter(card => card.type === "area" && !card.weapon).slice(0, 2)];
  const { enemy, ...enemyState } = createOpponent(opponent, level, tutorial);
  const deck = training ? [] : shuffle(tutorial ? cards.filter(card => !lessonHand.includes(card)) : cards);
  const playerUnit = unit(player, "A", { ...standardPlayerStats, health: playerHealth, dicePenalty: playerDicePenalty }, .15, .41, 1);
  if (nativeProbe) {
    playerUnit.hp = Math.min(playerHealth,nativeProbe.player.hp);
    if (nativeProbe.opening) enemy.influences[nativeProbe.opening[0]] = nativeProbe.opening[1];
  }
  game = {
    tutorial,
    difficulty,
    sceneId,
    round: 0,
    progressionMetrics: {},
    healthHistory: [],
    damageDealt: 0,
    equipment: nativeProbe ? {} : window.aigProgression?.battleEquipment(player) ?? {},
    equipmentTriggered: new Set(),
    equipmentFocus: 0,
    controller: new AbortController(),
    hand: tutorial ? lessonHand : deck.splice(0, handSize),
    deck,
    discard: [],
    attention: 1,
    ...enemyState,
    units: {
      a: playerUnit,
      e: enemy,
    },
    probeRelics:new Set(nativeProbe?.relics ?? []),
  };
  if (nativeProbe?.kind === "boss") renderNativeProbe();
  recordHealthChange();
  ui.log.replaceChildren();
  ui.hand.replaceChildren();
  if (fireEquipment("index-ribbon")) playerUnit.influences.tome = 1;
  if (fireEquipment("star-clasp")) playerUnit.influences.star = 1;
  if (fireEquipment("buffer-plate")) playerUnit.shield += 12;
  playActionSound("fighter-ready");
  if (nativeProbe) {
    initializeProbeParty();
    probeRoundStart();
  } else startRound();
  if (nativeProbeSuspended) setBattlePaused(true);
}

function fireEquipment(id, repeat = false) {
  const name = game.equipment?.[id];
  if (!name || (!repeat && game.equipmentTriggered.has(id))) return false;
  if (!repeat) game.equipmentTriggered.add(id);
  record("装备 · " + name);
  return true;
}

function healFromEquipment(hp = 0, poise = 0) {
  const player = game.units.a;
  if (!player.hp) return;
  const healedHp = Math.min(hp, player.maxHp - player.hp);
  const healedPoise = Math.min(poise, player.maxBalance - player.balance);
  player.hp += healedHp;
  player.balance += healedPoise;
  if (healedHp) recordHealthChange();
  if (healedHp || healedPoise) refreshVitals(game.dice.a);
}

function equipmentInfluence(die, key, amount) {
  if (amount <= 0) return amount;
  if (die.unit === "a" && ["chill","offset","deepSea"].includes(key) && fireEquipment("veil-pin")) return amount - 1;
  const main = primaryInfluence(game.units.a.character);
  const caps = {deepSea:deepSeaCap, star:geminiStarCap, tome:claudeTomeCap, oppression:oppressionCap};
  const current = game.units[die.unit].influences[key];
  if (die.unit === "e" && key === main && current < (caps[key] ?? Infinity)) {
    if (fireEquipment("mark-needle")) amount++;
    if (key === "offset" && fireEquipment("offset-compass")) amount += 2;
  }
  return amount;
}

function equipmentOnClash(entries, winner) {
  const attack = entries.find(entry=>entry?.die.unit === "a" && entry.spec.type === "strike");
  if (attack && (winner !== attack || attack.die.card?.type !== "pursuit")) game.equipmentPursuitStreak = 0;
  if (!entries.every(Boolean) || winner?.die.unit !== "a" || winner.spec.type !== "guard") return;
  if (fireEquipment("counter-guard")) game.equipmentCounterReady = true;
  if (fireEquipment("reinforced-buckle")) healFromEquipment(0, 12);
}

async function startRound() {
  game.round += 1;
  if (nativeProbe) {
    game.probeEffects = {ring:0,prism:false,core:false,sight:false,linked:null,types:new Set(),bossCharge:false,discount:game.probeOrbitNext ?? false};
    game.probeOrbitNext = false;
  }
  game.equipmentPursuitStreak = 0;
  game.equipmentSwitches = 0;
  game.equipmentCardsPlayed = 0;
  if (game.round === 2 && fireEquipment("focus-cell")) game.equipmentFocus += 1;
  game.persistenceHits = 0;
  const player = game.units.a;
  if (primaryInfluence(player.character) === "offset") {
    const shield = Math.floor(game.units.e.influences.offset * 15 / 100);
    player.shield += shield;
    if (shield) record(`${player.name} 护盾 +${shield}`);
  }
  game.heavyHitsShown = 0;
  game.phase = "speed-roll";
  game.moveTarget = null;
  game.aimingMove = false;
  game.selected = null;
  game.pinnedEnemyCard = null;
  game.peek = null;
  game.draft = null;
  game.attention = Math.min(attentionCap, game.attention + attentionRecovery + game.units.a.focusBonus + game.equipmentFocus);
  game.equipmentFocus = 0;
  const probeFocus = nativeProbe ? nativeProbe.stage-1 + Number(game.round === 1 && nativeProbe.boost === "initiative") : 0;
  game.enemyAttention = Math.min(attentionCap, game.enemyAttention + enemyAttentionRecovery + game.units.e.focusBonus + probeFocus);
  for (const unit of Object.values(game.units)) {
    unit.focusBonus = 0;
    unit.reserve = [];
    if (unit.staggerThrough && !staggered(unit)) {
      unit.staggerThrough = 0;
      unit.balance = unit.maxBalance;
    }
  }
  if (game.difficulty === "training") {
    game.hand = [...characterDecks[player.character]];
    game.discard = [];
    if (player.character === "deepseek") {
      player.influences.seaPressure = seaPressureCap;
      game.hand.push(deepseekUltimate);
    }
    if (player.character === "blue-swordfighter") {
      player.influences.oppression = oppressionCap;
      game.hand.push(hexinFeint, hexinRecall);
    }
    if (player.character === "lavender-dragon") game.hand.push(gptUltimate);
    if (player.character === "gemini") player.influences.star = geminiStarCap;
    if (player.character === "claude") player.influences.tome = claudeTomeCap;
  } else if (game.round > 1) {
    drawRoundCards();
  }
  if (player.character === "blue-swordfighter" && game.difficulty !== "training") {
    const special = game.hexinRecallPending || game.hexinSword ? hexinRecall
      : player.influences.oppression === oppressionCap ? hexinFeint : null;
    if (special && !game.hand.some(card => card.id === special.id)) {
      game.hand.push(penalizeCard(special, player.influences.dicePenalty));
      record(`获得卡牌 · ${special.name}`);
    }
    game.hexinRecallPending = false;
  }
  if (game.frostSalvoPending) {
    if (!game.hand.some(card => card.id === gptUltimate.id)) {
      game.hand.push(penalizeCard(gptUltimate, player.influences.dicePenalty));
      record(`获得卡牌 · ${gptUltimate.name}`);
    }
    game.frostSalvoPending = false;
  }
  if (player.character === "gemini" && player.influences.star === geminiStarCap
      && !game.hand.some(card => card.id === geminiUltimate.id)) {
    game.hand.push(penalizeCard(geminiUltimate, player.influences.dicePenalty));
    record(`获得卡牌 · ${geminiUltimate.name}`);
  }
  grantClaudeUltimate();
  const gunLesson = game.tutorial && (game.round === 2 || game.round === 3);
  if (gunLesson && game.round === 3 && !game.hand.some(card => card.type === "pursuit" && card.dice.some(die => die.type === "guard"))) {
    const trainingCard = characterDecks[game.units.a.character][0];
    game.discard = game.discard.filter(card => card !== trainingCard);
    game.deck = game.deck.filter(card => card !== trainingCard);
    if (game.hand.length === handLimit) game.deck.unshift(game.hand.pop());
    game.hand.push(trainingCard);
  }
  if (!game.enemyDeck.length) game.enemyDeck = shuffle(game.enemyPool);
  let enemyCardsThisRound = [];
  if (gunLesson) {
    const enemy = game.units.e;
    enemy.staggerThrough = 0;
    if (!enemy.balance) enemy.balance = enemy.maxBalance;
    enemyCardsThisRound = [penalizeCard({ ...enemyGunCards[0], dice: [strike(3, 3)] }, enemy.influences.dicePenalty)];
  } else if (!staggered(game.units.e)) {
    const limit = game.tutorial && game.round === 1 ? 2 : speedSlots.length;
    const ultimate = enemyUltimateCard();
    const { cards, attention } = takeEnemyCards(game.enemyDeck, game.enemyAttention, limit - Number(Boolean(ultimate)));
    enemyCardsThisRound = ultimate ? [penalizeCard(ultimate, game.units.e.influences.dicePenalty), ...cards] : cards;
    game.enemyAttention = attention;
  }
  const allySpeeds = gunLesson ? [4, 2, 3, 1] : game.tutorial && game.round === 1 ? [6, 2, 3, 1] : [];
  const enemySpeeds = gunLesson ? [6, 3, 2, 1] : game.tutorial && game.round === 1 ? [4, 3, 2, 1] : [];
  game.allies = ["a", "a2", "a3", "a4"].map((id, index) => ({
    id, unit: "a", speed: allySpeeds[index] ?? roll(1, 6), slot: speedSlots[index], target: null,
  }));
  game.enemies = ["x", "y", "x3", "x4"].map((id, index) => ({
    id, unit: "e", speed: enemySpeeds[index] ?? roll(1, 6), slot: speedSlots[index],
    card: enemyCardsThisRound[index], target: null,
  }));
  game.dice = Object.fromEntries([...game.allies, ...game.enemies].map(die => [die.id, die]));
  planEnemyMovement();
  if (gunLesson) {
    const { x } = game.dice;
    x.area = { aim: areaTargetAim(battleFloor(), "a") };
    x.gunPlan = settings.language === "en" ? enemyGunPlans[0].en : enemyGunPlans[0].name;
  }
  for (const [index, enemy] of game.enemies.entries()) {
    if (!enemy.card) continue;
    enemy.target = game.allies[index].id;
    if (enemy.card.ultimate === "star") enemy.area = { aim: game.units.a.position };
  }
  const roundTitle = settings.language === "en" ? `Interlude ${game.round}` : `第${financialNumber(game.round)}幕间`;
  ui.round.textContent = settings.language === "en" ? roundTitle : `第 ${game.round} 幕间`;
  render();

  const banner = ui["round-banner"];
  const heading = document.createElement("strong");
  heading.textContent = roundTitle;
  banner.replaceChildren(heading);
  banner.hidden = false;
  const signal = game.controller.signal;
  const dice = [...game.allies, ...game.enemies.filter(die => die.card)].map((die, index) => {
    const element = ui.world.querySelector(`[data-die="${die.id}"]`);
    return { element, value: element.querySelector(".die-value"), min: 1, max: 6, result: die.speed, index };
  });
  const [rolled, announced] = await Promise.all([throwDice(dice, 400, signal), pause(1200, signal)]);
  if (!rolled || !announced) return;
  if (!(await returnToWideView(signal))) return;
  banner.hidden = true;
  clearScene();
  game.phase = "planning";
  render();
}

function planEnemyMovement() {
  const start = game.units.e.position;
  const aim = game.units.a.position;
  const side = Math.sign(start.x - aim.x) || 1;
  const guns = game.enemies.filter(die => die.card?.weapon === "gun");
  const preset = game.tutorial ? enemyGunPlans[0]
    : guns.length ? enemyGunPlans[roll(0, enemyGunPlans.length - 1)] : null;
  const { distance, step, lane, lead } = preset ?? { distance: .24, step: .13, lane: .23, lead: 0 };
  const direction = start.y <= .25 ? 1 : start.y >= .75 ? -1 : roll(0, 1) ? 1 : -1;
  const idealX = distance === null ? start.x : clamp(aim.x + side * distance, .05, .95);
  const x = start.x + clamp(idealX - start.x, -step, step);
  const y = clamp(start.y + direction * lane, .1, .9);
  const center = { x: .5, y: .5 };
  const floor = battleFloor();
  const nearSide = start.x <= .24 || start.x >= .76;
  game.enemyRetreatPlanned = nearSide && floorDistance(floor, start, aim) <= Math.max(160, 240 * floor.sceneScale);
  game.enemyRetreated = false;
  game.enemyMove = game.enemyRetreatPlanned ? center : { x, y };
  if (game.enemyRetreatPlanned) {
    if (floorDistance(floor, center, aim) < 48) {
      const spacing = 48 / floor.width;
      game.enemyMove = { x: clamp(center.x + (aim.x > center.x ? -spacing : spacing), 0, 1), y: center.y };
    }
  }
  const leadDirection = aim.y < .28 ? 1 : aim.y > .72 ? -1 : direction;
  const bodyAim = guns.length ? areaTargetAim(floor, "a") : null;
  for (const [index, die] of guns.entries()) {
    const offset = lead * leadDirection * (preset.spread && index % 2 ? -1 : 1);
    die.area = { aim: { ...bodyAim, y: bodyAim.y + clamp(aim.y + offset, 0, 1) - aim.y } };
    die.gunPlan = settings.language === "en" ? preset.en : preset.name;
  }
}

function drawRoundCards() {
  const handSizeWithoutUltimate = game.hand.filter(card => !card.ultimate).length;
  for (let i = 0; i < roundDrawCount && handSizeWithoutUltimate + i < handLimit; i++) {
    if (!game.deck.length) {
      if (!game.discard.length) return;
      game.deck = shuffle(game.discard);
      game.discard = [];
    }
    game.hand.push(game.deck.shift());
  }
}

function targetOwner(id, source) {
  return allProbeDice("a").find(ally => ally.id !== source.id && ally.target === id);
}

function makePlan(targetOverride) {
  const enemies = game.enemies.filter(die => die.card && canAct(die));
  const allies = game.allies.map(ally => {
    if (targetOverride && ally.id === game.selected && !targetOwner(targetOverride, ally)) {
      return { ...ally, target: targetOverride };
    }
    return ally;
  });
  const allyActions = allies.filter(die => die.card && die.target && canAct(die)).map(die => {
    const target = enemies.find(enemy => enemy.id === die.target && !enemy.area);
    return { die, opponent: target && { ...target, target: die.id } };
  });
  const freeAllies = allies.filter(ally => !allyActions.some(action => action.opponent && action.die.id === ally.id));
  const enemyActions = enemies
    .filter(enemy => !enemy.area && !allyActions.some(action => action.opponent?.id === enemy.id))
    .map((enemy, index) => ({ die: { ...enemy, target: freeAllies[index]?.id ?? game.dice.a.id } }));
  const gunActions = enemies.filter(enemy => enemy.area).map(die => ({ die }));
  return [...enemyActions, ...allyActions, ...gunActions].sort((left, right) => priority(right) - priority(left));
}

function priority(action) {
  return Math.max(action.die.speed, action.opponent?.speed ?? 0);
}

function influenceDamage(unit, amount) {
  return unit.mark === "A" && unit.character === "deepseek" ? Math.floor(amount * 65 / 100) : amount;
}

function geminiAttackType(card) {
  if (!card || card.ultimate) return null;
  return card.weapon === "gun" ? "gun" : card.type === "area" ? "area" : "melee";
}

function geminiChangesAttack(unit, type) {
  return unit.character === "gemini" && type && unit.lastAttackType && unit.lastAttackType !== type;
}

function applyGeminiHit(unit, die, damage) {
  const type = geminiAttackType(die.card);
  if (unit.character !== "gemini" || !type || damage <= 0) return 1;
  game.geminiCardBonuses ??= new Map();
  const cardKey = `${die.unit}:${die.id}`;
  if (!game.geminiCardBonuses.has(cardKey)) {
    const switched = Boolean(geminiChangesAttack(unit, type));
    game.geminiCardBonuses.set(cardKey, switched);
    unit.lastAttackType = type;
    if (switched && die.unit === "a") {
      game.equipmentTwinLensReady = fireEquipment("twin-lens");
      game.equipmentSwitches++;
      if (game.equipmentSwitches === 3 && fireEquipment("orbit-spool")) game.equipmentFocus++;
    }
    if (switched && unit.influences.star < geminiStarCap) {
      if (unit.starRound !== game.round) {
        unit.starRound = game.round;
        unit.starsEarned = 0;
      }
      if (unit.starsEarned < 3) {
        unit.starsEarned++;
        addInfluence(die, "star", 1);
      }
    }
  }
  return game.geminiCardBonuses.get(cardKey) ? 1.4 : 1;
}

function planValue(result, actor, target, card, boostedGun = false) {
  const { damage = 0, pressure = 0 } = result;
  const broken = staggered(target);
  const stacks = deepSeaDetonation(actor, target, card, damage, result.winner?.spec);
  const scale = diceDamageScale(actor, target, boostedGun, stacks > 0, card?.ultimate === "deepsea" ? 0 : undefined)
    * (result.winner?.spec.hexinRecall ? 7 : 1) * (geminiChangesAttack(actor, geminiAttackType(card)) ? 1.4 : 1);
  const tomeHit = card?.ultimate === "tome" && damage > 0;
  const baseHp = tomeHit ? claudeUltimateDamage(damage * scale / 20000, actor) : Math.floor(damage * scale / 20000);
  const actualDamage = stacks ? influenceDamage(target, baseHp * stacks) : baseHp;
  const shieldSpent = Math.min(target.shield, stacks || tomeHit ? actualDamage : damage);
  const hpDamage = stacks || tomeHit ? actualDamage - shieldSpent : Math.floor((damage - shieldSpent) * scale / 20000);
  const chill = damage ? influenceDamage(target, target.influences.chill) * (card?.ultimate === "chill" ? 3 : 1) : 0;
  const chillAbsorbed = Math.min(target.shield - shieldSpent, chill);
  const hpLoss = Math.min(target.hp, hpDamage + chill - chillAbsorbed);
  const poiseLoss = Math.min(target.balance, (broken ? 0 : (tomeHit ? actualDamage : pressure) + (actualDamage && !stacks ? influenceDamage(target, target.influences.offset) : 0)) + influenceDamage(target, stacks * 2));
  const effect = actualDamage && cardHitInfluence(card, actor, result.winner?.spec, Boolean(stacks));
  const existingDeepSea = stacks ? 0 : target.influences.deepSea;
  const effectValue = effect && target.hp > hpLoss
    ? (effect.key === "deepSea" ? Math.min(effect.amount, deepSeaCap - existingDeepSea) : effect.amount) * .65
    : 0;
  return hpLoss + shieldSpent + chillAbsorbed + poiseLoss * .45 + effectValue - (damage ? influenceDamage(actor, actor.influences.chill) : 0);
}

function expectedExchange(card, opposingCard, target = game.units.e) {
  const player = game.units.a;
  const enemy = target;
  const left = combatDiceFor(card);
  const right = combatDiceFor(opposingCard);
  const memo = new Map();
  function value(i, j) {
    const key = i * (right.length + 1) + j;
    if (memo.has(key)) return memo.get(key);
    const a = left[i];
    const e = right[j];
    if (!a && !e) return 0;
    const aMin = a?.min ?? 0, aMax = a?.max ?? 0;
    const eMin = e?.min ?? 0, eMax = e?.max ?? 0;
    let sum = 0;
    for (let x = aMin; x <= aMax; x++) {
      for (let y = eMin; y <= eMax; y++) {
        const ally = a ? { spec: a, points: x + (e ? claudeClashPower(player) : 0) } : null;
        const foe = e ? { spec: e, points: y + (a ? claudeClashPower(enemy) : 0) } : null;
        const result = judgeDice(ally, foe);
        const allyWins = ally && result.winner === ally;
        const enemyWins = foe && result.winner === foe;
        const opposed = Boolean(a && e);
        const swing = allyWins && (opposed || a.type === "strike") ? planValue(result, player, enemy, card)
          : enemyWins && (opposed || e.type === "strike") ? -1.35 * planValue(result, enemy, player, opposingCard) : 0;
        const enemyNext = (a?.ultimateFirst || a?.hexinFlank) && allyWins && opposed ? right.length : j + Number(Boolean(e));
        sum += swing + value(i + Number(Boolean(a)), enemyNext);
      }
    }
    const expected = sum / ((aMax - aMin + 1) * (eMax - eMin + 1));
    memo.set(key, expected);
    return expected;
  }
  return value(0, 0);
}

function planAreaCard(card, route, floor, aim, enemyBounds) {
  let best = null;
  for (const progress of [.15, .4, .65, .9, 1]) {
    const point = routePoint(route, progress);
    const sector = cardAreaSector(floor, point, aim, card, "a");
    if (sector.radius < 8 || !Number.isFinite(areaHitDistance(sector, enemyBounds))) continue;
    let score = 0;
    for (const die of combatDiceFor(card)) {
      for (let points = die.min; points <= die.max; points++) {
        const baseDamage = card.ultimate === "star" ? points : areaDamage(sector, enemyBounds, points);
        score += planValue({ damage: baseDamage, pressure: card.ultimate === "star" ? baseDamage : Math.max(1, Math.floor(baseDamage / 2)) },
          game.units.a, game.units.e, card, card.weapon === "gun")
          / (die.max - die.min + 1);
      }
    }
    if (!best || score > best.score) best = { area: { point, aim, order: route.length * progress }, score };
  }
  return best;
}

function bestCardAssignments(dice, options, budget, requireBoth = false) {
  const memo = new Map();
  const areaMask = options.reduce((mask, option) => option.area ? mask | option.cardBit : mask, 0);
  function search(index, usedCards, usedTargets, remaining) {
    if (index === dice.length) {
      const score = requireBoth && (!(usedCards & areaMask) || !(usedCards & ~areaMask)) ? -Infinity : 0;
      return { score, picks: [] };
    }
    const key = `${index}:${usedCards}:${usedTargets}`;
    if (memo.has(key)) return memo.get(key);
    let best = search(index + 1, usedCards, usedTargets, remaining);
    for (const option of options) {
      if (option.card.cost > remaining || (usedCards & option.cardBit) || (usedTargets & option.targetBit)) continue;
      const rest = search(index + 1, usedCards | option.cardBit, usedTargets | option.targetBit, remaining - option.card.cost);
      const score = option.score * (1 + dice[index].speed * .001) + rest.score;
      if (score > best.score) best = { score, picks: [[dice[index], option], ...rest.picks] };
    }
    memo.set(key, best);
    return best;
  }
  return search(0, 0, 0, budget);
}

function autoPlanTurn({
  excludedTargets = null,
  targetDice = null,
  renderNow = true,
} = {}) {
  const dice = game.allies.filter(canAct).sort((a, b) => b.speed - a.speed);
  const lesson = game.tutorial ? game.round : 0;
  if (!dice.length && lesson !== 2) return false;
  const floor = battleFloor();
  const player = game.units.a;
  const enemyPosition = lesson === 1 ? game.units.e.position : game.enemyMove;
  const enemyBounds = areaBounds(floor, "e", enemyPosition);
  const guns = game.enemies.filter(die => die.area && canAct(die));
  const opponents = (targetDice ?? game.enemies).filter(die =>
    canAct(die) && !excludedTargets?.has(die.id));
  const pursuit = [];
  const areaCards = [];
  game.hand.forEach((card, index) => {
    if (card.cost > game.attention || lesson === 2) return;
    if (lesson === 3 && (card.type === "area" || !card.dice.some(die => die.type === "guard"))) return;
    const cardBit = 1 << index;
    const respite = card.respite ? Math.min(card.respite, attentionCap - attentionRecovery) * 1.5 : 0;
    if (card.type === "area") {
      areaCards.push({ card, cardBit, respite });
      return;
    }
    opponents.forEach((die, targetIndex) => {
      if (lesson === 3 && die.id !== "x") return;
      const opponent = !die.area && canAct(die) ? die.card : null;
      const guard = lesson === 3 ? card.dice.find(spec => spec.type === "guard") : null;
      const target = die.owner?.unit ?? game.units.e;
      const score = expectedExchange(card, opponent, target) - expectedExchange(null, opponent, target) + respite
        + (guard ? guard.min + guard.max : 0);
      if (score > 0) pursuit.push({ card, cardBit, target: die.id, targetBit: 1 << targetIndex, score });
    });
  });
  const y = player.position.y;
  const sideSteps = [.08, .17, .83, .92].map(lane => ({ x: player.position.x, y: lane }));
  const destinations = lesson === 3 ? [null] : lesson === 2 ? [game.moveTarget, ...sideSteps].filter(Boolean)
    : game.moveTarget ? [game.moveTarget] : [null, sideSteps[1], sideSteps[2]];
  if (!game.moveTarget && areaCards.length && lesson !== 3) {
    destinations.push({ x: (player.position.x + game.enemyMove.x) / 2, y });
  }
  let best = null;
  for (const destination of destinations) {
    const route = destination ? plannedRoute(floor, destination, enemyPosition) : null;
    const options = pursuit.slice();
    if (route) {
      for (const { card, cardBit, respite } of areaCards) {
        const cast = planAreaCard(card, route, floor, areaTargetAim(floor, "e", enemyPosition), enemyBounds);
        if (cast) options.push({ ...cast, card, cardBit, targetBit: 0, score: cast.score + respite });
      }
    }
    const plan = bestCardAssignments(dice, options, game.attention, lesson === 1);
    const landing = areaBounds(floor, "a", route?.end ?? player.position);
    const exposure = guns.reduce((total, die) => {
      const sector = cardAreaSector(floor, game.enemyMove, die.area.aim, die.card, "e");
      return total + die.card.dice.reduce((damage, spec) => damage + areaDamage(sector, landing, (spec.min + spec.max) / 2), 0);
    }, 0);
    if (!Number.isFinite(plan.score) || (lesson === 2 && exposure > 0)) continue;
    const score = plan.score - exposure * 1.35 - (route ? route.length * .001 : 0);
    if (!best || score > best.score) best = { ...plan, score, destination };
  }
  if (!best || !(best.picks.length || best.destination)) return false;
  for (const die of game.allies) Object.assign(die, { card: null, target: null, area: null });
  for (const [die, option] of best.picks) Object.assign(die, {
    card: option.card, target: option.target ?? null, area: option.area ?? null,
  });
  game.moveTarget = best.destination;
  game.selected = null;
  game.draft = null;
  game.peek = null;
  game.pinnedEnemyCard = null;
  game.aimingMove = false;
  aimDrag = null;
  pointer = null;
  if (renderNow) render();
  return true;
}

function dieName(die) {
  return `${(die.owner?.unit ?? game.units[die.unit]).name}${die.slot} · 速度 ${die.speed}`;
}

function dieMark(die) {
  return game.units[die.unit].mark + die.slot;
}

function actionType({ opponent }) {
  return opponent ? "拼点" : "单方面攻击";
}

function assignCard(card) {
  const die = game.dice[game.selected];
  if (card.type === "area" && !game.moveTarget) return;
  if (game.allies.some(other => other !== die && other.card === card)) return;
  if (die.card !== card && (probeParty ? !probeRelicCanAfford(die,card) : card.cost > attentionLeft() + (die.card?.cost ?? 0))) return;
  if (die.card === card) {
    if (game.draft) restoreDraft();
    else {
      die.card = null;
      die.target = null;
      die.area = null;
    }
  } else {
    beginDraft(die, card);
  }
  render();
  if (aimSource()) focusEnemyDie();
}

function beginDraft(die, card) {
  game.draft ??= { id: die.id, card: die.card, target: die.target, area: die.area };
  game.draft.point = null;
  die.card = card;
  die.target = null;
  die.area = null;
  game.peek = null;
}

function restoreDraft() {
  const { id, card, target, area } = game.draft;
  Object.assign(game.dice[id], { card, target, area });
  game.draft = null;
  game.peek = null;
}

function selectAlly(id) {
  activateProbeMember(game.dice[id]?.owner);
  game.aimingMove = false;
  if (game.draft && game.draft.id !== id) restoreDraft();
  if (game.selected === id && game.draft) restoreDraft();
  game.selected = game.selected === id ? null : id;
  game.peek = null;
  render();
}

function inspectEnemy(id) {
  activateProbeMember(game.dice[id]?.owner);
  const source = aimSource();
  if (!source) {
    game.pinnedEnemyCard = game.dice[id].card && game.pinnedEnemyCard !== id ? id : null;
    render();
    return;
  }
  const owner = targetOwner(id, source);
  if (!owner) {
    source.target = id;
    game.draft = null;
    game.selected = null;
    game.pinnedEnemyCard = game.dice[id].card ? id : null;
  }
  game.peek = null;
  render();
  if (owner) ui.prompt.textContent = battleText(`${dieMark(owner)} 已选这颗敌方骰，请选择另一颗。`);
}

function focusEnemyDie() {
  ui.enemy.querySelector(".die.targetable:not(:disabled)")?.focus({ preventScroll: true });
}

function record(message) {
  const entry = document.createElement("li");
  entry.append(influenceText(battleText(message)));
  ui.log.prepend(entry);
}

function animate(element, frames, options) {
  if (motion.matches) return;
  effects.push(element.animate(frames, options));
}

function clearScene({ clearPopups = false, keepCamera = false } = {}) {
  ui.world.querySelector(".area-slash")?.remove();
  for (const effect of effects.splice(0)) effect.cancel();
  ui.world.classList.remove("cinematic", "defeat-closeup");
  if (!keepCamera) {
    ui.world.classList.remove("camera-closeup");
    sceneCamera = null;
    ui.world.style.transform = "";
  }
  ui.world.querySelectorAll(".engaged").forEach(fighter => fighter.classList.remove("engaged"));
  if (clearPopups) {
    cameraDrag = null;
    ui.arena.classList.remove("dragging-camera");
    ui.world.querySelectorAll(".damage-number, .influence-popup, .deep-sea-burst, .deep-sea-callout, .ultimate-pierce, .hexin-world-sword, .hexin-sword-dust, .frost-salvo-beam").forEach(popup => popup.remove());
  }
  ui.impact.hidden = true;
  clearCombatDice();
  ui.clash.textContent = "";
  delete ui.arena.dataset.beat;
}

function pause(milliseconds, signal) {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise(resolve => {
    const deadline = battleTime() + milliseconds;
    let timer;
    function schedule() {
      window.clearTimeout(timer);
      if (pausedAt === null) timer = window.setTimeout(() => finish(true), deadline - battleTime());
    }
    function abort() { finish(false); }
    function finish(completed) {
      window.clearTimeout(timer);
      battlePauseChanged.removeEventListener("change", schedule);
      signal.removeEventListener("abort", abort);
      resolve(completed);
    }
    signal.addEventListener("abort", abort, { once: true });
    battlePauseChanged.addEventListener("change", schedule);
    schedule();
  });
}

async function throwDice(dice, duration, signal) {
  if (!motion.matches) {
    for (const { element, index } of dice) {
      if (element.classList.contains("combat-die")) continue;
      const side = index % 2 ? 1 : -1;
      animate(element, [
        { transform: `translate(${side * 32}px, -24px) rotate(${side * 105}deg) rotateY(105deg) scale(.72)`, opacity: .25 },
        { transform: `translate(${side * -8}px, -38px) rotate(${side * -32}deg) rotateY(-35deg)`, opacity: 1, offset: .48 },
        { transform: `translate(0, 4px) rotate(${side * -9}deg) scale(1.07, .86)`, offset: .76 },
        { transform: "translate(0, 0) rotate(0) scale(1)", opacity: 1 },
      ], { duration, easing: "cubic-bezier(.24,.67,.36,1)" });
    }
    const frames = Math.ceil(duration / 82);
    for (let frame = 0; frame < frames; frame += 1) {
      for (const { value, min, max, index } of dice) {
        value.textContent = min + (frame + index) % (max - min + 1);
      }
      if (!(await pause(duration / frames, signal))) return false;
    }
  } else if (!(await pause(Math.min(duration, 120), signal))) {
    return false;
  }
  for (const { value, result, entry } of dice) {
    value.textContent = result;
    if (entry?.die.unit === "a") window.aigProgression?.track(game, entry.spec.type);
  }
  return true;
}

function fighterFor(die) {
  const id = die.owner && probeParty ? probeDisplayId(die.owner) : die.unit;
  return ui.world.querySelector(`[data-unit="${id}"]`);
}

function setPose(die, pose) {
  const unit = game.units[die.unit];
  if (!unit.hp) pose = "hurt";
  if (pose === "attack" && unit.character === "lavender-dragon" && Math.random() < .7) pose = "thrust";
  const secondAttackChance = characters[unit.character].secondAttackChance;
  if (pose === "attack" && secondAttackChance && Math.random() < secondAttackChance) pose = "slash";
  fighterFor(die).dataset.pose = hexinBattlePose(die.unit, pose);
  return pose;
}

function hexinBattlePose(side, pose) {
  if (side !== "a" || !game.hexinSword || pose.startsWith("hexin-")) return pose;
  if (pose === "move") return "hexin-move-unarmed";
  if (pose === "hurt") return "hexin-hurt-unarmed";
  if (pose === "idle") return "hexin-idle-unarmed";
  return "hexin-clash-unarmed";
}

const compactLandscape = matchMedia("(orientation: landscape) and (max-height: 500px)");

function battleFloor() {
  const width = ui.world.clientWidth;
  const height = ui.world.clientHeight;
  return game?.sceneId
    ? battleSceneFloor(width, height, game.sceneId, compactLandscape.matches)
    : officeFloor(width, height, compactLandscape.matches);
}

function renderGround() {
  const width = ui.world.clientWidth;
  const height = ui.world.clientHeight;
  const floor = battleFloor();
  ui.world.style.setProperty("--scene-scale", floor.sceneScale);
  ui.world.style.setProperty("--battle-width", `${width}px`);
  ui.world.style.setProperty("--battle-height", `${height}px`);
  if (game.moveTarget && game.phase === "planning") {
    const { x, y } = floorPoint(floor, plannedRoute(floor).end);
    ui["move-marker"].style.left = `${x}px`;
    ui["move-marker"].style.top = `${y}px`;
  }
  ui["move-marker"].hidden = !game.moveTarget || game.phase === "finished";
  const actors = [...ui.world.querySelectorAll(".fighter")].map(fighter => {
    const { position, facing } = game.units[fighter.dataset.unit];
    const { x, y } = floorPoint(floor, position);
    const avatar = fighter.querySelector(".avatar");
    const controls = fighter.querySelector(".fighter-controls");
    const attention = fighter.querySelector(".attention");
    const halfBody = avatar.offsetWidth / 2;
    const halfMeter = fighter.querySelector(".vitals").offsetWidth / 2;
    const halfDice = controls.offsetWidth / 2;
    const diceCenter = clamp(x, halfDice + attention.offsetWidth + 15, width - halfDice - 8);
    const meterGap = halfBody + halfMeter + 8;
    const meterCenter = x - meterGap * facing;
    const meterOffset = meterCenter < halfMeter + 8 || meterCenter > width - halfMeter - 8
      ? meterGap * facing : -meterGap * facing;
    return {
      fighter, position, facing, x, y, meterOffset, bodyHeight: avatar.offsetHeight, halfBody,
      controls, controlsTop: y - fighter.offsetHeight, controlsHeight: controls.offsetHeight, diceCenter, halfDice,
      attentionWidth: attention.offsetWidth,
    };
  });
  const requestedZoom = sceneCamera?.zoom ?? 1;
  const sword = renderHexinSword(floor);
  ui.world.classList.toggle("camera-closeup", requestedZoom > 1);
  let zoom = 1;
  let cameraX = 0;
  let cameraY = 0;
  if (requestedZoom > 1) {
    const participants = sceneCamera.focusSword && sword
      ? [{ x: sword.x, y: sword.y + sword.size * .8, halfBody: sword.size * .16, bodyHeight: sword.size }]
      : actors.filter(actor => sceneCamera.participants.some(die => die.unit === actor.fighter.dataset.unit));
    const left = Math.min(...participants.map(actor => actor.x - actor.halfBody));
    const right = Math.max(...participants.map(actor => actor.x + actor.halfBody));
    const top = Math.min(...participants.map(actor => actor.y - actor.bodyHeight));
    const bottom = Math.max(...participants.map(actor => actor.y));
    zoom = clamp(requestedZoom, 1, Math.min(width / (right - left + 24), height / (bottom - top + 24)));
    const centering = easeCamera(clamp((requestedZoom - 1) / .25, 0, 1));
    cameraX = (width / 2 - (left + right) / 2 * zoom) * centering;
    cameraY = (height / 2 - (top + bottom) / 2 * zoom) * centering;
    if (ui.world.classList.contains("character-arena")) {
      // The battle backdrop is centered with a 1/.68 overscan in CSS.
      const horizontalBleed = width * (1 / .68 - 1) / 2;
      const verticalBleed = height * (1 / .68 - 1) / 2;
      cameraX = clamp(cameraX, width * (1 - zoom) - horizontalBleed * zoom, horizontalBleed * zoom);
      cameraY = clamp(cameraY, height * (1 - zoom) - verticalBleed * zoom, verticalBleed * zoom);
    }
  }
  for (const { fighter, position, facing, x, y, meterOffset, bodyHeight, diceCenter } of actors) {
    fighter.style.left = `${x}px`;
    fighter.style.top = `${y}px`;
    fighter.style.zIndex = 10 + Math.floor(position.y * 100);
    fighter.style.setProperty("--facing", facing);
    fighter.dataset.facing = facing;
    fighter.style.setProperty("--vitals-x", `${meterOffset}px`);
    fighter.dataset.vitalsSide = meterOffset < 0 ? "left" : "right";
    fighter.style.setProperty("--vitals-height", `${bodyHeight}px`);
    fighter.style.setProperty("--controls-x", `${diceCenter - x}px`);
  }
  const ally = actors.find(({ fighter }) => fighter.dataset.unit === "a");
  const enemy = actors.find(({ fighter }) => fighter.dataset.unit === "e");
  const bodiesOverlap = Math.abs(ally.x - enemy.x) < ally.halfBody + enemy.halfBody + 8 &&
    ally.y - ally.bodyHeight < enemy.y && enemy.y - enemy.bodyHeight < ally.y;
  const diceOverlap = Math.abs(ally.diceCenter - enemy.diceCenter) < ally.halfDice + enemy.halfDice + 4 &&
    ally.controlsTop < enemy.controlsTop + enemy.controlsHeight + 4 &&
    enemy.controlsTop < ally.controlsTop + ally.controlsHeight + 4;
  const diceBelow = game.units.e.hp > 0 && (bodiesOverlap || diceOverlap);
  const feetTop = Math.min(Math.max(ally.y, enemy.y) + 8, height - ally.controlsHeight - 8);
  ally.controls.style.transform = diceBelow ? `translateY(${feetTop - ally.controlsTop}px)` : "";
  enemy.controls.style.transform = "";
  if (nativeProbe?.mode === "expedition") {
    const toolbarBottom = Math.max(ui["menu-toggle"].getBoundingClientRect().bottom, ui.advance.getBoundingClientRect().bottom)
      - ui.arena.getBoundingClientRect().top + 4;
    const placed = [];
    for (const actor of actors.map(actor => ({...actor, center:actor.diceCenter})).sort((a,b) => a.x - b.x)) {
      const controlWidth = actor.controls.offsetWidth;
      const halfWidth = controlWidth / 2;
      const leftExtent = halfWidth + actor.attentionWidth + 8;
      const minTop = Math.max(toolbarBottom, 8);
      const maxTop = Math.max(minTop, height - actor.controlsHeight - 8);
      const preferredTop = clamp(actor.controlsTop, minTop, maxTop);
      const rowStep = actor.controlsHeight + 10;
      const columnStep = controlWidth + actor.attentionWidth + 14;
      const tops = [0,-1,1,-2,2,-3,3,-4,4]
        .map(row => clamp(preferredTop + row * rowStep, minTop, maxTop));
      const centers = [0,-1,1,-2,2]
        .map(column => clamp(actor.center + column * columnStep, leftExtent + 8, width - halfWidth - 8));
      let best = null, bestDistance = Infinity;
      for (const top of tops) {
        for (const center of centers) {
          const bounds = {
            left:center - leftExtent,
            right:center + halfWidth,
            top,
            bottom:top + actor.controlsHeight,
          };
          const overlaps = placed.some(other =>
            bounds.left < other.right + 5 && bounds.right + 5 > other.left &&
            bounds.top < other.bottom + 5 && bounds.bottom + 5 > other.top);
          if (overlaps) continue;
          const distance = Math.abs(center - actor.center) + Math.abs(top - preferredTop) * .35;
          if (distance < bestDistance) {
            bestDistance = distance;
            best = {center,top,...bounds};
          }
        }
      }
      if (!best) {
        const center = clamp(actor.center,leftExtent + 8,width - halfWidth - 8);
        const top = clamp(minTop + placed.length * rowStep,minTop,maxTop);
        best = {
          center,top,
          left:center - leftExtent,
          right:center + halfWidth,
          bottom:top + actor.controlsHeight,
        };
      }
      actor.controls.style.transform = `translate(${best.center - actor.diceCenter}px, ${best.top - actor.controlsTop}px)`;
      const previewAbove = best.top - toolbarBottom - 8;
      const previewBelow = height - best.top - actor.controlsHeight - 8;
      actor.controls.classList.toggle("preview-above", previewAbove > previewBelow);
      actor.controls.style.setProperty("--preview-height", `${Math.max(24, previewAbove, previewBelow)}px`);
      for (const die of actor.controls.querySelectorAll(".die")) {
        const slot = die.closest(".die-slot") ?? die;
        const slotCenter = best.center - controlWidth / 2 + slot.offsetLeft + slot.offsetWidth / 2;
        slot.style.setProperty("--preview-shift", `${clamp(slotCenter, 78, width - 78) - slotCenter}px`);
      }
      placed.push({
        left:best.left,
        right:best.right,
        top:best.top,
        bottom:best.top + actor.controlsHeight,
      });
    }
  } else if (compactLandscape.matches) {
    const toolbarBottom = Math.max(ui["menu-toggle"].getBoundingClientRect().bottom, ui.advance.getBoundingClientRect().bottom)
      - ui.arena.getBoundingClientRect().top + 4;
    for (const actor of actors) {
      const top = actor === ally && diceBelow ? feetTop : Math.max(toolbarBottom, actor.controlsTop);
      actor.controls.style.transform = `translateY(${top - actor.controlsTop}px)`;
      const previewAbove = top - toolbarBottom - 8;
      const previewBelow = height - top - actor.controlsHeight - 8;
      actor.controls.classList.toggle("preview-above", previewAbove > previewBelow);
      actor.controls.style.setProperty("--preview-height", `${Math.max(24, previewAbove, previewBelow)}px`);
      for (const die of actor.controls.querySelectorAll(".die")) {
        const slot = die.closest(".die-slot") ?? die;
        const center = actor.diceCenter - actor.halfDice + slot.offsetLeft + slot.offsetWidth / 2;
        slot.style.setProperty("--preview-shift", `${clamp(center, 78, width - 78) - center}px`);
      }
    }
  }
  if (profile.open) {
    const actor = profile.dataset.side === "e" ? enemy : ally;
    const stage = profileStage.getBoundingClientRect();
    const arena = ui.arena.getBoundingClientRect();
    const stageX = stage.left - arena.left;
    const focusZoom = clamp(Math.min(height * .65 / actor.bodyHeight, stage.width * .98 / (actor.halfBody * 2)), 1.15, 3.5);
    const x = clamp(stageX + stage.width / 2 - actor.x * focusZoom, stageX + stage.width - width * focusZoom, stageX);
    const y = clamp(height * .54 - (actor.y - actor.bodyHeight / 2) * focusZoom, height * (1 - focusZoom), 0);
    ui.world.style.transform = `translate(${x}px, ${y}px) scale(${focusZoom})`;
  } else {
    if (game.phase === "planning" && requestedZoom === 1) {
      const { zoom: manualZoom } = playerCamera;
      playerCamera.x = clamp(playerCamera.x, width * (1 - manualZoom), 0);
      playerCamera.y = clamp(playerCamera.y, height * (1 - manualZoom), 0);
      ui.world.style.transform = manualZoom > 1
        ? `translate(${playerCamera.x}px, ${playerCamera.y}px) scale(${manualZoom})` : "";
    } else {
      ui.world.style.transform = requestedZoom > 1 ? `translate(${cameraX}px, ${cameraY}px) scale(${zoom})` : "";
    }
  }
  const frostBeam = ui.world.querySelector(".frost-salvo-beam:not(.is-ending)");
  if (frostBeam) {
    const caster = frostBeam.dataset.side === "e" ? game.dice.x : game.dice.a;
    if (fighterFor(caster).matches(".frost-salvo-channeling:not(.dead)")) placeFrostSalvoBeam(frostBeam, caster);
  }
}

function clearCombatDice() {
  ui.world.querySelectorAll(".fighter-roll").forEach(roll => roll.remove());
}

function clashBeat(beat, message) {
  ui.arena.dataset.beat = beat;
  ui.clash.textContent = battleText(message);
}

function groundFrames(duration, signal, draw) {
  if (signal.aborted) return Promise.resolve(false);
  if (motion.matches) {
    draw(1);
    return Promise.resolve(true);
  }
  return new Promise(resolve => {
    let frame;
    let started;
    const abort = () => finish(false);
    function finish(completed) {
      window.cancelAnimationFrame(frame);
      signal.removeEventListener("abort", abort);
      resolve(completed);
    }
    function step(now) {
      if (pausedAt === null) {
        const time = battleTime(now);
        started ??= time;
        const progress = Math.min(1, (time - started) / duration);
        draw(progress);
        if (progress === 1) {
          finish(true);
          return;
        }
      }
      frame = window.requestAnimationFrame(step);
    }
    signal.addEventListener("abort", abort, { once: true });
    frame = window.requestAnimationFrame(step);
  });
}

async function moveIntoRange(die, target, bothMove, signal) {
  if (game.enemyRetreated) {
    // Keep the enemy at its new position while the player closes the distance.
    if (die.unit === "e") [die, target] = [target, die];
    bothMove = false;
  }
  const floor = battleFloor();
  const participants = [die, target];
  const [source, defender] = participants.map(item => game.units[item.unit]);
  const occupied = Object.entries(game.units)
    .filter(([id, unit]) => unit.hp && !participants.some(item => item.unit === id))
    .map(([, unit]) => unit.position);
  const destinations = groundApproach(floor, source.position, defender.position, bothMove, 157 * floor.sceneScale, occupied);
  const walks = participants.map((item, index) => {
    const unit = game.units[item.unit];
    const end = destinations[index];
    const obstacles = bothMove ? occupied : [...occupied, defender.position];
    return { item, unit, route: groundRoute(floor, unit.position, end, obstacles) };
  });

  const direction = Math.sign(destinations[1].x - destinations[0].x) || source.facing;
  source.facing = direction;
  defender.facing = -direction;
  ui.world.classList.add("cinematic");
  participants.forEach(item => fighterFor(item).classList.add("engaged"));
  for (const walk of walks) {
    if (walk.route.length > 3 && !motion.matches) setPose(walk.item, "move");
  }

  const startingZoom = sceneCamera?.zoom ?? 1;
  const zoom = motion.matches ? 1 : Math.max(startingZoom, 1.56);
  sceneCamera = { participants, zoom: startingZoom };
  const distance = Math.max(...walks.map(walk => walk.route.length));
  const duration = clamp(105 + distance * .72, 120, 430) * movementDurationScale;
  const completed = await groundFrames(duration, signal, progress => {
    for (const { unit, route } of walks) {
      unit.position = routePoint(route, progress);
    }
    sceneCamera.zoom = startingZoom + (zoom - startingZoom) * easeCamera(progress);
    renderGround();
  });
  if (!completed) return false;
  participants.forEach(item => setPose(item, "idle"));
  const landingFloor = battleFloor();
  const [a, b] = participants.map(item => floorPoint(landingFloor, game.units[item.unit].position));
  ui.impact.style.left = `${(a.x + b.x) / 2}px`;
  ui.impact.style.top = `${(a.y + b.y) / 2 - 39}px`;
  return true;
}

function knockbackRoute(attacker, target, distance) {
  const floor = battleFloor();
  const source = game.units[attacker.unit];
  const defender = game.units[target.unit];
  const occupied = Object.entries(game.units)
    .filter(([id, unit]) => unit.hp && id !== attacker.unit && id !== target.unit)
    .map(([, unit]) => unit.position);
  return groundKnockback(floor, source.position, defender.position, source.facing, distance, occupied);
}

function playKnockback(target, route, duration, signal) {
  const unit = game.units[target.unit];
  return groundFrames(duration, signal, progress => {
    unit.position = routePoint(route, 1 - (1 - progress) ** 2);
    renderGround();
  });
}

function easeCamera(progress) {
  return progress * progress * (3 - 2 * progress);
}

function zoomCombat(participants, zoom, duration, signal, focusSword = false) {
  if (motion.matches) return Promise.resolve(!signal.aborted);
  const start = sceneCamera?.zoom ?? 1;
  sceneCamera = { participants, zoom: start, focusSword };
  return groundFrames(duration, signal, progress => {
    sceneCamera.zoom = start + (zoom - start) * easeCamera(progress);
    renderGround();
  });
}

async function returnToWideView(signal, duration = 240) {
  if (sceneCamera?.zoom > 1 && !(await zoomCombat(sceneCamera.participants, 1, duration, signal, sceneCamera.focusSword))) return false;
  sceneCamera = null;
  return !signal.aborted;
}

async function restoreProbeOverview(signal) {
  if (!(await returnToWideView(signal))) return false;
  Object.assign(playerCamera, {zoom:1,x:0,y:0});
  clearScene();
  renderGround();
  return true;
}

function flashImpact() {
  if (motion.matches) return;
  ui.impact.hidden = false;
  animate(ui.impact, [
    { transform: "translate(-50%, -50%) scale(.3)", opacity: 1 },
    { transform: "translate(-50%, -50%) scale(1.25)", opacity: 0 },
  ], { duration: 300, easing: "ease-out", fill: "forwards" });
}

function showDeepSeaBurst(die) {
  const fighter = fighterFor(die);
  const burst = document.createElement("span");
  burst.className = "deep-sea-burst";
  burst.setAttribute("aria-hidden", "true");
  burst.style.left = `${fighter.offsetLeft}px`;
  burst.style.top = `${fighter.offsetTop - fighter.querySelector(".avatar").offsetHeight * .55}px`;
  const callout = document.createElement("strong");
  callout.className = "deep-sea-callout";
  callout.style.left = burst.style.left;
  callout.style.top = burst.style.top;
  callout.innerHTML = influenceIcon("deepSea");
  callout.append(battleText("深海引爆"));
  ui.world.append(burst, callout);
  for (const element of [burst, callout]) {
    element.addEventListener("animationend", () => element.remove(), { once: true });
  }
}

function showGuardImpact(guard, striker) {
  const defender = fighterFor(guard);
  const opponent = fighterFor(striker);
  const defenderHeight = defender.querySelector(".avatar").offsetHeight;
  const opponentHeight = opponent.querySelector(".avatar").offsetHeight;
  const sparks = document.createElement("span");
  sparks.className = "guard-sparks";
  sparks.setAttribute("aria-hidden", "true");
  sparks.style.left = `${(defender.offsetLeft + opponent.offsetLeft) / 2}px`;
  sparks.style.top = `${(defender.offsetTop + opponent.offsetTop) / 2 - Math.min(defenderHeight, opponentHeight) * .58}px`;
  ui.world.append(sparks);
  const frames = motion.matches ? [{ opacity: 1 }, { opacity: 1 }] : [
    { scale: .52, opacity: 1 },
    { scale: 1, opacity: .96, offset: .25 },
    { scale: 1.28, opacity: 0 },
  ];
  const animation = sparks.animate(frames, { duration: 220, easing: "ease-out" });
  effects.push(animation);
  animation.finished.then(() => sparks.remove(), () => sparks.remove());
}

function shakeOnHit(damage) {
  const offset = Math.min(7, 2 + damage * .45);
  animate(ui.world, [
    { translate: "0 0" },
    { translate: `${offset}px ${-offset / 2}px` },
    { translate: `${-offset * .65}px ${offset / 3}px` },
    { translate: `${offset * .3}px 0` },
    { translate: "0 0" },
  ], { duration: 150, easing: "ease-out" });
}

function renderCombatDice(entries) {
  clearCombatDice();
  return entries.flatMap((entry, index) => {
    if (!entry) return [];
    const side = document.createElement("div");
    side.className = "fighter-roll";
    const name = document.createElement("span");
    name.className = "combat-name";
    name.textContent = battleText(entry.spec.cardName ?? entry.die.card?.name ?? "留守");
    if (entry.spec.reroll) {
      name.append(` · ${battleText("重投")} ${entry.spec.reroll}/${entry.spec.rerolls}`);
    }
    const element = document.createElement("strong");
    element.className = "die combat-die";
    element.dataset.kind = entry.spec.type;
    element.classList.toggle("has-ultimate", Boolean(entry.die.card?.ultimate));
    element.textContent = "·";
    side.append(element, name);
    fighterFor(entry.die).append(side);
    return [{ element, value: element, ...entry.spec, result: entry.points, index, entry }];
  });
}

function shatterCombatDie(element) {
  element.classList.add("shattered");
  if (motion.matches) return;
  const points = element.textContent;
  for (let index = 0; index < 4; index += 1) {
    const shard = document.createElement("span");
    shard.className = "die combat-die die-shard";
    shard.textContent = points;
    shard.setAttribute("aria-hidden", "true");
    element.append(shard);
  }
}

function refreshVitals(die) {
  const unit = game.units[die.unit];
  const fighter = fighterFor(die);
  const broken = staggered(unit);
  for (const [kind, value, max, isBroken] of [
    ["health", unit.hp, unit.maxHp, false],
    ["status", unit.balance, unit.maxBalance, broken],
  ]) {
    const meter = fighter.querySelector(`[data-meter="${kind}"]`);
    const shield = kind === "health" ? unit.shield : 0;
    const text = isBroken ? "无措" : `${value}/${max}${shield ? ` · 护盾 ${shield}` : ""}`;
    meter.setAttribute("aria-valuenow", value);
    meter.setAttribute("aria-valuemax", max);
    meter.setAttribute("aria-valuetext", battleText(text));
    meter.style.setProperty("--fill", `${value / max * 100}%`);
    const meterValue = meter.querySelector(".meter-value");
    meterValue.textContent = value;
    if (kind === "health") {
      meter.style.setProperty("--shield-fill", `${Math.min(shield, value) / max * 100}%`);
      meterValue.textContent = shield || value;
    }
  }
  fighter.classList.toggle("dead", !unit.hp);
  fighter.classList.toggle("broken", broken);
  fighter.querySelector(".stagger-label").hidden = !broken || !unit.hp;
  for (const influence of fighter.querySelectorAll("[data-influence]")) {
    const key = influence.dataset.influence;
    const count = key === "shield" ? unit.shield : unit.influences[key];
    influence.hidden = count === 0;
    if (key === "persistence") continue;
    const amount = key === "attackBonus" ? `+${count}%` : key === "applicationBonus" ? `+${count}` : String(count);
    const label = amount.startsWith("+") ? amount : `×${amount}`;
    if (key === "deepSea") influence.classList.toggle("deep-sea-ready", count === deepSeaCap);
    influence.querySelector("button").setAttribute("aria-label", `${battleText(influenceNames[key])} ${label}`);
    influence.querySelector(".influence-count").textContent = amount;
  }
}

function influenceIcon(key) {
  if (key === "oppression") return `<span class="influence-icon oppression-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="m5 5 7 6 7-6M5 11l7 6 7-6M7 20h10"/>
  </svg></span>`;
  if (key === "seaPressure") return `<span class="influence-icon seaPressure-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <circle cx="12" cy="12" r="9"/><path d="M6.5 11a5.5 5.5 0 0 1 11 0M12 12l3-3M6 16c2-2 4-2 6 0s4 2 6 0"/>
  </svg></span>`;
  if (key === "persistence") return `<span class="influence-icon persistence-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
  </svg></span>`;
  if (key === "deepSea") return `<span class="influence-icon deepSea-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">
    <path d="M8 6a9 9 0 1 0 8 0M6 16c1-1 2-1 3-1m6 0c1 0 2 0 3 1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M10 6V3h4v3m-6 0h8m-6 1v8l2 4 2-4V7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg></span>`;
  const symbol = { star: "✦", knowledge: "✦", tome: "▤", chill: "❄" }[key] ?? "";
  return `<span class="influence-icon ${key}-icon" aria-hidden="true">${symbol}</span>`;
}

function influenceLabel(key) {
  return `<span class="influence-label">${influenceIcon(key)}<span>${battleText(influenceNames[key])}</span></span>`;
}

function influenceText(text) {
  const names = Object.fromEntries(Object.entries(influenceNames).map(([key, name]) => [battleText(name), key]));
  const pattern = Object.keys(names).join("|");
  const matches = new RegExp(settings.language === "en" ? `\\b(${pattern})\\b` : `(${pattern})`, "g");
  const content = document.createDocumentFragment();
  let start = 0;
  for (const match of text.matchAll(matches)) {
    content.append(text.slice(start, match.index));
    const label = document.createElement("span");
    label.innerHTML = influenceLabel(names[match[0]]);
    content.append(...label.childNodes);
    start = match.index + match[0].length;
  }
  content.append(text.slice(start));
  return content;
}

function primaryInfluence(character) {
  if (character === "gemini") return "star";
  if (character === "claude") return "knowledge";
  if (character === "deepseek") return "deepSea";
  return character === "blue-swordfighter" ? "offset" : "chill";
}

function deepSeaDetonation(actor, target, card, damage, spec) {
  return damage > 0 && !spec?.ultimateFirst && actor.character === "deepseek" && (card?.type === "pursuit" || card?.type === "area")
    && target.influences.deepSea === deepSeaCap ? deepSeaCap : 0;
}

function cardHitInfluence(card, unit, spec, detonated = false) {
  if (unit.character === "claude" || unit.character === "gemini" || !card?.dice.some(spec => spec.type === "strike")) return null;
  if (spec?.hexinRecall) return { key: "offset", amount: 10 };
  if (card.ultimate === "chill") return null;
  if (card.ultimate === "deepsea") {
    if (!spec) return null;
    const amount = spec.ultimateFirst ? deepSeaCap : (detonated ? 0 : 2) + (spec.ultimateLast ? 10 : 0);
    return amount ? { key: "deepSea", amount } : null;
  }
  if (detonated) return null;
  const key = primaryInfluence(unit.character);
  if (key === "deepSea") return card.type === "pursuit" ? { key, amount: card.cost > 0 ? 3 : 2 } : null;
  const baseAmount = card.type === "area" ? card.cost : card.cost * 2;
  const chillBonus = unit.mark === "A" && key === "chill" && card.type === "pursuit" && card.cost > 0 ? 1 : 0;
  const amount = baseAmount + unit.influences.applicationBonus + chillBonus;
  return amount ? { key, amount } : null;
}

function addInfluence(die, key, amount) {
  const influences = game.units[die.unit].influences;
  amount = equipmentInfluence(die, key, amount);
  if (nativeProbe?.stage > 1 && die.unit === "e" && amount > 0 && ["star","tome"].includes(key) && !game.probeEffects.bossCharge) {
    game.probeEffects.bossCharge = true;
    amount++;
  }
  if (key === "star") amount = Math.min(amount, geminiStarCap - influences.star);
  if (key === "deepSea") amount = Math.min(amount, deepSeaCap - influences.deepSea);
  if (key === "seaPressure") amount = Math.min(amount, seaPressureCap - influences.seaPressure);
  if (key === "tome") amount = Math.min(amount, claudeTomeCap - influences.tome);
  if (key === "oppression") amount = Math.min(amount, oppressionCap - influences.oppression);
  if (!amount) return;
  if (key === "chill" && influences.chill < frostSalvoThreshold && influences.chill + amount >= frostSalvoThreshold) {
    if (die.unit === "e" && game.units.a.character === "lavender-dragon"
        && !game.hand.some(card => card.id === gptUltimate.id)) game.frostSalvoPending = true;
    if (die.unit === "a" && game.units.e.character === "lavender-dragon") game.enemyFrostSalvoPending = true;
  }
  if (key === "shield") game.units[die.unit].shield += amount;
  else influences[key] += amount;
  if (probeParty && die.unit === "e" && key === "chill" && influences.chill >= 15 && probeRelic("ice-specimen")) {
    const unit = game.units.e;
    unit.probeIceThreshold = true;
    if (!game.probeIceUsed) {
      unit.probeFrozen = true;
      game.probeIceUsed = true;
    }
  }
  if (die.unit === "e") window.aigProgression?.track(game, key, amount);
  const mainInfluence = primaryInfluence(game.units.a.character);
  if (key === mainInfluence && (die.unit === "e" || ["star","knowledge"].includes(key)) && fireEquipment("echo-token")) healFromEquipment(0, 10);
  const fighter = fighterFor(die);
  const popup = document.createElement("span");
  popup.className = "influence-popup";
  popup.innerHTML = `${influenceIcon(key)}<span>${battleText(influenceNames[key])} +${amount}</span>`;
  fighter.querySelector(".influence-popup")?.remove();
  fighter.append(popup);
  pause(1800, game.controller.signal).then(() => popup.remove());
  refreshVitals(die);
}

function gainSeaPressure(die) {
  const { influences } = game.units[die.unit];
  if (influences.seaPressure === seaPressureCap) return;
  addInfluence(die, "seaPressure", 1);
  if (die.unit === "a" && influences.seaPressure === seaPressureCap) {
    game.hand.push(penalizeCard(deepseekUltimate, influences.dicePenalty));
    record(`获得卡牌 · ${deepseekUltimate.name}`);
  }
}

function triggerChill(unit) {
  const amount = unit.influences.chill;
  unit.influences.chill = Math.max(0, amount - 2);
  return amount;
}

function absorbWithShield(unit, damage) {
  const absorbed = Math.min(unit.shield, damage);
  unit.shield -= absorbed;
  return damage - absorbed;
}

function showDelta(die, ...entries) {
  const fighter = fighterFor(die);
  fighter.querySelector(".damage-number")?.remove();
  const number = document.createElement("div");
  number.className = "damage-number";
  for (const [message, kind, increase] of entries) {
    if (!message) continue;
    const line = document.createElement("strong");
    line.dataset.damageKind = kind;
    line.append(influenceText(battleText(message)));
    if (increase > 0) {
      const percent = document.createElement("small");
      percent.className = "damage-increase";
      percent.textContent = `+${new Intl.NumberFormat(settings.language, { maximumFractionDigits: 3 }).format(increase)}%`;
      line.append(percent);
    }
    number.append(line);
  }
  number.setAttribute("aria-hidden", "true");
  fighter.append(number);
  if (!motion.matches) number.animate([
    { transform: "translate(-50%, 0)", opacity: 1 },
    { transform: "translate(-50%, -22px)", opacity: 1, offset: .75 },
    { transform: "translate(-50%, -34px)", opacity: 0 },
  ], { duration: 1600, fill: "forwards" });
  pause(1600, game.controller.signal).then(() => number.remove());
}

function retargetAfterUnitDeparture(unit) {
  if (typeof probeParty === "undefined" || !probeParty) return;
  const active = probeParty.active;
  const ally = active.a?.unit === unit ? probeAlive(probeParty.allies)[0] : active.a;
  const enemy = active.e?.unit === unit ? probeAlive(probeParty.enemies)[0] : active.e;
  if (ally && enemy) probePair(ally, enemy, false);
}

function scheduleFighterDeparture(unit) {
  if (!unit || unit.hp > 0 || unit.departed || unit.departurePending) return;
  unit.departurePending = true;
  unit.deathAt ??= battleTime();
  const age = Math.max(0, battleTime() - unit.deathAt);
  const fade = Math.min(300, Math.max(0, 3000 - age));
  const hold = Math.max(0, 3000 - age - fade);
  void pause(hold, game.controller.signal).then(held => {
    if (!held || unit.hp > 0 || unit.departed) {
      unit.departurePending = false;
      return;
    }
    unit.departing = true;
    render();
    return pause(fade, game.controller.signal).then(faded => {
      unit.departurePending = false;
      unit.departing = false;
      if (!faded || unit.hp > 0 || unit.departed) return;
      unit.departed = true;
      retargetAfterUnitDeparture(unit);
      render();
    });
  });
}

function applyResult(result, target) {
  const { winner } = result;
  if (!winner) return { message: "平点，双方无伤", damage: 0 };
  const unit = game.units[target.unit];
  const actor = game.units[winner.die.unit];
  const card = winner.die.card;
  const broken = staggered(unit);
  const boostedGun = target.unit === "e" && card?.weapon === "gun";
  const baseDamage = result.damage ?? 0;
  const playerHit = winner.die.unit === "a" && baseDamage > 0;
  const gunHit = playerHit && card?.weapon === "gun";
  const areaHit = playerHit && card?.type === "area" && !gunHit;
  const pursuitHit = playerHit && card?.type === "pursuit";
  const effects = game.probeEffects;
  let orbitDamage = 0, coreTriggered = false;
  if (nativeProbe && playerHit) {
    const previousChill = unit.influences.chill;
    if (game.probeRelics.has("frost-ring") && effects.ring++ < 2) addInfluence(target,"chill",1);
    if (game.probeRelics.has("frost-prism") && previousChill && !effects.prism) {
      effects.prism = true;
      addInfluence(target,"chill",4);
    }
    if (game.probeRelics.has("frozen-core") && previousChill >= 8 && !effects.core) {
      coreTriggered = effects.core = true;
      addInfluence(target,"chill",3);
    }
    if (game.probeRelics.has("triple-orbit") && effects.types.size < 3) {
      effects.types.add(gunHit ? "gun" : areaHit ? "area" : "melee");
      if (effects.types.size === 3) { orbitDamage = 12; game.probeOrbitNext = true; }
    }
  }
  if (nativeProbe && winner.die.unit === "a" && result.contested && winner.spec.type === "guard") {
    if (probeRelic("linked-charms") && effects.linked === null) effects.linked = 2;
    if (probeParty) probeRelicGuard(target);
  }
  if (nativeProbe && winner.die.unit === "e" && baseDamage > 0) {
    if (actor.character === "lavender-dragon" && !winner.die.probeFrost) {
      winner.die.probeFrost = true;
      addInfluence(target,"chill",nativeProbe.stage);
    }
    if (actor.character === "deepseek" && nativeProbe.stage > 1 && card?.weapon && card.dice.length > 1 && !effects.bossCharge) {
      effects.bossCharge = true;
      addInfluence(winner.die,"seaPressure",1);
    }
  }
  if (pursuitHit && ++game.equipmentPursuitStreak === 2 && fireEquipment("tidal-gauntlet")) game.equipmentFocus++;
  const extraHp = orbitDamage + (pursuitHit && fireEquipment("edge-insert") ? 6 : 0) + (gunHit && fireEquipment("bore-core") ? 5 : 0);
  if (actor.influences.persistence && baseDamage > 0) {
    game.persistenceHits += 1;
  }
  const stacks = deepSeaDetonation(actor, unit, card, baseDamage, winner.spec);
  const probeDamage = nativeProbe && winner.die.unit === "e"
    ? nativeProbe.stats.damage
      * (nativeProbe.boost === "assault" ? 1 + (nativeProbe.boostEffects?.damage ?? 0) : 1)
      * (nativeProbe.boost === "enrage" && game.round >= 3 ? 1 + (nativeProbe.boostEffects?.damage ?? 0) : 1)
    : 1;
  const damageScale = diceDamageScale(actor, unit, boostedGun, stacks > 0)
    * (winner.spec?.hexinRecall ? 7 : 1) * applyGeminiHit(actor, winner.die, baseDamage) * probeDamage;
  const tomeHit = card?.ultimate === "tome" && baseDamage > 0;
  const normalDamage = tomeHit ? claudeUltimateDamage(baseDamage * damageScale / 20000, actor)
    : Math.floor(baseDamage * damageScale / 20000);
  if (tomeHit) actor.influences.tome = playerHit && fireEquipment("crossed-folio", true) ? 1 : 0;
  if (actor.character === "claude" && baseDamage > 0) {
    addInfluence(winner.die, "knowledge", 2 + (playerHit && fireEquipment("marginal-quill") ? 4 : 0));
  }
  const damage = (stacks ? influenceDamage(unit, normalDamage * stacks) : normalDamage) + extraHp;
  let extraPoise = 0;
  if (playerHit && !broken) {
    if (result.contested && fireEquipment("impact-collar")) extraPoise += 8;
    if (areaHit && fireEquipment("sweep-counterweight")) extraPoise += 8;
    if (game.equipmentCounterReady) { extraPoise += 10; game.equipmentCounterReady = false; }
    if (game.equipmentTwinLensReady) extraPoise += 8;
  }
  game.equipmentTwinLensReady = false;
  const probePressure = nativeProbe && winner.die.unit === "e" ? nativeProbe.stats.pressure *
    (winner.spec?.hexinRecall ? [1,1.15,1.25][nativeProbe.stage-1] : 1) *
    (1 + (nativeProbe.boostEffects?.pressure ?? 0)) : 1;
  const dicePressure = broken ? 0 : Math.min(Math.floor(((tomeHit ? normalDamage : result.pressure ?? 0) + extraPoise + orbitDamage)*probePressure), unit.balance);
  const offset = damage && !broken && !stacks ? Math.min(influenceDamage(unit, unit.influences.offset), unit.balance - dicePressure) : 0;
  const deepSeaPressure = Math.min(influenceDamage(unit, stacks * 2), unit.balance - dicePressure);
  const rawPressure = dicePressure + offset + deepSeaPressure;
  const pressure = target.unit === "a" && rawPressure > 0 && fireEquipment("steady-joint") ? Math.max(0, rawPressure - 8) : rawPressure;
  if (!damage && !pressure) return { message: "双方重整姿态", damage: 0 };
  const shieldBeforeHit = unit.shield;
  const shieldBeforeBacklash = actor.shield;
  const hpDamage = stacks || tomeHit
    ? Math.min(unit.hp, absorbWithShield(unit, damage))
    : Math.floor(absorbWithShield(unit, baseDamage) * damageScale / 20000) + absorbWithShield(unit, extraHp);
  if (stacks) {
    unit.influences.deepSea = 0;
    showDeepSeaBurst(target);
    gainSeaPressure(winner.die);
    if (winner.die.unit === "a" && fireEquipment("pressure-valve")) healFromEquipment(10);
  }
  const incomingChillHits = [];
  let remainingHp = Math.max(0, unit.hp - hpDamage);
  const chillTriggers = !damage ? 0 : card?.ultimate === "chill" ? 3 : 1;
  for (let i = 0; i < chillTriggers; i += 1) {
    const before = unit.influences.chill;
    const amount = chillTriggers === 3 ? before : triggerChill(unit);
    const consumed = before-unit.influences.chill;
    if (probeParty && target.unit === "e" && consumed && probeRelic("insulated-coffer") && probeRelicCount("chillRefund") === 1)
      unit.influences.chill += Math.min(consumed,Math.max(3,Math.floor(consumed/2)));
    if (areaHit && unit.influences.chill < before && fireEquipment("rime-coil")) unit.influences.chill++;
    const loss = Math.min(absorbWithShield(unit, influenceDamage(unit, amount)), remainingHp);
    incomingChillHits.push(loss);
    remainingHp -= loss;
  }
  if (coreTriggered) incomingChillHits.push(Math.min(absorbWithShield(unit,influenceDamage(unit,unit.influences.chill)),remainingHp));
  const incomingChill = incomingChillHits.reduce((total, hit) => total + hit, 0);
  const outgoingChill = damage ? Math.min(absorbWithShield(actor, influenceDamage(actor, triggerChill(actor))), actor.hp) : 0;
  const shieldLost = shieldBeforeHit - unit.shield;
  const backlashShieldLost = shieldBeforeBacklash - actor.shield;
  const heavy = !motion.matches && game.heavyHitsShown < 2 && damage + incomingChill > 20;
  if (heavy) game.heavyHitsShown += 1;
  if (winner.die.unit === "a" && target.unit === "e") {
    const track = window.aigProgression?.track;
    const hpLoss = Math.min(unit.hp, hpDamage + incomingChill);
    if (hpLoss >= 10) track?.(game, "heavy");
    if (hpLoss) {
      track?.(game, "damage", hpLoss);
      if (card?.weapon === "gun") track?.(game, "gun");
      else if (card?.type === "area") track?.(game, "area");
    }
    if (pressure) track?.(game, "poise", pressure);
  }
  const enemyHpBefore = game.units.e.hp;
  const playerHpBefore = game.units.a.hp;
  unit.hp = Math.max(0, unit.hp - hpDamage - incomingChill);
  actor.hp = Math.max(0, actor.hp - outgoingChill);
  scheduleFighterDeparture(unit);
  if (actor !== unit) scheduleFighterDeparture(actor);
  game.damageDealt += enemyHpBefore - game.units.e.hp;
  recordHealthChange();
  const playerDamaged = game.units.a;
  if (playerDamaged.hp > 0 && playerHpBefore >= playerDamaged.maxHp / 2 && playerDamaged.hp < playerDamaged.maxHp / 2
      && fireEquipment("first-aid-seal")) healFromEquipment(12);
  unit.balance -= pressure;
  const justBroke = unit.hp && pressure > 0 && unit.balance === 0;
  if (probeParty && playerHit)
    probeRelicHit(winner.die,target,Math.min(enemyHpBefore,hpDamage),justBroke);
  if (probeParty && target.unit === "e" && !unit.hp && unit.probeIceThreshold) game.probeIceKill = true;
  if (probeParty && winner.die.unit === "e" && !actor.hp && actor.probeIceThreshold) game.probeIceKill = true;
  if (justBroke) {
    unit.staggerThrough = game.round + 1;
    unit.reserve = [];
    if (actor.character === "blue-swordfighter") addInfluence(winner.die, "oppression", 1);
    if (target.unit === "a" && fireEquipment("drake-scale")) addInfluence(target, "shield", 18);
    if (playerHit && fireEquipment("foiling-rivet")) healFromEquipment(0, 12);
  }
  const player = game.units.a;
  const recovery = player.character === "lavender-dragon" && player.hp
    ? incomingChillHits.reduce((total, hit) => total + Math.floor(hit / 10), Math.floor(outgoingChill / 10)) : 0;
  const hpRecovered = Math.min(recovery, player.maxHp - player.hp);
  const poiseRecovered = Math.min(recovery, player.maxBalance - player.balance);
  player.hp += hpRecovered;
  if (hpRecovered) recordHealthChange();
  player.balance += poiseRecovered;
  const recoveryDeltas = [
    [hpRecovered ? `体力 +${hpRecovered}` : "", "heal"],
    [poiseRecovered ? `状态 +${poiseRecovered}` : "", "poise"],
  ].filter(([message]) => message);
  refreshVitals(target);
  if (damage) refreshVitals(winner.die);
  if (!actor.hp) setPose(winner.die, "hurt");
  const backlashDeltas = [
    [outgoingChill ? `寒意 −${outgoingChill} 体力` : "", "chill"],
    [backlashShieldLost ? `护盾 −${backlashShieldLost}` : "", "shield"],
  ].filter(([message]) => message);
  if (backlashDeltas.length || (actor === player && recoveryDeltas.length)) {
    showDelta(winner.die, ...backlashDeltas,
      ...(actor === player ? recoveryDeltas : []));
  }
  const effect = cardHitInfluence(card, actor, winner.spec, Boolean(stacks));
  if (damage && unit.hp && effect) {
    let amount = effect.amount;
    if (gunHit && effect.key === "chill" && fireEquipment("frost-prism")) amount += 2;
    if (pursuitHit && effect.key === "deepSea" && unit.influences.deepSea < deepSeaCap && fireEquipment("abyss-bead")) amount += 2;
    addInfluence(target, effect.key, amount);
  }
  const deltas = [
    [hpDamage && !stacks ? `−${hpDamage} 体力` : "", "hp", tomeHit ? (normalDamage / baseDamage - 1) * 100 : (damageScale - 20000) / 200],
    [hpDamage && stacks ? `深海 −${hpDamage} 体力` : "", "deepSea"],
    [deepSeaPressure ? `深海 −${deepSeaPressure} 状态` : "", "deepSea"],
    [shieldLost ? `护盾 −${shieldLost}` : "", "shield"],
    [dicePressure ? `状态 −${dicePressure}` : "", "poise"],
    ...incomingChillHits.filter(Boolean).map(hit => [`寒意 −${hit} 体力`, "chill"]),
    [offset ? `偏移 −${offset} 状态` : "", "offset"],
  ];
  showDelta(target, ...deltas, ...(unit === player ? recoveryDeltas : []));
  if (damage) shakeOnHit(damage);
  if (damage || justBroke) {
    if (damage) {
      const facing = Math.sign(actor.position.x - unit.position.x);
      if (facing && facing !== unit.facing) {
        unit.facing = facing;
        renderGround();
      }
    }
    if (card?.ultimate !== "chill") playActionSound("hit-impact");
    setPose(target, "hurt");
    if (unit.hp) {
      animate(fighterFor(target).querySelector(".avatar"), [
        { filter: "brightness(1.65)" },
        { filter: "brightness(1)" },
      ], { duration: heavy ? 530 : 230 });
    }
  }
  const status = !unit.hp ? " · 倒下" : justBroke ? " · 无措" : "";
  const losses = deltas.map(([message]) => message).filter(Boolean).join(" · ");
  const backlash = backlashDeltas.length
    ? ` · ${actor.name} ${backlashDeltas.map(([message]) => message).join(" · ")}` : "";
  const recovered = recoveryDeltas.length
    ? ` · ${player.name} ${recoveryDeltas.map(([message]) => message).join(" · ")}` : "";
  return { message: `${unit.name} ${losses}${status}${backlash}${recovered}`, damage, heavy };
}

function showUltimatePierce(target, direction) {
  const fighter = fighterFor(target);
  const pierce = document.createElement("span");
  pierce.className = "ultimate-pierce";
  pierce.setAttribute("aria-hidden", "true");
  pierce.style.left = `${fighter.offsetLeft}px`;
  pierce.style.top = `${fighter.offsetTop - fighter.querySelector(".avatar").offsetHeight * .55}px`;
  pierce.style.setProperty("--pierce-direction", direction);
  for (let i = 0; i < 12; i += 1) {
    const spark = document.createElement("i");
    spark.style.setProperty("--spark-angle", `${i * 30 + 12}deg`);
    spark.style.setProperty("--spark-distance", `${34 + (i % 4) * 15}px`);
    pierce.append(spark);
  }
  ui.world.append(pierce);
  pierce.addEventListener("animationend", event => {
    if (event.target === pierce && !event.pseudoElement) pierce.remove();
  });
}

async function playUltimateThrust(attacker, target, index, onImpact, signal) {
  const actor = game.units[attacker.unit];
  const contact = game.units[target.unit].position;
  const start = actor.position;
  const direction = Math.sign(contact.x - start.x) || actor.facing;
  const gap = clamp(110 / battleFloor().width, .10, .23);
  const end = { x: clamp(contact.x + direction * gap, -.035, 1.035), y: contact.y };
  const first = index === 1;
  actor.facing = direction;
  setPose(attacker, "ultimate-thrust");
  if (first && !(await zoomCombat([attacker, target], 2.15, 130, signal))) return false;
  let impacted = false;
  const duration = [480, 230, 180, 135, 100, 75][index - 1] ?? (75 - (index - 6) * 5);
  if (!(await groundFrames(duration, signal, progress => {
    const from = progress < .55 ? start : contact;
    const to = progress < .55 ? contact : end;
    const fraction = progress < .55 ? progress / .55 : (progress - .55) / .45;
    actor.position = routePoint({ start: from, end: to }, fraction);
    renderGround();
    if (!impacted && progress >= .55) {
      impacted = true;
      showUltimatePierce(target, direction);
      onImpact();
    }
  }))) return false;
  return !first || await returnToWideView(signal, 130);
}

async function playClaudeCross(attacker, target, onImpact, signal) {
  const actor = game.units[attacker.unit];
  const contact = game.units[target.unit].position;
  const start = actor.position;
  const direction = Math.sign(contact.x - start.x) || actor.facing;
  const end = { x: clamp(contact.x + direction * .16, -.035, 1.035), y: contact.y };
  actor.facing = direction;
  setPose(attacker, "claude-cross");
  let slash;
  try {
    if (!(await groundFrames(300, signal, progress => {
      const before = progress < .5;
      actor.position = routePoint(before ? { start, end: contact } : { start: contact, end }, before ? progress * 2 : progress * 2 - 1);
      renderGround();
      if (!before && !slash) {
        const fighter = fighterFor(target);
        slash = document.createElement("span");
        slash.className = "claude-cross-slash";
        slash.setAttribute("aria-hidden", "true");
        slash.style.left = `${fighter.offsetLeft}px`;
        slash.style.top = `${fighter.offsetTop - fighter.querySelector(".avatar").offsetHeight * .55}px`;
        ui.world.append(slash);
        playActionSound("deepseek-slash");
        onImpact();
      }
    }))) return false;
    return await pause(200, signal);
  } finally {
    slash?.remove();
  }
}

function hexinSwordPoint(floor, state, avatarHeight) {
  const { x, y } = floorPoint(floor, state);
  return { x, y: y - state.lift * avatarHeight };
}

function renderHexinSword(floor) {
  const state = game.hexinSword;
  let element = ui.world.querySelector(".hexin-world-sword");
  if (!state) {
    element?.remove();
    return null;
  }
  if (!element) {
    element = new Image();
    element.className = "hexin-world-sword";
    element.alt = "";
    element.src = imageUrl("sprites/blue-swordfighter/ultimate-sword.png");
    ui.world.append(element);
  }
  const height = fighterFor(game.dice.a).querySelector(".avatar").offsetHeight;
  const size = height * 1.12;
  const { x, y } = hexinSwordPoint(floor, state, height);
  Object.assign(element.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, rotate: `${state.angle}deg` });
  element.dataset.flying = String(state.flying);
  return { x, y, size };
}

async function animateHexinSword(end, duration, signal, arc = 0) {
  const start = game.hexinSword;
  return groundFrames(duration, signal, progress => {
    game.hexinSword = {
      ...routePoint({ start, end }, progress),
      lift: start.lift + (end.lift - start.lift) * progress + Math.sin(progress * Math.PI) * arc,
      angle: start.angle + (end.angle - start.angle) * progress,
      flying: progress < 1 || end.flying,
    };
    renderGround();
  });
}

function hexinSwordLanding(actor) {
  const { x, y } = actor.position;
  return { x: clamp(x - actor.facing * .23, .04, .96), y: clamp(y + .12, .05, .94), lift: .90, angle: 450, flying: false };
}

async function disarmHexin(die, signal) {
  const actor = game.units.a;
  const { x, y } = actor.position;
  game.hexinSword = { x, y, lift: .46, angle: actor.facing === 1 ? 170 : 10, flying: true };
  game.hexinRecallPending = true;
  setPose(die, "hurt");
  const landing = hexinSwordLanding(actor);
  if (!(await animateHexinSword(landing, 220, signal, .32))) return false;
  const { x: impactX, y: impactY } = floorPoint(battleFloor(), landing);
  const dust = document.createElement("span");
  dust.className = "hexin-sword-dust";
  dust.setAttribute("aria-hidden", "true");
  Object.assign(dust.style, { left: `${impactX}px`, top: `${impactY}px` });
  ui.world.append(dust);
  dust.addEventListener("animationend", () => dust.remove(), { once: true });
  playActionSound("hit-impact");
  shakeOnHit(7);
  return true;
}

async function flankWithHexin(die, target, signal) {
  const actor = game.units.a;
  const defender = game.units[target.unit];
  const direction = Math.sign(defender.position.x - actor.position.x) || actor.facing;
  const end = { x: clamp(defender.position.x + direction * .145, -.035, 1.035), y: defender.position.y };
  if (!(await walkRoute(groundRoute(battleFloor(), actor.position, end, [defender.position]), signal, die))) return false;
  actor.facing = direction;
  renderGround();
  return true;
}

async function recallHexinSword(die, target, signal, onImpact) {
  const actor = game.units.a;
  const defender = game.units[target.unit];
  setPose(die, "hexin-summon");
  if (!(await zoomCombat([die], 2.25, 160, signal)) || !(await pause(160, signal))) return false;
  if (!(await zoomCombat([die], 2.3, 150, signal, true))) return false;
  const planted = game.hexinSword;
  if (!(await animateHexinSword({ ...planted, lift: 1.16, angle: 450, flying: true }, 110, signal))) return false;
  const avatar = fighterFor(die).querySelector(".avatar");
  const avatarHeight = avatar.offsetHeight;
  const floor = battleFloor();
  const handOffset = avatarHeight * .27 / floor.width;
  const hand = { x: actor.position.x - actor.facing * handOffset, y: actor.position.y, lift: .77 };
  const contact = { ...defender.position, lift: .59 };
  const aimFrom = onImpact ? contact : game.hexinSword;
  const startPoint = hexinSwordPoint(floor, aimFrom, avatarHeight);
  const handPoint = hexinSwordPoint(floor, hand, avatarHeight);
  const dx = handPoint.x - startPoint.x;
  const dy = handPoint.y - startPoint.y;
  // The sprite points from grip to blade tip. Rotate it opposite travel so the pommel leads.
  const angle = Math.atan2(-dy, -dx) * 180 / Math.PI;
  const bladeAngle = angle + 360 * Math.round((game.hexinSword.angle - angle) / 360);
  if (onImpact) {
    // Line up during the lift, then keep the strike and catch on one straight flight line.
    const leadIn = clamp(floorDistance(floor, planted, contact), 82, 170) / Math.max(Math.hypot(dx, dy), 1);
    const launch = {
      x: contact.x + (contact.x - hand.x) * leadIn,
      y: contact.y + (contact.y - hand.y) * leadIn,
      lift: contact.lift + (contact.lift - hand.lift) * leadIn,
      angle: bladeAngle, flying: true,
    };
    if (!(await animateHexinSword(launch, 95, signal))) return false;
    if (!(await returnToWideView(signal, 130))) return false;
    const flightPoint = (start, end, progress) => ({
      ...routePoint({ start, end }, progress),
      lift: start.lift + (end.lift - start.lift) * progress,
      angle: bladeAngle,
      flying: true,
    });
    if (!(await animateHexinSword(flightPoint(launch, contact, .78), 95, signal))) return false;
    const [hit, focused] = await Promise.all([
      animateHexinSword(flightPoint(launch, contact, 1), 230, signal),
      zoomCombat([target], 2.2, 120, signal),
    ]);
    if (!hit || !focused) return false;
    playActionSound("hexin-recall-impact");
    onImpact();
    if (!(await animateHexinSword(flightPoint(contact, hand, .22), 165, signal))) return false;
  } else {
    if (!(await returnToWideView(signal, 130))) return false;
    game.hexinSword.angle = bladeAngle;
  }
  const [arrived, zoomed] = await Promise.all([
    animateHexinSword({ ...hand, angle: bladeAngle, flying: true }, onImpact ? 85 : 140, signal),
    zoomCombat([die], 2.25, 120, signal),
  ]);
  if (!arrived || !zoomed) return false;
  game.hexinSword = null;
  renderGround();
  setPose(die, "hexin-catch");
  animate(avatar, [{ translate: `${Math.sign(dx) * 7}px 1px` }, { translate: "0 0" }],
    { duration: 150, easing: "ease-out" });
  playActionSound("hit-impact");
  if (!(await pause(150, signal))) return false;
  setPose(die, "hexin-recovered");
  return await pause(1000, signal) && await returnToWideView(signal, 130);
}

function destroyUnusedDice(side, activeQueue) {
  const dice = side === "a" ? game.allies : game.enemies;
  for (const die of dice) {
    if (game.remainingDice[die.id]) game.remainingDice[die.id].length = 0;
  }
  game.units[side].reserve.length = 0;
  activeQueue.length = 0;
}

function placeFrostSalvoBeam(beam, die) {
  const fighter = fighterFor(die);
  const frame = fighter.querySelector('[data-frame="frost-salvo"]').getBoundingClientRect();
  const direction = game.units[die.unit].facing;
  const centerX = frame.left + frame.width * (direction < 0 ? .212 : .788);
  const centerY = frame.top + frame.height * .362;
  const origin = worldPoint(centerX, centerY);
  Object.assign(beam.style, { left: `${origin.x}px`, top: `${origin.y}px`, rotate: direction < 0 ? "180deg" : "0deg" });
}

function startFrostSalvoBeam(die) {
  const fighter = fighterFor(die);
  fighter.classList.add("frost-salvo-channeling");
  fighter.dataset.pose = "frost-salvo";
  const beam = document.createElement("span");
  beam.className = "frost-salvo-beam";
  beam.dataset.side = die.unit;
  beam.setAttribute("aria-hidden", "true");
  placeFrostSalvoBeam(beam, die);
  ui.world.append(beam);
  playActionSound("frost-salvo");
  beam.addEventListener("animationend", event => {
    if (event.target === beam && !event.pseudoElement && event.animationName === "frost-salvo-end") beam.remove();
  });
  return beam;
}

async function playExchange(action, target, signal) {
  const left = game.remainingDice[action.die.id].splice(0);
  const reserve = !action.opponent;
  const right = reserve ? game.units[target.unit].reserve.splice(0) : game.remainingDice[action.opponent.id].splice(0);
  const foe = action.opponent ?? target;
  const allyAttacks = action.die.unit === "a";
  const ally = allyAttacks ? action.die : foe;
  const enemy = allyAttacks ? foe : action.die;
  const frostCaster = [action.die, action.opponent].find(die => die?.card?.ultimate === "chill");
  const frostSalvo = Boolean(frostCaster);
  let frostBeam;
  let count = 0;
  let displaced = false;
  clashBeat("charge", "移动接敌");
  if (action.die.card?.hexinStage === "recall" && !game.hexinSword && game.difficulty === "training") {
    game.hexinSword = hexinSwordLanding(game.units.a);
    renderGround();
  }
  if (!(await moveIntoRange(action.die, target, Boolean(action.opponent), signal))) return false;
  for (const die of [action.die, action.opponent]) {
    if (!die) continue;
    if (die.card?.ultimate) {
      const unit = game.units[die.unit];
      if (die.card.hexinStage === "feint") unit.influences.oppression = 0;
      if (die.card.hexinStage === "recall" && die.unit === "e") unit.recallPending = false;
      if (die.card.ultimate === "deepsea") unit.influences.seaPressure = 0;
      if (die.card.ultimate === "tome" && die.unit === "e") unit.tomeUltimateReady = false;
      if (die.card.ultimate === "chill" && die.unit === "e") game.enemyFrostSalvoPending = false;
      if (die.unit === "a") game.hand = game.hand.filter(card => card !== die.card);
      refreshVitals(die);
    }
    applyCardInfluence(die);
  }
  if (frostSalvo) {
    if (!(await returnToWideView(signal, 150))) return false;
    frostBeam = startFrostSalvoBeam(frostCaster);
  } else {
    flashImpact();
  }

  while ((left.length || (!reserve && right.length)) &&
      game.units[action.die.unit].hp && game.units[target.unit].hp) {
    if (!canAct(action.die)) left.length = 0;
    if (!canAct(foe)) right.length = 0;
    if ((!left.length && !right.length) || (reserve && !left.length)) break;

    count += 1;
    const l = left[0];
    const r = right[0];
    const allyDie = allyAttacks ? l : r;
    setPose(ally, allyDie?.type === "guard" ? "guard" : l && r ? "clash" : "idle");
    const enemyDie = allyAttacks ? r : l;
    setPose(enemy, enemyDie?.type === "guard" ? "guard" : l && r ? "clash" : "idle");
    const soloDefense = !l && r?.type !== "strike" ? { die: foe, spec: r, queue: right }
      : !r && l?.type !== "strike" ? { die: action.die, spec: l, queue: left } : null;
    if (soloDefense) {
      const { die, spec, queue } = soloDefense;
      const specToKeep = queue.shift();
      game.units[die.unit].reserve.push({ ...specToKeep, cardName: specToKeep.cardName ?? die.card?.name });
      const message = `${game.units[die.unit].name}保留一颗${dieTypes[spec.type].label}骰`;
      clearCombatDice();
      clashBeat("reserve", message);
      record(message);
      if (!(await pause(145, signal))) return false;
      continue;
    }

    const entries = [
      l ? { die: action.die, spec: l, points: nativeProbeHitPoints(action.die,l,Boolean(r)) + (r ? claudeClashPower(game.units[action.die.unit]) : 0) } : null,
      r ? { die: foe, spec: r, points: nativeProbeHitPoints(foe,r,Boolean(l)) + (l ? claudeClashPower(game.units[foe.unit]) : 0) } : null,
    ];
    const result = judgeDice(...entries);
    const ultimateHit = Boolean(result.damage && result.winner?.die.card?.ultimate === "deepsea");
    const claudeUltimateHit = Boolean(result.damage && result.winner?.die.card?.ultimate === "tome");
    const frostSalvoHit = Boolean(result.damage && result.winner?.die.card?.ultimate === "chill");
    const hexinFlank = Boolean(l && r && result.winner?.spec.hexinFlank);
    const losingFeint = l?.hexinFeint && result.winner === entries[1] ? action.die
      : r?.hexinFeint && result.winner === entries[0] ? foe : null;
    const hexinSwordHit = Boolean(l?.hexinRecall && result.winner === entries[0] && result.damage && game.hexinSword);
    const breaksRemaining = hexinFlank || Boolean(ultimateHit && result.winner.spec.ultimateFirst && l && r);
    const ultimateRoll = Boolean(l && action.die.card?.ultimate === "deepsea");
    const dice = renderCombatDice(entries);
    clashBeat("roll", "掷骰中");
    if (!(await throwDice(dice, ultimateRoll ? (count === 1 ? 120 : 75) : 240, signal))) return false;

    for (const { entry, element } of dice) element.classList.toggle("winner", result.winner === entry);
    const verdict = result.winner
      ? `${game.units[result.winner.die.unit].name} · ${dieTypes[result.winner.spec.type].label}胜出`
      : "骰点持平";
    clashBeat("compare", verdict);
    if (l && r) playActionSound("dice-clash");
    if (dice.length === 2 && result.winner && !breaksRemaining) {
      shatterCombatDie(dice.find(({ entry }) => entry !== result.winner).element);
    }
    if (!(await pause(ultimateRoll ? (count === 1 ? 50 : 25) : 100, signal))) return false;
    if (l && r && (l.hexinFeint || r.hexinFeint) && !result.winner && (l.min !== l.max || r.min !== r.max)) {
      count -= 1;
      continue;
    }

    const winnerOnLeft = result.winner === entries[0];
    const receiver = winnerOnLeft ? foe : action.die;
    const attacker = result.winner?.die;
    const blocked = result.winner?.spec.type === "guard" && (winnerOnLeft ? r : l)?.type === "strike";
    if (!frostSalvo && displaced && (result.damage || blocked)) {
      const [approaching, holding] = blocked ? [receiver, attacker] : [attacker, receiver];
      if (!(await moveIntoRange(approaching, holding, false, signal))) return false;
    }
    if (!result.winner) {
      setPose(action.die, "attack");
      setPose(foe, "attack");
    } else if (blocked) {
      setPose(attacker, "guard");
      setPose(receiver, receiver.unit === "a" ? "clash" : "attack");
      showGuardImpact(attacker, receiver);
    } else if (result.damage && !ultimateHit && !hexinSwordHit && !claudeUltimateHit) {
      if (!frostSalvoHit) {
        const unit = game.units[attacker.unit];
        const attackPose = unit.character === "claude" && unit.nextThrust ? "slash" : "attack";
        const pose = setPose(attacker, attackPose);
        if (unit.character === "claude") unit.nextThrust = !unit.nextThrust;
        const definition = characters[game.units[attacker.unit].character];
        const thrust = pose === "attack" ? ["attack-thrust", "thrust"].includes(definition.attackSprite) : pose === "slash" && definition.secondAttackSprite === "thrust";
        playActionSound(thrust ? definition.thrustSound : definition.slashSound);
      }
    }
    if (entries.some(entry => entry?.spec.type === "guard")) {
      playActionSound("defense");
    }
    const rolls = entries.filter(Boolean).map(({ die, spec, points }) =>
      `${game.units[die.unit].name}${dieTypes[spec.type].mark} ${points}`).join(" 对 ");
    function resolveHit() {
      equipmentOnClash(entries, result.winner);
      if (l && r && result.winner?.die.unit === "a") window.aigProgression?.track(game, "clash");
      const hit = applyResult({ ...result, contested: Boolean(l && r) }, receiver);
      let outcome = blocked ? `防御成功 · ${hit.message}` : hit.message;
      if (breaksRemaining) {
        shatterCombatDie(dice.find(({ entry }) => entry !== result.winner).element);
        destroyUnusedDice(receiver.unit, winnerOnLeft ? right : left);
        outcome += " · 剩余骰子作废";
      }
      if (losingFeint) outcome += " · 剩余骰子作废";
      clashBeat("damage", outcome);
      record(`${actionType(action)} · 第 ${count} 骰｜${rolls}。 ${outcome}`);
      return hit;
    }
    if (losingFeint) {
      addInfluence(losingFeint, "shield", 100);
      destroyUnusedDice(losingFeint.unit, losingFeint === action.die ? left : right);
      resolveHit();
      if (game.units[losingFeint.unit].hp) {
        setPose(losingFeint, "hurt");
        if (losingFeint.unit === "e") game.units.e.recallPending = true;
        else if (!(await pause(75, signal)) || !(await disarmHexin(losingFeint, signal))) return false;
      }
      if (losingFeint === action.die) right.shift();
      else left.shift();
      continue;
    }
    if (hexinSwordHit) {
      if (!(await recallHexinSword(action.die, receiver, signal, resolveHit))) return false;
      left.shift();
      right.shift();
      continue;
    }
    if (claudeUltimateHit) {
      if (!(await playClaudeCross(attacker, receiver, resolveHit, signal))) return false;
      left.shift();
      right.shift();
      continue;
    }
    if (ultimateHit) {
      if (!(await playUltimateThrust(attacker, receiver, count, () => {
        playActionSound(characters.deepseek.thrustSound);
        resolveHit();
      }, signal)) || !(await pause(count === 1 ? 65 : 45, signal))) return false;
      left.shift();
      right.shift();
      continue;
    }
    const { damage, heavy } = resolveHit();
    left.shift();
    right.shift();
    if (hexinFlank && attacker.unit === "a" && game.hexinSword) {
      if (!(await flankWithHexin(action.die, target, signal))) return false;
      continue;
    }
    const pushDistance = blocked ? 24 : damage * 10;
    const route = pushDistance ? knockbackRoute(attacker, receiver, pushDistance) : null;
    const [held, knockbackComplete, zoomed] = await Promise.all([
      pause(heavy ? 680 : frostSalvoHit ? 380 : 280, signal),
      route?.length ? playKnockback(receiver, route, heavy ? 560 : blocked ? 140 : 220, signal) : true,
      heavy && !frostSalvoHit ? zoomCombat([attacker, receiver], 2.15, 200, signal) : true,
    ]);
    if (!held || !knockbackComplete || !zoomed) return false;
    if (route) displaced = route.length > 0;
    setPose(action.die, "idle");
    setPose(target, "idle");
  }
  if (action.die.card?.hexinStage === "recall" && game.hexinSword && game.units.a.hp) {
    if (!(await recallHexinSword(action.die, target, signal))) return false;
  }
  if (game.units.a.hp && [action.die,action.opponent].some(die=>die?.unit === "a" && die.card?.hexinStage === "recall")
      && fireEquipment("concord-knot", true)) addInfluence(game.dice.a, "shield", 15);
  if (frostSalvo) {
    frostBeam.classList.add("is-ending");
    fighterFor(frostCaster).classList.remove("frost-salvo-channeling");
    const frostTarget = frostCaster.unit === "a" ? enemy : ally;
    const influences = game.units[frostTarget.unit].influences;
    const lost = Math.min(nativeProbe?.stage === 3 && frostCaster.unit === "e" ? 10 : 20, influences.chill);
    influences.chill -= lost;
    refreshVitals(frostTarget);
    if (lost) record(`${gptUltimate.name} · ${game.units[frostTarget.unit].name} 寒意 −${lost}`);
  }
  if (nativeProbe?.stage === 3 && [action.die,action.opponent].some(die => die?.unit === "e" && die.card?.ultimate === "deepsea")) {
    addInfluence(enemy,"seaPressure",1);
  }
  if (reserve && canAct(foe)) game.units[foe.unit].reserve.push(...right);
  setPose(ally, "idle");
  setPose(enemy, "idle");

  clearScene({ keepCamera: true });
  return true;
}

function liveAction({ die, opponent }) {
  const opponentReady = opponent && canAct(opponent) && game.remainingDice[opponent.id].length;
  if (canAct(die) && game.remainingDice[die.id].length) return opponentReady ? { die, opponent } : { die };
  if (!opponentReady) return null;
  return { die: opponent };
}

async function advance() {
  if (probeParty) return advanceProbeParty();
  if (pausedAt !== null || game.phase !== "planning" || ui.advance.disabled) return;
  prepareActionSounds();
  const signal = game.controller.signal;
  const actions = makePlan();
  const areaDice = game.allies.filter(die => die.area).sort((a, b) => a.area.order - b.area.order || b.speed - a.speed);
  if (areaDice.length) {
    const speed = Math.max(...areaDice.map(die => die.speed));
    const next = actions.findIndex(action => action.die.unit === "a" || priority(action) < speed);
    actions.splice(next < 0 ? actions.length : next, 0, { areaDice });
  }
  game.attention = attentionLeft();
  const committed = [...game.allies, ...game.enemies].filter(die => die.card && (die.target || die.area));
  game.remainingDice = Object.fromEntries(committed.map(die => [die.id, combatDiceFor(die.card)]));
  game.influenceGranted = new Set();
  const played = new Set(committed.filter(die => die.unit === "a" && !die.card.ultimate).map(die => die.card));
  game.geminiCardBonuses = new Map();
  game.discard.push(...played);
  game.hand = game.hand.filter(card => !played.has(card));
  game.phase = "resolving";
  render();

  const moveAfterActions = game.tutorial && game.round === 1;
  if (!moveAfterActions && !(await playEnemyMove(signal))) return;
  if (game.moveTarget && !areaDice.length && game.enemies.some(die => die.area)) {
    if (!(await playPlannedMove(signal))) return;
  }
  for (const scheduled of actions) {
    if (scheduled.areaDice) {
      if (canAct(scheduled.areaDice[0]) && !(await playPlannedMove(signal, scheduled.areaDice))) return;
    } else {
      const action = liveAction(scheduled);
      if (!action) continue;
      const target = game.dice[action.die.target];
      if (!game.units[target.unit].hp) continue;
      if (action.die.unit === "e" && action.die.area) {
        const floor = battleFloor();
        const area = { ...action.die.area, point: game.units.e.position };
        if (!(await castArea({ ...action.die, area }, floor, signal))) return;
      } else if (!(await playExchange(action, target, signal))) return;
    }

    if (!game.units.e.hp || !game.units.a.hp) break;
  }
  const battleEnded = !game.units.e.hp || !game.units.a.hp;
  if (!battleEnded) {
    if (game.moveTarget && !(await playPlannedMove(signal))) return;
    if (moveAfterActions && !(await playEnemyMove(signal))) return;
  }
  settlePersistence();
  if (battleEnded) {
    if (!(await playDefeatCloseup(signal))) return;
    game.phase = "finished";
    record(`${battleOutcome()}。`);
    render();
    if (!nativeProbe) window.aigProgression?.settleBattle(game);
    showVictory();
    return;
  }
  if (nativeProbe && !(await restoreProbeOverview(signal))) return;
  settleRoundInfluences();
  game.phase = "resolved";
  render();
  if (await pause(280, signal)) await startRound();
}

function settlePersistence() {
  const { a: player, e: enemy } = game.units;
  if (!player.influences.persistence || !player.hp) return;
  const bonus = player.hp < player.maxHp / 2 && fireEquipment("trench-lamp") ? 8 : 0;
  const recovered = Math.min(Math.floor(enemy.influences.deepSea / 2) + bonus, player.maxHp - player.hp);
  player.hp += recovered;
  if (recovered) recordHealthChange();
  if (recovered) {
    const message = `持恒 · 体力 +${recovered}`;
    refreshVitals(game.dice.a);
    showDelta(game.dice.a, [message, "heal"]);
    record(message);
  }
  if (enemy.hp) addInfluence(game.dice.x, "deepSea", game.persistenceHits);
}

function settleRoundInfluences(partyRound = false) {
  if (game.equipmentCardsPlayed >= 3 && fireEquipment("tempo-timer")) game.equipmentFocus++;
  for (const unit of new Set(Object.values(game.units))) {
    unit.shield = 0;
    const player = partyRound ? unit.mark === "A" : unit === game.units.a;
    const main = primaryInfluence(unit.character);
    const knowledgeSave = player && main === "knowledge" && unit.influences.knowledge > 0 && fireEquipment("stack-clip") ? 1 : 0;
    unit.influences.knowledge = Math.max(0, unit.influences.knowledge - 3) + knowledgeSave;
    const protectTome = player && fireEquipment("binding-seal");
    if (unit.influences.tome < claudeTomeCap && !protectTome) {
      unit.influences.tome = Math.max(0, unit.influences.tome - 1);
    }
    const nextOffset = Math.floor(unit.influences.offset * 4 / 5);
    const offsetSave = player && main === "offset" && nextOffset < unit.influences.offset && fireEquipment("stack-clip") ? 1 : 0;
    unit.influences.offset = nextOffset + offsetSave;
    if (!unit.influences.respite) continue;
    unit.focusBonus = (partyRound ? unit.focusBonus : 0) + unit.influences.respite;
    unit.influences.respite = 0;
    record(`${unit.name} · 喘息 ×${unit.focusBonus} · 回合末结算，下回合额外恢复 ${unit.focusBonus} 点注意力`);
  }
}

function battleOutcome() {
  if (!game.units.a.hp && !game.units.e.hp) return "双方阵亡";
  return game.units.a.hp ? "我方获胜" : "敌方获胜";
}

async function playDefeatCloseup(signal) {
  const participants = [game.dice.a, game.dice.x];
  const fallen = participants.filter(die => !game.units[die.unit].hp);
  const winner = participants.find(die => game.units[die.unit].hp);
  if (winner && characters[game.units[winner.unit].character].victorySprite) setPose(winner, "victory");
  ui.world.classList.add("cinematic", "defeat-closeup");
  for (const die of fallen) {
    fighterFor(die).classList.add("engaged");
    setPose(die, "hurt");
  }
  if (!(await zoomCombat(fallen, 2.59, 160, signal))) return false;
  if (!(await pause(1000, signal))) return false;
  clearScene({ keepCamera: true });
  return true;
}

async function playEnemyMove(signal) {
  const floor = battleFloor();
  const route = groundRoute(floor, game.units.e.position, game.enemyMove, [game.units.a.position]);
  if (!(await walkRoute(route, signal, game.dice.x))) return false;
  game.enemyRetreated = game.enemyRetreatPlanned;
  record(game.enemyRetreated ? `${game.units.e.name}脱离边缘，跑向场地中心。` : `${game.units.e.name}调整了站位。`);
  return true;
}

function plannedRoute(floor, destination = game.moveTarget, enemy = game.units.e.position) {
  let end = destination;
  if (floorDistance(floor, end, enemy) < 48) {
    const spacing = 48 / floor.width;
    const available = [enemy.x - spacing, enemy.x + spacing].filter(x => x >= 0 && x <= 1);
    const x = available.sort((a, b) => Math.abs(a - end.x) - Math.abs(b - end.x))[0];
    if (x !== undefined) end = { x, y: end.y };
  }
  return groundRoute(floor, game.units.a.position, end, [enemy]);
}

async function walkRoute(route, signal, die = game.dice.a) {
  const unit = game.units[die.unit];
  const { start, end } = route;
  if (route.length > 2) {
    unit.facing = Math.sign((route.corner ?? end).x - start.x) || unit.facing;
    if (!motion.matches) setPose(die, "move");
    const duration = clamp(90 + route.length * 1.25, 130, 680) * movementDurationScale;
    if (!(await groundFrames(duration, signal, progress => {
      unit.position = routePoint(route, progress);
      renderGround();
    }))) return false;
  }
  unit.position = end;
  setPose(die, "idle");
  renderGround();
  return true;
}

async function playPlannedMove(signal, areaDice = []) {
  const floor = battleFloor();
  for (const areaDie of areaDice) {
    if (!game.units.e.hp || !game.units.a.hp) return true;
    const route = groundRoute(floor, game.units.a.position, areaDie.area.point, [game.units.e.position]);
    if (!(await walkRoute(route, signal))) return false;
    if (route.length > 0 && fireEquipment("route-peg")) game.equipmentFocus++;
    if (!(await castArea(areaDie, floor, signal))) return false;
  }
  if (!game.units.e.hp || !game.units.a.hp) return true;
  const route = plannedRoute(floor);
  if (!(await walkRoute(route, signal))) return false;
  if (game.moveTarget && route.length > 0 && fireEquipment("route-peg")) game.equipmentFocus++;
  game.moveTarget = null;
  renderGround();
  record(`${game.units.a.name}移动到指定位置。`);
  return true;
}

function placeShotTrail(trail, die, sector) {
  const sprite = fighterFor(die).querySelector('[data-frame="shoot"]').getBoundingClientRect();
  const world = ui.world.getBoundingClientRect();
  const scale = world.width / ui.world.clientWidth;
  const { character, facing } = game.units[die.unit];
  const { facing: nativeFacing, muzzle: [x, y] } = characters[character];
  const muzzleX = facing === nativeFacing ? x : 1 - x;
  trail.classList.add("shot-trail");
  trail.style.left = `${(sprite.left + sprite.width * muzzleX - world.left) / scale}px`;
  trail.style.top = `${(sprite.top + sprite.height * y - world.top) / scale}px`;
  trail.style.width = `${sector.radius}px`;
  trail.style.rotate = `${sector.angle}rad`;
}

function applyCardInfluence(die) {
  if (!die.card || game.influenceGranted.has(die.id)) return;
  game.influenceGranted.add(die.id);
  if (die.unit === "a") {
    game.equipmentCardsPlayed++;
    if (die.card.cost === 0 && fireEquipment("spent-reel")) game.equipmentFocus++;
  }
  if (die.card.respite) addInfluence(die, "respite", die.card.respite);
  const unit = game.units[die.unit];
  if (unit.character === "claude") {
    if (die.card.ultimate !== "tome") {
      addInfluence(die, "tome", 1);
      if (die.unit === "a") grantClaudeUltimate();
      else if (unit.influences.tome >= claudeTomeThreshold) unit.tomeUltimateReady = true;
    }
  }
}

function takeShotGuard(target) {
  if (!canAct(target)) return null;
  const candidates = (target.unit === "a" ? game.allies : game.enemies)
    .slice().sort((a, b) => b.speed - a.speed)
    .map(die => ({ die, dice: game.remainingDice[die.id] ?? [] }));
  candidates.push({ die: target, dice: game.units[target.unit].reserve });
  for (const { die, dice } of candidates) {
    const index = dice.findIndex(spec => spec.type === "guard");
    if (index === -1) continue;
    const [spec] = dice.splice(index, 1);
    if (dice === game.remainingDice[die.id]) applyCardInfluence(die);
    return { die, spec, points: roll(spec.min, spec.max) };
  }
  return null;
}

function geminiStarField(className, count) {
  const field = document.createElement("div");
  field.className = className;
  field.setAttribute("aria-hidden", "true");
  for (let index = 0; index < count; index++) {
    const star = document.createElement("span");
    star.textContent = "✦";
    star.style.setProperty("--star-x", (index * 61 + 11) % 100 + "%");
    star.style.setProperty("--star-y", (index * 37 + 5) % 100 + "%");
    star.style.setProperty("--star-size", 8 + index % 7 * 4 + "px");
    star.style.setProperty("--star-delay", index % 8 * 24 + "ms");
    field.append(star);
  }
  return field;
}

async function castGeminiUltimate(die, signal) {
  const actor = game.units[die.unit];
  const target = die.unit === "a" ? game.dice.x : game.dice.a;
  if (actor.influences.star < geminiStarCap) return true;
  if (!(await returnToWideView(signal))) return false;
  applyCardInfluence(die);
  const firstWaveBonus = die.unit === "a" && fireEquipment("meteor-shard") ? 12 : 0;
  actor.influences.star -= geminiStarCap;
  if (die.unit === "a") game.hand = game.hand.filter(card => card.id !== geminiUltimate.id);
  refreshVitals(die);
  const fighter = fighterFor(die);
  const sky = geminiStarField("gemini-starry-sky", 60);
  ui.world.prepend(sky);
  ui.world.classList.add("gemini-starfall-active");
  fighter.classList.add("gemini-levitating");
  setPose(die, "ultimate");
  try {
    playActionSound("gemini-starfall");
    if (!(await pause(motion.matches ? 80 : 420, signal))) return false;
    const dice = game.remainingDice[die.id].splice(0);
    for (const [wave, spec] of dice.entries()) {
      if (!actor.hp || (!game.units[target.unit].hp && !probeOtherTargets(die,target).length)) break;
      const points = roll(spec.min, spec.max);
      const entry = { die, spec, points };
      const label = geminiUltimate.name + " · 第 " + (wave + 1) + " 波";
      clashBeat("area-roll", label);
      if (!(await throwDice(renderCombatDice([entry]), 240, signal))) return false;
      const shower = geminiStarField("gemini-star-shower", 26);
      ui.world.append(shower);
      try {
        if (!(await pause(motion.matches ? 60 : 290, signal))) return false;
        const bonus = wave === 0 ? firstWaveBonus : 0;
        const hit = game.units[target.unit].hp ? applyResult({ winner: entry, damage: points, pressure: points + bonus }, target) : null;
        applyProbeAreaToOthers(entry,target,null,null,points,bonus,false);
        clashBeat("area-strike", hit ? label + " · " + hit.message : label);
        if (hit) record(label + " · " + hit.message);
        if (!(await pause(motion.matches ? 60 : 280, signal))) return false;
        setPose(target, "idle");
      } finally {
        shower.remove();
      }
    }
    return true;
  } finally {
    sky.remove();
    fighter.classList.remove("gemini-levitating");
    ui.world.classList.remove("gemini-starfall-active");
    if (!signal.aborted) {
      setPose(die, "idle");
      clearScene({ keepCamera: true });
    }
  }
}

async function castArea(die, floor, signal) {
  const { point, aim } = die.area;
  const { card } = die;
  if (card.ultimate === "star") return castGeminiUltimate(die, signal);
  applyCardInfluence(die);
  const gun = card.weapon === "gun";
  const character = game.units[die.unit].character;
  const pose = gun ? "shoot" : characters[character].areaSprite ? "area" : "attack";
  if (gun && !(await returnToWideView(signal))) return false;
  const sector = cardAreaSector(floor, point, aim, card, die.unit);
  const target = die.unit === "a" ? game.dice.x : game.dice.a;
  game.units[die.unit].facing = Math.cos(sector.angle) >= 0 ? 1 : -1;
  ui.world.classList.add("cinematic");
  fighterFor(die).classList.add("engaged");
  fighterFor(target).classList.add("engaged");
  renderGround();
  const dice = game.remainingDice[die.id].splice(0);
  for (const [index, spec] of dice.entries()) {
    const points = nativeProbeHitPoints(die,spec);
    const entry = { die, spec, points };
    const label = gun ? `${card.name} · 第 ${index + 1} 骰` : card.name;
    const damage = game.units[target.unit].hp ? areaDamage(sector, areaBounds(floor, target.unit), points) : 0;
    const defense = gun && damage > 0 ? takeShotGuard(target) : null;
    const blocked = defense && defense.points > points;
    clashBeat("area-roll", `${label} · 掷骰中`);
    if (!(await throwDice(renderCombatDice([entry, defense]), gun ? 190 : 240, signal))) return false;
    setPose(die, pose);
    const isGpt = character === "lavender-dragon";
    const gptShot = gun && isGpt;
    playActionSound(gun
      ? (gptShot ? "gpt-gun-fire" : "gun-fire")
      : (isGpt ? "gpt-area-strike" : characters[character].slashSound), gptShot ? "gun-fire" : undefined);
    const wave = document.createElement("span");
    wave.className = character === "claude" ? "area-slash claude-ranged" : "area-slash";
    wave.setAttribute("aria-hidden", "true");
    if (gun) {
      placeShotTrail(wave, die, sector);
    } else {
      wave.style.left = `${sector.x - sector.radius}px`;
      wave.style.top = `${sector.y - sector.radius}px`;
      wave.style.width = wave.style.height = `${2 * sector.radius}px`;
      wave.style.setProperty("--sector-start", `${sector.angle - sector.halfAngle + Math.PI / 2}rad`);
    }
    ui.world.append(wave);
    if (defense) {
      setPose(target, "guard");
      playActionSound("defense");
    }
    if (blocked && target.unit === "a" && fireEquipment("winter-eye")) healFromEquipment(0, 12);
    if (die.unit === "a") game.equipmentPursuitStreak = 0;
    const hit = !blocked && damage
      ? applyResult({ winner: entry, damage, pressure: Math.max(1, Math.floor(damage / 2)) }, target) : null;
    applyProbeAreaToOthers(entry,target,floor,sector,points,0,gun);
    const outcome = blocked ? "防御成功" : hit?.message ?? "未命中";
    const message = defense ? `防御 ${defense.points} · ${outcome}` : outcome;
    clashBeat("area-strike", `${label} · ${points} 点 · ${message}`);
    record(`${label} · ${points} 点 · ${message}`);
    const heavy = hit?.heavy;
    if (heavy) wave.style.animationDuration = "680ms";
    const [completed, zoomed] = await Promise.all([
      pause(gptShot ? 700 : heavy ? 680 : gun ? 180 : 280, signal),
      heavy && !gun ? zoomCombat([target], 2.15, 200, signal) : true,
    ]);
    wave.remove();
    if (!completed || !zoomed) return false;
    if (!gun) setPose(die, "idle");
    setPose(target, "idle");
    if ((!game.units[target.unit].hp && !probeOtherTargets(die,target).length) || !game.units[die.unit].hp) break;
  }
  if (gun && dice.length) setPose(die, "idle");
  clearScene({ keepCamera: true });
  return true;
}

function imageUrl(path) {
  return window.aigEmbeddedImages?.[path] ?? path;
}

function createSprite(character, folder) {
  const sprite = document.createElement("span");
  sprite.className = "sprite-facing";
  sprite.setAttribute("aria-hidden", "true");
  const definition = characters[character];
  const claudeAdultFrames = character === "claude" && folder === "offline-assets/claude";
  const frames = {
    ...(character === "claude" ? { "claude-cross": claudeAdultFrames ? "ultimate" : "dual" } : {}),
    idle: "idle", move: "move", clash: definition.clashSprite ?? "clash",
    attack: definition.attackSprite ?? (character === "lavender-dragon" ? "attack-vertical-down" : "attack-vertical"),
    hurt: definition.hurtSprite ?? (character === "blue-swordfighter" ? "hurt-with-sword" : "hurt"),
    ...(character === "lavender-dragon" ? { thrust: "attack-thrust", "frost-salvo": "frost-salvo" } : {}),
    ...(definition.secondAttackSprite ? { slash: definition.secondAttackSprite } : {}),
    guard: definition.spriteFolder ? "clash" : "guard",
    shoot: characters[character].shoot,
  };
  if (character === "blue-swordfighter") {
    Object.assign(frames, {
      "hexin-hurt-unarmed": "hurt-unarmed",
      "hexin-move-unarmed": "move-unarmed",
      "hexin-clash-unarmed": "clash-unarmed",
      "hexin-idle-unarmed": "idle-unarmed",
      "hexin-summon": "summon-sword",
      "hexin-catch": "catch-sword",
      "hexin-recovered": "sword-behind-standing",
    });
  }
  if (characters[character].areaSprite) frames.area = characters[character].areaSprite;
  if (definition.ultimateSprite) frames.ultimate = definition.ultimateSprite;
  if (characters[character].victorySprite) frames.victory = characters[character].victorySprite;
  for (const [pose, file] of Object.entries(frames)) {
    const image = new Image();
    image.className = "sprite-frame";
    image.dataset.frame = pose;
    image.alt = "";
    image.decoding = "async";
    image.fetchPriority = pose === "idle" ? "high" : "low";
    image.src = imageUrl(`${folder}/${file}.png`);
    sprite.append(image);
  }
  return sprite;
}

const characterSprites = new Map();
const probeUsesAdultVisuals = () => nativeProbe?.mode === "expedition" && nativeProbe.ageRating === "18";
const adultFrameFolders = {
  gemini: "offline-assets/gemini",
  claude: "offline-assets/claude",
};
function characterSprite(character, player = false) {
  const adultFolder = adultFrameFolders[character];
  const progression = window.aigProgression;
  const useAdultFrames = player && adultFolder
    && window.aigEmbeddedImages?.[`${adultFolder}/idle.png`]
    && (probeUsesAdultVisuals() || settings.ageRating === "18"
      && progression?.hasAdultRating() && progression.loadoutAura(character));
  const folder = characters[character].spriteFolder ?? (useAdultFrames ? adultFolder : `sprites/${character}`);
  if (!characterSprites.has(folder)) characterSprites.set(folder, createSprite(character, folder));
  return characterSprites.get(folder).cloneNode(true);
}

function renderUnit(id, dice, member) {
  const unit = game.units[id];
  const enemy = member ? member.side === "e" : id === "e";
  const div = document.createElement("div");
  div.className = unit.hp ? "fighter" : "fighter dead";
  div.classList.toggle("departing", Boolean(unit.departing));
  div.classList.toggle("departed", Boolean(unit.departed));
  div.inert = Boolean(unit.departed);
  div.dataset.unit = id;
  div.dataset.character = unit.character;
  div.dataset.side = enemy ? "e" : "a";
  if (member) div.dataset.member = member.id;
  const aura = !enemy && window.aigProgression?.loadoutAura(unit.character);
  if (aura) div.style.setProperty("--loadout-aura", aura);
  div.dataset.pose = hexinBattlePose(id, unit.hp ? "idle" : "hurt");
  if (game.phase === "finished" && unit.hp && characters[unit.character].victorySprite) {
    div.dataset.pose = "victory";
  }
  const profileAvailable = game.phase === "finished"
    || (game.phase === "planning" && !game.aimingMove && !areaDraft());
  const token = `<button class="avatar sprite-avatar" type="button" data-profile-unit="${id}" data-fighter-label="${battleText(unit.name)}"
    aria-label="${unit.name} · 查看角色详情" aria-haspopup="dialog" aria-controls="fighter-profile"${profileAvailable ? "" : " disabled"}><strong class="stagger-label" hidden aria-hidden="true">无措</strong></button>`;
  const inactive = member && id !== member.side;
  const attention = inactive ? Math.max(0,member.attention-(enemy || game.phase !== "planning" ? 0 : dice.reduce((sum,die) => sum+(die.card?.cost ?? 0),0)))
    : enemy ? game.enemyAttention : game.phase === "planning" ? attentionLeft() : game.attention;
  div.innerHTML = `<div class="fighter-controls">
      <div class="attention" role="meter" aria-label="注意力" aria-valuemin="0" aria-valuemax="${attentionCap}"
        aria-valuenow="${attention}" title="注意力 ${attention}/${attentionCap}"
        style="--segment:${360 / attentionCap}deg;--lit:${attention / attentionCap * 360}deg"></div>
      <div class="dice"></div>
    </div>
    ${token}
    <span class="foot-shadow" aria-hidden="true"></span>
    <div class="vitals" role="group" aria-label="${unit.name}">
      <div class="meter" data-meter="health" role="meter" aria-label="体力" aria-valuemin="0">
        <strong class="meter-value" aria-hidden="true"></strong>
      </div>
      <div class="meter" data-meter="status" role="meter" aria-label="状态" aria-valuemin="0">
        <strong class="meter-value" aria-hidden="true"></strong>
      </div>
      <span class="influences">${Object.keys(influenceNames).filter(key => enemy || key !== "applicationBonus").map(key => `
        <span class="influence" data-influence="${key}" hidden>
          <button class="influence-button" type="button" aria-label="${battleText(influenceNames[key])}" aria-expanded="false" aria-controls="influence-${id}-${key}">
            ${influenceIcon(key)}${key === "persistence" ? "" : '<b class="influence-count" aria-hidden="true"></b>'}
          </button>
          <span class="influence-detail" id="influence-${id}-${key}" hidden>
            <strong>${influenceLabel(key)}</strong>
            <span></span>
          </span>
        </span>`).join("")}</span>
    </div>`;
  div.querySelectorAll(".influence-button").forEach(button => {
    button.addEventListener("click", event => {
      event.stopPropagation();
      const detail = button.nextElementSibling;
      const open = detail.hidden;
      if (open) {
        const key = button.closest("[data-influence]").dataset.influence;
        detail.lastElementChild.replaceChildren(influenceText(influenceDetails[key][settings.language === "en" ? 1 : 0]));
      }
      for (const other of ui.world.querySelectorAll('.influence-button[aria-expanded="true"]')) {
        other.setAttribute("aria-expanded", "false");
        other.nextElementSibling.hidden = true;
      }
      detail.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
    });
  });
  const avatar = div.querySelector(".avatar");
  avatar.append(characterSprite(unit.character, !enemy));
  avatar.addEventListener("click", () => {
    if (inactive) {
      activateProbeMember(member);
      render();
    }
    openProfile(member?.side ?? id);
  });
  for (const die of dice) {
    const active = game.dice[game.selected];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "die";
    button.dataset.die = die.id;
    button.classList.toggle("has-card", Boolean(die.card));
    button.classList.toggle("has-ultimate", Boolean(die.card?.ultimate));
    button.disabled = game.phase !== "planning" || !unit.hp || (!enemy && staggered(unit));
    if (!enemy && game.tutorial && game.round === 2) button.disabled = true;
    if (!enemy) button.setAttribute("aria-controls", "hand");
    if (enemy) {
      button.dataset.cardPinned = game.phase === "planning" && game.pinnedEnemyCard === die.id;
      button.setAttribute("aria-pressed", active?.target === die.id);
      button.dataset.targeted = allProbeDice("a").some(move => move.target === die.id);
      button.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") peekEnemy(die.id);
      });
      button.addEventListener("pointerleave", () => peekEnemy(null, die.id));
      button.addEventListener("focus", () => {
        if (button.matches(":focus-visible")) peekEnemy(die.id);
      });
      button.addEventListener("blur", () => peekEnemy(null, die.id));
    } else {
      button.setAttribute("aria-pressed", game.selected === die.id);
    }
    if (enemy && active?.card && active.card.type !== "area" && !active.target && !targetOwner(die.id, active)) {
      button.classList.add("targetable");
    }
    const card = die.card ? `，${die.card.name}，${die.card.dice.map(spec =>
      `${dieTypes[spec.type].label} ${spec.min}–${spec.max}`).join("，")}` : "";
    const targetDie = game.dice[die.target];
    const target = targetDie ? `，目标 ${enemy ? (targetDie.owner?.unit ?? game.units[targetDie.unit]).name : dieName(targetDie)}` : "";
    const speed = enemy && !die.card ? "—" : game.phase === "speed-roll" ? "·" : die.speed;
    const gun = enemy && die.card?.weapon === "gun";
    button.innerHTML = `<span class="die-value">${speed}</span>${gun ? '<span class="die-gun-mark" aria-hidden="true"></span>' : ""}${die.card?.ultimate ? '<span class="die-ultimate-mark" aria-hidden="true">✦</span>' : ""}`;
    button.setAttribute("aria-label", enemy && !die.card ? `敌方${die.slot} · 无预定用牌` : `${dieName(die)}${gun ? " · 枪卡" : ""}${die.card?.ultimate ? " · 强化卡牌" : ""}${card}${target}`);
    button.addEventListener("click", () => enemy ? inspectEnemy(die.id) : selectAlly(die.id));
    if (die.card) {
      const slot = document.createElement("div");
      slot.className = "die-slot";
      slot.append(button);
      slot.insertAdjacentHTML("beforeend", `<div class="die-card-preview">${cardFace(die.card, unit)}
        ${die.gunPlan ? `<span class="card-influence">${die.gunPlan}</span>` : ""}</div>`);
      div.querySelector(".dice").append(slot);
    } else {
      div.querySelector(".dice").append(button);
    }
  }
  if (!enemy) {
    const move = document.createElement("button");
    move.type = "button";
    move.className = "die move-die";
    move.disabled = game.phase !== "planning" || !unit.hp;
    if (game.tutorial && game.round === 3) move.disabled = true;
    move.setAttribute("aria-label", "移动骰");
    const destination = inactive ? member.move : game.moveTarget;
    move.title = destination ? "更改移动目的地" : "选择回合结束后的移动目的地";
    move.setAttribute("aria-pressed", !inactive && game.aimingMove);
    move.dataset.planned = Boolean(destination);
    move.innerHTML = `<span class="move-arrows" aria-hidden="true">${opposedArrows}</span>`;
    move.addEventListener("click", () => {
      activateProbeMember(member);
      if (game.draft) restoreDraft();
      game.selected = null;
      game.peek = null;
      game.aimingMove = !game.aimingMove;
      render();
      fighterFor({unit:"a"}).querySelector(".move-die").focus({ preventScroll: true });
    });
    div.querySelector(".dice").append(move);
  } else {
    const move = document.createElement("span");
    move.className = "die enemy-move-die";
    const start = unit.position;
    const end = game.phase === "planning" ? game.enemyMove : null;
    const index = end ? (Math.round(Math.atan2((end.y - start.y) * .4, end.x - start.x) / (Math.PI / 4)) + 8) % 8 : -1;
    const arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
    const labels = settings.language === "en" ? ["east", "southeast", "south", "southwest", "west", "northwest", "north", "northeast"] : ["向右", "向右下", "向下", "向左下", "向左", "向左上", "向上", "向右上"];
    move.textContent = arrows[index] ?? "—";
    const stationary = game.phase === "planning";
    move.title = labels[index] ?? (settings.language === "en"
      ? stationary ? "Stay in place" : "No movement preview"
      : stationary ? "原地不动" : "暂无移动预告");
    move.setAttribute("role", "img");
    move.setAttribute("aria-label", move.title);
    div.querySelector(".dice").append(move);
  }
  return div;
}

function cardFace(card, unit) {
  const dice = card.dice.map(spec => `<span data-kind="${spec.type}"><i>${dieTypes[spec.type].mark}</i><b>${spec.min}–${spec.max}</b>${spec.rerolls ? `<small>${battleText("重投")} ×${spec.rerolls}</small>` : ""}</span>`).join("");
  const pursuit = card.type === "pursuit"
    ? `<span class="move-arrows pursuit-mark" role="img" aria-label="追击卡牌" title="追击卡牌">${opposedArrows}</span>`
    : card.type === "area" ? '<span class="area-mark" role="img" aria-label="范围卡牌" title="范围卡牌"></span>' : "";
  const firearm = card.weapon === "gun" ? `<span class="card-weapon">枪械 · ${card.angle}°</span>` : "";
  const effect = cardHitInfluence(card, unit);
  const english = settings.language === "en";
  const onUse = card.respite ? `${english ? "On use: Self" : "使用时：自身"} · ${influenceLabel("respite")} +${card.respite}` : "";
  const onHit = effect ? `${english ? "On hit: Target" : "命中时：目标"} · ${influenceLabel(effect.key)} +${effect.amount}` : "";
  const deepSeaHint = unit.character === "deepseek" && card.type === "area" && card.dice.some(spec => spec.type === "strike")
    ? influenceHelpButton("deepSea", english ? `Detonate ${influenceLabel("deepSea")} at 20` : `引爆 20 层${influenceLabel("deepSea")}`)
    : "";
  const ultimateInfluence = card.ultimate === "star" ? "star" : card.hexinStage ? "oppression" : card.ultimate === "chill" ? "chill" : card.ultimate === "tome" ? "tome" : "seaPressure";
  const influence = [
    card.ultimate ? influenceHelpButton(ultimateInfluence,
      `${english ? "Ultimate" : "大招"} · ${influenceLabel(ultimateInfluence)}`) : "",
    onUse ? influenceHelpButton("respite", onUse) : "",
    onHit ? influenceHelpButton(effect.key, onHit) : "",
    deepSeaHint,
  ].join("");
  return `<span class="card-face" data-tone="${card.tone}">
    ${pursuit}
    <span class="card-heading"><strong title="消耗 ${card.cost} 点注意力">${card.cost}</strong>
      <span class="card-name"${card.respite ? ' title="使用后获得 1 层喘息，下回合额外恢复 1 点注意力"' : ""}>${card.name}</span></span>
    ${firearm}<span class="card-dice">${dice}</span>${influence ? `<span class="card-influence">${influence}</span>` : ""}</span>`;
}

function influenceHelpButton(key, label) {
  return `<button type="button" class="influence-help" data-influence-help="${key}" aria-haspopup="dialog">${label}</button>`;
}

function selectProfileTab(selected) {
  for (const tab of profileTabs.children) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}

const adultPortraits = {
  gemini: "portraits/gemini-18.png",

  claude: "portraits/claude-18.png",
};

function adultDisplayPortrait(character) {
  return settings.ageRating === "18" && Object.hasOwn(adultPortraits, character)
    ? adultPortraits[character] : null;
}

function canUseAdultPortrait(character) {
  return Boolean(adultDisplayPortrait(character) && window.aigProgression?.loadoutAura(character));
}

function activeAdultPortrait(character) {
  if (canUseAdultPortrait(character) && window.aigProgression.usesAdultPortrait(character)) {
    return adultPortraits[character];
  }
  return null;
}

function openProfile(unitId) {
  const unit = game.units[unitId];
  const probePortrait = probeUsesAdultVisuals() ? adultPortraits[unit.character] ?? null : null;
  const portrait = probePortrait ?? activeAdultPortrait(unit.character)
    ?? characters[unit.character].portrait ?? `sprites/${unit.character}/idle.png`;
  const cards = unitId === "e" ? game.enemyCatalog : nativeProbe ? probeParty?.active.a.catalog ?? probePlayerDeck(unit.character) : characterDecks[unit.character];
  const ultimate = (ultimateCards[unit.character] ?? []).map(card =>
    penalizeCard(card, unitId === "a" ? unit.influences.dicePenalty : 0));
  const groups = { pursuit: [], area: [], gun: [], ultimate };
  for (const card of cards) {
    const kind = card.weapon === "gun" ? "gun" : card.type === "area" ? "area" : "pursuit";
    groups[kind].push(card);
  }

  profile.dataset.side = unitId;
  profile.dataset.character = unit.character;
  profileArt.src = imageUrl(portrait);
  document.getElementById("profile-name").textContent = battleText(unit.name);
  document.getElementById("profile-hp").textContent = `血量 ${unit.hp} / ${unit.maxHp}`;
  profileClose.setAttribute("aria-label", "返回战斗");
  profileTabs.setAttribute("aria-label", settings.language === "en" ? "Card categories" : "卡牌分类");
  const categories = [["pursuit", "追击卡"], ["area", "范围卡"], ["gun", "枪卡"], ["ultimate", "强化卡牌"]];
  profileTabs.innerHTML = categories.map(([kind, title]) =>
    `<button class="profile-tab" type="button" role="tab" id="profile-tab-${kind}" aria-controls="profile-deck-${kind}">${title}</button>`
  ).join("");
  profilePanels.innerHTML = categories.map(([kind]) => {
    const list = groups[kind].length
      ? `<ul class="profile-cards">${groups[kind].map(card => `<li class="profile-card">${cardFace(card, unit)}</li>`).join("")}</ul>`
      : '<p class="profile-empty">暂无卡牌</p>';
    return `<section class="profile-deck" role="tabpanel" id="profile-deck-${kind}" aria-labelledby="profile-tab-${kind}" tabindex="0">${list}</section>`;
  }).join("");
  selectProfileTab(profileTabs.firstElementChild);
  battleLabels(profile);

  aimDrag = null;
  pointer = null;
  profile.showModal();
  ui.arena.dataset.profileFocus = unitId;
  renderGround();
  paintAim();
}

profileTabs.addEventListener("click", event => {
  const tab = event.target.closest(".profile-tab");
  if (tab) selectProfileTab(tab);
});
profileTabs.addEventListener("keydown", event => {
  const tabs = [...profileTabs.children];
  if (profile.dataset.side === "e") tabs.reverse();
  const index = tabs.indexOf(event.target);
  if (index === -1) return;
  let next;
  switch (event.key) {
    case "ArrowLeft": next = tabs[(index + tabs.length - 1) % tabs.length]; break;
    case "ArrowRight": next = tabs[(index + 1) % tabs.length]; break;
    case "Home": next = tabs[0]; break;
    case "End": next = tabs[tabs.length - 1]; break;
    default: return;
  }
  event.preventDefault();
  selectProfileTab(next);
  next.focus();
});

profileClose.addEventListener("click", () => profile.close());
profile.addEventListener("close", () => {
  delete ui.arena.dataset.profileFocus;
  renderGround();
  paintLinks();
  paintAim();
});

function renderHand() {
  const active = game.dice[game.selected];
  const visible = game.phase === "planning" && Boolean(active);
  ui["hand-panel"].hidden = !visible;
  if (!visible) return;

  const area = areaDraft();
  const aiming = Boolean(aimSource() || area);
  ui.hand.hidden = aiming;
  const pages=document.getElementById("hand-page-controls");
  pages.hidden=aiming;
  ui["hand-title"].textContent = aiming ? `${dieMark(active)} · ${active.card.name}` : `${dieMark(active)} 手牌`;
  ui.prompt.hidden = !aiming;
  ui.prompt.textContent = area ? (area.point ? "从竖线顶端瞄准，点击或松手锁定范围。" : "点击高亮路径选释放点，或在触屏上从路径拖出范围。")
    : aiming ? "点击敌方速度骰，或拖向目标后松手。" : "";
  ui.retarget.hidden = !active.card;
  ui.retarget.textContent = aiming ? "取消瞄准" : "改选目标";
  ui["unequip-card"].hidden = aiming || !active.card;
  if (aiming) return;
  const equipped = new Set(game.allies.map(die => die.card));
  const hand = game.hand.filter(card => !equipped.has(card))
    .sort((a, b) => (a.type === "area") - (b.type === "area") || a.cost - b.cost);
  ui.hand.style.setProperty("--hand-count", hand.length);
  if (ui.hand.children.length !== hand.length ||
      !hand.every((card, index) => ui.hand.children[index].dataset.card === card.id)) {
    const currentPageCard=ui.hand.querySelector(".card:not([data-compact-page-hidden])")?.dataset.card;
    ui.hand.replaceChildren(...hand.map((card, index, cards) => {
      const tile = document.createElement("div");
      tile.className = "card";
      tile.dataset.card = card.id;
      const fanPosition = cards.length === 1 ? 0 : index * 2 / (cards.length - 1) - 1;
      tile.style.setProperty("--fan-angle", `${fanPosition * (cards.length > 8 ? 4 : 10)}deg`);
      tile.style.setProperty("--fan-rise", `${-10 * (1 - fanPosition ** 2)}px`);
      tile.innerHTML = `<button type="button" class="card-select" aria-label="${battleText(card.name)}"></button>
        ${cardFace(card, game.units.a)}<span class="card-use"></span>`;
      const button = tile.querySelector(".card-select");
      button.dataset.cardChoice = card.id;
      let touchStart = null;
      let touchMoved = false;
      button.addEventListener("pointerdown", event => {
        touchMoved = false;
        if (event.pointerType !== "touch" || !event.isPrimary) return;
        touchStart = { x: event.clientX, y: event.clientY };
        button.setPointerCapture(event.pointerId);
        tile.classList.add("touch-card-preview");
      });
      button.addEventListener("pointerup", event => {
        if (!touchStart) return;
        touchMoved = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) > 14;
      });
      button.addEventListener("lostpointercapture", () => {
        touchStart = null;
        tile.classList.remove("touch-card-preview");
      });
      button.addEventListener("click", event => {
        if (!touchMoved || event.detail === 0) assignCard(card);
      });
      return tile;
    }));
    const tiles=[...ui.hand.children];
    paginateCompact(pages,tiles,()=>innerWidth<460?3:Math.max(3,Math.floor(innerWidth/113)),tiles.find(tile=>tile.dataset.card===currentPageCard));
  }
  hand.forEach((card, index) => {
    const tile = ui.hand.children[index];
    const button = tile.querySelector(".card-select");
    const unaffordable = probeParty ? !probeRelicCanAfford(active,card) : card.cost > attentionLeft() + (active.card?.cost ?? 0);
    const needsRoute = card.type === "area" && !game.moveTarget;
    button.disabled = unaffordable || needsRoute;
    tile.lastElementChild.textContent = needsRoute ? "先设定移动" : unaffordable ? "注意力不足" : "";
  });
}

function peekEnemy(id, previous) {
  if (areaDraft()) return;
  if (game.phase !== "planning" || (previous && game.peek !== previous) || game.peek === id) return;
  game.peek = id;
  paintLinks();
}

function plannedClash(plan, source, target) {
  return plan.find(action => action.die.id === source && action.opponent?.id === target);
}

function canvasFrame(canvas) {
  const box = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(box.width * ratio);
  const height = Math.round(box.height * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, box.width, box.height);
  return { box, ctx };
}

function arrowhead(ctx, x, y, angle, size) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (const side of [1, -1]) {
    ctx.lineTo(x - size * Math.cos(angle + side * .55), y - size * Math.sin(angle + side * .55));
  }
  ctx.closePath();
  ctx.fill();
}

function aimSource() {
  const die = game.dice[game.selected];
  return game.phase === "planning" && die?.card && die.card.type !== "area" && !die.target ? die : null;
}

function areaDraft() {
  return game.phase === "planning" && game.dice[game.selected]?.card?.type === "area" ? game.draft : null;
}

function aimPoint(floor, x, y) {
  return { x: (x - floor.left) / floor.width, y: (y - floor.top) / (floor.bottom - floor.top) };
}

function worldPoint(clientX, clientY) {
  const box = ui.world.getBoundingClientRect();
  const scale = box.width / ui.world.clientWidth;
  return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
}

function lockArea(point, aim, floor) {
  const die = game.dice[game.selected];
  if (cardAreaSector(floor, point, aim, die.card, die.unit).radius < 8) return false;
  const route = plannedRoute(floor);
  const { corner } = route;
  const order = corner && distanceToPath(floor, route.start, corner, point) > 1e-6
    ? floorDistance(floor, route.start, corner) + floorDistance(floor, corner, point)
    : floorDistance(floor, route.start, point);
  die.area = { point, aim, order, probeTarget:probeParty?.active.e };
  game.draft = null;
  game.selected = null;
  return true;
}

function enemyDieAt({ x, y }, tolerance = 0) {
  const direct = document.elementFromPoint(x, y)?.closest("#enemy .die:not(:disabled)");
  if (direct || !tolerance) return direct;
  let nearest;
  let gap = tolerance;
  for (const button of ui.enemy.querySelectorAll(".die:not(:disabled)")) {
    const box = button.getBoundingClientRect();
    const distance = Math.hypot(x - clamp(x, box.left, box.right), y - clamp(y, box.top, box.bottom));
    if (distance < gap) {
      gap = distance;
      nearest = button;
    }
  }
  return nearest;
}

function areaBounds(floor, unitId, position = game.units[unitId].position) {
  const { x, y } = floorPoint(floor, position);
  const avatar = fighterFor({ unit: unitId }).querySelector(".avatar");
  const halfWidth = avatar.offsetWidth / 2;
  return { left: x - halfWidth, right: x + halfWidth, top: y - avatar.offsetHeight, bottom: y };
}

function areaTargetAim(floor, unitId, position = game.units[unitId].position) {
  const { x, y } = floorPoint(floor, position);
  // Enemy plans are created before this round's fighter sprites are rendered.
  return aimPoint(floor, x, y - 98 * floor.sceneScale);
}

function areaReleaseHeight(card, unitId) {
  const fighter = fighterFor({ unit: unitId });
  const gun = card.weapon === "gun";
  const character = game.units[unitId].character;
  const frame = fighter.querySelector(gun ? '[data-frame="shoot"]' : character === "claude" ? '[data-frame="area"]' : '[data-frame="attack"]');
  const style = getComputedStyle(frame);
  const scale = Number.parseFloat(style.getPropertyValue("--pose-scale")) || 1;
  const anchor = (Number.parseFloat(style.getPropertyValue("--anchor-y")) || 0) / 100;
  const release = gun || character === "claude" ? characters[character].muzzle[1] : .3;
  return fighter.querySelector(".avatar").offsetHeight * scale * (1 - anchor - release);
}

function cardAreaSector(floor, point, aim, card, unitId) {
  const sector = areaSector(floor, point, aim, card.angle, areaReleaseHeight(card, unitId));
  if (card.ultimate === "star") sector.radius = Math.hypot(ui.world.clientWidth, ui.world.clientHeight);
  return sector;
}

function drawMoveRoute(ctx, floor, route, preview = false) {
  const start = floorPoint(floor, route.start);
  const end = floorPoint(floor, route.end);
  ctx.save();
  ctx.strokeStyle = preview ? "#fff5dc" : "#ffe3a1";
  ctx.lineWidth = preview ? 2.5 : 3;
  ctx.lineCap = "round";
  ctx.shadowColor = "#14191f";
  ctx.shadowBlur = 5;
  ctx.setLineDash([9, 5]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  if (route.corner) {
    const corner = floorPoint(floor, route.corner);
    ctx.lineTo(corner.x, corner.y);
  }
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

function drawAreaPlan(ctx, floor, point, aim, card) {
  if (!point) return;
  ctx.save();
  const root = floorPoint(floor, point);
  const sector = cardAreaSector(floor, point, aim ?? point, card, "a");
  ctx.strokeStyle = "#fff0bd";
  ctx.fillStyle = "#fff0bd";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(sector.x, sector.y);
  ctx.stroke();
  for (const marker of [root, sector]) {
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (aim) {
    const { x, y, angle, halfAngle, radius } = sector;
    const target = areaBounds(floor, "e");
    const hit = Number.isFinite(areaHitDistance(sector, target));
    ctx.strokeStyle = hit ? "#a9ffcf" : "#ffe3a1";
    ctx.fillStyle = hit ? "#81f1ae48" : "#ffca6544";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius, angle - halfAngle, angle + halfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hit) ctx.strokeRect(target.left, target.top, target.right - target.left, target.bottom - target.top);
  }
  ctx.restore();
}

function paintAim() {
  if (pausedAt !== null) return;
  if (!game || ui.arena.hidden || profile.open) {
    ui.aim.hidden = true;
    return;
  }
  const moving = game.phase === "planning" && (game.aimingMove || (aimDrag?.moving && aimDrag.moved));
  const source = moving ? null : aimSource();
  const area = moving ? null : areaDraft();
  ui.aim.hidden = !((area || ((source || moving) && pointer)) && !ui.history.open && ui.menu.hidden);
  if (ui.aim.hidden) return;

  const { box, ctx } = canvasFrame(ui.aim);
  if (area) {
    const world = ui.world.getBoundingClientRect();
    const floor = battleFloor();
    const route = plannedRoute(floor);
    const cursor = pointer && worldPoint(pointer.x, pointer.y);
    const origin = area.point ?? (aimDrag?.area === area ? aimDrag.point : null);
    const point = origin ?? (cursor && nearestRoutePoint(floor, route, cursor));
    const aim = origin && cursor && aimPoint(floor, cursor.x, cursor.y);
    ctx.translate(world.left - box.left, world.top - box.top);
    const scale = world.width / ui.world.clientWidth;
    ctx.scale(scale, scale);
    drawMoveRoute(ctx, floor, route);
    drawAreaPlan(ctx, floor, point, aim, game.dice[game.selected].card);
    return;
  }
  const destination = moving ? movePoint(pointer.x, pointer.y) : null;
  if (destination) {
    const world = ui.world.getBoundingClientRect();
    const floor = battleFloor();
    ctx.save();
    ctx.translate(world.left - box.left, world.top - box.top);
    const scale = world.width / ui.world.clientWidth;
    ctx.scale(scale, scale);
    drawMoveRoute(ctx, floor, plannedRoute(floor, destination), true);
    ctx.restore();
  }
  const origin = ui.world.querySelector(moving ? ".move-die" : `[data-die="${source.id}"]`).getBoundingClientRect();
  const x0 = origin.left + origin.width / 2 - box.left;
  const y0 = origin.top + origin.height / 2 - box.top;
  const x1 = pointer.x - box.left;
  const y1 = pointer.y - box.top;
  const travel = Math.hypot(x1 - x0, y1 - y0);
  if (travel < 12) return;
  const target = moving ? null : enemyDieAt(pointer, aimDrag ? 12 : 0);
  const enemy = target ? game.dice[target.dataset.die] : null;
  const willClash = source && enemy?.card && plannedClash(makePlan(enemy.id), source.id, enemy.id);
  const color = moving ? (destination ? "#fff5dc" : "#b8b5ac")
    : enemy && targetOwner(enemy.id, source) ? "#d8a2a0" : willClash ? "#ffd790" : "#94f2d8";
  const midX = (x0 + x1) / 2;
  const midY = (y0 + y1) / 2 - Math.min(55, travel * .18);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(midX, midY, x1, y1);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.shadowColor = "#101919";
  ctx.shadowBlur = 7;
  ctx.stroke();
  arrowhead(ctx, x1, y1, Math.atan2(y1 - midY, x1 - midX), 12);
}

function movePoint(clientX, clientY) {
  if (document.elementFromPoint(clientX, clientY)?.closest("button, #hand-panel")) return null;
  const floor = battleFloor();
  const cursor = worldPoint(clientX, clientY);
  const { x, y } = aimPoint(floor, cursor.x, cursor.y);
  return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
}

function commitMove(point) {
  if (game.draft) restoreDraft();
  if (point.x !== game.moveTarget?.x || point.y !== game.moveTarget?.y) {
    for (const die of game.allies.filter(die => die.area)) Object.assign(die, { card: null, area: null });
  }
  game.moveTarget = point;
  game.aimingMove = false;
  game.selected = null;
  game.peek = null;
  render();
}

function paintLinks() {
  const { box, ctx } = canvasFrame(ui.links);
  if (game.phase !== "planning") return;
  const locked = game.allies.filter(die => die.area);
  if (game.moveTarget) {
    const floor = battleFloor();
    const scale = box.width / ui.links.clientWidth;
    ctx.save();
    ctx.scale(scale, scale);
    if (!areaDraft()) drawMoveRoute(ctx, floor, plannedRoute(floor));
    for (const { area, card } of locked) drawAreaPlan(ctx, floor, area.point, area.aim, card);
    ctx.restore();
  }
  const source = aimSource();
  const projection = source && game.peek && !targetOwner(game.peek, source) ? game.peek : null;
  const actions = probeParty ? probePlans(projection) : makePlan(projection);
  const styles = { enemy: "#ffa39d", ally: "#83e2c9", clash: "#fbcb7f" };

  function arrow(id, targetId, kind, index, label, projected) {
    const bounds = key => ui.arena.querySelector(`[data-die="${key}"]`)?.getBoundingClientRect();
    const from = bounds(id);
    const to = bounds(targetId);
    if (!from || !to) return;
    const direction = from.left < to.left ? 1 : -1;
    const startX = from.left + from.width / 2 - box.left;
    const endX = to.left + to.width / 2 - box.left;
    const startY = from.top - box.top - 2;
    const endY = to.top - box.top - 2;
    const midX = (startX + endX) / 2;
    const arcY = Math.min(startY, endY) - (kind === "clash" ? 62 : 42) - index * 12;
    const midY = compactLandscape.matches ? Math.max(18, arcY) : arcY;
    const controlX = Math.min(52, Math.abs(endX - startX) * .25) * direction;
    const angle = Math.atan2(endY - midY, controlX);
    ctx.beginPath();
    ctx.setLineDash(projected ? [7, 4] : kind === "enemy" ? [6, 5] : []);
    ctx.lineWidth = kind === "clash" ? 3 : 2;
    ctx.strokeStyle = styles[kind];
    ctx.shadowColor = "#071012";
    ctx.shadowBlur = 5;
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(startX + controlX, midY, endX - controlX, midY, endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = styles[kind];
    arrowhead(ctx, endX, endY, angle, 9);
    if (label) {
      const labelY = (startY + endY + midY * 6) / 8;
      ctx.shadowBlur = 0;
      ctx.font = '700 13px "Microsoft YaHei", system-ui, sans-serif';
      const width = ctx.measureText(label).width + 16;
      ctx.fillStyle = "#181a19";
      ctx.fillRect(midX - width / 2, labelY - 10, width, 20);
      ctx.fillStyle = styles[kind];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, midX, labelY);
    }
  }

  actions.forEach(({ die, opponent }, index) => {
    if (die.area) return;
    const projected = projection && die.id === source.id;
    ctx.globalAlpha = projection && !projected ? .52 : 1;
    if (opponent) {
      const label = battleText(projected ? `预览 · ${actionType({ opponent })}` : actionType({ opponent }));
      arrow(die.id, opponent.id, "clash", index, label, projected);
    } else arrow(die.id, die.target, die.unit === "e" ? "enemy" : "ally", index, null, projected);
  });
  ctx.globalAlpha = 1;
}

const tutorialSteps = {
  opening: ["速度骰决定交锋顺序，点我方亮起的骰子打开手牌。", "Speed dice set the turn order. Select a highlighted die to open your hand."],
  pursuit: ["选一张带双箭头的追击牌。左上角是注意力消耗。「攻」是攻击骰，「防」是防御骰，旁边的数字是点数范围。卡牌骰从左到右投掷。", "Choose a pursuit card marked with two arrows. The top-left number is its focus cost. Strike and Defense dice show their roll ranges and roll from left to right."],
  target: ["点击亮起的敌方骰，或拖动箭头选中它。对上有牌的速度骰时，双方会按牌面顺序拼点。「拼点削弱」的层数会从卡牌骰的上下限各扣除，牌面已显示调整后的点数范围。", "Click a highlighted enemy die or drag the arrow to it. If it has a card, your dice clash in card order. Each Dice Penalty stack lowers both ends of a card die's range by one. Cards show the adjusted ranges."],
  move: ["把白色移动骰拖向地面，或点选它再选目的地。", "Drag the white move die to the floor, or select it and choose a destination."],
  destination: ["点地毯上的空地，放下移动标记。", "Click an open spot on the carpet to set a destination."],
  secondDie: ["点另一颗我方速度骰，给它布置一张范围牌。", "Select the other player speed die and assign an area card."],
  area: ["选一张范围牌。先安排移动路线，再指定沿途的施放位置。范围牌靠地面上的扇形瞄准。", "Choose an area card. Plan your movement first, then pick a release point along the route. Aim the sector on the ground."],
  castPoint: ["点击高亮路线选施放位置，或按住路线直接拖出扇形。角色会先走到这个位置，再从这里出招。", "Click the highlighted route to select a release point, or press and drag from the route. Your fighter moves to this point before attacking."],
  sector: ["把扇形转向敌人，松手或点击锁定。命中会按出招时的敌方站位判断，留意敌方的移动路线。", "Turn the sector toward the enemy, then release or click to lock it. The attack checks where the enemy is at release, so watch their movement route."],
  resolve: ["点顶部的时钟结算。范围牌会在移动途中释放，并先于我方追击牌。", "Select the clock to resolve. The area attack fires during movement, before your pursuit card."],
  combat: ["红条是体力，黄条是状态。黄色状态条归零会进入无措，骰子伤害翻倍，再按每层偏移增加 3.5%。寒意单独结算。蓝色护盾先吸收基础伤害，伤害加成只作用于穿过护盾的部分。", "Red is HP and yellow is Poise. Running out of Poise causes stagger, doubling dice damage and then adding 3.5% per Displacement stack. Chill resolves separately. Blue shield absorbs base damage before bonuses apply to the portion that reaches HP."],
  gunMove: ["敌方骰子上的枪形标志表示这回合会开枪。只用白色移动骰，往侧方换位，躲开瞄准你原位的一枪。", "The gun icon marks an incoming shot. Use only the white move die and move sideways to leave the firing line."],
  gunDestination: ["选一块偏离原位置的空地。若时钟还未亮起，就把目的地选得更靠侧边。", "Pick a spot to the side. If the clock stays disabled, choose a spot farther off the firing line."],
  gunMoveResolve: ["点时钟。只安排移动时，你会在敌方开枪前先离开射界。", "Select the clock. With movement alone queued, you leave the firing line before the shot."],
  gunGuard: ["这次留在原地。给一颗速度骰安排带「防」的追击卡，并瞄准带枪形标志的敌方骰。", "Stay put this time. Assign a pursuit card with a Defense die and target the enemy die marked with a gun."],
  gunGuardResolve: ["点时钟。敌方先开枪，已安排的防御骰会自动投掷。只有点数高于枪骰，才能挡下这一发。", "Select the clock. The enemy shoots first. Your queued Defense die rolls automatically and must beat the shot to stop it."],
  freePlay: [`每回合最多补 ${roundDrawCount} 张牌，手牌上限 ${handLimit} 张。每回合恢复 ${attentionRecovery} 点注意力，上限 ${attentionCap}。`, `Draw up to ${roundDrawCount} cards per round, with a hand limit of ${handLimit}. Regain ${attentionRecovery} focus per round, up to ${attentionCap}.`],
  finished: ["本场教程结束。可以从左上角菜单重新开始，或返回主菜单。", "This tutorial battle is over. Use the menu to restart or return to the title."],
};

function tutorialPlanReady() {
  if (game.round === 2) {
    if (!game.moveTarget || game.allies.some(die => die.card)) return false;
    const floor = battleFloor();
    const { area, card } = game.dice.x;
    const sector = cardAreaSector(floor, game.enemyMove, area.aim, card, "e");
    const destination = plannedRoute(floor, game.moveTarget, game.enemyMove).end;
    return !Number.isFinite(areaHitDistance(sector, areaBounds(floor, "a", destination)));
  }
  if (game.round === 3) {
    return !game.moveTarget && game.allies.some(die => die.target === "x" && die.card?.dice.some(spec => spec.type === "guard"));
  }
  return game.moveTarget && game.allies.some(die => die.area) && game.allies.some(die => die.target);
}

function renderTutorial() {
  const guide = ui["tutorial-guide"];
  guide.hidden = !game.tutorial;
  if (guide.hidden) return;
  ui.arena.querySelectorAll(".tutorial-focus").forEach(element => element.classList.remove("tutorial-focus"));
  const selected = game.dice[game.selected];
  const pursuit = game.allies.find(die => die.target);
  const area = game.allies.find(die => die.area);
  const draft = areaDraft();
  let step, highlight;
  if (game.phase === "finished") step = "finished";
  else if (game.phase !== "planning") step = "combat";
  else if (game.round === 2) {
    if (tutorialPlanReady()) [step, highlight] = ["gunMoveResolve", "#advance"];
    else if (game.aimingMove || game.moveTarget) step = "gunDestination";
    else [step, highlight] = ["gunMove", "#allies .move-die"];
  } else if (game.round === 3) {
    if (tutorialPlanReady()) [step, highlight] = ["gunGuardResolve", "#advance"];
    else [step, highlight] = ["gunGuard", aimSource() ? '#enemy [data-die="x"]'
      : selected ? "#hand .card:has([data-kind=guard]):has(.card-select:enabled)" : "#allies [data-die]:not(:disabled)"];
  } else if (game.round > 3) step = "freePlay";
  else if (game.aimingMove) step = "destination";
  else if (draft) step = draft.point ? "sector" : "castPoint";
  else if (aimSource()) [step, highlight] = ["target", "#enemy .targetable"];
  else if (!pursuit) {
    [step, highlight] = selected && selected !== area
      ? ["pursuit", "#hand .card:has(.pursuit-mark):has(.card-select:enabled)"]
      : ["opening", "#allies [data-die]:not(:disabled)"];
  } else if (!game.moveTarget) [step, highlight] = ["move", ".move-die"];
  else if (!area) {
    [step, highlight] = selected && selected !== pursuit
      ? ["area", "#hand .card:has(.area-mark):has(.card-select:enabled)"]
      : ["secondDie", `#allies [data-die]:not([data-die="${pursuit.id}"])`];
  } else [step, highlight] = ["resolve", "#advance"];
  const english = settings.language === "en";
  const label = english ? "Tutorial · Easy" : "教程 · 简单";
  const message = tutorialSteps[step][english ? 1 : 0];
  if (ui["tutorial-heading"].textContent !== label) ui["tutorial-heading"].textContent = label;
  if (ui["tutorial-message"].textContent !== message) ui["tutorial-message"].textContent = message;
  if (highlight) ui.arena.querySelectorAll(highlight).forEach(element => element.classList.add("tutorial-focus"));
}

function render() {
  const focus = document.activeElement?.dataset;
  const previousControls = ui.allies.querySelector(".fighter-controls");
  const previousControlsTransform = previousControls?.getAnimations().length
    ? getComputedStyle(previousControls).transform : previousControls?.style.transform;
  if (probeParty) {
    for (const [container,members] of [[ui.allies,probeParty.allies],[ui.enemy,probeParty.enemies]]) {
      const old = new Map([...container.children].map(fighter => [fighter.dataset.member,fighter]));
      container.replaceChildren(...members.map(member => {
        const id = probeDisplayId(member);
        const fighter = renderUnit(id,member.dice,member);
        const previous = old.get(member.id);
        if (previous) fighter.append(...previous.querySelectorAll(".damage-number, .influence-popup"));
        return fighter;
      }));
      for (const member of members) refreshVitals({unit:probeDisplayId(member)});
    }
  } else {
    const enemy = renderUnit("e", game.enemies);
    const ally = renderUnit("a", game.allies);
    for (const [container, fighter] of [[ui.enemy, enemy], [ui.allies, ally]]) {
      fighter.append(...container.querySelectorAll(".damage-number, .influence-popup"));
    }
    ui.enemy.replaceChildren(enemy);
    if (previousControlsTransform) ally.querySelector(".fighter-controls").style.transform = previousControlsTransform;
    ui.allies.replaceChildren(ally);
    refreshVitals(game.dice.a);
    refreshVitals(game.dice.x);
  }
  renderHand();
  ui.result.hidden = game.phase !== "finished";
  ui["result-title"].textContent = battleOutcome();
  for (const id of ["allies", "enemy", "hand-panel", "result"]) battleLabels(ui[id]);

  const planning = game.phase === "planning";
  const incomplete = planning && allProbeDice("a").some(move => move.card && !move.target && !move.area);
  ui.advance.hidden = !planning;
  ui["auto-plan"].hidden = !planning;
  ui.advance.disabled = incomplete || game.aimingMove || !planning
    || (game.tutorial && game.round <= 3 && !tutorialPlanReady());
  renderTutorial();
  ui.arena.classList.toggle("aiming-move", Boolean(game.aimingMove) && planning);
  ui.arena.classList.toggle("aiming-card", Boolean(aimSource() || areaDraft()));

  const selector = focus?.die ? `[data-die="${focus.die}"]`
    : focus?.cardChoice ? `[data-card-choice="${focus.cardChoice}"]`
      : focus?.profileUnit ? `[data-profile-unit="${focus.profileUnit}"]` : null;
  if (selector) document.querySelector(`${selector}:not(:disabled)`)?.focus({ preventScroll: true });
  renderGround();
  paintLinks();
  paintAim();
  renderProbeRoster();
}

let clockTouch = null;
ui.advance.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch" && event.isPrimary && !ui.advance.disabled) {
    clockTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
});
ui.advance.addEventListener("pointercancel", () => { clockTouch = null; });
ui.advance.addEventListener("pointerup", event => {
  if (event.pointerId !== clockTouch?.id) return;
  const { x, y } = clockTouch;
  clockTouch = null;
  if (Math.hypot(event.clientX - x, event.clientY - y) < 10 &&
      ui.advance.contains(document.elementFromPoint(event.clientX, event.clientY))) {
    advance();
  }
});
ui.advance.addEventListener("click", advance);
ui["battle-pause"].addEventListener("click", event => {
  event.stopPropagation();
  if (game && game.phase !== "finished") setBattlePaused(pausedAt === null);
});
function requestAutoPlan() {
  if (game?.phase !== "planning" || !ui.menu.hidden || ui.history.open || profile.open || victory.open) return;
  const planned = probeParty ? autoPlanProbeParty() : autoPlanTurn();
  if (planned) {
    ui.clash.textContent = settings.language === "en"
      ? (probeParty ? "Party cards planned. Press Space to resolve." : "Cards planned. Press Space to resolve.")
      : (probeParty ? "已为全队自动排牌。按空格结算。" : "已自动排牌。按空格结算。");
  }
}
ui["auto-plan"].addEventListener("click", requestAutoPlan);
ui.allies.addEventListener("transitionrun", ({ target, propertyName }) => {
  if (propertyName !== "transform" || !target.matches(".fighter-controls")) return;
  function repaint() {
    if (!target.isConnected || game?.phase !== "planning") return;
    if (pausedAt === null) {
      paintLinks();
      paintAim();
    }
    if (target.getAnimations().length) window.requestAnimationFrame(repaint);
  }
  repaint();
});
function setMenu(open) {
  ui.menu.hidden = !open;
  ui["menu-toggle"].setAttribute("aria-expanded", open);
  paintAim();
}
ui["menu-toggle"].addEventListener("click", () => setMenu(ui.menu.hidden));
ui.reset.addEventListener("click", () => {
  setMenu(false);
  reset();
});
ui.retarget.addEventListener("click", () => {
  const die = game.dice[game.selected];
  if (game.draft) restoreDraft();
  else beginDraft(die, die.card);
  render();
  if (aimSource()) focusEnemyDie();
});
ui["unequip-card"].addEventListener("click", () => {
  const die = game.dice[game.selected];
  if (!die?.card) return;
  const card = die.card;
  assignCard(card);
  ui.hand.querySelector(`[data-card-choice="${card.id}"]:not(:disabled)`)?.focus();
});
ui["history-button"].addEventListener("click", () => {
  setMenu(false);
  const entries=[...ui.log.children];
  paginateCompact(ui.history,entries,()=>innerHeight<500?3:innerHeight<680?5:7,entries.at(-1));
  ui.history.showModal();
  paintAim();
});
ui.history.addEventListener("close", () => {
  ui["menu-toggle"].focus({ preventScroll: true });
  paintAim();
});
function repaintPlayerCamera() {
  renderGround();
  paintLinks();
  paintAim();
}

ui.world.addEventListener("wheel", event => {
  if (game?.phase !== "planning" || !ui.menu.hidden || profile.open || ui.history.open || !event.deltaY) return;
  event.preventDefault();
  const { x, y } = worldPoint(event.clientX, event.clientY);
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? ui.world.clientHeight : 1);
  const zoom = clamp(playerCamera.zoom * Math.exp(-delta * .002), 1, 2.5);
  playerCamera.x += x * (playerCamera.zoom - zoom);
  playerCamera.y += y * (playerCamera.zoom - zoom);
  playerCamera.zoom = zoom;
  repaintPlayerCamera();
}, { passive: false });
ui.world.addEventListener("dragstart", event => {
  if (cameraDrag) event.preventDefault();
});

ui.arena.addEventListener("pointerdown", event => {
  if (pausedAt !== null || !event.isPrimary) return;
  suppressAimClick = false;
  if (event.button !== 0 || aimDrag || game?.phase !== "planning" || ui.history.open || !ui.menu.hidden ||
      event.target.closest("#hand-panel, .battle-menu, .battle-action, .influence-help")) return;
  if (event.pointerType === "mouse" && playerCamera.zoom > 1 && ui.world.contains(event.target)
      && !event.target.closest("button:not(.sprite-avatar)")) {
    cameraDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    return;
  }
  const moving = Boolean(game.aimingMove || event.target.closest("#allies .move-die:not(:disabled)"));
  if (moving && event.target.closest("button:not(.move-die)")) return;
  if (moving && probeParty && event.target.closest(".move-die")) {
    const memberId = event.target.closest(".fighter")?.dataset.member;
    activateProbeMember(probeParty.allies.find(member => member.id === memberId));
  }
  if (!moving && event.pointerType !== "touch") return;
  const source = moving ? null : aimSource();
  const area = moving ? null : areaDraft();
  if (!moving && !source && !area) return;
  const start = { x: event.clientX, y: event.clientY };
  let point;
  if (area) {
    const floor = battleFloor();
    point = area.point ?? nearestRoutePoint(floor, plannedRoute(floor), worldPoint(start.x, start.y));
    if (!point) return;
  }
  aimDrag = { id: event.pointerId, start, moving, source, area, point, moved: false };
  pointer = null;
  paintAim();
});
window.addEventListener("pointerup", event => {
  if (pausedAt !== null) return;
  if (cameraDrag?.id === event.pointerId) {
    suppressAimClick = cameraDrag.moved;
    cameraDrag = null;
    ui.arena.classList.remove("dragging-camera");
    return;
  }
  if (aimDrag?.id !== event.pointerId) return;
  const { start, moving, source, area, point, moved } = aimDrag;
  aimDrag = null;
  pointer = null;
  if (!moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) {
    paintAim();
    return;
  }
  suppressAimClick = true;
  if (game?.phase === "planning" && ui.menu.hidden && !ui.history.open) {
    if (moving) {
      const destination = movePoint(event.clientX, event.clientY);
      if (destination) {
        commitMove(destination);
        return;
      }
    } else if (area && area === areaDraft()) {
      const floor = battleFloor();
      const cursor = worldPoint(event.clientX, event.clientY);
      const aim = aimPoint(floor, cursor.x, cursor.y);
      if (lockArea(point, aim, floor)) {
        render();
        return;
      }
    } else if (source && source === aimSource()) {
      const target = enemyDieAt({ x: event.clientX, y: event.clientY }, 12);
      if (target) {
        inspectEnemy(target.dataset.die);
        return;
      }
    }
  }
  paintAim();
});
window.addEventListener("pointercancel", event => {
  if (cameraDrag?.id === event.pointerId) {
    cameraDrag = null;
    ui.arena.classList.remove("dragging-camera");
  }
  if (aimDrag?.id !== event.pointerId) return;
  aimDrag = null;
  pointer = null;
  paintAim();
});
ui.arena.addEventListener("click", event => {
  if (event.target.closest("#battle-pause")) return;
  if (pausedAt !== null) {
    event.stopImmediatePropagation();
    return;
  }
  if (suppressAimClick && event.detail > 0) {
    suppressAimClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  const area = areaDraft();
  if (!area || !ui.menu.hidden || event.target.closest("#hand-panel, .battle-menu, .battle-action, #allies .die, .influence-help")) return;
  event.stopPropagation();
  if (event.detail === 0 && event.target.closest(".sprite-avatar")) return;
  const floor = battleFloor();
  const cursor = worldPoint(event.clientX, event.clientY);
  if (!area.point) {
    area.point = nearestRoutePoint(floor, plannedRoute(floor), cursor);
  } else {
    const aim = aimPoint(floor, cursor.x, cursor.y);
    if (!lockArea(area.point, aim, floor)) return;
  }
  render();
}, true);
ui.arena.addEventListener("click", event => {
  if (!ui.menu.hidden && !event.target.closest(".battle-menu")) setMenu(false);
  if (event.target.closest("button, #hand-panel")) return;
  if (game.phase === "planning" && game.aimingMove) {
    const point = movePoint(event.clientX, event.clientY);
    if (point) commitMove(point);
    return;
  }
  dismissPlanning();
});
window.addEventListener("pointermove", event => {
  if (pausedAt !== null || !game || ui.arena.hidden || profile.open || influenceHelpDialog.open) return;
  if (cameraDrag?.id === event.pointerId && (event.buttons & 1)) {
    const dx = event.clientX - cameraDrag.x;
    const dy = event.clientY - cameraDrag.y;
    if (!cameraDrag.moved && Math.hypot(dx, dy) < 5) return;
    cameraDrag.moved = true;
    cameraDrag.x = event.clientX;
    cameraDrag.y = event.clientY;
    playerCamera.x += dx;
    playerCamera.y += dy;
    ui.arena.classList.add("dragging-camera");
    pointer = { x: event.clientX, y: event.clientY };
    repaintPlayerCamera();
    return;
  }
  if (aimDrag) {
    if (aimDrag.id !== event.pointerId) return;
    aimDrag.moved ||= Math.hypot(event.clientX - aimDrag.start.x, event.clientY - aimDrag.start.y) >= 8;
    if (!aimDrag.moved) return;
  } else if (event.pointerType === "touch") return;
  pointer = { x: event.clientX, y: event.clientY };
  if (aimDrag || aimSource() || areaDraft() || game.aimingMove) paintAim();
}, { passive: true });
window.addEventListener("pointerout", event => {
  if (pausedAt !== null || aimDrag || event.relatedTarget) return;
  pointer = null;
  paintAim();
});
window.addEventListener("scroll", paintAim, { passive: true });
function dismissPlanning(slot) {
  if (game.phase !== "planning") return false;
  if (game.aimingMove) {
    game.aimingMove = false;
  } else if (game.draft) {
    restoreDraft();
  } else if (game.dice[slot]?.unit !== "e" && game.dice[slot]?.card) {
    Object.assign(game.dice[slot], { card: null, target: null, area: null });
  } else if (game.selected || game.peek) {
    game.selected = null;
  } else {
    return false;
  }
  game.peek = null;
  render();
  return true;
}

ui.arena.addEventListener("contextmenu", event => {
  if (pausedAt !== null || event.target.closest("#battle-pause")) return;
  if (aimDrag || dismissPlanning(event.target.closest("#allies .die")?.dataset.die)) event.preventDefault();
});
window.addEventListener("keydown", event => {
  if (!game || ui.arena.hidden || ui.history.open || profile.open || victory.open || influenceHelpDialog.open || event.defaultPrevented) return;
  if (pausedAt !== null || event.target === ui["battle-pause"]) return;
  if (event.key === "Escape" && !ui.menu.hidden) {
    setMenu(false);
    ui["menu-toggle"].focus({ preventScroll: true });
    return;
  }
  if (event.ctrlKey && event.key === "Enter" && !ui.advance.disabled) {
    event.preventDefault();
    ui.advance.click();
    return;
  }
  if (game.phase !== "planning" || event.ctrlKey || event.metaKey || event.altKey) return;
  if (ui.menu.hidden && !event.target.closest?.("input, select, textarea, [contenteditable]")) {
    if ((event.code === "Space" || event.key === " ") && !event.target.closest?.(".influence-help")) {
      event.preventDefault();
      if (!event.repeat && !ui.advance.disabled) ui.advance.click();
      return;
    }
    if (event.key.toLowerCase() === "p" && !event.repeat) {
      event.preventDefault();
      requestAutoPlan();
      return;
    }
  }
  if (event.key === "Escape" && dismissPlanning()) {
    event.preventDefault();
  } else if (/^[1-6]$/.test(event.key) && !ui["hand-panel"].hidden && !ui.hand.hidden) {
    const choice = ui.hand.children[Number(event.key) - 1]?.querySelector(".card-select");
    if (choice && !choice.disabled) {
      event.preventDefault();
      choice.click();
    }
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const focused = event.target.closest?.(".die");
    if (!focused) return;
    const group = focused.closest("#enemy") ? ui.enemy : ui.allies;
    const available = [...group.querySelectorAll(".die:not(:disabled)")];
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const index = available.indexOf(focused);
    if (index === -1) return;
    event.preventDefault();
    available[(index + direction + available.length) % available.length].focus({ preventScroll: true });
  }
});
const front = document.getElementById("front-screen");
front.style.setProperty("--menu-environment", `url("${imageUrl("main-menu-observatory.webp")}")`);
const frontOptions = document.getElementById("front-options");
const fullscreenToggle = document.getElementById("fullscreen-toggle");
const fullscreenHelp = document.getElementById("fullscreen-help");
const fullscreenElement = () => document.fullscreenElement ?? document.webkitFullscreenElement;
const appDisplay = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)");
function renderFullscreenToggle() {
  const active = Boolean(fullscreenElement());
  fullscreenToggle.setAttribute("aria-pressed", String(active));
  fullscreenToggle.textContent = settings.language === "en"
    ? (active ? "Exit fullscreen" : "Fullscreen")
    : (active ? "退出全屏" : "全屏");
}
function showFullscreenHelp(alreadyInstalled = false) {
  const english = settings.language === "en";
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const message = alreadyInstalled
    ? (english ? "The game is already open as a standalone app." : "游戏已经以独立网页 App 的方式打开。")
    : appleMobile
      ? (english ? "Open the game in Safari. Tap Share → Add to Home Screen, turn on Open as Web App if shown, then launch it from the home screen." : "请用 Safari 打开在线试玩版，点「分享 → 添加到主屏幕」。如果看到「作为网页 App 打开」，请开启，再从主屏幕图标打开游戏。")
      : (english ? "This browser window cannot enter fullscreen. Open the game in your regular browser and try again." : "当前窗口无法直接全屏。请用系统浏览器打开在线试玩版，再点「全屏」。");
  document.getElementById("fullscreen-help-message").textContent = message;
  if (!fullscreenHelp.open) fullscreenHelp.showModal();
}
for(const event of ["fullscreenchange","webkitfullscreenchange"])document.addEventListener(event,renderFullscreenToggle);
fullscreenToggle.addEventListener("click", async () => {
  try {
    if (fullscreenElement()) {
      const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
      if (exit) await exit.call(document);
    } else if (navigator.standalone || appDisplay.matches) {
      showFullscreenHelp(true);
    } else {
      const root=document.documentElement;
      const enter = document.fullscreenEnabled && root.requestFullscreen
        || document.webkitFullscreenEnabled && root.webkitRequestFullscreen;
      if (enter) await enter.call(root);
      else showFullscreenHelp();
    }
  } catch {
    showFullscreenHelp();
  }
  renderFullscreenToggle();
});
function resetMenuDepth() {
  front.style.removeProperty("--menu-x");
  front.style.removeProperty("--menu-y");
}
front.addEventListener("pointermove", event => {
  if (frontOptions.hidden || motion.matches || event.pointerType !== "mouse") return;
  const bounds = front.getBoundingClientRect();
  front.style.setProperty("--menu-x", ((event.clientX-bounds.left)/bounds.width-.5).toFixed(3));
  front.style.setProperty("--menu-y", ((event.clientY-bounds.top)/bounds.height-.5).toFixed(3));
});
front.addEventListener("pointerleave", resetMenuDepth);
motion.addEventListener("change", resetMenuDepth);
const galleryScreen = document.getElementById("gallery-screen");
const charactersScreen = document.getElementById("characters-screen");
const charactersOpen = document.getElementById("characters-open");
const characterChoices = [...charactersScreen.querySelectorAll("[data-character-choice]")];
const characterUse = document.getElementById("character-use");
const characterPortrait = document.getElementById("character-portrait");
const characterPortraitToggle = document.getElementById("character-portrait-toggle");
const characterAdultPortrait = document.getElementById("character-adult-portrait");
const characterMenuPortrait = document.getElementById("character-menu-portrait");
let previewCharacter = settings.character;
let previewAlternatePortrait = false;
const galleryOpen = document.getElementById("gallery-open");
const darkroomOpen = document.getElementById("darkroom-open");
const darkroomScreen = document.getElementById("darkroom-screen");
const galleryCharacterButtons = [...galleryScreen.querySelectorAll("[data-gallery-character]")];
const galleryViewer = document.getElementById("gallery-viewer");
const galleryImage = document.getElementById("gallery-image");
const galleryViewport = document.getElementById("gallery-image-viewport");
const galleryImageTitle = document.getElementById("gallery-image-title");
const galleryZoomOut = document.getElementById("gallery-zoom-out");
const galleryZoomIn = document.getElementById("gallery-zoom-in");
const galleryZoomValue = document.getElementById("gallery-zoom-value");
let galleryZoom = 1;
const difficultyScreen = document.getElementById("difficulty-screen");
const modeScreen = document.getElementById("play-mode-screen");
const expeditionMode = document.getElementById("expedition-mode");
const expeditionFrame = expeditionMode.querySelector("iframe");
const expeditionToolbar = document.getElementById("expedition-toolbar");
const expeditionPause = document.getElementById("expedition-pause");
const expeditionCheckpointKey = "aig-probe-checkpoint-v1";
let expeditionScreen = null;
let expeditionLatestState = null;
const opponentScreen = document.getElementById("opponent-screen");
const opponentList = opponentScreen.querySelector(".opponent-list");
let previewOpponent;

const startButton = document.getElementById("start-game");
const settingsPanel = document.getElementById("game-settings");
const exitScreen = document.getElementById("exit-screen");
const language = document.getElementById("language");
const ageRating = document.getElementById("age-rating");
let standardAgeRating = settings.ageRating;
const adultRatingOption = new Option("18+", "18");
const menuArtDialog = document.getElementById("menu-art-dialog");
const menuArtInputs = ["scale","x","y"].map(key=>document.getElementById("menu-art-"+key));
const menuArtOpen = document.getElementById("menu-art-open");
const localizedLabels = [...document.querySelectorAll("#front-screen [data-en], #tutorial-influences [data-en], #gallery-viewer [data-en], #victory [data-en], #influence-help-dialog [data-en], #game-console [data-en], #menu-art-dialog [data-en], #fullscreen-help [data-en]")]
  .map(element => [element, element.textContent]);
const tutorialInfluenceEffects = document.getElementById("tutorial-influence-effects");
const staticBattleText = [...document.querySelectorAll("#reset, #history-button, #return-title, #history-title, #history button")]
  .map(element => [element, element.textContent]);
const staticBattleAttributes = [...document.querySelectorAll("#arena, #arena [title], #arena [aria-label]")].flatMap(element =>
  ["title", "aria-label"].filter(name => element.hasAttribute(name)).map(name => [element, name, element.getAttribute(name)]));

function applyMenuArtLayout(layout = window.aigProgression?.menuArtLayout()) {
  for (const input of menuArtInputs) {
    const key = input.id.replace("menu-art-","");
    const value = layout?.[key];
    input.value = Number.isFinite(value) ? value : input.defaultValue;
    front.style.setProperty("--portrait-"+key, key === "scale" ? Number(input.value)/100 : input.value);
  }
}

menuArtOpen.addEventListener("click",()=>{
  applyMenuArtLayout();
  menuArtDialog.returnValue="";
  menuArtDialog.showModal();
});
menuArtDialog.addEventListener("input",()=>{
  const [scale,x,y]=menuArtInputs.map(input=>Number(input.value));
  applyMenuArtLayout({scale,x,y});
});
document.getElementById("menu-art-reset").addEventListener("click",()=>applyMenuArtLayout({}));
menuArtDialog.addEventListener("close",()=>{
  if(menuArtDialog.returnValue==="save"){
    const [scale,x,y]=menuArtInputs.map(input=>Number(input.value));
    try{window.aigProgression.saveMenuArtLayout({scale,x,y});}
    catch(error){alert(error.message);}
  }
  applyMenuArtLayout();
});

function applySettings() {
  renderFullscreenToggle();
  const english = settings.language === "en";
  document.documentElement.lang = english ? "en" : "zh-CN";
  const title = english ? "AIG Battle Test Demo" : "AIG战斗测试DEMO";
  document.title = `${title} · ${document.getElementById("game-version").textContent}`;
  language.value = settings.language;
  const adultUnlocked = window.aigProgression?.hasAdultRating()
    && (!window.aigAdultVault || window.aigAdultVault.isUnlocked());
  if (adultUnlocked) ageRating.add(adultRatingOption);
  else adultRatingOption.remove();
  settings.ageRating = adultUnlocked && window.aigProgression.usesAdultRating() ? "18" : standardAgeRating;
  ageRating.value = settings.ageRating;
  document.documentElement.dataset.ageRating = settings.ageRating;
  applyMenuArtLayout();
  menuArtOpen.hidden = settings.ageRating === "13";
  darkroomOpen.hidden = !adultUnlocked;
  const savedPortrait = window.aigProgression?.menuPortrait();
  const menuKey = Object.hasOwn(characters, savedPortrait?.character) ? savedPortrait.character : "claude";
  const menuCharacter = characters[menuKey];
  const override = savedPortrait?.variant === "adult" ? activeAdultPortrait(menuKey)
    : savedPortrait?.variant === "alternate" ? alternateCharacterPortrait(menuCharacter) : null;
  const menuSource = override ?? menuCharacter.displayPortrait ?? menuCharacter.portrait;
  const menuPortrait = menuSource === "portraits/claude.png" ? "portraits/claude-menu.webp" : menuSource;
  if (menuPortrait && settings.ageRating !== "13") {
    front.style.setProperty("--menu-portrait", `url("${imageUrl(menuPortrait)}")`);
  } else {
    front.style.removeProperty("--menu-portrait");
  }
  for (const [element, chinese] of localizedLabels) element.textContent = english ? element.dataset.en : chinese;
  tutorialInfluenceEffects.replaceChildren(...Object.keys(influenceNames).flatMap(key => {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.innerHTML = influenceLabel(key);
    description.append(influenceText(influenceDetails[key][english ? 1 : 0]));
    return [term, description];
  }));
  for (const [element, text] of staticBattleText) element.textContent = battleText(text);
  for (const [element, name, value] of staticBattleAttributes) element.setAttribute(name, battleText(value));
}

let startRequest = 0;

function recordHealthChange() {
  const hp = side => {
    if (!probeParty) return game.units[side].hp;
    return probeParty[side === "a" ? "allies" : "enemies"].reduce((sum,member) => sum+member.unit.hp,0);
  };
  const sample = { round: game.round, a: hp("a"), e: hp("e") };
  const previous = game.healthHistory.at(-1);
  if (!previous || previous.a !== sample.a || previous.e !== sample.e) game.healthHistory.push(sample);
}

function drawVictoryCharts() {
  if (!victory.open || !game) return;
  const english = settings.language === "en";
  const format = new Intl.NumberFormat(english ? "en" : "zh-CN");
  const history = game.healthHistory;
  for (const figure of victory.querySelectorAll(".victory-charts figure")) {
    const side = figure.dataset.side;
    const unit = game.units[side];
    const canvas = figure.querySelector("canvas");
    const first = history[0][side], last = history.at(-1)[side];
    figure.querySelector("figcaption span").textContent = format.format(first) + " → " + format.format(last);
    canvas.setAttribute("aria-label", (english ? "HP " : "体力 ") + format.format(first) + " → " + format.format(last));
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) continue;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const left = 49, right = width - 12, top = 12, bottom = height - 24;
    const max = probeParty ? Math.max(first,probeParty[side === "a" ? "allies" : "enemies"].reduce((total,member) => total+member.unit.maxHp,0)) : unit.maxHp;
    ctx.font = "11px system-ui";
    ctx.fillStyle = "#b8bdc8";
    ctx.strokeStyle = "#c6cce52b";
    ctx.textAlign = "right";
    for (const fraction of [0,.5,1]) {
      const y = bottom - fraction * (bottom - top);
      ctx.fillText(format.format(Math.round(max * fraction)),left - 6,y + 4);
      ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.fillText(english ? "Start" : "开场",left,bottom + 17);
    ctx.textAlign = "right";
    ctx.fillText(english ? "Round " + game.round : "第 " + game.round + " 回合",right,bottom + 17);
    ctx.strokeStyle = ctx.fillStyle = side === "a" ? "#82d9ce" : "#f2a384";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    const values = history.length === 1 ? [first,first] : history.map(sample => sample[side]);
    values.forEach((hp,index) => {
      const x = left + index / (values.length - 1) * (right - left);
      const y = bottom - hp / max * (bottom - top);
      if(index)ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    });
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(right,bottom - last / max * (bottom - top),3,0,Math.PI * 2);
    ctx.fill();
  }
}

function showVictory() {
  recordHealthChange();
  const featured = game.units.a.hp || !game.units.e.hp ? game.units.a : game.units.e;
  const character = characters[featured.character];
  victory.dataset.character = featured.character;
  document.getElementById("victory-title").textContent = battleText(battleOutcome());
  document.getElementById("victory-portrait").src = imageUrl(activeAdultPortrait(featured.character) ?? character.victoryPortrait ?? character.portrait);
  document.getElementById("victory-character").textContent = battleText(character.name);
  document.getElementById("victory-rounds").textContent = game.round;
  document.getElementById("victory-hp").textContent = `${featured.hp} / ${featured.maxHp}`;
  document.getElementById("victory-damage").textContent = game.damageDealt.toLocaleString(settings.language === "en" ? "en" : "zh-CN");
  victory.showModal();
  drawVictoryCharts();
}

new ResizeObserver(drawVictoryCharts).observe(victory);

document.getElementById("victory-replay").addEventListener("click", () => {
  victory.close();
  reset();
});
document.getElementById("victory-menu").addEventListener("click", () => {
  victory.close();
  if (nativeProbe) {
    sendNativeProbeResult(game.units.a.hp > 0 && game.units.e.hp === 0);
    return;
  }
  showFront();
  startButton.focus();
});

const frontBackButtons = Object.fromEntries(Object.entries({
  mode:"mode-back", "probe-home":"probe-home-back", characters:"characters-back",
  gallery:"gallery-back", opponent:"opponent-back", difficulty:"difficulty-back",
  settings:"settings-back", exit:"exit-back", progression:"progression-back",
  darkroom:"darkroom-back",
}).map(([panel,id]) => {
  const button = document.getElementById(id);
  button.hidden = true;
  button.classList.add("front-back");
  front.prepend(button);
  return [panel,button];
}));

function showFront(panel = "menu") {
  for (const [name,button] of Object.entries(frontBackButtons)) button.hidden = name !== panel;
  startRequest++;
  game?.controller.abort();
  stopActionSounds();
  setBattlePaused(false);
  clearScene({ clearPopups: true });
  game = null;
  ui.arena.hidden = true;
  ui["round-banner"].hidden = true;
  ui.aim.hidden = true;
  front.hidden = false;
  frontOptions.hidden = panel !== "menu";
  resetMenuDepth();
  galleryScreen.hidden = panel !== "gallery";
  darkroomScreen.hidden = panel !== "darkroom";
  charactersScreen.hidden = panel !== "characters";
  difficultyScreen.hidden = panel !== "difficulty";
  modeScreen.hidden = panel !== "mode";
  document.getElementById("probe-home").hidden = panel !== "probe-home";
  expeditionMode.hidden = panel !== "expedition";
  opponentScreen.hidden = panel !== "opponent";
  settingsPanel.hidden = panel !== "settings";
  exitScreen.hidden = panel !== "exit";
  document.getElementById("progression-screen").hidden = panel !== "progression";
  if (panel === "menu") window.aigProgression?.showBattleReward();
}

function setGalleryZoom(scale) {
  const ratio = scale / galleryZoom;
  const halfWidth = galleryViewport.clientWidth / 2;
  const halfHeight = galleryViewport.clientHeight / 2;
  const left = (galleryViewport.scrollLeft + halfWidth) * ratio - halfWidth;
  const top = (galleryViewport.scrollTop + halfHeight) * ratio - halfHeight;
  galleryZoom = scale;
  const percent = `${scale * 100}%`;
  galleryImage.style.setProperty("--gallery-scale", percent);
  galleryZoomValue.textContent = percent;
  galleryZoomOut.disabled = scale === 1;
  galleryZoomIn.disabled = scale === 4;
  galleryViewport.scrollTo(left, top);
}

const compactPagers = new Map();
function paginateCompact(host, items, perPage, selected) {
  host.querySelector(":scope > .compact-pager")?.remove();
  const nav=document.createElement("div");
  nav.className="compact-pager";
  const previous=document.createElement("button"), next=document.createElement("button"), count=document.createElement("span");
  previous.type=next.type="button";
  previous.className=next.className="quiet";
  previous.textContent="‹"; next.textContent="›";
  const english=settings.language==="en";
  previous.setAttribute("aria-label",english ? "Previous page" : "上一页");
  next.setAttribute("aria-label",english ? "Next page" : "下一页");
  count.setAttribute("aria-live","polite");
  nav.append(previous,count,next);
  host.append(nav);
  let first=Math.max(0,items.indexOf(selected));
  const update=direction=>{
    const size=perPage();
    const total=Math.max(1,Math.ceil(items.length/size));
    const page=Math.min(total-1,Math.max(0,Math.floor(first/size)+direction));
    first=page*size;
    items.forEach((item,index)=>item.toggleAttribute("data-compact-page-hidden",index<first||index>=first+size));
    count.textContent=(page+1)+" / "+total;
    nav.hidden=total<2;
    previous.disabled=page===0;
    next.disabled=page===total-1;
  };
  previous.onclick=()=>update(-1);
  next.onclick=()=>update(1);
  for(const tracked of compactPagers.keys())if(!tracked.isConnected)compactPagers.delete(tracked);
  compactPagers.set(host,update);
  update(0);
}
window.addEventListener("resize",()=>{
  for(const [host,update] of compactPagers){
    if(host.isConnected)update(0);
    else compactPagers.delete(host);
  }
});
const compactRows = () => innerHeight<350 ? 1 : innerHeight<500 ? 2 : innerHeight<680 ? 3 : 5;

function selectGalleryCharacter(character) {
  const english = settings.language === "en";
  const translated = labels => labels[english ? 1 : 0];
  for (const button of galleryCharacterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.galleryCharacter === character));
  }
  const definition = characters[character];
  const portraits = [
    [imageUrl(definition.portrait), english ? "In-game portrait" : "游戏立绘"],
  ];
  const galleryPortrait = adultDisplayPortrait(character);
  if (galleryPortrait) portraits.push([imageUrl(galleryPortrait), english ? "18+ portrait" : "18+ 立绘"]);
  const victoryPortrait = definition.victoryPortrait;
  if (victoryPortrait) portraits.push([imageUrl(victoryPortrait), english ? "Victory portrait" : "结算立绘"]);
  const frames = Array.from(characterSprite(character).children)
    .filter(image => character !== "gemini" || image.dataset.frame !== "slash")
    .map(image => [
    image.src, translated(character === "gemini" && image.dataset.frame === "clash" ? ["拼点", "Clash"]
      : character === "gemini" && image.dataset.frame === "area" ? ["横斩", "Horizontal slash"]
      : image.dataset.frame === "attack" && definition.attackSprite
      ? ["直刺", "Thrust"] : galleryPoseLabels[image.dataset.frame]),
  ]);
  document.getElementById("gallery-frames").parentElement.hidden = frames.length === 0;
  for (const [group, items] of [["portraits", portraits], ["frames", frames]]) {
    const grid = document.getElementById(`gallery-${group}`);
    grid.replaceChildren(...items.map(([source, label]) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-card";
      card.disabled = settings.ageRating === "13" && group === "portraits";
      const thumbnail = new Image();
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.src = source;
      const caption = document.createElement("span");
      caption.textContent = label;
      card.append(thumbnail, caption);
      card.addEventListener("click", () => {
        galleryImageTitle.textContent = `${battleText(definition.name)} · ${label}`;
        galleryImage.src = source;
        galleryImage.alt = galleryImageTitle.textContent;
        galleryViewer.showModal();
        setGalleryZoom(1);
      });
      return card;
    }));
    if(group==="frames")paginateCompact(grid.parentElement,[...grid.children],()=>innerHeight<500?4:6);
  }
}

function alternateCharacterPortrait(definition) {
  return definition.victoryPortrait ?? (definition.displayPortrait ? definition.portrait : null);
}

function previewPortraitVariant(character, definition) {
  if (activeAdultPortrait(character)) return "adult";
  return previewAlternatePortrait && alternateCharacterPortrait(definition) ? "alternate" : "default";
}

function showCharacterPortrait(definition) {
  const english = settings.language === "en";
  const defaultLabel = english ? "Default portrait" : "默认立绘";
  const defaultPortrait = definition.displayPortrait ?? definition.portrait;
  const alternatePortrait = alternateCharacterPortrait(definition);
  const alternateLabel = definition.victoryPortrait
    ? (english ? "Victory portrait" : "胜利立绘")
    : (english ? "In-game portrait" : "游戏立绘");
  const showAlternate = previewAlternatePortrait && Boolean(alternatePortrait);
  const adultPortrait = activeAdultPortrait(previewCharacter);
  const source = adultPortrait ?? (showAlternate ? alternatePortrait : defaultPortrait);
  if (characterAdultPortrait) {
    characterAdultPortrait.hidden = settings.ageRating !== "18" || !Object.hasOwn(adultPortraits, previewCharacter);
    characterAdultPortrait.disabled = !canUseAdultPortrait(previewCharacter);
    characterAdultPortrait.setAttribute("aria-pressed", String(Boolean(adultPortrait)));
    characterAdultPortrait.textContent = characterAdultPortrait.disabled
      ? (english ? "18+ portrait · Full exclusive set required" : "18+ 立绘 · 需穿齐专属装备")
      : (english ? "18+ portrait" : "18+ 立绘");
  }
  const saved = window.aigProgression?.menuPortrait() ?? {character:"claude",variant:"default"};
  const featured = saved.character === previewCharacter && saved.variant === previewPortraitVariant(previewCharacter,definition);
  characterMenuPortrait.hidden = settings.ageRating === "13";
  characterMenuPortrait.setAttribute("aria-pressed",String(featured));
  characterMenuPortrait.textContent = featured
    ? (english ? "Displayed on main menu" : "主界面展示中")
    : (english ? "Display on main menu" : "设为展示立绘");
  characterPortrait.src = imageUrl(source);
  characterPortrait.alt = `${battleText(definition.name)} · ${adultPortrait ? (english ? "18+ portrait" : "18+ 立绘") : showAlternate ? alternateLabel : defaultLabel}`;
  characterPortraitToggle.hidden = Boolean(adultPortrait) || !alternatePortrait || settings.ageRating === "13";
  characterPortraitToggle.textContent = showAlternate ? defaultLabel : alternateLabel;
}

function showCharacter(character) {
  const switched = previewCharacter !== character;
  previewCharacter = character;
  if (switched) previewAlternatePortrait = false;
  updateCharacterUse();
  const definition = characters[character];
  const previewUnit = { character, mark: "A", influences: { applicationBonus: standardPlayerStats.applicationBonus } };
  for (const button of characterChoices) {
    button.setAttribute("aria-pressed", String(button.dataset.characterChoice === character));
  }
  showCharacterPortrait(definition);
  document.getElementById("character-name").textContent = battleText(definition.name);
  const primary = primaryInfluence(character);
  const influence = document.getElementById("character-influence");
  influence.dataset.influenceHelp = primary;
  influence.setAttribute("aria-haspopup", "dialog");
  influence.innerHTML = `${influenceIcon(primary)}<span>${battleText(influenceNames[primary])}</span>`;
  const tome = document.getElementById("character-tome");
  tome.hidden = character !== "claude";
  tome.innerHTML = influenceLabel("tome");
  const passive = document.getElementById("character-passive");
  passive.replaceChildren(influenceText((characterPassives[character] ?? characterPassives["blue-swordfighter"])[settings.language === "en" ? 1 : 0]));
  if (switched && !motion.matches) {
    for (const element of [characterPortrait, passive]) {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate([{ opacity: .25, translate: "0 6px" }, { opacity: 1, translate: "0 0" }],
        { duration: 230, easing: "cubic-bezier(.2, .75, .25, 1)" });
    }
  }
  const cards = characterDecks[character];
  const groups = [
    ["追击卡", cards.filter(card => card.type === "pursuit")],
    ["范围卡", cards.filter(card => card.type === "area" && !card.weapon)],
    ["枪卡", cards.filter(card => card.weapon === "gun")],
    ["强化卡牌", ultimateCards[character] ?? []],
  ];
  document.getElementById("character-cards").innerHTML = groups.filter(([, entries]) => entries.length).map(([title, entries]) =>
    `<section><h3>${title}</h3><ul class="profile-cards">${entries
      .map(card => `<li class="profile-card">${cardFace(card, previewUnit)}</li>`).join("")}</ul></section>`).join("");
  const catalog=document.getElementById("character-cards");
  battleLabels(catalog);
  if(switched){catalog.scrollTop=0;charactersScreen.querySelector(".character-reading").scrollTop=0;}
}

function updateCharacterUse() {
  const active = previewCharacter === settings.character;
  const english = settings.language === "en";
  const locked = window.aigProgression && !window.aigProgression.hasCharacter(previewCharacter);
  characterUse.disabled = active || locked;
  characterUse.textContent = locked ? (english ? "Not recruited" : "尚未招募") : active ? (english ? "In use" : "使用中") : (english ? "Use character" : "使用角色");
}

document.addEventListener("click", event => {
  const key = event.target.closest?.("[data-influence-help]")?.dataset.influenceHelp;
  if (!key || influenceHelpDialog.open) return;
  document.getElementById("influence-help-title").innerHTML = influenceLabel(key);
  document.getElementById("influence-help-description").replaceChildren(influenceText(influenceDetails[key][settings.language === "en" ? 1 : 0]));
  influenceHelpDialog.showModal();
});
charactersOpen.addEventListener("click", () => {
  showFront("characters");
  for (const button of characterChoices) {
    const avatar = button.querySelector("img");
    if (!avatar.hasAttribute("src")) avatar.src = imageUrl(avatar.dataset.source);
  }
  previewAlternatePortrait = false;
  showCharacter(settings.character);
  document.getElementById("characters-title").focus();
});
for (const button of characterChoices) {
  const character = button.dataset.characterChoice;
  const definition = characters[character];
  const avatar = new Image();
  avatar.alt = "";
  avatar.dataset.source = definition.displayPortrait ?? definition.portrait;
  button.prepend(avatar);
  button.addEventListener("click", () => showCharacter(character));
}
characterPortraitToggle.addEventListener("click", () => {
  previewAlternatePortrait = !previewAlternatePortrait;
  showCharacterPortrait(characters[previewCharacter]);
});
characterAdultPortrait?.addEventListener("click", () => {
  try {
    window.aigProgression.selectAdultPortrait(previewCharacter, !activeAdultPortrait(previewCharacter));
    showCharacterPortrait(characters[previewCharacter]);
  } catch (error) {
    alert(error.message);
  }
});
characterMenuPortrait.addEventListener("click", () => {
  if (settings.ageRating === "13" || characterMenuPortrait.getAttribute("aria-pressed") === "true") return;
  const definition = characters[previewCharacter];
  try {
    window.aigProgression.setMenuPortrait(previewCharacter, previewPortraitVariant(previewCharacter, definition));
    applySettings();
    showCharacterPortrait(definition);
  } catch (error) {
    alert(error.message);
  }
});
document.getElementById("character-equipment").addEventListener("click", () => {
  window.aigProgression?.openEquipment(previewCharacter);
});
characterUse.addEventListener("click", () => {
  try { window.aigProgression?.selectCharacter(previewCharacter); }
  catch (error) { alert(error.message); return; }
  settings.character = previewCharacter;
  saveSettings();
  updateCharacterUse();
});
document.getElementById("characters-back").addEventListener("click", () => {
  showFront();
  charactersOpen.focus();
});

const galleryViews=[...galleryScreen.querySelectorAll("[data-gallery-view]")];
for(const button of galleryViews)button.addEventListener("click",()=>{
  galleryScreen.dataset.view=button.dataset.galleryView;
  for(const view of galleryViews)view.setAttribute("aria-pressed",String(view===button));
});
galleryOpen.addEventListener("click", () => {
  showFront("gallery");
  selectGalleryCharacter(settings.character);
  document.getElementById("gallery-title").focus();
});
for (const button of galleryCharacterButtons) {
  button.addEventListener("click", () => selectGalleryCharacter(button.dataset.galleryCharacter));
}
document.getElementById("gallery-back").addEventListener("click", () => {
  showFront();
  galleryOpen.focus();
});
darkroomOpen.addEventListener("click", () => {
  showFront("darkroom");
  window.aigDarkroom?.open();
  document.getElementById("darkroom-title").focus();
});
document.getElementById("darkroom-back").addEventListener("click", () => {
  showFront();
  darkroomOpen.focus();
});
galleryZoomOut.addEventListener("click", () => setGalleryZoom(galleryZoom - .5));
galleryZoomIn.addEventListener("click", () => setGalleryZoom(galleryZoom + .5));
document.getElementById("gallery-zoom-reset").addEventListener("click", () => setGalleryZoom(1));

async function startGame(tutorial) {
  const request = ++startRequest;
  prepareActionSounds();
  const opponent = nativeProbe?.enemy ?? battleOpponent(settings.character,tutorial);
  const fighters = [characterSprite(nativeProbe?.player.character ?? settings.character, true), characterSprite(opponent)];
  await Promise.allSettled(fighters.map(sprite=>sprite.querySelector('[data-frame="idle"]').decode()));
  if (request !== startRequest || front.hidden) return;
  front.hidden = true;
  ui.arena.hidden = false;
  reset(tutorial, opponent);
}
function showOpponent(character) {
  previewOpponent = character;
  const definition = characters[character];
  document.getElementById("opponent-portrait").src = imageUrl(definition.displayPortrait ?? definition.portrait);
  document.getElementById("opponent-name").textContent = battleText(definition.name);
  for (const button of opponentList.children) {
    button.setAttribute("aria-pressed", String(button.dataset.opponent === character));
  }
}

function openOpponentSelection() {
  const roster = Object.keys(characters).filter(character => character !== settings.character);
  const selected = roster.includes(settings.opponent) ? settings.opponent : roster[0];
  opponentList.replaceChildren(...roster.map(character => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.opponent = character;
    button.textContent = battleText(characters[character].name);
    button.addEventListener("click", () => showOpponent(character));
    return button;
  }));
  showFront("opponent");
  showOpponent(selected);
  opponentList.querySelector('[aria-pressed="true"]').focus();
}

startButton.addEventListener("click", () => {
  showFront("mode");
  document.getElementById("mode-sparring").focus();
});
document.getElementById("mode-back").addEventListener("click", () => {
  showFront();
  startButton.focus();
});
document.getElementById("mode-sparring").addEventListener("click",openOpponentSelection);
function probeCheckpoint() {
  try { return JSON.parse(localStorage.getItem(expeditionCheckpointKey)); }
  catch { return null; }
}
function saveProbeCheckpoint(state) {
  try {
    if (state) localStorage.setItem(expeditionCheckpointKey,JSON.stringify(state));
    else localStorage.removeItem(expeditionCheckpointKey);
  } catch {}
}
function pauseExpedition(paused) {
  expeditionFrame.contentWindow?.postMessage({type:"expedition-pause-state",paused},"*");
}
function showExpeditionMap(data) {
  expeditionScreen = "run";
  expeditionToolbar.hidden = false;
  expeditionLatestState = data.checkpoint ?? null;
  const launch = {...data,ownedCharacters:probeOwnedCharacters(),ageRating:settings.ageRating,saveSlot:window.aigProgression.activeSaveSlot()};
  window.aigOpenExpedition(expeditionFrame,"expedition-map-preview.html",new URLSearchParams({run:JSON.stringify(launch)}));
}
function settleExpeditionAfterglow(state) {
  if (!state?.run) return 0;
  const {id,passed,cleared,saveSlot} = state.run;
  return window.aigProgression.settleProbeRun(id,passed ?? (cleared ?? 0)*4,saveSlot);
}
function leaveExpedition(terminate) {
  const showReward = terminate || expeditionScreen === "finished";
  if (terminate) {
    try { settleExpeditionAfterglow(expeditionLatestState); }
    catch (error) { alert(error.message); return; }
    expeditionScreen = null;
    expeditionLatestState = null;
    expeditionToolbar.hidden = true;
    expeditionFrame.removeAttribute("srcdoc");
    expeditionFrame.removeAttribute("src");
    saveProbeCheckpoint(null);
  } else pauseExpedition(true);
  expeditionPause.close();
  showFront("mode");
  document.getElementById("mode-expedition").focus();
  if (showReward) window.aigProgression.showBattleReward();
}
function finishExpeditionResult() {
  expeditionScreen = null;
  expeditionLatestState = null;
  expeditionToolbar.hidden = true;
  expeditionFrame.removeAttribute("srcdoc");
  expeditionFrame.removeAttribute("src");
  saveProbeCheckpoint(null);
  expeditionPause.close();
  showFront("mode");
  document.getElementById("mode-expedition").focus();
}
function terminateExpedition() {
  if (expeditionScreen !== "run") return;
  expeditionPause.close();
  expeditionFrame.contentWindow?.postMessage({type:"expedition-terminate"},"*");
}
function probeOwnedCharacters() {
  return Object.keys(characters).filter(id => window.aigProgression.hasCharacter(id));
}
function showProbeHome() {
  const state = expeditionLatestState ?? probeCheckpoint();
  const active = Boolean(state?.run && !state.finished);
  document.getElementById("probe-home-status").textContent = active ? "正在构建" : "当前没有进行中的构建";
  const floor = Math.min(3,Math.max(1,(state?.floor ?? 0)+1));
  const passed = state?.run?.passed ?? 0;
  document.getElementById("probe-home-progress").textContent = active
    ? `第 ${floor} 层 / 共 3 层 · 已通过 ${passed} 个节点`
    : "开始新的构建，探索三层路线";
  document.getElementById("probe-home-continue").disabled = !active;
  document.getElementById("probe-home-end").disabled = !active;
  const party = document.getElementById("probe-home-party");
  const relics = document.getElementById("probe-home-relics");
  party.replaceChildren();
  relics.replaceChildren();
  const health = new Map(active ? state.run.hp ?? [] : []);
  const members = active ? state.run.party ?? [] : [];
  for (const id of members) {
    const character = characters[id];
    if (!character) continue;
    const card = document.createElement("div");
    const portrait = document.createElement("img");
    const label = document.createElement("span");
    card.className = "probe-home-character";
    portrait.src = imageUrl(activeAdultPortrait(id) ?? character.displayPortrait ?? character.portrait);
    portrait.alt = "";
    label.textContent = battleText(character.name) + (health.has(id) ? ` · 体力 ${health.get(id)}` : "");
    card.append(portrait,label);
    party.append(card);
  }
  if (!party.childElementCount) party.textContent = "暂无队伍";
  for (const [id,relic] of active ? state.run.relics ?? [] : []) {
    const item = document.createElement("div");
    const icon = document.createElement("img");
    const label = document.createElement("span");
    item.className = "probe-home-relic";
    item.title = [relic?.name,relic?.tier,relic?.effect].filter(Boolean).join(" · ");
    icon.src = imageUrl(`art/expedition/relic-preview/${id}.png`);
    icon.alt = "";
    label.textContent = relic?.name ?? id;
    item.append(icon,label);
    relics.append(item);
  }
  if (!relics.childElementCount) relics.textContent = "暂无饰品";
  showFront("probe-home");
}
function startProbeSetup() {
  showFront("expedition");
  expeditionScreen = "setup";
  expeditionToolbar.hidden = true;
  window.aigOpenExpedition(expeditionFrame,"expedition-start.html",new URLSearchParams({
    ageRating:settings.ageRating,ownedCharacters:probeOwnedCharacters().join(","),
  }));
}
document.getElementById("mode-expedition").addEventListener("click",showProbeHome);
document.getElementById("probe-home-back").addEventListener("click",() => {
  showFront("mode");
  document.getElementById("mode-expedition").focus();
});
document.getElementById("probe-home-continue").addEventListener("click",() => {
  showFront("expedition");
  if (expeditionScreen === "run") {
    pauseExpedition(false);
    document.getElementById("expedition-menu").focus();
  } else {
    const checkpoint = probeCheckpoint();
    if (checkpoint) showExpeditionMap({checkpoint});
    else showProbeHome();
  }
});
function endProbeFromHome() {
  const state = expeditionLatestState ?? probeCheckpoint();
  try { settleExpeditionAfterglow(state); }
  catch (error) { alert(error.message); return false; }
  saveProbeCheckpoint(null);
  expeditionLatestState = null;
  expeditionScreen = null;
  expeditionToolbar.hidden = true;
  expeditionFrame.removeAttribute("srcdoc");
  expeditionFrame.removeAttribute("src");
  return true;
}
document.getElementById("probe-home-end").addEventListener("click",() => {
  if (!confirm("中止当前构建并结算已获得的余晖？")) return;
  if (endProbeFromHome()) {
    showProbeHome();
    window.aigProgression.showBattleReward();
  }
});
document.getElementById("probe-home-new").addEventListener("click",() => {
  const state = expeditionLatestState ?? probeCheckpoint();
  if (state?.run && !state.finished) {
    if (!confirm("开始新构建会中止当前构建并结算余晖。继续吗？")) return;
    if (!endProbeFromHome()) return;
  }
  startProbeSetup();
});
document.getElementById("expedition-menu").addEventListener("click",() => {
  pauseExpedition(true);
  expeditionPause.showModal();
});
document.getElementById("expedition-continue").addEventListener("click",() => expeditionPause.close());
expeditionPause.addEventListener("close",() => {
  if (!expeditionMode.hidden && expeditionScreen === "run") pauseExpedition(false);
});
document.getElementById("expedition-leave").addEventListener("click",() => leaveExpedition(false));
document.getElementById("expedition-exit").addEventListener("click",terminateExpedition);
window.addEventListener("message",event => {
  if (event.source !== expeditionFrame.contentWindow || event.data?.type !== "expedition-step") return;
  const {step,action,characters,relic,state} = event.data;
  const startingCharacters = Array.isArray(characters) ? characters.filter((id,index,list) =>
    probeOwnedCharacters().includes(id) && list.indexOf(id) === index) : [];
  if (expeditionScreen === "setup" && step === "start" && startingCharacters.length === 2)
    showExpeditionMap({characters:startingCharacters,relic});
  else if (expeditionScreen === "setup" && step === "cancel-start") {
    expeditionScreen = null;
    expeditionFrame.removeAttribute("srcdoc");
    expeditionFrame.removeAttribute("src");
    showProbeHome();
  }
  else if (expeditionScreen === "run" && step === "checkpoint") {
    expeditionLatestState = state;
    saveProbeCheckpoint(state);
  }
  else if (expeditionScreen === "run" && step === "finished") {
    expeditionLatestState = state;
    saveProbeCheckpoint(state);
    expeditionScreen = "finished";
    try {
      const amount = settleExpeditionAfterglow(state);
      saveProbeCheckpoint(null);
      expeditionFrame.contentWindow?.postMessage({type:"expedition-afterglow-result",id:state.run.id,amount},"*");
    } catch (error) { alert(error.message); }
  }
  else if (expeditionScreen === "finished" && step === "result" && action === "leave") finishExpeditionResult();
});
document.getElementById("opponent-back").addEventListener("click", () => {
  showFront("mode");
  document.getElementById("mode-sparring").focus();
});
document.getElementById("opponent-confirm").addEventListener("click", () => {
  settings.opponent = previewOpponent;
  saveSettings();
  showFront("difficulty");
  difficultyScreen.querySelector(`[data-difficulty="${settings.difficulty}"]`).focus();
});
for (const button of difficultyScreen.querySelectorAll("[data-difficulty]")) {
  button.addEventListener("click", () => {
    settings.difficulty = button.dataset.difficulty;
    saveSettings();
    startGame(false);
  });
}
document.getElementById("difficulty-back").addEventListener("click", openOpponentSelection);
document.getElementById("tutorial-start").addEventListener("click", () => startGame(true));
document.getElementById("settings-open").addEventListener("click", () => showFront("settings"));
document.getElementById("settings-back").addEventListener("click", () => showFront());
document.getElementById("exit-game").addEventListener("click", () => {
  window.close();
  if (!window.closed) {
    showFront("exit");
    document.getElementById("exit-title").focus();
  }
});
document.getElementById("exit-back").addEventListener("click", () => showFront());
document.getElementById("return-title").addEventListener("click", () => {
  setMenu(false);
  if (nativeProbe) {
    sendNativeProbeResult(false);
    return;
  }
  showFront();
});
function saveSettings() {
  try {
    localStorage.setItem(settingsKey, JSON.stringify({ ...settings, ageRating: standardAgeRating }));
  } catch {
    // Apply the setting to the current session even without storage.
  }
  applySettings();
}
function setAgeRating(rating) {
  window.aigProgression.setAdultRating(rating === "18");
  if (rating === "13" || rating === "16") standardAgeRating = rating;
  saveSettings();
}
settingsPanel.addEventListener("change", event => {
  settings.language = language.value;
  if (event.target === ageRating) setAgeRating(ageRating.value);
  else saveSettings();
});
const gameConsole = document.getElementById("game-console");
const consoleInput = document.getElementById("console-input");
const consoleOutput = document.getElementById("console-output");
document.getElementById("console-open").addEventListener("click", () => gameConsole.showModal());
const consoleCommands = new Map([
  ["HELP", english => english ? "HELP · STATUS · AGE13 · AGE16" : "HELP 查看口令 · STATUS 查看状态 · AGE13 隐藏角色图 · AGE16 显示角色图"],
  ["18+", async english => {
    if (window.aigAdultVault && !await window.aigAdultVault.unlock()) {
      return english ? "Adult resources could not be unlocked." : "18+ 加密资源解锁失败。";
    }
    window.aigProgression.unlockAdultRating();
    applySettings();
    return english ? "18+ unlocked for this save. Select it in Settings." : "当前存档已解锁 18+，可在设置中选择。";
  }],
  ["RALSTON", english => {
    try {
      window.aigProgression.addConsoleAfterglow(99999);
      return english ? "Received 99,999 Afterglow." : "获得 99,999 余晖。";
    } catch (error) {
      return error.message;
    }
  }],
  ["KATE", english => {
    try {
      const added = window.aigProgression.grantConsoleEquipment();
      if (!added) return english ? "All equipment already owned." : "已持有全部装备。";
      return english ? "Received " + added + " equipment items." : "获得 " + added + " 件装备。";
    } catch (error) {
      return error.message;
    }
  }],
  ["STATUS", english => {
    const balance = window.aigProgression?.balance();
    return (english ? "Age " : "年龄级别 ") + settings.ageRating + "+" +
      (balance === undefined ? "" : (english ? " · Afterglow " : " · 余晖 ") + balance.toLocaleString());
  }],
  ...["13","16"].map(rating => ["AGE"+rating, english => {
    setAgeRating(rating);
    return (english ? "Age rating set to " : "年龄级别已切换至 ") + rating + "+";
  }]),
]);
document.getElementById("console-form").addEventListener("submit", async event => {
  event.preventDefault();
  const code = consoleInput.value.trim().toUpperCase();
  if (!code) return;
  const english = settings.language === "en";
  const execute = consoleCommands.get(code);
  try {
    if (code === "18+" && execute) {
      consoleOutput.textContent = english ? "Decrypting adult resources…" : "正在解密 18+ 资源…";
    }
    consoleOutput.textContent = execute
      ? await execute(english)
      : english ? "Unknown code. Type HELP for available codes." : "未知口令。输入 HELP 查看可用口令。";
  } catch (error) {
    consoleOutput.textContent = error.message;
  }
  consoleInput.select();
});
applySettings();

const menuButtonSound = document.getElementById("ui-button-sound");
const recruitButtonSound = document.getElementById("recruit-button-sound");
let recruitAudioContext, recruitAudioBuffer, recruitAudioSource;
let recruitLoopBuffers, recruitItemBuffers, recruitLoop;
function setRecruitLoop(level, character = false) {
  const ctx = recruitAudioContext;
  const buffer = recruitLoopBuffers?.[Number(character)];
  if (!ctx || !buffer || ctx.state !== "running") return;
  if (!recruitLoop && level > 0) {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(ctx.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
    recruitLoop = {source,gain};
  }
  recruitLoop?.gain.gain.setTargetAtTime(level,ctx.currentTime,level ? .055 : .065);
}

function stopRecruitLoop() {
  if (!recruitLoop) return;
  const {source,gain}=recruitLoop;
  recruitLoop=null;
  gain.gain.setTargetAtTime(0,recruitAudioContext.currentTime,.045);
  source.stop(recruitAudioContext.currentTime+.24);
}

function playRecruitItemSound(kind) {
  const buffer = kind === "item" ? recruitItemBuffers?.normal : recruitItemBuffers?.special;
  if (!buffer || recruitAudioContext?.state !== "running") return;
  const source = recruitAudioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(recruitAudioContext.destination);
  source.onended = () => source.disconnect();
  source.start();
}

let recruitSoundLoad;
function loadRecruitSoundAssets() {
  if (window.recruitSoundAssets) return Promise.resolve(window.recruitSoundAssets);
  return recruitSoundLoad ??= new Promise((resolve,reject)=>{
    const script = document.createElement("script");
    script.src = "recruit-sounds.js";
    script.onload = ()=>resolve(window.recruitSoundAssets);
    script.onerror = ()=>{recruitSoundLoad=undefined;script.remove();reject(Error("Recruit sound load failed"));};
    document.head.append(script);
  });
}

function prepareRecruitButtonSound() {
  if (!window.AudioContext) return;
  if (!recruitAudioContext) {
    recruitAudioContext = new AudioContext({latencyHint:"interactive"});
    loadRecruitSoundAssets().then(assets=>Promise.all(assets.map(url=>fetch(url).then(response=>response.arrayBuffer())
      .then(bytes=>recruitAudioContext.decodeAudioData(bytes)))))
      .then(([normal,character,specialItem,normalItem])=>{
        recruitLoopBuffers=[normal,character];
        recruitItemBuffers={normal:normalItem,special:specialItem};
      })
      .catch(()=>{});
    fetch(recruitButtonSound.src).then(response=>response.arrayBuffer())
      .then(bytes=>recruitAudioContext.decodeAudioData(bytes))
      .then(buffer=>{ recruitAudioBuffer = buffer; })
      .catch(()=>{});
  }
  if (recruitAudioContext.state !== "running") recruitAudioContext.resume().catch(()=>{});
}

function playRecruitButtonSound() {
  prepareRecruitButtonSound();
  if (!recruitAudioBuffer || recruitAudioContext.state !== "running") {
    playButtonSound(recruitButtonSound);
    return;
  }
  recruitButtonSound.pause();
  recruitAudioSource?.stop();
  const source = recruitAudioContext.createBufferSource();
  source.buffer = recruitAudioBuffer;
  source.connect(recruitAudioContext.destination);
  source.onended = () => {
    source.disconnect();
    if (recruitAudioSource === source) recruitAudioSource = null;
  };
  recruitAudioSource = source;
  source.start();
}

function playButtonSound(sound) {
  sound.currentTime = 0;
  sound.play().catch(() => {});
}
document.addEventListener("click", event => {
  const button = event.target.closest("button:enabled");
  if (!button) return;
  if (!button.closest("#front-screen, #game-console, #gallery-viewer, #victory, #menu-art-dialog, #fullscreen-help, #expedition-pause")
    && !(ui.arena.hidden && button.closest("#influence-help-dialog, #progression-reward"))) return;
  if (button.matches('[data-progress-open="recruit"]')) prepareRecruitButtonSound();
  playButtonSound(menuButtonSound);
}, { capture: true });

new ResizeObserver(() => {
  if (!game || ui.arena.hidden) return;
  renderGround();
  paintLinks();
  paintAim();
}).observe(ui.world);
new ResizeObserver(() => {
  const height = ui["hand-panel"].offsetHeight;
  ui.arena.style.setProperty("--round-hand-offset", `${height ? height + 6 : 0}px`);
}).observe(ui["hand-panel"]);

let adultVaultRestorePromise;
function restoreSavedAdultVault() {
  if (!window.aigAdultVault || window.aigAdultVault.isUnlocked()) {
    applySettings();
    return Promise.resolve(true);
  }
  if (!window.aigProgression?.hasAdultRating()) return Promise.resolve(false);
  return adultVaultRestorePromise ??= window.aigAdultVault.unlock().then(unlocked => {
    if (unlocked) applySettings();
    return unlocked;
  });
}

function startBootGate() {
  const screen = document.getElementById("boot-screen");
  const progress = document.getElementById("boot-progress");
  if (!screen || !progress) return;
  const startedAt = performance.now();
  const fill = progress.querySelector("span");
  const resources = [...new Set([
    "main-menu-observatory.webp",
    "portraits/lavender-dragon-display.webp",
    "portraits/gemini.webp",
    "portraits/deepseek.png",
    "portraits/claude.png",
    "portraits/hexin.png",
    "office.png",
    "arena.jpg",
    "liminal-office-expanded.png",
    "claude-infinite-library.png",
    "gpt-frostcrystal-sanctuary.png",
    "gemini-star-orbit-observatory.png",
    ...["blue-swordfighter","lavender-dragon","deepseek","claude","gemini"].map(id => `sprites/${id}/idle.png`),
  ].map(imageUrl))];
  const adultAccess = new Promise(resolve => {
    if (window.aigProgression) {
      restoreSavedAdultVault().then(resolve);
      return;
    }
    window.addEventListener("aig-progression-ready", () => restoreSavedAdultVault().then(resolve), { once:true });
  });
  const total = resources.length + 2;
  let completed = 0;
  const update = () => {
    completed += 1;
    const value = Math.min(100, Math.round(completed / total * 100));
    progress.setAttribute("aria-valuenow", String(value));
    screen.style.setProperty("--boot-progress", `${value}%`);
    if (fill) fill.style.width = `${value}%`;
  };
  const preload = src => new Promise(resolve => {
    const image = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      update();
      resolve();
    };
    const timeout = window.setTimeout(finish, 8000);
    image.decoding = "async";
    image.onload = finish;
    image.onerror = finish;
    image.src = src;
    if (image.complete) image.decode?.().catch(() => {}).finally(finish);
  });
  const fonts = document.fonts?.ready?.catch?.(() => {}) ?? Promise.resolve();
  let finished = false;
  const finish = async () => {
    if (finished) return;
    finished = true;
    front.inert = false;
    screen.setAttribute("aria-label", "游戏加载完成");
    screen.classList.add("is-leaving");
    document.body.classList.remove("boot-loading");
    await pause(420, new AbortController().signal);
    screen.remove();
  };
  document.body.classList.add("boot-loading");
  front.inert = true;
  void Promise.all([fonts.then(update), adultAccess.then(update), ...resources.map(preload)]).then(() => {
    const remaining = Math.max(0, 1100 - (performance.now() - startedAt));
    return pause(remaining, new AbortController().signal);
  }).then(() => {
    progress.setAttribute("aria-valuenow", "100");
    screen.style.setProperty("--boot-progress", "100%");
    if (fill) fill.style.width = "100%";
    screen.classList.add("is-ready");
    return pause(180, new AbortController().signal);
  }).then(finish).catch(finish);
}

if (nativeProbe) document.getElementById("boot-screen")?.remove();
else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startBootGate, { once:true });
else startBootGate();

if (nativeProbe) {
  registerProbeTroops(nativeProbe);
  document.getElementById("reset").hidden = true;
  let priorPause = false;
  window.addEventListener("message",event => {
    if (event.source !== parent || event.data?.type !== "expedition-pause-state") return;
    const paused = Boolean(event.data.paused);
    if (paused === nativeProbeSuspended) return;
    if (paused) priorPause = pausedAt !== null;
    nativeProbeSuspended = paused;
    setBattlePaused(paused || priorPause);
  });
  victory.addEventListener("cancel",event => {
    event.preventDefault();
    document.getElementById("victory-menu").focus();
  });
  document.getElementById("victory-replay").hidden = true;
  document.getElementById("victory-menu").textContent = "继续构建";
  document.getElementById("return-title").textContent = "退出战斗";
  void startGame(false);
}
