"use strict";

let probeParty = null;
const probeDiceCounts = [[4],[2,2],[2,1,1],[1,1,1,1]];
const probeAlive = members => members.filter(member => member.unit.hp > 0);

// Hosts provide the lineup and optional rules. The battle page owns all runtime state.
function normalizeBattleConfig(config) {
  const party = config.party ?? [config.player];
  const enemies = config.enemies ?? [config.enemy];
  const stats = {hp:1,damage:1,pressure:1,...config.stats};
  const enemy = enemies[0];
  const baseHP = config.troops?.[enemy]?.hp ?? (enemy === "deepseek" ? 230 : 200);
  return {
    ...config,party,enemies,stats,player:party[0],enemy,kind:config.kind ?? "skirmish",stage:config.stage ?? 1,
    maxEnemyHP:config.maxEnemyHP ?? Math.round(baseHP*stats.hp*(config.boost === "fortify" ? 1.15 : 1)),
  };
}

function registerProbeTroops(config) {
  for (const [id,troop] of Object.entries(config.troops ?? {})) {
    characters[id] = {
      name:troop.name,facing:1,spriteFolder:"art/expedition/"+troop.art,
      portrait:"art/expedition/"+troop.art+"/idle.png",shoot:id === "archive" ? "melee" : "ranged",
      attackSprite:id === "inspection" || id === "patrol" ? "ranged" : "melee",
      clashSprite:id === "patrol" ? "idle" : "clash",hurtSprite:"hit",muzzle:[.80,.36],slashSound:id === "inspection" ? "gun-fire" : "enemy-strike",
    };
    characterDecks[id] = troop.cards.map(([name,cost,dice,angle],index) => ({
      id:id+"-"+index,name,cost,tone:angle ? "gold" : "steel",glyph:angle ? "" : "◇",
      dice:dice.map(([min,max,defense]) => (defense ? guard : strike)(min,max)),
      type:angle ? "area" : "pursuit",...(angle ? {weapon:"gun",angle} : {}),
    }));
  }
}

function probePlayerDeck(character) {
  const completion = typeof nativeProbe.completion === "number"
    ? nativeProbe.completion
    : nativeProbe.completion?.[character] ?? 1;
  const bonus = Math.max(0,completion-1);
  return characterDecks[character].map(card => ({
    ...card,dice:card.dice.map(spec => spec.type === "strike" ? {...spec,min:spec.min+bonus,max:spec.max+bonus} : {...spec}),
  }));
}

function initializeProbeParty() {
  const hp = (id,enemy) => {
    const base = nativeProbe.troops?.[id]?.hp ?? (id === "deepseek" ? 230 : 200);
    return enemy ? Math.round(base*nativeProbe.stats.hp*(nativeProbe.boost === "fortify" ? 1.15 : 1)) : base;
  };
  const make = (character,side,index,health) => {
    const enemy = side === "e", troop = nativeProbe.troops?.[character], maxHP = hp(character,enemy);
    const actor = unit(character,enemy ? "E" : "A",{health:maxHP,balance:troop ? 75 : enemy ? 140 : 160,applicationBonus:enemy ? 0 : 1},
      enemy ? [.85,.69,.87,.68][index] : [.15,.31,.13,.33][index], [.23,.47,.70,.82][index], enemy ? -1 : 1);
    actor.hp = health == null ? maxHP : Math.min(health,maxHP);
    if (enemy && nativeProbe.opening) actor.influences[nativeProbe.opening[0]] = nativeProbe.opening[1];
    const catalog = enemy ? characterDecks[character] : probePlayerDeck(character);
    const deck = shuffle(catalog);
    return {id:side+index,side,unit:actor,dice:[],catalog,deck,discard:[],hand:enemy ? [] : deck.splice(0,handSize),
      attention:enemy ? 2 : 1, flags:{},move:null};
  };
  const allies = nativeProbe.party.map(({character,hp},index) => make(character,"a",index,hp));
  const enemies = nativeProbe.enemies.map((character,index) => make(character,"e",index));
  probeParty = {allies,enemies,active:{},dice:{}};
  probePair(probeAlive(allies)[0],enemies[0],false);
  game.healthHistory.length = 0;
  recordHealthChange();
}

