// ==UserScript==
// @name         ⚙ Multi Modules Lite
// @namespace    http://tampermonkey.net/
// @version      2026.12.28
// @description  Framework modular + Ultra Unlock + Tooltip + módulos completos (cargados desde archivos separados)
// @author       wernser412
// @icon         https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/ICONO.png
// @match        *://*/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand

// Librería para resolver ecuaciones (usada por mathSelectSolve.js). Sin API ni internet en uso.
// @require      https://cdn.jsdelivr.net/npm/nerdamer@1.1.13/all.min.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/ultraUnlock.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/imageTooltip.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/linkSelect.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/iframeUnlock.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/ytSpeedButton.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/ytVolumeBoost.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/ytAudioSync.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/ytToggleComments.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/imageHoverZoom.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/showPasswords.js
// @require      https://github.com/wernser412/Multi-Modules-lite/raw/refs/heads/main/Modules/forceLazyLoadImages.js
// ==/UserScript==

(function () {
"use strict";

/********************************************************
 CORE
********************************************************/

const Core = {
  settings: GM_getValue("modules_lite_pro", {}) || {},
  modules: {}
};

const FAB_VISIBLE_KEY = "mml_fab_visible";

/********************************************************
 SITIOS
 Se agregan desde el menú de Tampermonkey (🌐 Agregar Sitios). Cada sitio
 guarda sus propios módulos activados.
   youtube.com          -> youtube.com y subdominios
   reddit.com/r/*       -> solo direcciones que empiecen así
   ejemplo.*            -> cualquier terminación
********************************************************/

const K_SITES = "mml_sitios";          // ["youtube.com", ...]
const K_BY_SITE = "mml_por_sitio";     // { "youtube.com": { modulo: true } }
const POS_KEY = "mml_fab_pos";

const getSites = () => GM_getValue(K_SITES, []);
const getBySite = () => GM_getValue(K_BY_SITE, {});

const normalizeSite = (text) =>
  String(text).trim().toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "");

function matches(pattern) {
  const [host, ...rest] = pattern.split("/");
  const current = location.hostname.toLowerCase().replace(/^www\./, "");
  const re = new RegExp("^(.*\\.)?" +
    host.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
  if (!re.test(current)) return false;
  const path = rest.join("/").replace(/\*+$/, "");
  return !path || location.pathname.toLowerCase().slice(1).startsWith(path);
}

// Sitio agregado que corresponde a esta página (el más específico)
function currentSite() {
  return getSites().filter(matches).sort((a, b) => b.length - a.length)[0] || null;
}

let site = null;

function loadSite() {
  site = currentSite();
  Core.settings = site ? { ...(getBySite()[site] || {}) } : {};
}

// Primera vez: se conserva lo que ya tenías en youtube.com y en los sitios
// que habías puesto en el botón 🌐 de algún módulo
function migrate() {
  if (GM_getValue(K_SITES, null) !== null) return;
  const oldOn = GM_getValue("modules_lite_pro", {}) || {};
  const oldSites = GM_getValue("modules_lite_sites", {}) || {};
  const sites = new Set(["youtube.com"]);
  Object.values(oldSites).forEach(cfg => {
    const list = Array.isArray(cfg) ? cfg : (cfg?.all ? [] : cfg?.list || []);
    list.filter(x => !String(x).startsWith("!")).map(normalizeSite).forEach(x => x && sites.add(x));
  });
  const bySite = {};
  sites.forEach(name => {
    bySite[name] = {};
    Object.keys(oldOn).forEach(mod => {
      if (!oldOn[mod]) return;
      const cfg = oldSites[mod];
      const list = Array.isArray(cfg) ? cfg : (cfg?.all ? [] : cfg?.list || []);
      const only = list.filter(x => !String(x).startsWith("!")).map(normalizeSite);
      const excluded = list.filter(x => String(x).startsWith("!")).map(x => normalizeSite(x.slice(1)));
      if (excluded.includes(name) || (only.length && !only.includes(name))) return;
      if (mod.startsWith("yt") && !cfg && name !== "youtube.com") return;
      bySite[name][mod] = true;
    });
  });
  GM_setValue(K_BY_SITE, bySite);
  GM_setValue(K_SITES, [...sites]);
}

// Los módulos de YouTube solo se muestran y funcionan en YouTube
const available = (m) => m.category !== "YouTube" || matches("youtube.com");

function save() {
  if (!site) return;
  const all = getBySite();
  all[site] = Core.settings;
  GM_setValue(K_BY_SITE, all);
}

function register(name, mod) {
  Core.modules[name] = {
    name,
    category: "General",
    enabled: false,
    ...mod
  };
}

// Procesa todo lo que los archivos @require dejaron en la cola global.
(window.__MML_QUEUE || []).forEach(({ name, mod }) => register(name, mod));

// Enciende/apaga el módulo según lo guardado para este sitio.
function apply(name) {
  const m = Core.modules[name];
  if (!m) return;
  const shouldRun = !!site && Core.settings[name] === true && available(m);
  if (shouldRun && !m.enabled) {
    try {
      m.enable?.();
      m.enabled = true;
    } catch (e) {
      console.error("Enable error:", name, e);
    }
  } else if (!shouldRun && m.enabled) {
    try {
      m.disable?.();
    } catch {}
    m.enabled = false;
  }
}

function toggle(name, on) {
  const m = Core.modules[name];
  if (!m) return;
  Core.settings[name] = on;
  save();
  apply(name);
  updateBadge();
}

/********************************************************
 UI
********************************************************/

let fab, panel, badge, fabObserver, watchdogTimer;
const STYLE_ID = "mml-theme-style";

// Estado de visibilidad mantenido en memoria. Se lee de storage UNA sola
// vez al arrancar, y luego solo se modifica cuando el usuario hace click
// en el comando del menú. Esto evita que el watchdog/observer "revivan"
// el botón por leer un valor stale del storage en cada chequeo.
let fabVisibleState = GM_getValue(FAB_VISIBLE_KEY, true);

const THEME = `
  #mml-fab {
    position:fixed; right:20px; bottom:20px; width:44px; height:44px;
    border:none; border-radius:50%;
    background:linear-gradient(140deg,#60a5fa,#2563eb 60%,#1e3a8a);
    color:white; font-size:18px; font-weight:bold; cursor:pointer;
    display:flex; align-items:center; justify-content:center;
    z-index:999999;
    box-shadow:0 6px 18px rgba(37,99,235,.4), 0 0 0 1px rgba(255,255,255,.08) inset;
    transition:transform .2s ease, box-shadow .2s ease; user-select:none;
  }
  #mml-fab:hover { box-shadow:0 10px 30px rgba(37,99,235,.6), 0 0 0 1px rgba(255,255,255,.08) inset; }
  #mml-fab:active { transform:scale(.94); }

  #mml-badge {
    position:absolute; top:-4px; right:-4px; min-width:18px; height:18px;
    padding:0 4px; border-radius:9px; background:#111; color:#60a5fa;
    font-size:11px; font-weight:700; display:flex; align-items:center;
    justify-content:center; border:2px solid #1e3a8a;
  }

  #mml-panel {
    position:fixed; right:20px; bottom:76px; width:300px; max-height:70vh;
    background:#14161a; color:#eee; border-radius:14px; padding:0;
    display:none; flex-direction:column; overflow:hidden; z-index:2147483647;
    font-family:-apple-system,Segoe UI,Arial,sans-serif; font-size:13px;
    box-shadow:0 12px 36px rgba(0,0,0,.5); border:1px solid rgba(255,255,255,.06);
    opacity:0; transform:translateY(8px) scale(.98);
    transition:opacity .16s ease, transform .16s ease;
  }
  #mml-panel.open { display:flex; opacity:1; transform:translateY(0) scale(1); }

  #mml-panel .mml-head {
    display:flex; align-items:center; justify-content:space-between; padding:12px 14px;
    background:linear-gradient(180deg,rgba(0,255,153,.1),transparent);
    border-bottom:1px solid rgba(255,255,255,.06);
  }
  #mml-panel .mml-head b { font-size:14px; letter-spacing:.2px; }
  #mml-panel .mml-head { flex-wrap:wrap; gap:8px; }
  #mml-panel .mml-headbtns { display:flex; gap:6px; flex-wrap:wrap; }
  #mml-panel .mml-headbtn {
    background:rgba(255,255,255,.06); border:none; color:#ccc; font-size:11px;
    padding:4px 8px; border-radius:7px; cursor:pointer;
  }
  #mml-panel .mml-headbtn:hover { background:rgba(255,255,255,.12); color:#fff; }

  #mml-panel .mml-body { overflow-y:auto; padding:8px 10px 12px; }
  #mml-panel .mml-cat {
    font-size:10px; text-transform:uppercase; letter-spacing:.08em;
    color:#8a8f98; margin:10px 4px 6px;
  }

  .mml-row {
    display:flex; justify-content:space-between; align-items:center; gap:8px;
    padding:9px 10px; margin:4px 0; background:#1d2025; border-radius:10px;
    transition:background .12s ease;
  }
  .mml-row:hover { background:#23262c; }
  .mml-row .mml-label { display:flex; flex-direction:column; min-width:0; }
  .mml-row .mml-title { font-size:12.5px; color:#eee; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .mml-row .mml-desc { font-size:10.5px; color:#8a8f98; margin-top:1px; }

  .mml-switch { position:relative; width:36px; height:20px; flex:none; }
  .mml-switch input { opacity:0; width:0; height:0; }
  .mml-slider { position:absolute; inset:0; cursor:pointer; background:#3a3d44; border-radius:999px; transition:background .15s ease; }
  .mml-slider::before { content:""; position:absolute; left:2px; top:2px; width:16px; height:16px; border-radius:50%; background:#fff; transition:transform .15s ease; }
  .mml-switch input:checked + .mml-slider { background:#00c48c; }
  .mml-switch input:checked + .mml-slider::before { transform:translateX(16px); }

  .mml-item.mml-off .mml-row { opacity:.45; }
  .mml-sitebtn {
    background:none; border:none; cursor:pointer; font-size:13px; padding:2px 4px;
    border-radius:6px; opacity:.45; flex:none;
  }
  .mml-sitebtn:hover { opacity:1; background:rgba(255,255,255,.08); }
  .mml-sitebtn.on { opacity:1; }
  .mml-rowright { display:flex; align-items:center; gap:4px; flex:none; }
  .mml-sites {
    display:none; margin:-2px 0 6px; padding:8px 10px; background:#181b20;
    border-radius:0 0 10px 10px; border:1px solid rgba(255,255,255,.05);
  }
  .mml-sites.open { display:block; }
  .mml-allrow { display:flex; align-items:center; justify-content:space-between; font-size:12px; color:#eee; margin-bottom:6px; }
  .mml-sites .mml-hint { font-size:10.5px; color:#8a8f98; margin-bottom:6px; line-height:1.35; }
  .mml-sites input[type=text] {
    width:100%; box-sizing:border-box; background:#0f1114; color:#eee;
    border:1px solid #3a3d44; border-radius:7px; padding:6px 8px; font-size:12px; outline:none;
  }
  .mml-sites input[type=text]:focus { border-color:#60a5fa; }
  .mml-sites .mml-sitebtns { display:flex; gap:6px; margin-top:6px; }
  .mml-sites .mml-sitebtns button {
    background:rgba(255,255,255,.08); border:none; color:#ddd; font-size:11px;
    padding:4px 8px; border-radius:7px; cursor:pointer;
  }
  .mml-sites .mml-sitebtns button:hover { background:rgba(255,255,255,.16); }

  #mml-panel .mml-foot { padding:6px 12px 10px; font-size:10px; color:#666; text-align:center; border-top:1px solid rgba(255,255,255,.05); }
`;

/**
 * Inyecta el CSS manualmente (en vez de confiar solo en GM_addStyle)
 * usando un <style id="mml-theme-style"> propio, para poder detectar
 * si YouTube lo elimina (p. ej. al reescribir <head> en navegación SPA)
 * y reinyectarlo.
 */
function ensureStyleInjected() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = THEME;
  (document.head || document.documentElement).appendChild(style);
}

/**
 * Maneja el problema de la Fullscreen API nativa: cuando un elemento
 * entra en fullscreen (p. ej. el <video> de YouTube), el navegador lo
 * renderiza en una capa especial ("top layer") por encima de TODO lo
 * demás, sin importar z-index. Un elemento position:fixed fuera de ese
 * elemento queda tapado aunque siga existiendo en el DOM.
 * Solución: si hay un elemento en fullscreen, movemos el fab/panel
 * dentro de él; al salir, los devolvemos a documentElement.
 */
function handleFullscreenChange() {
  if (!fab || !panel) return;
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const target = fsEl || document.documentElement;
  if (fab.parentNode !== target) target.appendChild(fab);
  if (panel.parentNode !== target) target.appendChild(panel);
}

function updateBadge() {
  if (!badge) return;
  const count = Object.values(Core.modules).filter(m => m.enabled).length; // solo los que corren en ESTE sitio
  badge.textContent = count;
  badge.style.display = count > 0 ? "flex" : "none";
}

/**
 * Garantiza que exista UN SOLO #mml-fab y #mml-panel en el DOM,
 * y que las referencias `fab` / `panel` apunten a los nodos reales
 * y conectados. Esto corrige el bug de YouTube: al navegar (SPA/Polymer)
 * el nodo puede quedar desconectado del árbol, o el script puede
 * inyectarse más de una vez, dejando nodos duplicados "fantasma".
 */
function ensureFabAttached() {
  // 0) Asegurar que el CSS siga existiendo (YouTube puede vaciar <head>).
  ensureStyleInjected();

  // 1) Eliminar duplicados si los hay, quedándonos con el primero.
  const fabDupes = document.querySelectorAll("#mml-fab");
  if (fabDupes.length > 1) {
    fabDupes.forEach((n, i) => { if (i > 0) n.remove(); });
  }
  const panelDupes = document.querySelectorAll("#mml-panel");
  if (panelDupes.length > 1) {
    panelDupes.forEach((n, i) => { if (i > 0) n.remove(); });
  }

  // 2) Resincronizar referencias con lo que realmente hay en el DOM.
  const realFab = document.getElementById("mml-fab");
  const realPanel = document.getElementById("mml-panel");
  if (realFab) fab = realFab;
  if (realPanel) panel = realPanel;

  // 3) Si nuestra referencia quedó desconectada del documento, reinsertarla
  //    respetando si hay un elemento en fullscreen (top layer).
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const target = fsEl || document.documentElement;
  if (fab && !document.documentElement.contains(fab)) {
    target.appendChild(fab);
  }
  if (panel && !document.documentElement.contains(panel)) {
    target.appendChild(panel);
  }

  // 4) Corregir ubicación respecto al fullscreen si cambió mientras tanto.
  handleFullscreenChange();
}

// El botón solo aparece en los sitios agregados
const fabShown = () => fabVisibleState && !!site;

function applyFabVisibility() {
  if (!fab) return;
  ensureFabAttached();
  fab.style.display = fabShown() ? "flex" : "none";
  if (!fabShown()) panel.classList.remove("open");
  else placeUI();
}

function toggleFabVisibility() {
  fabVisibleState = !fabVisibleState;
  GM_setValue(FAB_VISIBLE_KEY, fabVisibleState);
  applyFabVisibility();
}

/* ---------- Posición del botón (se puede arrastrar) ---------- */

let dragged = false;
let dragPos = null;

const limit = (v, max) => Math.min(Math.max(v, 0), Math.max(max, 0));

function placeUI() {
  if (!fab || !panel || fab.style.display === "none") return;
  const width = document.documentElement.clientWidth;
  const pos = dragPos || GM_getValue(POS_KEY, null) || { x: width - 64, y: 20 };
  const left = limit(pos.x, width - 44);
  const bottom = limit(pos.y, window.innerHeight - 44);
  Object.assign(fab.style, { left: left + "px", bottom: bottom + "px", right: "auto" });

  // El panel se abre junto al botón, hacia donde haya más espacio
  const above = window.innerHeight - bottom - 60;
  const openUp = above >= bottom - 16;
  Object.assign(panel.style, {
    right: "auto",
    left: limit(left + 44 - 300, width - 300) + "px",
    bottom: openUp ? bottom + 52 + "px" : "auto",
    top: openUp ? "auto" : window.innerHeight - bottom + 8 + "px",
    maxHeight: Math.max(Math.min(openUp ? above : bottom - 16, window.innerHeight * 0.7), 120) + "px"
  });
}

function enableDrag() {
  let start = null;
  fab.style.touchAction = "none";
  fab.onpointerdown = (e) => {
    const r = fab.getBoundingClientRect();
    start = { px: e.clientX, py: e.clientY, x: r.left, y: window.innerHeight - r.bottom };
    dragged = false;
    fab.setPointerCapture(e.pointerId);
  };
  fab.onpointermove = (e) => {
    if (!start) return;
    const dx = e.clientX - start.px;
    const dy = e.clientY - start.py;
    if (!dragged && Math.hypot(dx, dy) < 5) return; // sigue siendo un clic
    dragged = true;
    dragPos = { x: start.x + dx, y: start.y - dy };
    placeUI();
  };
  fab.onpointerup = fab.onpointercancel = () => {
    if (dragPos) {
      GM_setValue(POS_KEY, { x: parseFloat(fab.style.left), y: parseFloat(fab.style.bottom) });
    }
    start = null;
    dragPos = null;
  };
  window.addEventListener("resize", placeUI);
}

/********************************************************
 EXPORTAR / IMPORTAR (JSON)
********************************************************/

function exportConfig() {
  const data = {
    app: "Multi Modules Lite",
    version: 2,
    exported: new Date().toISOString(),
    sitios: getSites(),
    porSitio: getBySite()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "multi-modules-lite-config.json";
  document.documentElement.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Importar SUMA: agrega sitios y, en los repetidos, manda el archivo
function importConfig() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data?.sitios)) throw new Error("formato");
      const all = getBySite();
      Object.entries(data.porSitio || {}).forEach(([name, mods]) => {
        const key = normalizeSite(name);
        if (!key || !mods || typeof mods !== "object") return;
        all[key] = { ...all[key] };
        Object.entries(mods).forEach(([mod, on]) => { all[key][mod] = on === true; });
      });
      GM_setValue(K_BY_SITE, all);
      setSites([...getSites(), ...data.sitios]);
      alert("Configuración importada correctamente.");
    } catch {
      alert("No se pudo importar: no es un archivo exportado por esta versión.");
    }
  };
  input.click();
}

