"use strict";

(() => {
  const saveKey = "aig-demo-progression";
  const backupKey = saveKey + "-backup";
  const saveSlotLimit = 15;
  const gifted = ["lavender-dragon", "blue-swordfighter", "deepseek"];
  const names = { "lavender-dragon":"ChatGPT", "blue-swordfighter":"赫辛", deepseek:"Deepseek", claude:"Claude", gemini:"Gemini" };
  const pools = { "标准池":gifted, Claude:["claude"], Gemini:["gemini"] };
  const categories = ["攻击","防护","调度","影响"];
  const equipmentSlot = item=>item.slot??item.category;
  const characterColors = {"lavender-dragon":"#cbb4ff","blue-swordfighter":"#e9ac72",deepseek:"#82b7eb",claude:"#d99768",gemini:"#ae92ef"};
  const price = 160;
  const hardPity = 60;
  const recruitHistoryLimit = 200;
  const featuredCharacterRate = .7;
  const baseCharacterRate = .04;
  const characterRate = pull => pull >= hardPity ? 1 : baseCharacterRate;
  const afterglow = "art/ui/afterglow.png";
  const screen = document.querySelector("#progression-screen");
  const content = document.querySelector("#progression-content");
  const status = document.querySelector("#progression-status");
  const reward = document.querySelector("#progression-reward");
  const taskGroups = [
    ["骰子","strike",[4,6,8,10,12],"结算攻击骰",120],
    ["骰子","guard",[2,3,4,5,6],"结算防御骰",120],
    ["骰子","clash",[1,2,3,4,5],"赢得拼点",120],
    ["伤害","heavy",[1,2,3,4,5],"单枚攻击骰造成至少 10 点体力伤害",120],
    ["伤害","damage",[30,50,70,100,130],"累计造成体力伤害",130],
    ["伤害","poise",[12,22,35,48,60],"累计造成状态伤害",130],
    ["伤害","gun",[1,2,3,4,5],"枪械命中",130],
    ["伤害","area",[1,2,3,4,5],"范围攻击命中",130],
    ["影响点","chill",[3,5,7,9,12],"累计施加寒意",150],
    ["影响点","offset",[3,5,7,9,12],"累计施加偏移",150],
    ["影响点","deepSea",[3,5,7,9,12],"累计施加深海",150],
    ["战斗","battle",[1,2,3],"完成正式战斗",150],
    ["战斗","wins",[1],"赢得正式战斗",150],
    ["战斗","rounds",[5],"结算正式战斗回合",150],
  ];
  const tasks = taskGroups.flatMap(([category,key,targets,title,value])=>targets.map((target,index)=>({
    id:key+"-"+index, category,key,target,title,value,
  })));
  let tab = "recruit";
  let equipmentCharacter = null;
  let taskCategory = null;
  let storageError = "";
  let state;
  const message = text => { status.textContent = text; };
  const freshSlot = (index, legacy = false) => ({
    name:"存档 "+(index+1), balance:2400, owned:legacy?Object.keys(names):[...gifted],
    equipment:{}, equipped:{}, pity:{}, metrics:{}, claimed:[], tracked:[],
    battles:0, wins:0, selected:legacy?settings.character:gifted[0], updatedAt:Date.now(), pending:null,
  });

  function normalizeSave(value) {
    if (value?.version !== 1 || !Array.isArray(value.slots) || value.slots.length > saveSlotLimit
      || !Number.isInteger(value.active) || !value.slots[value.active]
      || value.slots.some(profile=>profile!==null && (
        !Array.isArray(profile?.owned) || !profile.owned.length || profile.owned.some(id=>!Object.hasOwn(names,id))
        || !Number.isSafeInteger(profile.balance) || profile.balance<0
        || !profile.equipment || !profile.equipped || !profile.pity || !profile.metrics
        || !Array.isArray(profile.claimed)))) return null;
    return {
      ...value,
      slots: Array.from({length:saveSlotLimit}, (_, index)=>value.slots[index] ?? null),
    };
  }

  const initialSave = (legacy = false) => ({
    version:1, active:0,
    slots:Array.from({length:saveSlotLimit}, (_, index)=>index===0 ? freshSlot(0, legacy) : null),
  });

  function load() {
    for (const key of [saveKey,backupKey]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const value = JSON.parse(raw);
        if (value?.version > 1) {
          storageError = "此存档来自较新的版本。请用对应版本打开。";
          return initialSave();
        }
        const saved=normalizeSave(value);
        if (saved) return saved;
      } catch {
        // Try the previous committed copy.
      }
    }
    const legacy = (()=>{try{return Boolean(localStorage.getItem("aig-demo-settings"));}catch{return false;}})();
    try {
      if (localStorage.getItem(saveKey) || localStorage.getItem(backupKey)) storageError = "存档无法读取。原存档仍保留。";
    } catch {
      storageError = "浏览器无法访问存档。";
    }
    return initialSave(legacy);
  }
  state = load();
  const slot = () => state.slots[state.active];

  function commit(change, {touch = true} = {}) {
    if (storageError) throw Error(storageError);
    const draft = structuredClone(state);
    const result = change(draft.slots[draft.active],draft);
    if (touch) draft.slots[draft.active].updatedAt = Date.now();
    const serialized = JSON.stringify(draft);
    const previous = localStorage.getItem(saveKey);
    // Back up only a readable save from this schema.
    if (previous) {
      try {
        const parsed = JSON.parse(previous);
        if (normalizeSave(parsed)) localStorage.setItem(backupKey,previous);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
    }
    localStorage.setItem(saveKey,serialized);
    state = draft;
    updateBalance();
    return result;
  }
  function ensureSaved() {
    if (storageError) return;
    try {
      if (!localStorage.getItem(saveKey)) commit(()=>{});
    } catch (error) {
      storageError = "浏览器无法保存进度。";
      message(storageError);
    }
  }
  function activeSlotCharacter() {
    settings.character = slot().owned.includes(slot().selected) ? slot().selected : slot().owned[0];
    settings.opponent = null;
    applySettings();
  }
  activeSlotCharacter();

  function portrait(key) {
    const definition = characters[key];
    return definition.displayPortrait ?? definition.portrait;
  }
  function recruit(pool, count) {
    if (!Object.hasOwn(pools,pool) || ![1,10].includes(count)) throw Error("无效的招募选项");
    return commit(profile=>{
      if (profile.pending) throw Error("请先查看上次抽取结果");
      if (profile.balance < price*count) throw Error("余晖不足");
      profile.balance -= price*count;
      const draws = [];
      for (let index=0;index<count;index++) {
        const pity = (profile.pity[pool] ?? 0)+1;
        if (pity < hardPity && Math.random() >= characterRate(pity)) {
          profile.pity[pool]=pity;
          const equipment=commonEquipment[Math.floor(Math.random()*commonEquipment.length)];
          profile.equipment[equipment.id]=(profile.equipment[equipment.id]??0)+1;
          draws.push({id:equipment.id,title:equipment.name,label:equipment.name,kind:"item",source:equipment.icon,amount:1});
          continue;
        }
        const qualifyingResult=pool==="标准池" || pity>=hardPity || Math.random()<featuredCharacterRate;
        profile.pity[pool]=qualifyingResult ? 0 : pity;
        const roster=qualifyingResult ? pools[pool] : gifted;
        const key=roster[Math.floor(Math.random()*roster.length)], name=names[key], art=portrait(key);
        if (!profile.owned.includes(key)) {
          profile.owned.push(key);
          draws.push({id:key,title:name,label:name,kind:"character",source:art,amount:1,characterName:name});
          continue;
        }
        const equipment=characterEquipment[name].find(item=>!profile.equipment[item.id]);
        if (equipment) {
          profile.equipment[equipment.id]=1;
          draws.push({id:equipment.id,title:equipment.name,label:equipment.name,kind:"equipment",source:equipment.icon,amount:1,portrait:art,characterName:name});
        } else {
          profile.balance+=price;
          draws.push({id:"afterglow-refund",title:"返还余晖",label:"返还余晖 ×"+price,kind:"refund",source:afterglow,amount:price,portrait:art,characterName:name});
        }
      }
      profile.pending={pool,draws};
      const time=Date.now();
      const history=Array.isArray(profile.recruitHistory) ? profile.recruitHistory : [];
      const entries=draws.map(({kind,title,characterName,amount},index)=>({pool,time,index:index+1,count,kind,title,characterName,amount}));
      profile.recruitHistory=[...entries.reverse(),...history].slice(0,recruitHistoryLimit);
      return draws;
    });
  }
  const el = (tag, text, className) => {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    if (className) node.className=className;
    return node;
  };
  function button(text, action, disabled = false) {
    const node=el("button",text,"quiet");
    node.type="button";
    node.disabled=disabled;
    node.addEventListener("click",()=>{
      try { action(); } catch(error) { message(error.message); }
    });
    return node;
  }
  function updateBalance() {
    if (!state) return;
    const balance=document.querySelector("#progression-balance");
    const image=new Image();
    image.src=imageUrl(afterglow);
    image.alt="";
    const value=slot().balance.toLocaleString();
    balance.replaceChildren(image,document.createTextNode("余晖 "+value));
    document.querySelector("#menu-afterglow-value").textContent=value;
  }
  function showReward(items, source) {
    reward.dataset.source=source;
    const list=reward.querySelector(".progression-reward-items");
    list.replaceChildren(...items.map(({source,label})=>{
      const item=el("figure");
      const image=new Image();image.src=imageUrl(source);image.alt="";
      item.append(image,el("figcaption",label));
      return item;
    }));
    reward.showModal();
  }

  function renderTasks() {
    const profile=slot();
    const ready=task=>!profile.claimed.includes(task.id)&&(profile.metrics[task.key]??0)>=task.target;
    const categories=["全部",...new Set(tasks.map(task=>task.category))];
    const layout=el("div",null,"progress-task-layout");
    const nav=el("nav",null,"progress-task-nav");
    for (const category of categories) {
      const node=button(category,()=>{taskCategory=category;render();});
      node.setAttribute("aria-pressed",String(category===(taskCategory??"全部")));
      nav.append(node);
    }
    const list=el("div",null,"progress-list");
    const claim=ids=>{
      const total=commit(draft=>{
        const claimed=tasks.filter(task=>ids.includes(task.id)&&!draft.claimed.includes(task.id)&&(draft.metrics[task.key]??0)>=task.target);
        draft.claimed.push(...claimed.map(task=>task.id));
        const amount=claimed.reduce((sum,task)=>sum+task.value,0);
        draft.balance+=amount;
        if (amount) draft.pendingTaskReward=(draft.pendingTaskReward??0)+amount;
        return amount;
      });
      render();
      if(!total) message("当前没有可领取的任务奖励。");
    };
    if (profile.pendingTaskReward && !reward.open) showReward([{source:afterglow,label:"余晖 ×"+profile.pendingTaskReward}],"task");
    list.append(button("一键领取",()=>claim(tasks.filter(ready).map(task=>task.id)),!tasks.some(ready)));
    const visible=tasks.filter(task=>!taskCategory||taskCategory==="全部"||task.category===taskCategory);
    visible.sort((a,b)=>Number(ready(b))-Number(ready(a))||Number(profile.claimed.includes(a.id))-Number(profile.claimed.includes(b.id)));
    for(const task of visible){
      const row=el("article",null,"progress-row");
      const description=el("div");
      const progress=el("progress");progress.max=task.target;progress.value=Math.min(profile.metrics[task.key]??0,task.target);
      progress.setAttribute("aria-label",task.title);
      description.append(el("strong",task.title+" "+task.target),el("small",progress.value+" / "+task.target+" · "+task.value+" 余晖"),progress);
      const done=profile.claimed.includes(task.id);
      row.append(description,button(done?"已领取":"领取",()=>claim([task.id]),!ready(task)));
      list.append(row);
    }
    layout.append(nav,list);content.append(layout);
    paginateCompact(list,[...list.querySelectorAll(".progress-row")],compactRows);
  }

  function equippedSlots(profile,key) {
    const saved=profile.equipped[key];
    const worn = typeof saved==="string" ? [saved] : Object.values(saved??{});
    const exclusive = characterEquipment[names[key]]??[];
    const result = {};
    const eligible = [...exclusive,...commonEquipment];
    for (const item of eligible) {
      const category=equipmentSlot(item);
      if (worn.includes(item.id) && !result[category]) result[category]=item.id;
    }
    return result;
  }

  function renderEquipment() {
    const roster=Object.keys(names);
    let key=equipmentCharacter??settings.character;
    let selection=null;
    const defaultFilter=id=>slot().owned.includes(id) && [...commonEquipment,...characterEquipment[names[id]]].some(item=>slot().equipment[item.id]) ? "owned" : "catalog";
    let filter=defaultFilter(key);
    const layout=el("div",null,"loadout");
    const art=el("aside",null,"loadout-character");
    const inventory=el("section",null,"loadout-inventory");
    const characterArt=new Image();characterArt.alt="";
    const roleName=el("h3");
    const slotGrid=el("div",null,"loadout-slots");
    const rosterNav=el("nav",null,"loadout-roster");
    rosterNav.setAttribute("aria-label","选择角色");
    const tabs=el("div",null,"loadout-tabs");
    const items=el("div",null,"loadout-items");
    const details=el("aside",null,"loadout-details");

    if(!equipmentCharacter){
      for(const id of roster){
        rosterNav.append(button(names[id],()=>{
          key=id;
          selection=null;
          filter=defaultFilter(id);
          update();
        }));
        rosterNav.lastElementChild.dataset.character=id;
      }
    }
    const tabButtons=[
      button("已持有",()=>{filter="owned";update();}),
      button("装备图鉴",()=>{filter="catalog";update();}),
    ];
    tabs.append(...tabButtons);
    const artFrame=el("div",null,"loadout-art-frame");
    const equippedPanel=el("div",null,"loadout-equipped");
    artFrame.append(characterArt);
    equippedPanel.append(roleName,slotGrid);
    art.append(artFrame,equippedPanel);
    inventory.append(tabs,items,details);
    layout.append(art,inventory);
    if(!equipmentCharacter)content.append(rosterNav);
    content.append(layout);

    function icon(item){
      const image=new Image();image.src=imageUrl(item.icon);image.alt="";
      return image;
    }

    function update() {
      const profile=slot();
      const available=profile.owned.includes(key);
      const exclusive=characterEquipment[names[key]];
      const eligible=[...exclusive,...commonEquipment];
      const equipped=equippedSlots(profile,key);
      const visible=filter==="owned"?eligible.filter(item=>profile.equipment[item.id]):eligible;
      const picked=visible.find(item=>item.id===selection)??visible.find(item=>item.id===equipped[equipmentSlot(item)])??visible[0];
      selection=picked?.id??null;
      layout.style.setProperty("--loadout-accent",characterColors[key]);
      if(characterArt.dataset.character!==key){
        characterArt.src=imageUrl(portrait(key));
        characterArt.dataset.character=key;
      }
      roleName.textContent=names[key];
      slotGrid.replaceChildren(...categories.map(category=>{
        const item=eligible.find(entry=>entry.id===equipped[category]);
        const slotButton=button("",()=>{
          selection=item.id;
          filter="owned";
          update();
        },!item);
        slotButton.classList.add("loadout-slot");
        slotButton.dataset.category=category;
        slotButton.append(el("small",category));
        if(item)slotButton.append(icon(item));
        slotButton.append(el("span",item?.name??(available?"未装备":"尚未招募")));
        return slotButton;
      }));
      for(const node of rosterNav.children)node.setAttribute("aria-pressed",String(node.dataset.character===key));
      tabButtons.forEach((node,index)=>node.setAttribute("aria-pressed",String(filter===(index===0?"owned":"catalog"))));
      items.replaceChildren();
      if(!visible.length)items.append(el("p","暂无可装备物品。招募获得后会显示在这里。","loadout-empty"));
      for(const [title,group] of [["专属装备",exclusive],["普通装备",commonEquipment]]){
        const list=visible.filter(item=>group.includes(item));
        if(!list.length)continue;
        const section=el("section");
        const grid=el("div",null,"loadout-grid");
        for(const item of list){
          const count=profile.equipment[item.id]??0;
          const tile=button("",()=>{selection=item.id;update();});
          tile.className="loadout-tile";
          tile.dataset.item=item.id;
          tile.setAttribute("aria-pressed",String(item.id===picked?.id));
          tile.toggleAttribute("data-locked",!count);
          tile.setAttribute("aria-label",item.name+(count?"，持有 "+count:"，未获得"));
          const badge=el("small",equipped[equipmentSlot(item)]===item.id?"已装备":count?"×"+count:"未获得");
          tile.append(icon(item),el("span",item.name),badge);
          grid.append(tile);
        }
        section.append(el("h3",title),grid);items.append(section);
      }
      const tiles=[...items.querySelectorAll(".loadout-tile")];
      paginateCompact(items,tiles,()=>innerHeight<500?3:4,tiles.find(tile=>tile.dataset.item===picked?.id));
      details.replaceChildren();
      if(!picked){
        details.append(button("浏览装备图鉴",()=>{filter="catalog";update();}));
        return;
      }
      const description=el("div");
      description.append(el("small",equipmentSlot(picked)+"槽 · "+(exclusive.includes(picked)?"角色专属":"通用")),
        el("h3",picked.name),el("p",picked.description));
      const count=profile.equipment[picked.id]??0;
      const used=Object.keys(profile.equipped).filter(id=>equippedSlots(profile,id)[equipmentSlot(picked)]===picked.id).length;
      const wearing=equipped[equipmentSlot(picked)]===picked.id;
      const action=wearing?"卸下":!available?"尚未招募":!count?"未获得":count<=used?"其他角色已装备":equipped[equipmentSlot(picked)]?"替换":"装备";
      details.append(icon(picked),description,button(action,()=>{
        commit(draft=>{
          const next={...equippedSlots(draft,key)};
          if(wearing)delete next[equipmentSlot(picked)];
          else next[equipmentSlot(picked)]=picked.id;
          draft.equipped[key]=next;
        });
        update();
      },!available||!wearing&&count<=used));
    }
    update();
  }

  function renderSaves() {
    const toolbar=el("div",null,"save-toolbar");
    const list=el("div",null,"progress-list");
    const emptyIndex=state.slots.indexOf(null);
    const occupied=state.slots.flatMap((save,index)=>save ? [{save,index}] : []);
    occupied.sort((a,b)=>Number(b.index===state.active)-Number(a.index===state.active)
      ||(b.save.updatedAt??0)-(a.save.updatedAt??0));
    const manage=(change,{switchSlot=false,notice=""}={})=>{
      try{
        commit(change,{touch:false});
        if(switchSlot)activeSlotCharacter();
        render();
        if(notice)message(notice);
      }catch(error){message(error.message);}
    };
    const createButton=button("新建存档",()=>{
      manage((_,draft)=>{
        draft.slots[emptyIndex]=freshSlot(emptyIndex);
        draft.active=emptyIndex;
      },{switchSlot:true,notice:"已创建并切换到新存档。"});
    },emptyIndex<0);
    toolbar.append(el("strong",occupied.length+" / "+saveSlotLimit+" 个存档"),createButton);
    for(const {save,index} of occupied){
      const active=index===state.active;
      const row=el("article",null,"progress-row save-row");
      if(active)row.setAttribute("aria-current","true");
      const details=el("div");
      details.append(el("strong",save.name??"存档 "+(index+1)));
      const summary=(active?"当前存档 · ":"")+save.owned.length+" 位角色 · "+save.balance.toLocaleString()+" 余晖";
      details.append(el("small",save.updatedAt?summary+" · "+new Date(save.updatedAt).toLocaleString():summary));
      row.append(details);
      if(!active)row.append(button("切换",()=>{
        manage((_,draft)=>{draft.active=index;},{switchSlot:true,notice:"已切换到「"+save.name+"」。"});
      }));
      row.append(button("重命名",()=>{
        const name=prompt("存档名称",save.name)?.trim().slice(0,24);
        if(name&&name!==save.name)manage((_,draft)=>{draft.slots[index].name=name;});
      }));
      if(!active)row.append(button("删除",()=>{
        if(confirm("永久删除「"+save.name+"」？")){
          manage((_,draft)=>{draft.slots[index]=null;},{notice:"已删除存档。"});
        }
      }));
      list.append(row);
    }
    const exportButton=button("导出全部",()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));
      const link=el("a");link.href=url;link.download="aig-demo-save.json";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    const file=el("input");file.type="file";file.accept="application/json,.json";file.hidden=true;
    file.addEventListener("change",async()=>{
      try{
        const saved=normalizeSave(JSON.parse(await file.files[0].text()));
        if(!saved)throw Error("存档格式不受支持。");
        if(!confirm("导入将替换本机全部存档。继续？"))return;
        manage((_,draft)=>Object.assign(draft,saved),{switchSlot:true,notice:"已导入存档。"});
      }catch(error){message(error.message);}
      finally{file.value="";}
    });
    toolbar.append(exportButton,button("导入存档",()=>file.click()),file);
    content.append(toolbar,list);
    paginateCompact(list,[...list.querySelectorAll(".save-row")],compactRows);
  }

  function render() {
    screen.dataset.page = tab;
    const backContainer = tab === "recruit" ? screen.querySelector("header") : front;
    backContainer.append(frontBackButtons.progression);
    updateBalance();
    message(storageError);
    content.replaceChildren();
    document.querySelector("#progression-title").textContent={recruit:"招募",tasks:"任务",equipment:"装备",saves:"存档"}[tab];
    if(tab==="tasks") renderTasks();
    else if(tab==="equipment") renderEquipment();
    else if(tab==="saves") renderSaves();
    else {
      const iframe=document.createElement("iframe");
      iframe.title="招募";
      iframe.className="recruit-frame";
      iframe.srcdoc=recruitDocument;
      content.append(iframe);
    }
  }
  document.querySelectorAll("[data-progress-open]").forEach(node=>node.addEventListener("click",()=>{
    tab=node.dataset.progressOpen;
    equipmentCharacter=null;
    showFront("progression");
    render();
  }));
  document.querySelector("#progression-back").addEventListener("click",()=>{
    content.replaceChildren();
    if(equipmentCharacter){
      const character=equipmentCharacter;
      equipmentCharacter=null;
      showFront("characters");
      showCharacter(character);
      document.querySelector("#character-equipment").focus();
      return;
    }
    showFront();
    document.querySelector('[data-progress-open="'+tab+'"]').focus();
  });
  function showBattleReward() {
    const amount=slot().pendingBattleRewards?.[0];
    if(!reward.open && amount) showReward([{source:afterglow,label:"余晖 ×"+amount}],"battle");
  }

  reward.addEventListener("close",()=>{
    const source=reward.dataset.source;
    try {
      if(source==="task" && slot().pendingTaskReward) commit(profile=>{profile.pendingTaskReward=0;});
      if(source==="battle" && slot().pendingBattleRewards?.length) {
        commit(profile=>{profile.pendingBattleRewards.shift();});
        showBattleReward();
      }
    } catch(error) {message(error.message);}
  });
  reward.addEventListener("click",event=>{
    if(event.target!==reward)return;
    const r=reward.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)reward.close();
  });
  window.aigProgression = {
    showBattleReward,
    recruit,
    playRecruitButtonSound,
    setRecruitLoop,
    stopRecruitLoop,
    playRecruitItemSound,
    pending(){
      const pending=slot().pending;
      if(!pending)return pending;
      return {...pending,draws:pending.draws.map(draw=>draw.characterName==="GPT" ? {
        ...draw,
        characterName:"ChatGPT",
        title:draw.title==="GPT"?"ChatGPT":draw.title,
        label:draw.label==="GPT"?"ChatGPT":draw.label,
      } : draw)};
    },
    recruitHistory:()=>Array.isArray(slot().recruitHistory) ? slot().recruitHistory : [],
    recruitHistoryLimit,
    acknowledge:()=>{if(slot().pending)commit(profile=>{profile.pending=null;});},
    balance:()=>slot().balance,
    activeSaveSlot:()=>state.active,
    settleProbeRun(runId,passed,saveSlot = state.active) {
      const amount = Math.min(10000,Math.max(0,passed) * 1000);
      if (typeof runId !== "string" || !runId || !Number.isInteger(passed) || passed < 0) throw Error("无效的探针构建结算。");
      if (!amount) return 0;
      const current = state.slots[saveSlot];
      if (!current) throw Error("找不到本次构建所属的存档。");
      if (Object.hasOwn(current.probeReceipts ?? {},runId)) return current.probeReceipts[runId];
      return commit((_,draft) => {
        const profile = draft.slots[saveSlot];
        (profile.probeReceipts ??= Object.create(null))[runId] = amount;
        profile.balance += amount;
        (profile.pendingBattleRewards ??= []).push(amount);
        profile.updatedAt = Date.now();
        return amount;
      });
    },
    grantConsoleEquipment(){
      return commit(profile=>{
        let added=0;
        for(const item of [...commonEquipment,...Object.values(characterEquipment).flat()]){
          if(profile.equipment[item.id]>0)continue;
          profile.equipment[item.id]=1;
          added++;
        }
        return added;
      });
    },
    addConsoleAfterglow(amount){
      return commit(profile=>{ profile.balance+=amount; });
    },
    ageRating:()=>settings.ageRating,
    hasAdultRating:()=>slot().adultRatingUnlocked === true,
    usesAdultRating:()=>slot().adultRatingEnabled === true,
    unlockAdultRating(){
      if (!slot().adultRatingUnlocked) commit(profile=>{ profile.adultRatingUnlocked=true; });
    },
    setAdultRating(enabled){
      if (slot().adultRatingUnlocked && enabled !== (slot().adultRatingEnabled === true)) {
        commit(profile=>{ profile.adultRatingEnabled=enabled; });
      }
    },
    pity:pool=>slot().pity[pool]??0,
    recruitPityLimit:hardPity,
    recruitBaseCharacterRate:baseCharacterRate,
    nextCharacterRate:pool=>characterRate((slot().pity[pool]??0)+1),
    asset:imageUrl,
    recruitPortrait(name){
      const key=Object.keys(names).find(id=>names[id]===name);
      return adultDisplayPortrait(key);
    },
    hasCharacter:key=>slot().owned.includes(key),
    menuPortrait:()=>slot().menuPortrait,
    menuArtLayout:()=>slot().menuArtLayout,
    saveMenuArtLayout(layout){commit(profile=>{profile.menuArtLayout=layout;});},
    setMenuPortrait(character, variant){
      commit(profile=>{ profile.menuPortrait={character,variant}; });
    },
    battleEquipment(key){
      const profile=slot();
      const ids=Object.values(equippedSlots(profile,key));
      return Object.fromEntries([...commonEquipment,...(characterEquipment[names[key]]??[])]
        .filter(item=>ids.includes(item.id)&&profile.equipment[item.id]>0)
        .map(item=>[item.id,item.name]));
    },
    loadoutAura(key){
      const equipped=equippedSlots(slot(),key);
      const exclusive=characterEquipment[names[key]];
      return exclusive?.length===categories.length
        && exclusive.every(item=>equipped[equipmentSlot(item)]===item.id&&slot().equipment[item.id]>0)
        ? characterColors[key] : null;
    },
    usesAdultPortrait(key){
      return slot().adultPortraits?.[key] === true;
    },
    selectAdultPortrait(key, enabled){
      if (settings.ageRating !== "18" || !this.hasAdultRating() || !this.loadoutAura(key)) return;
      commit(profile=>{ (profile.adultPortraits ??= {})[key]=enabled; });
    },
    openEquipment(key){
      equipmentCharacter=key;
      tab="equipment";
      showFront("progression");
      render();
      document.querySelector("#progression-back").focus();
    },
    selectCharacter(key){
      if(slot().owned.includes(key))commit(profile=>{profile.selected=key;});
    },
    track(battle,key,amount=1){
      if(!battle?.progressionMetrics||battle.tutorial||battle.difficulty==="training")return;
      battle.progressionMetrics[key]=(battle.progressionMetrics[key]??0)+amount;
    },
    settleBattle(battle){
      if(battle.progressionSettled||battle.tutorial||battle.difficulty==="training")return;
      try {
        commit(profile=>{
          profile.battles++;
          profile.metrics.battle=(profile.metrics.battle??0)+1;
          profile.metrics.rounds=(profile.metrics.rounds??0)+battle.round;
          for(const [key,value] of Object.entries(battle.progressionMetrics))profile.metrics[key]=(profile.metrics[key]??0)+value;
          if(battle.units.a.hp>0&&!battle.units.e.hp){
            profile.wins++;
            profile.metrics.wins=(profile.metrics.wins??0)+1;
            const amount=({easy:45,normal:65,hard:85,fear:105})[battle.difficulty]??0;
            profile.balance+=amount;
            if(amount)(profile.pendingBattleRewards??=[]).push(amount);
          }
        });
        battle.progressionSettled=true;
      } catch(error) { console.error("Progression save failed",error); }
    },
  };
  applySettings();
  document.querySelector("#menu-afterglow-icon").src=imageUrl(afterglow);
  ensureSaved();
  updateBalance();
  showBattleReward();
  window.dispatchEvent(new Event("aig-progression-ready"));
})();