const probeFlagKeys = {
  a:["hexinSword","hexinRecallPending","frostSalvoPending","persistenceHits"],
  e:["enemyFrostSalvoPending","enemyDeck","enemyRetreated"],
};
function probeStash() {
  const {active} = probeParty;
  if (!active.a || !active.e) return;
  Object.assign(active.a,{hand:game.hand,deck:game.deck,discard:game.discard,attention:game.attention,move:game.moveTarget});
  active.e.attention = game.enemyAttention;
  for (const side of ["a","e"]) for (const key of probeFlagKeys[side]) active[side].flags[key] = game[key];
}
function probePair(ally,enemy,repaint = true) {
  if (!ally || !enemy) return;
  probeStash();
  probeParty.active = {a:ally,e:enemy};
  game.units = Object.fromEntries([...probeParty.allies,...probeParty.enemies].map(member => [member.id,member.unit]));
  game.units.a = ally.unit;
  game.units.e = enemy.unit;
  game.allies = ally.dice;
  game.enemies = enemy.dice;
  game.dice = {...probeParty.dice,a:ally.dice[0] ?? {unit:"a"},x:enemy.dice[0] ?? {unit:"e"}};
  Object.assign(game,{hand:ally.hand,deck:ally.deck,discard:ally.discard,attention:ally.attention,moveTarget:ally.move,
    enemyAttention:enemy.attention,enemyCatalog:enemy.catalog,enemyPool:enemy.catalog,
    pinnedEnemyCard:null,peek:null});
  for (const side of ["a","e"]) for (const key of probeFlagKeys[side]) game[key] = probeParty.active[side].flags[key];
  game.enemyMove = enemy.enemyMove ?? enemy.unit.position;
  game.enemyRetreatPlanned = Boolean(enemy.enemyRetreatPlanned);
  if (repaint) render();
}