function resetConfig() {
  if (!confirm("¿Desactivar todos los módulos de " + site + " y olvidar su configuración?")) return;
  Core.settings = {};
  save();
  refreshSite();
}

/* ---------- Cambios de sitio ---------- */

function refreshSite() {
  loadSite();
  Object.keys(Core.modules).forEach(apply);
  updateBadge();
  applyFabVisibility();
  if (panel?.classList.contains("open")) render();
}

function setSites(list) {
  GM_setValue(K_SITES, [...new Set(list.map(normalizeSite).filter(Boolean))]);
  refreshSite();
  renderSites();
}

/********************************************************
 VENTANA DE SITIOS
********************************************************/

let sitesHost = null;
let sitesList = null;

function make(tag, text, css) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (css) el.style.cssText = css;
  return el;
}

function openSites() {
  if (!sitesHost) buildSites();
  if (!sitesHost.isConnected) document.documentElement.appendChild(sitesHost);
  sitesHost.style.display = "block";
  renderSites();
}

function buildSites() {
  // Aislada en Shadow DOM para que el CSS de la página no la deforme
  sitesHost = make("div", "", "position:fixed; top:20px; right:20px; z-index:2147483647;");
  sitesHost.id = "mml-sites-window";
  const root = sitesHost.attachShadow({ mode: "open" });
  const style = make("style", `
    * { box-sizing:border-box; font-family:Segoe UI,Arial,sans-serif; font-size:12.5px; }
    .box { width:min(340px,90vw); max-height:80vh; overflow:auto; background:#14161a; color:#eee;
      border:1px solid #333; border-radius:12px; padding:12px; box-shadow:0 14px 40px rgba(0,0,0,.55); }
    .row { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:8px 0; }
    button { background:#2a2e36; color:#eee; border:0; border-radius:7px; padding:6px 10px; cursor:pointer; }
    button:hover { background:#3a3f4a; }
    input { flex:1; min-width:0; background:#1d2025; color:#eee; border:1px solid #444; border-radius:7px; padding:6px 8px; }
    span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  `);
  const box = make("div");
  box.className = "box";
  const button = (text, action) => {
    const b = make("button", text);
    b.type = "button";
    b.onclick = action;
    return b;
  };
  const row = (...children) => {
    const r = make("div");
    r.className = "row";
    r.append(...children);
    return r;
  };

  const input = make("input");
  input.type = "text";
  input.placeholder = "ejemplo.com";
  const add = (text) => {
    setSites([...getSites(), text]);
    input.value = "";
  };
  input.onkeydown = (e) => { if (e.key === "Enter") add(input.value); };

  sitesList = make("div");
  box.append(
    row(make("span", "🌐 Sitios", "font-weight:700"), button("✕", () => { sitesHost.style.display = "none"; })),
    row(input, button("Agregar", () => add(input.value))),
    row(button("＋ Sitio actual", () => add(location.hostname))),
    sitesList,
    row(button("⬇ Exportar", exportConfig), button("⬆ Importar", importConfig))
  );
  root.append(style, box);
  ["keydown", "keyup", "keypress"].forEach(t => sitesHost.addEventListener(t, e => e.stopPropagation()));
}

