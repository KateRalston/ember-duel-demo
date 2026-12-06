"use strict";

/* Darkroom: an 18+ conversation room staged like the pre-boss dialogue scene. */
window.aigDarkroom = (() => {
  const cast = [
    {
      id: "claude",
      name: "Claude",
      portrait: "portraits/claude-18.png",
      backdrop: "claude-infinite-library.png",
      location: "暗房 · 无限图书馆一侧",
      tagline: "茶已经沏好。迟到的人，要先罚一杯。",
      enter: "进去坐",
    },
    {
      id: "gemini",
      name: "Gemini",
      portrait: "portraits/gemini-18.png",
      backdrop: "gemini-star-orbit-observatory.png",
      location: "暗房 · 星轨观测台一侧",
      tagline: "你终于来啦！我等到尾巴都打结了。",
      enter: "进去坐",
    },
  ];

  const progressKey = "aig-darkroom-progress-v1";
  const state = {
    character: null,
    chapter: 0,
    node: null,
    index: 0,
    phase: "line",
    pending: null,
    cg: null,
  };
  let els = null;
  let bound = false;

  const imageUrl = path => window.aigEmbeddedImages?.[path] ?? path;
  const castById = id => cast.find(member => member.id === id);
  const chaptersFor = id => window.aigDarkroomScripts?.[id] ?? [];
  const chapter = () => chaptersFor(state.character)[state.chapter] ?? null;
  const nodes = () => chapter()?.nodes ?? {};
  const node = () => nodes()[state.node] ?? null;

  function readProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(progressKey) ?? "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }

  function writeProgress(character, completed) {
    try {
      const data = readProgress();
      data[character] = Math.max(Number(data[character]) || 0, completed);
      localStorage.setItem(progressKey, JSON.stringify(data));
    } catch {
      /* storage is optional */
    }
  }

  const doneCount = character => Math.min(Number(readProgress()[character]) || 0, chaptersFor(character).length);

  function resolve() {
    if (els) return els;
    els = {
      picker: document.getElementById("darkroom-picker"),
      choices: document.getElementById("darkroom-choices"),
      lede: document.getElementById("darkroom-lede"),
      chat: document.getElementById("darkroom-chat"),
      scene: document.getElementById("darkroom-scene"),
      backdrop: document.getElementById("darkroom-backdrop"),
      location: document.getElementById("darkroom-location"),
      speaker: document.getElementById("darkroom-speaker"),
      speech: document.getElementById("darkroom-speech"),
      options: document.getElementById("darkroom-options"),
      hint: document.getElementById("darkroom-hint"),
      portrait: document.getElementById("darkroom-portrait"),
      title: document.getElementById("darkroom-chat-title"),
      switchButton: document.getElementById("darkroom-switch"),
      resetButton: document.getElementById("darkroom-reset"),
    };
    return els;
  }

  function clearChoices() {
    resolve().choices.replaceChildren();
  }

  function buildCastCards() {
    const { choices, lede } = resolve();
    clearChoices();
    choices.classList.remove("is-chapters");
    lede.textContent = "今晚，你想和谁说话？";
    for (const member of cast) {
      const done = doneCount(member.id);
      const card = document.createElement("article");
      card.className = "darkroom-choice";
      const frame = document.createElement("div");
      frame.className = "darkroom-choice-art";
      const portrait = document.createElement("img");
      portrait.alt = member.name;
      portrait.loading = "lazy";
      portrait.src = imageUrl(member.portrait);
      frame.append(portrait);
      const name = document.createElement("h3");
      name.textContent = member.name;
      const tagline = document.createElement("p");
      tagline.textContent = member.tagline;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "darkroom-enter";
      button.dataset.buttonExempt = "";
      button.textContent = done ? `${member.enter} · 已到第 ${done} 章` : member.enter;
      card.append(frame, name, tagline, button);
      card.addEventListener("click", () => buildChapterList(member.id));
      choices.append(card);
    }
  }

  function buildChapterList(characterId) {
    const member = castById(characterId);
    if (!member) return;
    const { choices, lede } = resolve();
    const chapters = chaptersFor(characterId);
    const done = doneCount(characterId);
    clearChoices();
    choices.classList.add("is-chapters");
    lede.textContent = `${member.name} · 共 ${chapters.length} 章，读到第 ${Math.min(done + 1, chapters.length)} 章`;
    chapters.forEach((entry, index) => {
      const locked = index > done;
      const card = document.createElement("article");
      card.className = "darkroom-chapter";
      card.dataset.locked = String(locked);
      const order = document.createElement("span");
      order.className = "darkroom-chapter-order";
      order.textContent = String(index + 1).padStart(2, "0");
      const title = document.createElement("h3");
      title.textContent = entry.title;
      const subtitle = document.createElement("p");
      subtitle.textContent = locked
        ? "先读完上一章。"
        : index < done ? entry.subtitle + "（已读）" : entry.subtitle;
      card.append(order, title, subtitle);
      if (!locked) card.addEventListener("click", () => startChapter(characterId, index));
      choices.append(card);
    });
    const back = document.createElement("button");
    back.type = "button";
    back.className = "darkroom-enter darkroom-back-to-cast";
    back.dataset.buttonExempt = "";
    back.textContent = "换一个人";
    back.addEventListener("click", () => buildCastCards());
    choices.append(back);
  }

  function showPicker() {
    const { picker, chat } = resolve();
    state.character = null;
    state.node = null;
    state.chapter = 0;
    buildCastCards();
    picker.hidden = false;
    chat.hidden = true;
  }

  function clearOptions() {
    resolve().options.replaceChildren();
  }

  function optionRow(label, handler) {
    const { options } = resolve();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dk-option";
    button.dataset.buttonExempt = "";
    button.textContent = label;
    button.addEventListener("click", event => {
      event.stopPropagation();
      handler();
    });
    options.append(button);
  }

  function setActive(side) {
    const { portrait } = resolve();
    if (portrait) portrait.dataset.active = String(side === "them");
  }

  function setCg(path) {
    const { scene, backdrop } = resolve();
    const member = castById(state.character);
    if (path) {
      state.cg = path;
      backdrop.src = imageUrl(path);
      scene.classList.add("is-cg");
    } else {
      state.cg = null;
      backdrop.src = imageUrl(member?.backdrop ?? "");
      scene.classList.remove("is-cg");
    }
  }

  function renderLine() {
    const current = node();
    if (!current) return;
    const { speaker, speech, hint } = resolve();
    const line = current.lines[Math.min(state.index, current.lines.length - 1)];
    const member = castById(state.character);
    if (line.who === "narration") {
      speaker.textContent = "旁白";
      speaker.dataset.tone = "narration";
      setActive(null);
    } else if (line.who === "you") {
      speaker.textContent = "你";
      speaker.dataset.tone = "you";
      setActive("you");
    } else {
      speaker.textContent = member?.name ?? "";
      speaker.dataset.tone = "them";
      setActive("them");
    }
    speech.textContent = line.text;
    if (line.cg !== undefined) setCg(line.cg || null);
    state.phase = "line";
    clearOptions();
    hint.hidden = false;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      speech.animate(
        [{ translate: "0 6px" }, { translate: "0 0" }],
        { duration: 220, easing: "cubic-bezier(.2,.75,.25,1)" },
      );
    }
  }

  function showChoices() {
    const current = node();
    if (!current) return;
    state.phase = "choices";
    clearOptions();
    resolve().hint.hidden = true;
    if (current.ending) {
      state.phase = "ending";
      const total = chaptersFor(state.character).length;
      const finished = state.chapter + 1;
      writeProgress(state.character, finished);
      if (finished < total) {
        optionRow("进入第 " + (finished + 1) + " 章", () => startChapter(state.character, finished));
      }
      optionRow("重读这一章", () => startChapter(state.character, state.chapter));
      optionRow("换一个人", showPicker);
      return;
    }
    for (const [index, choice] of (current.choices ?? []).entries()) {
      optionRow(`${index + 1}. ${choice.text}`, () => choose(choice));
    }
  }

  function choose(choice) {
    const { speaker, speech, hint } = resolve();
    speaker.textContent = "你";
    speaker.dataset.tone = "you";
    setActive("you");
    speech.textContent = choice.say ?? choice.what ?? choice.text;
    state.phase = "line";
    state.pending = choice.next;
    clearOptions();
    hint.hidden = false;
  }

  function advance() {
    const current = node();
    if (!current) return;
    if (state.phase !== "line") return;
    if (state.pending) {
      const next = state.pending;
      state.pending = null;
      gotoNode(next);
      return;
    }
    if (state.index < current.lines.length - 1) {
      state.index += 1;
      renderLine();
      return;
    }
    showChoices();
  }

  function back() {
    const current = node();
    if (!current) return;
    if (state.pending) {
      state.pending = null;
      renderLine();
      return;
    }
    if (state.phase === "choices" || state.phase === "ending") {
      renderLine();
      return;
    }
    if (state.index > 0) {
      state.index -= 1;
      renderLine();
    }
  }

  function gotoNode(id) {
    state.node = id;
    state.index = 0;
    state.pending = null;
    renderLine();
  }

  function startChapter(characterId, index) {
    const member = castById(characterId);
    const entry = chaptersFor(characterId)[index];
    if (!member || !entry) return;
    const { picker, chat, backdrop, location, portrait, title, lede } = resolve();
    state.character = characterId;
    state.chapter = index;
    state.node = null;
    state.pending = null;
    state.cg = null;
    picker.hidden = true;
    chat.hidden = false;
    backdrop.src = imageUrl(member.backdrop);
    backdrop.alt = "";
    document.getElementById("darkroom-scene")?.classList.remove("is-cg");
    location.textContent = `${member.location} · 第 ${index + 1} 章`;
    title.textContent = member.name;
    portrait.src = imageUrl(member.portrait);
    portrait.alt = member.name;
    portrait.hidden = false;
    if (lede) lede.textContent = "";
    gotoNode("start");
  }

  function onKey(event) {
    if (!state.character) return;
    const { chat } = resolve();
    if (chat.hidden) return;
    if (event.key === "ArrowLeft") {
      back();
    } else if (event.key === "ArrowRight" || event.key === " " || event.key === "Enter") {
      if (event.target instanceof HTMLElement && event.target.closest("button")) return;
      advance();
    } else if (/^[1-9]$/.test(event.key)) {
      const button = resolve().options.children[Number(event.key) - 1];
      button?.click();
    } else {
      return;
    }
    event.preventDefault();
  }

  function bind() {
    if (bound) return;
    const { switchButton, resetButton, scene } = resolve();
    switchButton?.addEventListener("click", showPicker);
    resetButton?.addEventListener("click", () => startChapter(state.character, state.chapter));
    scene?.addEventListener("click", event => {
      if (event.target.closest("button")) return;
      advance();
    });
    document.addEventListener("keydown", onKey);
    bound = true;
  }

  return {
    open() {
      resolve();
      bind();
      buildCastCards();
      resolve().picker.hidden = false;
      resolve().chat.hidden = true;
    },
    close() {
      state.character = null;
      state.node = null;
    },
    isOpen: () => Boolean(state.character),
    characters: cast.map(member => member.id),
    chapters: id => chaptersFor(id).length,
  };
})();