async function probeRoundStart() {
  probeStash();
  const party = probeParty;
  game.round++;
  game.phase = "speed-roll";
  game.selected = game.draft = null;
  game.aimingMove = false;
  game.heavyHitsShown = 0;
  game.probeEffects = {ring:0,prism:false,core:false,sight:false,linked:null,types:new Set(),bossCharge:false,discount:game.probeOrbitNext ?? false};
  game.probeOrbitNext = false;
  game.geminiCardBonuses = new Map();
  game.equipmentFocus = game.equipmentCardsPlayed = game.equipmentSwitches = game.equipmentPursuitStreak = 0;
  const allies = probeAlive(party.allies), enemies = probeAlive(party.enemies);
  party.dice = {};
  for (const member of [...party.allies,...party.enemies]) member.dice = [];
  const assign = (member,count) => {
    member.dice = Array.from({length:count},(_,i) => {
      const die = {id:member.id+"-"+i,unit:member.side,owner:member,slot:speedSlots[i],speed:roll(1,6),target:null};
      party.dice[die.id] = die;
      return die;
    });
  };
  const prepare = member => {
    const actor = member.unit;
    const initiative = member.side === "e" && nativeProbe.boost === "initiative" && game.round === 1 ? 1 : 0;
    member.attention = Math.min(attentionCap,member.attention+actor.focusBonus+initiative+(member.side === "a" ? attentionRecovery : enemyAttentionRecovery+nativeProbe.stage-1));
    actor.focusBonus = 0;
    actor.reserve = [];
    if (actor.staggerThrough && !staggered(actor)) { actor.staggerThrough = 0; actor.balance = actor.maxBalance; }
  };
  allies.forEach((member,i) => {
    assign(member,probeDiceCounts[allies.length-1][i]);
    probePair(member,enemies[0],false);
    prepare(member);
    game.attention = member.attention;
    game.moveTarget = null;
    if (game.round > 1) drawRoundCards();
    const actor = member.unit, influence = actor.influences;
    const ultimate = actor.character === "blue-swordfighter" ? game.hexinRecallPending || game.hexinSword ? hexinRecall : influence.oppression === oppressionCap ? hexinFeint : null
      : actor.character === "lavender-dragon" && game.frostSalvoPending ? gptUltimate
      : actor.character === "gemini" && influence.star >= geminiStarCap ? geminiUltimate : null;
    if (ultimate && !game.hand.some(card => card.id === ultimate.id)) game.hand.push(ultimate);
    if (actor.character === "blue-swordfighter") {
      actor.shield += Math.floor(enemies.reduce((sum,foe) => sum+foe.unit.influences.offset,0)*.15);
      game.hexinRecallPending = false;
    }
    game.frostSalvoPending = false;
    grantClaudeUltimate();
    probeStash();
  });
  enemies.forEach((member,i) => {
    assign(member,nativeProbe.enemyDice?.[i] ?? (nativeProbe.kind === "boss" ? 4 : nativeProbe.kind === "elite" ? 1 : 2));
    const enemyTarget = allies[i%allies.length];
    probePair(enemyTarget,member,false);
    prepare(member);
    game.enemyAttention = member.attention;
    if (staggered(member.unit)) return;
    if (!member.deck.length) member.deck = shuffle(member.catalog);
    const ultimate = enemyUltimateCard();
    const selection = takeEnemyCards(member.deck,member.attention,member.dice.length-Number(Boolean(ultimate)));
    member.attention = game.enemyAttention = selection.attention;
    const cards = ultimate ? [ultimate,...selection.cards] : selection.cards;
    member.dice.forEach((die,j) => {
      die.card = cards[j];
      const target = allies[(i+j)%allies.length];
      die.target = target.dice[j%target.dice.length].id;
      if (die.card?.type === "area") die.area = {};
    });
    planEnemyMovement();
    member.enemyMove = game.enemyMove;
    member.enemyRetreatPlanned = game.enemyRetreatPlanned;
    for (const die of member.dice.filter(item => item.area)) {
      if (party.dice[die.target].owner !== enemyTarget || !die.area.aim) {
        die.area.aim = areaTargetAim(battleFloor(),"a",party.dice[die.target].owner.unit.position);
      }
    }
  });
  probePair(allies[0],enemies[0],false);
  ui.round.textContent = "第 "+game.round+" 幕间";
  render();
  const signal = game.controller.signal;
  const dice = [...game.allies,...game.enemies.filter(die => die.card)].flatMap((die,index) => {
    const element = ui.world.querySelector(`[data-die="${die.id}"]`);
    return element ? [{element,value:element.querySelector(".die-value"),min:1,max:6,result:die.speed,index}] : [];
  });
  if (dice.length && !(await throwDice(dice,400,signal))) return;
  if (signal.aborted) return;
  game.phase = "planning";
  render();
}

function renderProbeRoster() {
  if (!probeParty) return;
  let roster = document.getElementById("probe-roster");
  if (!roster) {
    roster = document.createElement("nav");
    roster.id = "probe-roster";
    roster.setAttribute("aria-label","战场单位");
    ui.arena.append(roster);
  }
  if (game.phase !== "planning") { roster.hidden = true; return; }
  roster.hidden = false;
  const makeSide = (label,members,side) => {
    const row = document.createElement("div"), heading = document.createElement("strong");
    heading.textContent = label;
    row.append(heading);
    for (const member of members.filter(member => !member.unit.departed)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = member.unit.name+" "+member.unit.hp+"/"+member.unit.maxHp;
      button.disabled = !member.unit.hp;
      button.setAttribute("aria-pressed",String(probeParty.active[side] === member));
      button.title = member.dice.map(die => "速度 "+die.speed+(die.card ? " · "+die.card.name : "")).join("、");
      button.addEventListener("click",() => {
        if (side === "a") {
          if (game.draft) restoreDraft();
          game.selected = null;
          game.aimingMove = false;
        }
        probePair(side === "a" ? member : probeParty.active.a,side === "e" ? member : probeParty.active.e);
        roster.querySelectorAll("div")[side === "a" ? 0 : 1]?.querySelector('[aria-pressed="true"]')?.focus();
      });
      row.append(button);
    }
    return row;
  };
  roster.replaceChildren(makeSide("我方",probeParty.allies,"a"),makeSide("敌方",probeParty.enemies,"e"));
}

function probeDisplayId(member) {
  return probeParty.active[member.side] === member ? member.side : member.id;
}