function renderSites() {
  if (!sitesList) return;
  sitesList.replaceChildren(...getSites().map(name => {
    const r = make("div");
    r.className = "row";
    const remove = make("button", "Quitar");
    remove.type = "button";
    // Sus módulos se conservan por si vuelves a agregarlo
    remove.onclick = () => setSites(getSites().filter(x => x !== name));
    r.append(make("span", name), remove);
    return r;
  }));
}

function createUI() {
  // Evita crear una segunda UI si el script ya corrió en este documento
  // (p. ej. por doble inyección) — simplemente resincroniza y sale.
  if (document.getElementById("mml-fab")) {
    ensureFabAttached();
    updateBadge();
    applyFabVisibility();
    return;
  }

  ensureStyleInjected();

  fab = document.createElement("div");
  fab.id = "mml-fab";
  fab.textContent = "⚙";

  badge = document.createElement("div");
  badge.id = "mml-badge";
  badge.style.display = "none";
  fab.appendChild(badge);

  panel = document.createElement("div");
  panel.id = "mml-panel";

  const head = document.createElement("div");
  head.className = "mml-head";

  const title = document.createElement("b");
  title.textContent = "⚙ Multi Modules";

  const headBtns = document.createElement("div");
  headBtns.className = "mml-headbtns";

  const btnAll = document.createElement("button");
  btnAll.className = "mml-headbtn";
  btnAll.textContent = "Activar todo";
  btnAll.onclick = () => {
    Object.keys(Core.modules).forEach(name => toggle(name, true));
    render();
  };

  const btnNone = document.createElement("button");
  btnNone.className = "mml-headbtn";
  btnNone.textContent = "Desactivar";
  btnNone.onclick = () => {
    Object.keys(Core.modules).forEach(name => toggle(name, false));
    render();
  };

  const btnReset = document.createElement("button");
  btnReset.className = "mml-headbtn";
  btnReset.textContent = "↺ Restaurar";
  btnReset.title = "Desactiva todos los módulos de este sitio";
  btnReset.onclick = resetConfig;

  headBtns.append(btnAll, btnNone, btnReset);
  head.append(title, headBtns);

  const body = document.createElement("div");
  body.className = "mml-body";

  const foot = document.createElement("div");
  foot.className = "mml-foot";
  foot.textContent = "Multi Modules Lite";
  foot.id = "mml-foot";

  panel.append(head, body, foot);

  document.documentElement.append(fab, panel);

  enableDrag();

  fab.onclick = () => {
    if (dragged) { dragged = false; return; }
    const opening = !panel.classList.contains("open");
    panel.classList.toggle("open", opening);
    if (opening) { render(); placeUI(); }
  };

  updateBadge();
  applyFabVisibility();
  observeFab();
}

