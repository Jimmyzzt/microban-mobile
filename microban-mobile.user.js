// ==UserScript==
// @name         Microban 移动端控制
// @namespace    local.microban.mobile
// @version      1.0.0
// @description  为原版 Microban I–IV 网页增加触控、选关和本机通关记录
// @match        https://html-classic.itch.zone/html/6643410/Microban-1/index.html*
// @match        https://html-classic.itch.zone/html/6643927/Microban-2/index.html*
// @match        https://html-classic.itch.zone/html/6644038/Microban-3/index.html*
// @match        https://html-classic.itch.zone/html/6644143/Microban-4/index.html*
// @match        https://auroriax.github.io/PuzzleScript/play.html*
// @run-at       document-idle
// @grant        none
// @inject-into  page
// @noframes
// ==/UserScript==

(() => {
  "use strict";

  const packs = [
    ["6643410", "dcbd9ff6eff2d1d352a982cdf0bc0817", "I"],
    ["6643927", "2f3b8401598ec27cd212edf0fcf0700d", "II"],
    ["6644038", "4e3e0acf380c4dee39a17f3566995866", "III"],
    ["6644143", "bdb674a685de8f1c7a1e7e16da839507", "IV"]
  ];
  const itch = location.hostname === "html-classic.itch.zone";
  const urls = packs.map(([id, gist], i) => new URL(itch
    ? `/html/${id}/Microban-${i + 1}/index.html`
    : `/PuzzleScript/play.html?p=${gist}`, location.origin));
  const game = urls.findIndex(url => url.pathname === location.pathname && url.search === location.search);
  if (game === -1 || window.top !== window || document.querySelector("#mb-controls")) return;

  const prefix = "microban-mobile:1:";
  let storageUnavailable = false;
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
    catch { storageUnavailable = true; return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(prefix + key, JSON.stringify(value)); }
    catch { storageUnavailable = true; }
  }

  const getLevels = engine => engine.state?.levels?.flatMap((data, index) =>
    data.width && data.height && typeof data.getCell === "function" ? [{index, data}] : []) ?? [];
  const completedKey = (part, index) => `complete:${part}:${index}`;
  const orientation = matchMedia("(orientation: portrait)");
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function waitForLevels(getEngine, signal) {
    const start = performance.now();
    return new Promise((resolve, reject) => {
      const probe = () => {
        if (signal?.aborted) { reject(new DOMException("Aborted", "AbortError")); return; }
        const engine = getEngine();
        const levels = engine ? getLevels(engine) : [];
        if (levels.length) resolve({engine, levels});
        else if (performance.now() - start > 12000) reject(new Error("原网页加载超时"));
        else setTimeout(probe, 80);
      };
      probe();
    });
  }

  async function start() {
    const {engine, levels} = await waitForLevels(() => window);
    const canvas = document.querySelector("#gameCanvas");
    if (!canvas || typeof engine.DoWin !== "function") return;
    const stage = canvas.parentElement;
    const metadata = document.querySelector('meta[name="viewport"]');
    metadata?.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
    const style = document.createElement("style");
    style.textContent = `
      html.mb-active,html.mb-active body{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none;background:#000;touch-action:auto}
      .mb-active .title,.mb-active .footer,.mb-active .tab,.mb-active .mobile-menu,.mb-active #muteButton,.mb-active #unMuteButton{display:none!important}
      #mb-stage{position:fixed;inset:env(safe-area-inset-top) calc(76px + env(safe-area-inset-right)) env(safe-area-inset-bottom) env(safe-area-inset-left);overflow:hidden;touch-action:none}
      #mb-stage #gameCanvas{transform-origin:center;pointer-events:none}
      .mb-ui{box-sizing:border-box;font:14px/1.35 system-ui,sans-serif;color:#f4f4f5;touch-action:manipulation}
      .mb-ui *{box-sizing:border-box}
      .mb-ui [hidden],.mb-ui[hidden]{display:none!important}
      .mb-ui button,.mb-ui select{font:inherit;color:inherit;background:#292b31;border:1px solid #52545c;border-radius:6px;min-height:44px;padding:4px 8px;cursor:pointer}
      .mb-ui button:disabled{opacity:.45;cursor:default}
      .mb-ui button:focus-visible,.mb-ui select:focus-visible{outline:2px solid #9edfff;outline-offset:2px}
      #mb-controls{position:fixed;inset:0 env(safe-area-inset-right) 0 auto;width:76px;background:#17181b;display:grid;grid-template-rows:repeat(4,1fr);gap:4px;padding:max(4px,env(safe-area-inset-top)) 4px max(4px,env(safe-area-inset-bottom));border-left:1px solid #33353b}
      #mb-controls button{font-size:12px;padding:3px}
      #mb-controls button[aria-pressed=true],#mb-picker button[aria-pressed=true]{background:#314b59;border-color:#94cee5}
      #mb-fit{position:absolute;top:6px;right:6px}
      #mb-fit button{font-size:12px;min-height:40px}
      #mb-continue{position:absolute;bottom:8px;right:8px}
      #mb-pad{position:absolute;left:0;top:0;width:min(158px,100%);height:158px;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:3px;padding:4px;background:#1a1b1fff;border:1px solid #696b72;border-radius:9px;touch-action:none}
      #mb-pad button{min-width:0;min-height:0;padding:0;touch-action:none;font-size:17px}
      #mb-pad [data-small]{font-size:11px}
      #mb-grip{cursor:grab}
      #mb-picker{border:1px solid #575962;background:#191a1d;color:#fafafa;border-radius:10px;padding:12px;width:min(640px,calc(100% - 20px));max-height:calc(100dvh - 20px);overflow:auto}
      #mb-picker::backdrop{background:#000a}
      .mb-row{display:flex;align-items:center;justify-content:space-between;gap:6px}
      #mb-picker h2{margin:0;font-size:18px}
      #mb-picker nav{margin:7px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
      #mb-picker p{margin:5px 0;color:#d0d1d5;font-size:12px}
      #mb-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin:6px 0}
      #mb-cards button{min-width:0;background:#212227;padding:3px;display:grid;gap:3px;text-align:left;font-size:12px}
      #mb-cards button[aria-current=true]{border-color:#94cee5}
      #mb-cards span{padding:0 3px}
      #mb-cards .mb-thumb{position:relative;display:block;height:clamp(34px,13vh,92px);padding:0;background:#0d0e10}
      .mb-thumb canvas{position:absolute;inset:3px;width:calc(100% - 6px);height:calc(100% - 6px);object-fit:contain;image-rendering:pixelated}
      .mb-check{color:#a7e9ac;float:right}
      #mb-page{justify-content:center}
      #mb-message{position:absolute;bottom:8px;left:8px;margin:0;padding:5px 7px;background:#17181be8;border-radius:4px;pointer-events:none}
      @media(orientation:portrait){
        #mb-stage{inset:env(safe-area-inset-top) env(safe-area-inset-right) calc(56px + env(safe-area-inset-bottom)) env(safe-area-inset-left)}
        #mb-controls{inset:auto 0 0;width:auto;grid-template:1fr/repeat(4,minmax(0,1fr));height:calc(56px + env(safe-area-inset-bottom));padding:4px max(4px,env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) max(4px,env(safe-area-inset-left));border-left:0;border-top:1px solid #33353b}
        #mb-cards{grid-template-columns:repeat(2,minmax(0,1fr))}
        #mb-cards .mb-thumb{height:clamp(39px,8vh,64px)}
      }
      @media(orientation:landscape) and (max-height:390px){
        #mb-picker{padding:7px}
        #mb-picker button,#mb-picker select{min-height:34px}
        #mb-cards .mb-thumb{height:clamp(34px,11vh,65px)}
      }
    `;
    document.head.append(style);
    stage.id = "mb-stage";
    document.documentElement.classList.add("mb-active");

    function add(tag, parent, attrs = {}) {
      const element = document.createElement(tag);
      for (const [name, value] of Object.entries(attrs)) {
        if (name === "text") element.textContent = value;
        else element.setAttribute(name, value);
      }
      parent.append(element);
      return element;
    }
    function button(parent, text, action, attrs) {
      const element = add("button", parent, {type:"button", text, ...attrs});
      if (action) {
        let start = null;
        let lastTouch = -Infinity;
        element.onpointerdown = event => {
          if (event.pointerType === "touch") start = {id:event.pointerId, x:event.clientX, y:event.clientY};
        };
        element.onpointercancel = () => { start = null; };
        element.onpointerup = event => {
          if (event.pointerId !== start?.id) return;
          const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
          start = null;
          if (distance > 12 || element.disabled) return;
          lastTouch = performance.now();
          action();
        };
        element.onclick = event => {
          if (event.detail > 0 && (!event.pointerType || event.pointerType === "touch")
              && performance.now() - lastTouch < 750) return;
          action();
        };
      }
      return element;
    }

    const dock = add("nav", document.body, {id:"mb-controls", class:"mb-ui", "aria-label":"游戏控制"});
    const fit = add("div", stage, {id:"mb-fit", class:"mb-ui", hidden:""});
    const continuation = add("div", stage, {id:"mb-continue", class:"mb-ui", hidden:""});
    button(continuation, "继续", () => engine.nextLevel());
    const message = add("p", stage, {id:"mb-message", class:"mb-ui", role:"status", hidden:""});
    const pad = add("div", stage, {id:"mb-pad", class:"mb-ui", role:"group", "aria-label":"浮动方向键", hidden:""});
    const dialog = add("dialog", document.body, {id:"mb-picker", class:"mb-ui", "aria-labelledby":"mb-label"});
    const heading = add("div", dialog, {class:"mb-row"});
    add("h2", heading, {id:"mb-label", text:"选择关卡"});
    button(heading, "关闭", () => dialog.close());
    const tabs = add("nav", dialog, {"aria-label":"切换 Microban 篇目"});
    const details = add("p", dialog, {role:"status"});
    const cards = add("div", dialog, {id:"mb-cards"});
    const pagination = add("div", dialog, {id:"mb-page", class:"mb-row"});
    const prev = button(pagination, "上一页", () => navigatePage(page - 1));
    const selectPage = add("select", pagination, {"aria-label":"页码"});
    const next = button(pagination, "下一页", () => navigatePage(page + 1));
    selectPage.onchange = () => navigatePage(Number(selectPage.value));

    let zoom = 1;
    let offsetX = 0;
    let offsetY = 0;
    let part = game;
    let page = 0;
    let selected = null;
    let pending = null;
    let frame = null;
    let messageTimer;
    const previewCache = new Map();
    const settings = {visible:false, locked:false, portrait:[1, 1], landscape:[1, 1], ...read("pad", {})};

    function notify(text) {
      clearTimeout(messageTimer);
      message.textContent = text;
      message.hidden = false;
      messageTimer = setTimeout(() => { message.hidden = true; }, 2500);
    }
    function positionView() {
      offsetX = clamp(offsetX, -stage.clientWidth * zoom / 2, stage.clientWidth * zoom / 2);
      offsetY = clamp(offsetY, -stage.clientHeight * zoom / 2, stage.clientHeight * zoom / 2);
      fit.hidden = zoom === 1 && offsetX === 0 && offsetY === 0;
      canvas.style.transform = `translate(${offsetX}px,${offsetY}px) scale(${zoom})`;
    }
    function resetView() { zoom = 1; offsetX = offsetY = 0; positionView(); }
    function startLevel(index) {
      engine.winning = false;
      engine.loadLevelFromState(engine.state, index);
      engine.updateLocalStorage();
      engine.canvasResize();
      engine.redraw();
      write(`last:${game}`, index);
      continuation.hidden = true;
      resetView();
    }
    function move(direction) {
      if (dialog.open || engine.textMode || engine.winning || engine.againing) return;
      engine.processInput(direction);
      engine.redraw();
    }
    function undo() {
      if (!engine.textMode && !engine.winning) { engine.DoUndo(false, true); engine.redraw(); }
    }
    function restart() {
      if (!engine.textMode) { engine.winning = false; engine.DoRestart(false); engine.redraw(); }
    }

    const limits = () => [Math.max(0, stage.clientWidth - pad.offsetWidth - 12), Math.max(0, stage.clientHeight - pad.offsetHeight - 12)];
    const orientationKey = () => orientation.matches ? "portrait" : "landscape";
    function positionPad() {
      if (pad.hidden) return;
      const [x, y] = settings[orientationKey()];
      const [maxX, maxY] = limits();
      pad.style.left = `${6 + x * maxX}px`;
      pad.style.top = `${6 + y * maxY}px`;
    }
    function syncPad() {
      pad.hidden = !settings.visible;
      toggle.setAttribute("aria-pressed", String(settings.visible));
      lock.textContent = settings.locked ? "解锁" : "锁定";
      lock.setAttribute("aria-pressed", String(settings.locked));
      grip.disabled = settings.locked;
      positionPad();
    }
    button(dock, "Undo", undo, {"aria-label":"Undo 撤回"});
    button(dock, "Restart", restart, {"aria-label":"Restart 重开"});
    const selectLevel = button(dock, "Select Level", openPicker, {"aria-label":"Select Level 选关"});
    const toggle = button(dock, "D-pad", () => {
      settings.visible = !settings.visible; write("pad", settings); syncPad();
    });
    button(fit, "缩放回正", resetView);
    button(pad, "撤回", undo, {"data-small":""});
    button(pad, "↑", () => move(0), {"aria-label":"上"});
    button(pad, "重开", restart, {"data-small":""});
    button(pad, "←", () => move(1), {"aria-label":"左"});
    add("span", pad, {"aria-hidden":"true"});
    button(pad, "→", () => move(3), {"aria-label":"右"});
    const grip = button(pad, "拖动", null, {id:"mb-grip", "data-small":"", "aria-label":"拖动方向键至所需位置"});
    button(pad, "↓", () => move(2), {"aria-label":"下"});
    const lock = button(pad, "锁定", () => {
      settings.locked = !settings.locked; write("pad", settings); syncPad();
    }, {"data-small":""});
    let drag;
    grip.onpointerdown = event => {
      if (settings.locked || event.button !== 0 || drag) return;
      drag = [event.pointerId, event.clientX - pad.offsetLeft, event.clientY - pad.offsetTop, orientationKey()];
      grip.setPointerCapture(event.pointerId);
    };
    grip.onpointermove = event => {
      if (!drag || drag[0] !== event.pointerId || drag[3] !== orientationKey()) return;
      const [maxX, maxY] = limits();
      settings[drag[3]] = [
        maxX ? clamp((event.clientX - drag[1] - 6) / maxX, 0, 1) : 0,
        maxY ? clamp((event.clientY - drag[2] - 6) / maxY, 0, 1) : 0
      ];
      positionPad();
    };
    grip.onlostpointercapture = event => {
      if (drag?.[0] !== event.pointerId) return;
      write("pad", settings);
      drag = null;
    };

    // The original canvas draws the game. The picker uses its own renderer to
    // build a small atlas from sprites already loaded by each original page.
    function getPreviews({engine: source, levels: entries}) {
      const sprites = source.sprites;
      const tile = Math.max(...sprites.filter(Boolean).flatMap(sprite => [sprite.dat[0].length, sprite.dat.length]));
      const bg = source.state.bgcolor;
      // Original renderSprite uses the engine's cell dimensions.
      const oldWidth = source.cellwidth;
      const oldHeight = source.cellheight;
      const stamp = document.createElement("canvas");
      stamp.width = stamp.height = tile;
      const stampContext = stamp.getContext("2d");
      const images = [];
      try {
        source.cellwidth = source.cellheight = tile;
        sprites.forEach((sprite, id) => {
          if (!sprite) return;
          source.renderSprite(stampContext, sprite.dat, sprite.colors, 0, 0, 0);
          const copy = document.createElement("canvas");
          copy.width = copy.height = tile;
          copy.getContext("2d").drawImage(stamp, 0, 0);
          images[id] = copy;
        });
      } finally {
        source.cellwidth = oldWidth;
        source.cellheight = oldHeight;
      }
      return entries.map(({index, data}) => {
        const {width, height} = data;
        const cells = Array.from({length:width * height}, (_, i) => {
          const cell = data.getCell(i);
          return images.flatMap((image, id) => image && cell.get(id) ? [image] : []);
        });
        return {index, width, height, cells, tile, bg};
      });
    }
    function thumbnail(parent, entry) {
      const canvas = add("canvas", parent, {"aria-hidden":"true"});
      canvas.width = entry.width * entry.tile;
      canvas.height = entry.height * entry.tile;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = entry.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      entry.cells.forEach((sprites, i) => {
        const x = Math.floor(i / entry.height) * entry.tile;
        const y = (i % entry.height) * entry.tile;
        for (const sprite of sprites) ctx.drawImage(sprite, x, y);
      });
    }

    function drawPicker() {
      const start = page * 10;
      const count = selected.filter(entry => read(completedKey(part, entry.index), false)).length;
      details.textContent = `已完成 ${count} / ${selected.length}`;
      cards.replaceChildren();
      selected.slice(start, start + 10).forEach((entry, i) => {
        const card = button(cards, "", () => {
          if (part === game) { dialog.close(); startLevel(entry.index); }
          else {
            const url = new URL(urls[part]);
            url.hash = `mb-level=${entry.index}`;
            location.assign(url);
          }
        });
        if (part === game && entry.index === Number(engine.curlevel)) card.setAttribute("aria-current", "true");
        const preview = add("span", card, {class:"mb-thumb"});
        thumbnail(preview, entry);
        const label = add("span", card, {text:`第 ${start + i + 1} 关`});
        if (read(completedKey(part, entry.index), false)) {
          add("span", label, {class:"mb-check", "aria-label":"已完成", text:"✓"});
        }
      });
      const pages = Math.ceil(selected.length / 10);
      selectPage.replaceChildren(...Array.from({length:pages}, (_, i) => new Option(`${i + 1} / ${pages}`, i)));
      selectPage.value = page;
      pagination.hidden = false;
      prev.disabled = page === 0;
      next.disabled = page + 1 === pages;
    }
    function navigatePage(to) {
      if (!selected || to < 0 || to >= Math.ceil(selected.length / 10)) return;
      page = to;
      drawPicker();
      selectPage.focus();
    }
    function clearPending() {
      pending?.abort();
      pending = null;
      frame?.remove();
      frame = null;
    }
    async function selectPart(index, initial) {
      clearPending();
      part = index;
      page = initial;
      selected = null;
      cards.replaceChildren();
      pagination.hidden = true;
      details.textContent = "正在读取原版关卡…";
      for (const [i, tab] of Array.from(tabs.children).entries()) tab.setAttribute("aria-pressed", String(i === index));
      const request = new AbortController();
      pending = request;
      try {
        if (!previewCache.has(index)) {
          let previews;
          if (index === game) previews = getPreviews({engine, levels});
          else {
            frame = add("iframe", document.body, {
              src:urls[index].href, tabindex:"-1", "aria-hidden":"true", title:"原版关卡预览",
              style:"position:fixed;width:600px;height:400px;left:-10000px;top:0"
            });
            const full = await waitForLevels(() => frame?.contentWindow, request.signal);
            previews = getPreviews(full);
          }
          previewCache.set(index, previews);
        }
        selected = previewCache.get(index);
        page = clamp(page, 0, Math.ceil(selected.length / 10) - 1);
        drawPicker();
      } catch (error) {
        if (request.signal.aborted) return;
        details.textContent = "原网页暂时无法加载。";
        button(cards, "重试", () => selectPart(index, initial));
        const link = add("a", cards, {href:urls[index].href, text:"打开原网页"});
        link.style.color = "#9edfff";
      } finally {
        if (pending === request) clearPending();
      }
    }
    packs.forEach(([, , label], i) => button(tabs, `Microban ${label}`, () => selectPart(i, 0)));
    function openPicker() {
      if (dialog.open) return;
      const ordinal = levels.findIndex(({index}) => index === Number(engine.curlevel));
      dialog.showModal();
      selectPart(game, Math.floor(Math.max(0, ordinal) / 10));
    }
    dialog.addEventListener("close", clearPending);
    window.addEventListener("storage", event => {
      if (dialog.open && selected && event.key?.startsWith(prefix + "complete:")) drawPicker();
    });

    const touches = new Map();
    let swipe = null;
    let pinch = null;
    function midpoint() {
      const [a, b] = touches.values();
      const bounds = stage.getBoundingClientRect();
      return {
        gap:Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        x:(a.x + b.x - bounds.width) / 2 - bounds.left,
        y:(a.y + b.y - bounds.height) / 2 - bounds.top
      };
    }
    function beginPinch() {
      const point = midpoint();
      swipe = null;
      pinch = {gap:point.gap, zoom, x:(point.x - offsetX) / zoom, y:(point.y - offsetY) / zoom};
    }
    function swipeTo(x, y) {
      const dx = x - swipe.x;
      const dy = y - swipe.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      const vertical = Math.abs(dy) > Math.abs(dx);
      const distance = vertical ? dy : dx;
      const direction = vertical ? (distance > 0 ? 2 : 0) : (distance > 0 ? 3 : 1);
      const steps = Math.min(8, Math.floor(Math.abs(distance) / 22));
      for (let i = 0; i < steps; i++) move(direction);
      swipe.x = vertical ? x : swipe.x + Math.sign(dx) * steps * 22;
      swipe.y = vertical ? swipe.y + Math.sign(dy) * steps * 22 : y;
    }
    stage.addEventListener("pointerdown", event => {
      if (event.target !== stage || event.button !== 0) return;
      touches.set(event.pointerId, {x:event.clientX, y:event.clientY});
      stage.setPointerCapture(event.pointerId);
      if (touches.size === 1) swipe = {x:event.clientX, y:event.clientY, since:performance.now()};
      if (touches.size === 2) beginPinch();
    });
    stage.addEventListener("pointermove", event => {
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId, {x:event.clientX, y:event.clientY});
      if (pinch && touches.size >= 2) {
        const point = midpoint();
        zoom = clamp(pinch.zoom * point.gap / pinch.gap, .65, 4);
        offsetX = point.x - pinch.x * zoom;
        offsetY = point.y - pinch.y * zoom;
        positionView();
      } else if (swipe && performance.now() - swipe.since > 90) swipeTo(event.clientX, event.clientY);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      stage.addEventListener(type, event => {
        if (!touches.has(event.pointerId)) return;
        if (type === "pointerup" && swipe) swipeTo(event.clientX, event.clientY);
        touches.delete(event.pointerId);
        if (touches.size >= 2) beginPinch();
        else pinch = null;
        if (!touches.size) swipe = null;
      });
    }
    // Suppress the upstream touch listener while the mobile overlay is active.
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
      window.addEventListener(type, event => event.stopImmediatePropagation(), {capture:true, passive:true});
    }
    const keys = {ArrowUp:0, ArrowLeft:1, ArrowDown:2, ArrowRight:3, w:0, a:1, s:2, d:3};
    window.addEventListener("keydown", event => {
      if (dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (Object.hasOwn(keys, key)) move(keys[key]);
      else if (key === "z" || key === "u") undo();
      else if (key === "r" && !event.repeat) restart();
      else if (key === "Escape") selectLevel.click();
      else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);

    const win = engine.DoWin;
    engine.DoWin = function (...args) {
      const index = Number(engine.curlevel);
      if (!engine.winning && levels.some(level => level.index === index)) {
        write(completedKey(game, index), true);
        notify(storageUnavailable ? "已完成 · 浏览器未允许存档" : "已完成");
      }
      return win.apply(this, args);
    };
    document.addEventListener("psplusLevelLoaded", event => {
      write(`last:${game}`, Number(event.detail));
      resetView();
    });
    // Show the picker if the original engine reaches the end of a collection.
    const advance = engine.nextLevel;
    engine.nextLevel = function (...args) {
      const playing = !engine.textMode;
      const result = advance.apply(this, args);
      continuation.hidden = !engine.textMode || engine.titleScreen;
      if (playing && engine.textMode && engine.titleScreen) openPicker();
      return result;
    };

    const requested = /^#mb-level=(\d+)$/.exec(location.hash);
    if (requested) history.replaceState(null, "", location.pathname + location.search);
    const remembered = read(`last:${game}`, Number(engine.curlevel));
    const desired = requested ? Number(requested[1]) : remembered;
    const first = levels.find(level => level.index === desired) ?? levels[0];
    syncPad();
    startLevel(first.index);
    new ResizeObserver(() => {
      engine.canvasResize();
      positionPad();
      positionView();
    }).observe(stage);
    if (storageUnavailable) notify("浏览器未允许存档");
  }

  start().catch(error => console.warn("[Microban 移动端控制]", error));
})();