function activateProbeMember(member) {
  if (!member || probeParty.active[member.side] === member) return;
  if (member.side === "a") {
    if (game.draft) restoreDraft();
    game.selected = null;
    game.aimingMove = false;
  }
  probePair(member.side === "a" ? member : probeParty.active.a,member.side === "e" ? member : probeParty.active.e,false);
}

function allProbeDice(side) {
  return probeParty ? probeParty[side === "a" ? "allies" : "enemies"].flatMap(member => member.dice) : side === "a" ? game.allies : game.enemies;
}

function autoPlanProbeParty() {
  if (!probeParty || game.phase !== "planning") return false;
  const allies = probeAlive(probeParty.allies), enemies = probeAlive(probeParty.enemies);
  if (!allies.length || !enemies.length) return false;
  const previous = { ...probeParty.active };
  const occupiedTargets = new Set();
  let planned = false;

  if (game.draft) restoreDraft();
  probeStash();
  for (const ally of allies) {
    for (const die of ally.dice) Object.assign(die, { card: null, target: null, area: null });
    ally.move = null;
  }

  for (const ally of allies) {
    const enemy = [...enemies].sort((left, right) => {
      const available = member => member.dice.filter(die =>
        canAct(die) && !occupiedTargets.has(die.id)).length;
      return available(right) - available(left);
    })[0];
    probePair(ally, enemy, false);
    if (!autoPlanTurn({
      excludedTargets: occupiedTargets,
      targetDice: allProbeDice("e"),
      renderNow: false,
    })) continue;
    ally.move = game.moveTarget;
    probeStash();
    for (const die of ally.dice) {
      if (die.card && die.target) occupiedTargets.add(die.target);
    }
    planned ||= ally.dice.some(die => die.card && (die.target || die.area));
  }

  const activeAlly = allies.includes(previous.a) ? previous.a : allies[0];
  const activeEnemy = enemies.includes(previous.e) ? previous.e : enemies[0];
  probePair(activeAlly, activeEnemy, false);
  game.selected = null;
  game.draft = null;
  game.peek = null;
  game.aimingMove = false;
  aimDrag = null;
  pointer = null;
  render();
  return planned;
}

function probePlans(projectedTarget) {
  const friendly = allProbeDice("a").map(die => projectedTarget && die.id === game.selected ? {...die,target:projectedTarget} : die);
  const hostile = allProbeDice("e");
  const usable = die => die.card && (die.target || die.area) && die.owner.unit.hp && !staggered(die.owner.unit);
  const used = new Set(), actions = [];
  for (const die of friendly.filter(usable)) {
    const enemy = probeParty.dice[die.target];
    const opponent = !die.area && enemy && !enemy.area && usable(enemy) && !used.has(enemy) ? enemy : null;
    if (opponent) used.add(opponent);
    actions.push({die,opponent});
  }
  for (const die of hostile.filter(usable)) if (!used.has(die)) actions.push({die});
  return actions.sort((a,b) => priority(b)-priority(a));
}

function probeOtherTargets(die,target) {
  if (!probeParty) return [];
  return probeAlive(die.unit === "a" ? probeParty.enemies : probeParty.allies)
    .filter(member => member.unit !== game.units[target.unit]);
}

function applyProbeAreaToOthers(entry,target,floor,sector,points,wave,gun) {
  for (const member of probeOtherTargets(entry.die,target)) {
    const damage = sector ? areaDamage(sector,areaBounds(floor,target.unit,member.unit.position),points) : points;
    if (!damage || !game.units[entry.die.unit].hp) continue;
    const original = game.units[target.unit];
    const field = target.unit === "a" ? "allies" : "enemies";
    const dice = game[field];
    const aim = member.dice[0];
    game.units[target.unit] = member.unit;
    game[field] = member.dice;
    try {
      const defense = gun ? takeShotGuard(aim) : null;
      if (defense && defense.points > points) continue;
      const pressure = sector ? Math.max(1,Math.floor(damage/2)) : damage + wave;
      const hit = applyResult({winner:entry,damage,pressure},aim);
      record(member.unit.name+" · "+hit.message);
    } finally {
      game.units[target.unit] = original;
      game[field] = dice;
      refreshVitals(target);
    }
  }
}