/**
 * Vigila el DOM y, si el FAB o el panel se desconectan
 * (por ejemplo, YouTube reemplazando nodos al navegar entre videos
 * o al entrar/salir de fullscreen), los vuelve a insertar automáticamente.
 */
function observeFab() {
  if (fabObserver) fabObserver.disconnect();
  fabObserver = new MutationObserver(() => {
    if (!fab || !document.documentElement.contains(fab) ||
        !panel || !document.documentElement.contains(panel) ||
        !document.getElementById(STYLE_ID)) {
      applyFabVisibility();
    }
  });
  fabObserver.observe(document.documentElement, { childList: true, subtree: false });
  fabObserver.observe(document.head || document.documentElement, { childList: true, subtree: false });

  // Escuchar entradas/salidas de fullscreen nativo (YouTube, players embebidos, etc.)
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => {
    document.addEventListener(ev, handleFullscreenChange, true);
  });

  // Respaldo por si el MutationObserver no llega a disparar en algún
  // escenario particular de YouTube (SPA navigation, view-transitions, etc.)
  if (watchdogTimer) clearInterval(watchdogTimer);
  watchdogTimer = setInterval(() => {
    ensureFabAttached();
    if (currentSite() !== site) refreshSite(); // cambió la dirección sin recargar
    if (fab) fab.style.display = fabShown() ? "flex" : "none";
  }, 1500);
}