async function advanceProbeParty() {
  if (pausedAt !== null || game.phase !== "planning" || ui.advance.disabled) return;
  prepareActionSounds();
  probeStash();
  const party = probeParty, signal = game.controller.signal;
  const actions = probePlans();
  game.remainingDice = Object.fromEntries(actions.flatMap(({die,opponent}) =>
    [die,opponent].filter(Boolean).map(item => [item.id,combatDiceFor(item.card)])));
  game.influenceGranted = new Set();
  game.selected = game.draft = null;
  game.phase = "resolving";
  for (const member of probeAlive(party.allies)) {
    probePair(member,probeAlive(party.enemies)[0],false);
    const committed = member.dice.filter(die => die.card && (die.target || die.area));
    game.attention = attentionLeft();
    const spent = new Set(committed.filter(die => !die.card.ultimate).map(die => die.card));
    game.discard.push(...spent);
    game.hand = game.hand.filter(card => !spent.has(card));
  }
  probeStash();
  for (const foe of probeAlive(party.enemies)) {
    const foeTarget = party.dice[foe.dice.find(die => die.card)?.target]?.owner;
    const ally = foeTarget?.unit.hp ? foeTarget : probeAlive(party.allies)[0];
    if (!ally) break;
    if (!foe.enemyMove) continue;
    probePair(ally,foe);
    if (!(await playEnemyMove(signal))) return;
    probeStash();
  }
  for (const ally of probeAlive(party.allies)) {
    if (!ally.move || ally.dice.some(die => die.area) || !allProbeDice("e").some(die => die.area)) continue;
    probePair(ally,probeAlive(party.enemies)[0]);
    if (!(await playPlannedMove(signal))) return;
    probeStash();
  }
  for (const scheduled of actions) {
    if (!probeAlive(party.allies).length || !probeAlive(party.enemies).length) break;
    const action = liveAction(scheduled);
    if (!action) continue;
    const attacker = action.die.owner;
    const rivals = probeAlive(attacker.side === "a" ? party.enemies : party.allies);
    const targetDie = party.dice[action.die.target];
    let targetMember = action.opponent?.owner ?? targetDie?.owner ?? action.die.area?.probeTarget;
    if (!rivals.includes(targetMember)) targetMember = rivals[0];
    const target = targetDie?.owner === targetMember ? targetDie : targetMember.dice[0];
    probePair(attacker.side === "a" ? attacker : targetMember,attacker.side === "e" ? attacker : targetMember);
    if (action.die.area) {
      const floor = battleFloor();
      if (attacker.side === "a" && action.die.area.point) {
        if (!(await walkRoute(groundRoute(floor,attacker.unit.position,action.die.area.point,[targetMember.unit.position]),signal,action.die))) return;
      }
      const area = attacker.side === "e"
        ? { point:attacker.unit.position,aim:action.die.area.aim ?? areaTargetAim(floor,"a") }
        : action.die.area;
      if (!(await castArea({...action.die,area},floor,signal))) return;
    } else if (!(await playExchange(action,target,signal))) return;
    probeStash();
  }
  if (probeAlive(party.allies).length && probeAlive(party.enemies).length) {
    for (const ally of probeAlive(party.allies)) {
      probePair(ally,probeAlive(party.enemies)[0]);
      if (game.moveTarget && !(await playPlannedMove(signal))) return;
      settlePersistence();
      probeStash();
    }
    game.units = Object.fromEntries([...party.allies,...party.enemies].map(member => [member.id,member.unit]));
    game.units.a = party.active.a.unit;
    game.units.e = party.active.e.unit;
    if (!(await restoreProbeOverview(signal))) return;
    settleRoundInfluences(true);
    game.phase = "resolved";
    render();
    if (await pause(280,signal)) probeRoundStart();
  } else {
    const ally = probeAlive(party.allies)[0] ?? party.allies[0];
    const enemy = probeAlive(party.enemies)[0] ?? party.enemies[0];
    probePair(ally,enemy);
    if (!(await playDefeatCloseup(signal))) return;
    game.phase = "finished";
    record(battleOutcome()+"。");
    render();
    showVictory();
  }
}