function render() {
  if (!panel) return;
  const body = panel.querySelector(".mml-body");
  while (body.firstChild) body.removeChild(body.firstChild);
  const foot = panel.querySelector(".mml-foot");
  if (foot) foot.textContent = "Módulos de " + site;

  const byCategory = {};
  Object.values(Core.modules).filter(available).forEach(m => {
    (byCategory[m.category] ||= []).push(m);
  });

  Object.entries(byCategory).forEach(([cat, mods]) => {
    body.appendChild(Object.assign(make("div", cat), { className: "mml-cat" }));

    mods.forEach(m => {
      const item = Object.assign(make("div"), { className: "mml-item" });
      const row = Object.assign(make("div"), { className: "mml-row" });
      const label = Object.assign(make("div"), { className: "mml-label" });
      label.appendChild(Object.assign(make("div", m.title || m.name), { className: "mml-title" }));
      if (m.desc) label.appendChild(Object.assign(make("div", m.desc), { className: "mml-desc" }));

      const sw = Object.assign(make("label"), { className: "mml-switch" });
      const cb = make("input");
      cb.type = "checkbox";
      cb.checked = !!Core.settings[m.name];
      cb.onchange = () => toggle(m.name, cb.checked);
      sw.append(cb, Object.assign(make("span"), { className: "mml-slider" }));

      row.append(label, sw);
      item.append(row);
      body.appendChild(item);
    });
  });
}

/********************************************************
 BOOT
********************************************************/

const wait = setInterval(() => {

  if (!document.documentElement) return;

  clearInterval(wait);
  migrate();
  loadSite();
  createUI();

  setTimeout(() => {
    Object.keys(Core.modules).forEach(name => {
      apply(name); // respeta interruptor + lista de sitios
    });
    updateBadge();
  }, 0);

}, 50);

// Solo en la página principal. El primero sale arriba en el menú.
if (window.top === window.self) {
  GM_registerMenuCommand("👁 Mostrar/Ocultar GUI", toggleFabVisibility);
  GM_registerMenuCommand("🌐 Agregar Sitios", openSites);
}

})();
