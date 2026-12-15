/* ÓRBITA — sistema de contenido
   App estática. Datos en localStorage. Sin dependencias, sin build. */

(function () {
  "use strict";

  // ---------- constantes ----------
  const STORAGE_KEY = "orbita.v1";
  const VIEWS = ["panel", "perfiles", "referencias", "audios", "mercado", "ideas", "guiones", "calendario", "metricas", "ajustes"];
  const FORMATS = ["Reel", "Carrusel", "Secuencia", "Stories", "Pieza larga"];
  const CAL_FORMATS = FORMATS.concat(["DM"]);
  const IDEA_STATUSES = ["Semilla", "Lista", "En guion", "Publicada"];
  const CAL_STATUSES = ["Idea", "Guion", "Grabado", "Editado", "Publicado"];
  const CTA_KEYS = ["ESPACIO", "SISTEMA", "BUCLE"];
  const PLATFORMS = ["TikTok", "Instagram", "YouTube", "Otros"];
  const METRIC_PLATFORMS = ["Instagram", "TikTok", "YouTube", "Otro"];
  const REF_FORMATS = ["Voz en cámara", "Texto en pantalla", "Lista", "Caso", "Foto/secuencia", "Otro"];
  const AUDIO_USAGES = ["Reel a cámara", "Secuencia de fotos", "Stories", "Fondo", "Otro"];
  const DAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  const CTAS = {
    ESPACIO: {
      offerLine: "Comentá ESPACIO y vemos por dónde arrancar. //",
      offerShort: "Comentá ESPACIO y vemos por dónde arrancar.",
      captionLine: "Comentá ESPACIO si querés que te ayude a arrancar.",
      pinned: "ESPACIO → te digo qué parte de tu camino conviene mostrar primero. Una. El resto se ve en la llamada.",
      question: "¿arrancás o lo seguís pensando?",
      action: "arrancar con lo que ya sabés"
    },
    SISTEMA: {
      offerLine: "Comentá SISTEMA y ordenamos qué mostrar primero. //",
      offerShort: "Comentá SISTEMA y ordenamos qué mostrar primero.",
      captionLine: "Comentá SISTEMA si ya tenés el proyecto y querés ordenar qué mostrar primero.",
      pinned: "SISTEMA → te digo qué mostrar primero y en qué orden. Una. El resto se ve en la llamada.",
      question: "¿lo ordenamos o lo dejamos para después?",
      action: "ordenar qué mostrar primero"
    },
    BUCLE: {
      offerLine: "Comentá BUCLE y te paso el primer paso. //",
      offerShort: "Comentá BUCLE y te paso el primer paso.",
      captionLine: "Comentá BUCLE y te paso el primer paso para ordenar lo que ya tenés.",
      pinned: "BUCLE → te paso el primer paso para sacar tu proyecto de la carpeta.",
      question: "¿entrás al BUCLE o lo mirás de afuera?",
      action: "empezar por el primer paso"
    }
  };

  // ---------- utilidades ----------
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const uid = (p) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function num(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function fmtNum(n) {
    try { return new Intl.NumberFormat("es-AR").format(Math.round(num(n))); } catch (e) { return String(Math.round(num(n))); }
  }

  function pct(n) {
    return (Math.round(n * 1000) / 10).toFixed(1).replace(".", ",") + "%";
  }

  function short(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
  }

  function firstNonEmpty() {
    for (let i = 0; i < arguments.length; i++) {
      const v = String(arguments[i] == null ? "" : arguments[i]).trim();
      if (v) return v;
    }
    return "";
  }

  function safeUrl(u) {
    const s = String(u || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function cleanHandle(v) {
    const s = String(v || "").trim();
    if (!s) return "";
    return s.charAt(0) === "@" ? s : "@" + s;
  }

  function localISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function parseISO(s) {
    const parts = String(s || "").split("-").map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return isNaN(d.getTime()) ? null : d;
  }

  function todayISO() { return localISO(new Date()); }

  function addDaysISO(iso, n) {
    const d = parseISO(iso);
    if (!d) return iso;
    d.setDate(d.getDate() + n);
    return localISO(d);
  }

  function startOfWeekISO(date) {
    const base = date instanceof Date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : parseISO(date);
    if (!base) return todayISO();
    const dow = (base.getDay() + 6) % 7;
    base.setDate(base.getDate() - dow);
    return localISO(base);
  }

  function fmtDate(iso) {
    const d = parseISO(iso);
    if (!d) return "Sin fecha";
    return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
  }

  function weekLabel(startISO) {
    const a = parseISO(startISO);
    const b = parseISO(addDaysISO(startISO, 6));
    if (!a || !b) return "";
    if (a.getFullYear() !== b.getFullYear()) {
      return a.getDate() + " " + MESES[a.getMonth()].slice(0, 3) + " " + a.getFullYear() + " – " + b.getDate() + " " + MESES[b.getMonth()].slice(0, 3) + " " + b.getFullYear();
    }
    if (a.getMonth() === b.getMonth()) {
      return a.getDate() + " – " + b.getDate() + " de " + MESES[a.getMonth()] + " " + a.getFullYear();
    }
    return a.getDate() + " " + MESES[a.getMonth()].slice(0, 3) + " – " + b.getDate() + " " + MESES[b.getMonth()].slice(0, 3) + " " + b.getFullYear();
  }

  function weekDays(startISO) {
    return Array.from({ length: 7 }, (_, i) => addDaysISO(startISO, i));
  }

  function optionList(list, selected, placeholder) {
    let html = placeholder != null ? '<option value="">' + esc(placeholder) + "</option>" : "";
    html += list.map((v) => '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + ">" + esc(v) + "</option>").join("");
    return html;
  }

  function field(label, inputHtml, cls) {
    return '<div class="field' + (cls ? " " + cls : "") + '"><label>' + label + "</label>" + inputHtml + "</div>";
  }

  function pageHead(eyebrow, title, sub, actions) {
    return '<div class="page-head"><div><div class="eyebrow">' + esc(eyebrow) + "</div><h1>" + esc(title) + "</h1>" + (sub ? '<p class="page-sub">' + esc(sub) + "</p>" : "") + '</div><div class="toolbar-group">' + (actions || "") + "</div></div>";
  }

  function badge(text, cls) {
    if (!text) return "";
    return '<span class="badge' + (cls ? " " + cls : "") + '">' + esc(text) + "</span>";
  }

  function emptyBox(title, text, action) {
    return '<div class="empty"><strong>' + esc(title) + "</strong>" + esc(text || "") + (action ? '<div style="margin-top:14px">' + action + "</div>" : "") + "</div>";
  }

  function toParagraphs(text) {
    return String(text || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>").join("");
  }

  // ---------- estado ----------
  function defaultState() {
    if (!window.ORBITA_SEED) {
      return { version: 1, activeProfileId: "", profiles: [], references: [], audios: [], market: [], ideas: [], scripts: [], calendar: [], metrics: [] };
    }
    return clone(window.ORBITA_SEED);
  }

  function normalizeState(data, allowEmpty) {
    if (!data || !Array.isArray(data.profiles)) return null;
    if (!data.profiles.length && !allowEmpty) return null;
    ["references", "audios", "market", "ideas", "scripts", "calendar", "metrics"].forEach((k) => {
      if (!Array.isArray(data[k])) data[k] = [];
    });
    data.profiles.forEach((p) => {
      ["name", "handle", "role", "platforms", "link", "offer", "audience", "voice", "pillars", "goal", "cta", "about"].forEach((k) => {
        if (typeof p[k] !== "string") p[k] = "";
      });
      if (!p.cta) p.cta = "ESPACIO";
    });
    if (!data.profiles.some((p) => p.id === data.activeProfileId)) data.activeProfileId = data.profiles.length ? data.profiles[0].id : "";
    return data;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = normalizeState(JSON.parse(raw), true);
        if (parsed) return parsed;
      }
    } catch (e) {
      console.warn("ÓRBITA: no se pudo leer localStorage.", e);
    }
    return normalizeState(defaultState(), true);
  }

  let state = loadState();
  let storageWarned = false;

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn(e);
      if (!storageWarned) {
        storageWarned = true;
        toast("No se pudo guardar en este navegador. Exportá una copia desde Ajustes.");
      }
    }
  }

  const ui = {
    view: "panel",
    weekOffset: 0,
    refPlatform: "todas",
    ideaStatus: "todas",
    ideaFormat: "todos",
    profileForm: null,
    refForm: null,
    audioForm: null,
    marketForm: null,
    ideaForm: null,
    scriptForm: false,
    scriptId: null,
    scriptEditId: null,
    calForm: null,
    calEditId: null,
    metricForm: null,
    metricEditId: null,
    focusSelector: null
  };

  function profile() {
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0] || null;
  }

  function ensureActive() {
    if (!state.profiles.some((p) => p.id === state.activeProfileId)) {
      state.activeProfileId = state.profiles[0] ? state.profiles[0].id : "";
    }
  }

  function items(key) {
    const p = profile();
    if (!p) return [];
    return state[key].filter((x) => x.profileId === p.id);
  }

  function resetProfileUI() {
    ui.refForm = null;
    ui.audioForm = null;
    ui.marketForm = null;
    ui.ideaForm = null;
    ui.scriptForm = false;
    ui.scriptId = null;
    ui.scriptEditId = null;
    ui.calForm = null;
    ui.calEditId = null;
    ui.metricForm = null;
    ui.metricEditId = null;
    ui.refPlatform = "todas";
    ui.ideaStatus = "todas";
    ui.ideaFormat = "todos";
    ui.weekOffset = 0;
  }

  // ---------- métricas: cálculo ----------
  function rateOf(m) {
    const reach = num(m.alcance);
    if (!reach) return 0;
    return (num(m.interacciones) + num(m.compartidos)) / reach;
  }

  function aggregate(list, keyFn) {
    const map = new Map();
    list.forEach((m) => {
      const k = keyFn(m);
      if (!k) return;
      if (!map.has(k)) map.set(k, { key: k, n: 0, reach: 0, inter: 0, shares: 0, consultas: 0, rateSum: 0 });
      const a = map.get(k);
      a.n++;
      a.reach += num(m.alcance);
      a.inter += num(m.interacciones);
      a.shares += num(m.compartidos);
      a.consultas += num(m.consultas);
      a.rateSum += rateOf(m);
    });
    return Array.from(map.values()).map((a) => ({ key: a.key, n: a.n, reach: a.reach, inter: a.inter, shares: a.shares, consultas: a.consultas, rate: a.rateSum / a.n }));
  }

  // ---------- motor de sugerencias ----------
  let sugCache = {};

  function draftFromRef(ref, p) {
    const map = { "Voz en cámara": "Reel", "Texto en pantalla": "Reel", "Lista": "Carrusel", "Caso": "Carrusel", "Foto/secuencia": "Secuencia", "Otro": "Reel" };
    return {
      title: "Robar de " + (ref.author || "la referencia") + ": " + short(firstNonEmpty(ref.takeaway, ref.hook, ref.title), 58),
      hook: firstNonEmpty(ref.hook, ref.title, "Gancho a adaptar"),
      thesis: firstNonEmpty(ref.takeaway, "Qué quiere probar la pieza."),
      proof: ref.title ? "Referencia: " + ref.title + " (" + ref.platform + " · " + ref.author + ")" : "Referencia de " + ref.author,
      format: map[ref.format] || "Reel",
      cta: CTA_KEYS.includes(p.cta) ? p.cta : "ESPACIO",
      status: "Semilla",
      audioId: "",
      notes: "Robado de " + ref.author + " · " + ref.platform + (ref.url ? " · " + ref.url : ""),
      sourceRefId: ref.id
    };
  }

  function draftFromGap(m, p) {
    return {
      title: "Hueco: " + short(m.gap, 58),
      hook: "Lo que nadie está mostrando: " + short(m.gap, 76),
      thesis: "En " + m.account + " funciona: " + firstNonEmpty(m.whatWorks, "lo que ya se ve en el mercado."),
      proof: "Hueco detectado mirando " + m.account + " (" + (m.platform || "redes") + ").",
      format: "Reel",
      cta: CTA_KEYS.includes(p.cta) ? p.cta : "ESPACIO",
      status: "Semilla",
      audioId: "",
      notes: "Oportunidad frente a " + m.account + ": " + m.gap,
      sourceMarketId: m.id
    };
  }

  function buildSuggestions(p) {
    sugCache = {};
    const out = [];
    if (!p) return out;

    const refs = state.references.filter((x) => x.profileId === p.id);
    const audios = state.audios.filter((x) => x.profileId === p.id);
    const market = state.market.filter((x) => x.profileId === p.id);
    const ideas = state.ideas.filter((x) => x.profileId === p.id);
    const scripts = state.scripts.filter((x) => x.profileId === p.id);
    const cal = state.calendar.filter((x) => x.profileId === p.id);
    const metrics = state.metrics.filter((x) => x.profileId === p.id);
    const baseCta = CTA_KEYS.includes(p.cta) ? p.cta : "ESPACIO";

    function add(sug) {
      sugCache[sug.id] = sug;
      out.push(sug);
    }

    function hasScript(ideaId) {
      return scripts.some((s) => s.ideaId === ideaId);
    }

    // 1. Ideas sin guion
    let made = 0;
    ideas.forEach((idea) => {
      if (made >= 2) return;
      if (idea.status === "Publicada" || hasScript(idea.id)) return;
      made++;
      add({
        id: "make-" + idea.id,
        title: "Escribí el guion de “" + short(idea.title, 48) + "”",
        detail: "Ya tenés gancho y tesis. Sale con guion, caption, comentario fijado y plan de grabación.",
        action: { label: "Escribir guion", type: "makeScript", ideaId: idea.id, primary: true }
      });
    });

    // 2. Referencias que todavía no son idea
    refs.filter((r) => !ideas.some((i) => i.sourceRefId === r.id)).slice(0, 2).forEach((ref) => {
      add({
        id: "ref-" + ref.id,
        title: "Robar de " + ref.author + ": " + short(firstNonEmpty(ref.takeaway, ref.hook, ref.title), 52),
        detail: "Gancho original: “" + short(firstNonEmpty(ref.hook, ref.title), 88) + "”.",
        action: { label: "Guardar como idea", type: "saveIdea", draft: draftFromRef(ref, p) }
      });
    });

    // 3. Huecos de mercado que todavía no son idea
    market.filter((m) => m.gap && !ideas.some((i) => i.sourceMarketId === m.id)).slice(0, 2).forEach((m) => {
      add({
        id: "gap-" + m.id,
        title: "Hueco frente a " + m.account + ": " + short(m.gap, 50),
        detail: "Lo que ya funciona ahí: " + short(firstNonEmpty(m.whatWorks, "sin dato cargado."), 84),
        action: { label: "Convertir en idea", type: "saveIdea", draft: draftFromGap(m, p) }
      });
    });

    // 4. Métricas
    if (!metrics.length) {
      add({
        id: "met-empty",
        title: "Cargá tus primeras métricas",
        detail: "Sin números, las sugerencias salen solo de referencias y mercado. Cargá alcance, compartidos y consultas.",
        action: { label: "Ir a Métricas", type: "goto", view: "metricas" }
      });
    } else {
      const valid = metrics.filter((m) => num(m.alcance) > 0);
      const byFormat = aggregate(valid, (m) => m.format).sort((a, b) => b.rate - a.rate);
      if (byFormat.length && byFormat[0].rate > 0) {
        const f = byFormat[0];
        add({
          id: "met-fmt-" + f.key,
          title: "Repetí " + f.key + ": mejor tasa (" + pct(f.rate) + ")",
          detail: f.n + " pieza(s) · " + f.shares + " compartidos · " + f.consultas + " consultas. Es el formato que más responde en " + p.name + ".",
          action: {
            label: "Guardar idea de formato",
            type: "saveIdea",
            draft: {
              title: "Repetir " + f.key + ": segundo ángulo",
              hook: "[Gancho nuevo para " + f.key + "]",
              thesis: "El formato " + f.key + " tuvo la mejor tasa (" + pct(f.rate) + ") en " + p.name + ".",
              proof: f.n + " pieza(s), " + f.shares + " compartidos, " + f.consultas + " consultas.",
              format: FORMATS.includes(f.key) ? f.key : "Reel",
              cta: baseCta,
              status: "Semilla",
              audioId: "",
              notes: "Sale de las métricas cargadas. Mismo formato, ángulo nuevo."
            }
          }
        });
      }
      const byCta = aggregate(valid.filter((m) => CTA_KEYS.includes(m.cta) && num(m.consultas) > 0), (m) => m.cta).sort((a, b) => b.consultas - a.consultas);
      if (byCta.length) {
        const c = byCta[0];
        add({
          id: "met-cta-" + c.key,
          title: "El CTA que más responde: " + c.key,
          detail: c.consultas + " consulta(s) en " + c.n + " pieza(s). Usalo como cierre de la próxima pieza.",
          action: {
            label: "Guardar idea con " + c.key,
            type: "saveIdea",
            draft: {
              title: "Pieza de cierre con " + c.key,
              hook: "[Gancho a definir]",
              thesis: "Cerrar con " + c.key + ": es el CTA que más consultas trajo (" + c.consultas + ").",
              proof: c.n + " pieza(s) con " + c.key + " · " + c.consultas + " consultas.",
              format: "Reel",
              cta: c.key,
              status: "Semilla",
              audioId: "",
              notes: "Sale de las métricas cargadas."
            }
          }
        });
      }
      const top = metrics.slice().sort((a, b) => num(b.consultas) - num(a.consultas))[0];
      if (top && num(top.consultas) > 0) {
        add({
          id: "met-top-" + top.id,
          title: "Replicá el ángulo de “" + short(top.title, 46) + "”",
          detail: top.consultas + " consulta(s) · " + top.compartidos + " compartidos · tasa " + pct(rateOf(top)) + ".",
          action: {
            label: "Guardar segundo ángulo",
            type: "saveIdea",
            draft: {
              title: "Segundo ángulo: " + top.title,
              hook: "[Cambiar el gancho, mismo tema]",
              thesis: "“" + top.title + "” trajo " + top.consultas + " consultas; repetir el tema con otra entrada.",
              proof: (top.platform || "Red") + " · " + top.format + " · tasa " + pct(rateOf(top)) + ".",
              format: FORMATS.includes(top.format) ? top.format : "Reel",
              cta: CTA_KEYS.includes(top.cta) ? top.cta : baseCta,
              status: "Semilla",
              audioId: "",
              notes: "Sale de la métrica con más consultas."
            }
          }
        });
      }
    }

    // 5. Audio sin asignar
    if (audios.length) {
      const ideaNoAudio = ideas.find((i) => !i.audioId && i.status !== "Publicada");
      if (ideaNoAudio) {
        const audio = audios.find((a) => a.usage === "Reel a cámara") || audios[0];
        add({
          id: "audio-" + ideaNoAudio.id,
          title: "Poné audio a “" + short(ideaNoAudio.title, 46) + "”",
          detail: "Sugerido: " + audio.name + (audio.artist ? " — " + audio.artist : "") + " (" + (audio.usage || "a cámara") + ").",
          action: { label: "Asignar audio", type: "assignAudio", audioId: audio.id, ideaId: ideaNoAudio.id }
        });
      }
    } else {
      add({
        id: "audio-empty",
        title: "Sumá un audio a la biblioteca",
        detail: "Guardá los audios que ya usás o querés probar. Después se asignan a las ideas.",
        action: { label: "Ir a Audios", type: "goto", view: "audios" }
      });
    }

    // 6. Calendario de esta semana
    const thisWeek = startOfWeekISO(new Date());
    const weekEnd = addDaysISO(thisWeek, 6);
    const thisWeekEntries = cal.filter((c) => c.date >= thisWeek && c.date <= weekEnd);
    if (!thisWeekEntries.length) {
      add({
        id: "plan-week",
        title: "Tu semana está vacía",
        detail: "Armá la semana en un clic: reel, secuencia, stories, carrusel y pieza larga a partir de tus ideas.",
        action: { label: "Armar semana", type: "planWeek", primary: true }
      });
    } else {
      const unscheduled = scripts.filter((s) => !cal.some((c) => c.scriptId === s.id || (s.ideaId && c.ideaId === s.ideaId)));
      unscheduled.slice(0, 1).forEach((s) => {
        add({
          id: "sched-" + s.id,
          title: "Falta fecha: “" + short(s.title, 48) + "”",
          detail: "Guion listo en formato " + s.format + ". Programalo en la semana.",
          action: { label: "Abrir calendario", type: "goto", view: "calendario" }
        });
      });
    }

    // 7. Faltantes de base
    if (!refs.length) {
      add({
        id: "need-refs",
        title: "Cargá 3 referencias que te sirvan",
        detail: "Con el gancho y qué te llevás de cada una, el sistema puede proponerte ideas.",
        action: { label: "Ir a Referencias", type: "goto", view: "referencias" }
      });
    }
    if (!ideas.length) {
      add({
        id: "need-ideas",
        title: "Creá la primera idea",
        detail: "Una idea por semana. Después se traduce a reel, carrusel, secuencia, stories y pieza larga.",
        action: { label: "Ir a Ideas", type: "goto", view: "ideas" }
      });
    }
    return out;
  }

  function renderSuggestions(list, limit) {
    if (!list.length) return emptyBox("No hay sugerencias todavía", "Cargá referencias, ideas o métricas y aparecen solas.");
    const shown = list.slice(0, limit || list.length);
    return '<div class="sug-list">' + shown.map((s) => {
      const cls = s.action && s.action.primary ? "btn btn-sm btn-primary" : "btn btn-sm";
      const btn = s.action ? '<button type="button" class="' + cls + '" data-action="sug" data-sug="' + esc(s.id) + '">' + esc(s.action.label) + "</button>" : "";
      return '<div class="sug"><div class="sug-text"><strong>' + esc(s.title) + "</strong><span>" + esc(s.detail) + "</span></div>" + btn + "</div>";
    }).join("") + "</div>";
  }

  // ---------- generador de guiones ----------
  function splitSentences(text) {
    return String(text || "").split(/\n+/).map((s) => s.trim()).filter(Boolean)
      .map((s) => s.replace(/([.!?…])\s+/g, "$1\n")).join("\n").split(/\n+/).map((s) => s.trim()).filter(Boolean);
  }

  function upper(s) { return String(s || "").toUpperCase(); }

  function buildSlides(content, support, ctaLine, max) {
    const body = content.slice(0, max - 1);
    const out = body.slice();
    const free = max - out.length - 1;
    if (free > 0) out.push.apply(out, support.slice(Math.max(0, support.length - free)));
    out.push(ctaLine);
    return out;
  }

  function buildGuion(idea, format, cta) {
    const c = CTAS[cta] || CTAS.ESPACIO;
    const hook = firstNonEmpty(idea.hook, idea.title, "Gancho a definir").trim();
    const thesis = String(idea.thesis || "").trim();
    const proof = String(idea.proof || "").trim();
    const hookLines = hook.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const thesisSentences = splitSentences(thesis);
    const proofSentences = splitSentences(proof);
    const question = "Contestá con una palabra: " + c.question;

    const support = ["Lo que no se muestra, no se entiende.", "Y lo que no se entiende, se discute por precio."];
    const content = hookLines.concat(thesisSentences, proofSentences);

    if (format === "Carrusel") {
      const plates = buildSlides(content, support, c.offerShort, 6);
      return "[PLACAS]\n" + plates.map((l, i) => String(i + 1).padStart(2, "0") + " — " + l).join("\n") + "\n\nUna frase por placa. La última lleva el CTA.";
    }

    if (format === "Secuencia") {
      const frames = buildSlides(content, support, "Compartilo con alguien que le sirva.", 10);
      return "[FRAMES]\n" + frames.map((l, i) => String(i + 1).padStart(2, "0") + " — " + l).join("\n") + "\n\nUn frame por frase. Sin cara. Sin keyword: cierra pidiendo compartido.";
    }

    if (format === "Stories") {
      const lines = ["[STORIES]", "1 · Encuesta — " + c.question.replace("¿", "").replace("?", "")];
      lines.push("2 · Prueba — " + firstNonEmpty(proofSentences[0], thesisSentences[0], hookLines[0]));
      lines.push("3 · Breakdown — " + firstNonEmpty(thesisSentences[0], hookLines[0]));
      if (thesisSentences[1]) lines.push("4 · Desarrollo — " + thesisSentences[1]);
      lines.push((lines.length) + " · CTA — " + c.offerShort);
      return lines.join("\n");
    }

    if (format === "Pieza larga") {
      const parts = ["Apertura — " + hookLines.join(" ")];
      if (thesis) parts.push("Desarrollo — " + thesisSentences.join(" "));
      if (proof) parts.push("Prueba — " + proofSentences.join(" "));
      parts.push("Giro — lo que no se muestra, no se entiende. Y lo que no se entiende, se discute por precio.");
      parts.push("Cierre — " + c.offerShort);
      return ["[PIEZA LARGA]"].concat(parts.map((p, i) => (i + 1) + " · " + p)).join("\n");
    }

    // Reel
    const out = [];
    hookLines.forEach((l, i) => {
      out.push("> " + l + (i === hookLines.length - 1 ? " ///" : ""));
    });
    if (thesisSentences.length) {
      out.push(">");
      thesisSentences.forEach((l, i) => out.push("> " + l + (i === thesisSentences.length - 1 ? " //" : "")));
    }
    if (proofSentences.length) {
      out.push(">");
      proofSentences.forEach((l) => out.push("> " + l));
      out[out.length - 1] += " ///";
    }
    out.push(">");
    out.push("> Lo que no se muestra, no se entiende. //");
    out.push("> Y lo que no se entiende, se discute por precio. ///");
    out.push(">");
    out.push("> " + c.offerLine);
    out.push(">");
    out.push("> " + question);
    out.push("");
    out.push("// pausa de 1 s · /// pausa de 2 s");
    return out.join("\n");
  }

  function buildCaption(idea, format, cta) {
    const c = CTAS[cta] || CTAS.ESPACIO;
    const proof = String(idea.proof || "").trim();
    const openings = {
      "Reel": "Lo que explicás por privado es lo que te falta publicar.",
      "Carrusel": "Si tu trabajo se entiende recién cuando lo explicás, el carrusel todavía no está mostrando el proceso.",
      "Secuencia": "El alcance no lo da la estética. Lo da una frase que incomoda en el primer frame.",
      "Stories": "Una story no vende sola. Prepara la conversación que sigue en el DM.",
      "Pieza larga": "Un caso contado con calma vende más que diez frases sueltas."
    };
    const lines = [];
    lines.push(openings[format] || openings.Reel);
    lines.push("");
    lines.push("Tres señales de que te está pasando:");
    lines.push("");
    lines.push("1. Te preguntan lo mismo y respondés una y otra vez.");
    lines.push("2. Tenés algo terminado que todavía no mostraste.");
    lines.push("3. Podés explicarlo en voz alta, pero no aparece en tu perfil.");
    lines.push("");
    lines.push(proof || "Eso que repetís no es una consulta: es contenido.");
    lines.push("");
    lines.push("No necesitás preparar una clase.");
    lines.push("Contá ese tramo en tres pasos: qué había antes, qué decidiste, qué cambió después.");
    lines.push("");
    lines.push(format === "Secuencia" ? "Si te sirve, compartilo con alguien que le sirva." : c.captionLine);
    return lines.join("\n");
  }

  function buildRecordPlan(idea, format, audio) {
    const base = {
      "Reel": "Plano fijo a cámara, a la altura de los ojos. Pantalla negra 2 s con la primera línea. Una toma por bloque; cortes cada 2–3 s. Cierre sin sonrisa: no leer el caption en cámara.",
      "Carrusel": "6 placas verticales 1080×1350. Frames del video o fotos de proceso + una frase por placa, texto editable. Placa 1 con la tensión; última con el CTA. Sin pedir guardado ni reposteo.",
      "Secuencia": "8 a 10 fotos verticales. Una frase por frame, sin cara. Publicar como carrusel de fotos en TikTok. Sin keyword: cierra pidiendo compartido y el comentario fijado abre una pregunta.",
      "Stories": "4 a 6 placas: encuesta → prueba → breakdown → CTA. Responder cada DM con una pregunta concreta, no con un halago.",
      "Pieza larga": "Grabar por bloques separados. Apoyar el texto en capturas del proceso. Primer plano de la cara solo en la apertura y el cierre."
    };
    const lines = [base[format] || base.Reel];
    if (audio) {
      lines.push("Audio: " + audio.name + (audio.artist ? " — " + audio.artist : "") + (audio.usage ? " · " + audio.usage : "") + (audio.mood ? " · " + audio.mood : "") + ". Volumen bajo: la voz manda.");
    } else {
      lines.push("Audio: elegí uno de la biblioteca de Audios o grabá en silencio.");
    }
    lines.push("Regla: el caption no repite el guion; aporta diagnóstico y aplicación.");
    lines.push("Qué no hacer: no pedir guardado ni reposteo, no halagar en el DM, no improvisar el cierre.");
    return lines.join("\n");
  }

  function buildScriptObject(ideaLike, format, cta, profileObj) {
    const p = profileObj || profile();
    const fmt = FORMATS.includes(format) ? format : "Reel";
    const key = CTA_KEYS.includes(cta) ? cta : "ESPACIO";
    const audio = ideaLike.audioId ? state.audios.find((a) => a.id === ideaLike.audioId) : null;
    const now = todayISO();
    const sinKeyword = fmt === "Secuencia";
    return {
      id: uid("s"),
      profileId: p.id,
      ideaId: ideaLike.id || "",
      title: firstNonEmpty(ideaLike.title, ideaLike.hook, "Guion sin título"),
      format: fmt,
      cta: sinKeyword ? "" : key,
      screen: upper(firstNonEmpty(ideaLike.hook, ideaLike.title)),
      guion: buildGuion(ideaLike, fmt, key),
      caption: buildCaption(ideaLike, fmt, key),
      pinned: sinKeyword ? "Contestá con una palabra: " + CTAS[key].question : CTAS[key].pinned,
      recordPlan: buildRecordPlan(ideaLike, fmt, audio),
      createdAt: now,
      updatedAt: now
    };
  }

  function createScriptFromIdea(ideaId) {
    const p = profile();
    const idea = state.ideas.find((i) => i.id === ideaId && i.profileId === p.id);
    if (!idea) { toast("No se encontró la idea."); return; }
    const existing = state.scripts.find((s) => s.ideaId === idea.id);
    if (existing) {
      ui.scriptId = existing.id;
      ui.scriptForm = false;
      go("guiones");
      return;
    }
    const script = buildScriptObject(idea, FORMATS.includes(idea.format) ? idea.format : "Reel", CTA_KEYS.includes(idea.cta) ? idea.cta : (CTA_KEYS.includes(p.cta) ? p.cta : "ESPACIO"), p);
    state.scripts.unshift(script);
    idea.status = "En guion";
    ui.scriptId = script.id;
    ui.scriptForm = false;
    ui.scriptEditId = null;
    save();
    go("guiones");
    toast("Guion creado desde la idea");
  }

  // ---------- piezas de interfaz ----------
  function statCard(value, label) {
    return '<div class="stat-card"><div class="stat-value">' + esc(typeof value === "number" ? fmtNum(value) : value) + '</div><div class="stat-label">' + esc(label) + "</div></div>";
  }

  function filterChip(label, active, attrs) {
    return '<button type="button" class="chip' + (active ? " active" : "") + '" ' + attrs + ">" + esc(label) + "</button>";
  }

  function copyBtn(kind, id, label) {
    return '<button type="button" class="btn btn-sm btn-ghost" data-action="copy" data-kind="' + esc(kind) + '" data-id="' + esc(id) + '">' + esc(label || "Copiar") + "</button>";
  }

  // ---------- vista: panel ----------
  function renderPanel() {
    const p = profile();
    if (!p) return emptyBox("Sin perfiles", "Creá un perfil para empezar.", '<button class="btn btn-primary" data-action="goto" data-view="perfiles">Ir a Perfiles</button>');
    const refs = items("references");
    const audios = items("audios");
    const ideas = items("ideas");
    const scripts = items("scripts");
    const cal = items("calendar");
    const metrics = items("metrics");
    const suggestions = buildSuggestions(p);
    const ws = startOfWeekISO(new Date());
    const weekEnd = addDaysISO(ws, 6);
    const weekPieces = cal.filter((c) => c.date >= ws && c.date <= weekEnd);
    const consultas = metrics.reduce((a, m) => a + num(m.consultas), 0);
    const sinGuion = ideas.filter((i) => i.status !== "Publicada" && !scripts.some((s) => s.ideaId === i.id)).length;
    const link = safeUrl(p.link);
    return (
      '<section class="hero">' +
        '<div class="eyebrow">' + esc(p.role || "Perfil") + (p.handle ? " · " + esc(p.handle) : "") + "</div>" +
        "<h1>" + esc(p.name) + "</h1>" +
        '<p class="hero-lead">' + esc(firstNonEmpty(p.audience, "Definí a quién le hablás en Perfiles para afinar las sugerencias.")) + "</p>" +
        '<div class="hero-meta">' +
          badge("CTA " + (p.cta || "ESPACIO"), "badge-solid") +
          (p.platforms ? badge(p.platforms) : "") +
          (link ? '<a class="badge" href="' + esc(link) + '" target="_blank" rel="noopener">Abrir link ↗</a>' : badge("Sin link cargado", "badge-dim")) +
        "</div>" +
      "</section>" +
      '<div class="stat-grid">' +
        statCard(ideas.length, "Ideas") +
        statCard(scripts.length, "Guiones") +
        statCard(sinGuion, "Ideas sin guion") +
        statCard(refs.length, "Referencias") +
        statCard(audios.length, "Audios") +
        statCard(weekPieces.length, "Piezas esta semana") +
        statCard(consultas, "Consultas registradas") +
      "</div>" +
      '<div class="grid-2">' +
        '<section class="card">' +
          '<div class="card-head"><div><div class="eyebrow">Sugerencias</div><h2>Qué hacer ahora</h2></div><button class="btn btn-sm" data-action="refresh-suggestions">Actualizar</button></div>' +
          '<p class="small muted" style="margin-bottom:14px">Salen de tus referencias, mercado, ideas, métricas y calendario. Se recalculan solas.</p>' +
          renderSuggestions(suggestions, 5) +
        "</section>" +
        '<div class="stack">' +
          '<section class="card">' +
            '<div class="card-head"><h2>Ritmo de la semana</h2></div>' +
            '<ul class="moves">' +
              '<li><div><strong>Lunes · Reel</strong><span>Idea madre. Pantalla negra y plano fijo. Cierra con el CTA principal.</span></div></li>' +
              '<li><div><strong>Martes · Secuencia</strong><span>8 a 10 frames con frases. Sin keyword. Busca alcance y compartidos.</span></div></li>' +
              '<li><div><strong>Miércoles · Stories</strong><span>Encuesta, prueba, breakdown y CTA. Prepara el DM.</span></div></li>' +
              '<li><div><strong>Jueves · Reel + Carrusel</strong><span>Segundo ángulo de la idea madre. El carrusel va por SISTEMA.</span></div></li>' +
              '<li><div><strong>Viernes a domingo</strong><span>Seguimiento a las 48 h, pieza larga y recap en stories.</span></div></li>' +
            "</ul>" +
          "</section>" +
          '<section class="card card-soft">' +
            '<div class="eyebrow">Objetivo del perfil</div>' +
            '<p class="quote" style="margin-bottom:10px">' + esc(firstNonEmpty(p.goal, "Definí un objetivo en Perfiles.")) + "</p>" +
            (p.offer ? '<p class="small dim" style="margin:0">' + esc(p.offer) + "</p>" : "") +
          "</section>" +
        "</div>" +
      "</div>"
    );
  }

  // ---------- vista: perfiles ----------
  function profileCard(p) {
    const active = p.id === state.activeProfileId;
    const nIdeas = state.ideas.filter((x) => x.profileId === p.id).length;
    const nScripts = state.scripts.filter((x) => x.profileId === p.id).length;
    const nRefs = state.references.filter((x) => x.profileId === p.id).length;
    const link = safeUrl(p.link);
    return (
      '<article class="card' + (active ? " is-active" : "") + '">' +
        '<div class="item-top">' +
          '<div><div class="item-title">' + esc(p.name) + '</div><div class="item-sub">' + esc(firstNonEmpty(p.handle, "Sin usuario")) + (p.role ? " · " + esc(p.role) : "") + "</div></div>" +
          (active ? badge("Activo", "badge-solid") : "") +
        "</div>" +
        '<p class="small muted" style="margin:10px 0 0">' + esc(short(firstNonEmpty(p.audience, p.about, "Sin presentación cargada."), 150)) + "</p>" +
        '<div class="meta-row">' + badge("CTA " + (p.cta || "ESPACIO")) + (p.platforms ? badge(p.platforms) : "") + (link ? '<a class="badge" href="' + esc(link) + '" target="_blank" rel="noopener">Link ↗</a>' : badge("Sin link", "badge-dim")) + "</div>" +
        '<div class="meta-row">' + badge(nIdeas + " ideas", "badge-dim") + badge(nScripts + " guiones", "badge-dim") + badge(nRefs + " referencias", "badge-dim") + "</div>" +
        '<div class="item-actions">' +
          (active ? "" : '<button class="btn btn-sm btn-primary" data-action="profile-use" data-id="' + esc(p.id) + '">Usar perfil</button>') +
          '<button class="btn btn-sm" data-action="profile-edit" data-id="' + esc(p.id) + '">Editar</button>' +
          '<button class="btn btn-sm btn-danger" data-action="profile-delete" data-id="' + esc(p.id) + '">Eliminar</button>' +
        "</div>" +
      "</article>"
    );
  }

  function profileForm(p) {
    const isNew = !p.id;
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nuevo perfil" : "Editar perfil") + "</div><h2>" + esc(isNew ? "Datos del cliente o marca" : p.name) + "</h2></div></div>" +
        '<form data-form="profile" data-id="' + esc(p.id || "") + '">' +
          '<div class="form-grid cols-3">' +
            field("Nombre *", '<input name="name" value="' + esc(p.name || "") + '" required placeholder="TALLER.ZZ">') +
            field("Usuario", '<input name="handle" value="' + esc(p.handle || "") + '" placeholder="@cuenta">') +
            field("Rol", '<input name="role" value="' + esc(p.role || "") + '" placeholder="Estudio · dirección visual">') +
            field("Plataformas", '<input name="platforms" value="' + esc(p.platforms || "") + '" placeholder="Instagram · TikTok">') +
            field("Link", '<input name="link" value="' + esc(p.link || "") + '" placeholder="https://...">') +
            field("CTA principal", '<select name="cta">' + optionList(CTA_KEYS, p.cta || "ESPACIO") + "</select>") +
            field("Oferta", '<input name="offer" value="' + esc(p.offer || "") + '" placeholder="Qué vendés y a cuánto">', "full") +
            field("A quién le hablás", '<textarea name="audience" rows="2" placeholder="Cliente ideal, dolor, deseo">' + esc(p.audience || "") + "</textarea>", "full") +
            field("Voz y tono", '<textarea name="voice" rows="2" placeholder="Voseo, frases cortas...">' + esc(p.voice || "") + "</textarea>", "full") +
            field("Pilares de contenido", '<input name="pillars" value="' + esc(p.pillars || "") + '" placeholder="Proceso, precio, prueba">') +
            field("Objetivo", '<input name="goal" value="' + esc(p.goal || "") + '" placeholder="30 DMs → 3 llamadas → 1 cierre">') +
            '<div class="field full"><label>Presentación del perfil</label><textarea name="about" rows="2" placeholder="Texto público del perfil">' + esc(p.about || "") + "</textarea></div>" +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Crear perfil" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="profile-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function renderPerfiles() {
    let html = pageHead("Perfiles", "Clientes y marcas", "Cada perfil tiene su propio ecosistema. El perfil activo filtra todo lo demás.", '<button class="btn btn-primary" data-action="profile-new">+ Nuevo perfil</button>');
    if (ui.profileForm) {
      const editing = ui.profileForm !== "new" ? state.profiles.find((p) => p.id === ui.profileForm) : null;
      html += profileForm(editing || {});
    }
    html += '<div class="grid-3">' + state.profiles.map(profileCard).join("") + "</div>";
    return html;
  }

  // ---------- vista: referencias ----------
  function refForm(r) {
    const isNew = !r.id;
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nueva referencia" : "Editar referencia") + "</div><h2>" + esc(isNew ? "Qué te sirvió de esta pieza" : firstNonEmpty(r.title, r.author)) + "</h2></div></div>" +
        '<form data-form="ref" data-id="' + esc(r.id || "") + '">' +
          '<div class="form-grid">' +
            field("Cuenta o autor *", '<input name="author" value="' + esc(r.author || "") + '" required placeholder="@cuenta">') +
            field("Plataforma", '<select name="platform">' + optionList(PLATFORMS, r.platform || "TikTok") + "</select>") +
            field("Formato de la referencia", '<select name="format">' + optionList(REF_FORMATS, r.format || "Voz en cámara") + "</select>") +
            field("Link", '<input name="url" value="' + esc(r.url || "") + '" placeholder="https://...">') +
            field("Título de la pieza", '<input name="title" value="' + esc(r.title || "") + '" placeholder="Cómo se llama o de qué habla">', "full") +
            field("Gancho o primera línea", '<input name="hook" value="' + esc(r.hook || "") + '" placeholder="La frase que abre">', "full") +
            '<div class="field full"><label>Qué te llevás / qué robar</label><textarea name="takeaway" rows="3" placeholder="La idea que aplicás a tu contenido">' + esc(r.takeaway || "") + "</textarea></div>" +
            field("Etiquetas", '<input name="tags" value="' + esc(r.tags || "") + '" placeholder="tesis, urgencia, prueba">', "full") +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Guardar referencia" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="ref-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function renderReferencias() {
    const p = profile();
    const all = items("references");
    const platforms = Array.from(new Set(all.map((r) => r.platform).filter(Boolean)));
    const list = all.filter((r) => ui.refPlatform === "todas" || r.platform === ui.refPlatform);
    let html = pageHead("Referencias", "Tu base de referencias", "No es una carpeta de links: de cada una guardás el gancho y qué te llevás. De ahí salen ideas.", '<button class="btn btn-primary" data-action="ref-new">+ Nueva referencia</button>');
    if (ui.refForm) {
      const editing = ui.refForm !== "new" ? all.find((r) => r.id === ui.refForm) : null;
      html += refForm(editing || {});
    }
    if (all.length) {
      html += '<div class="toolbar"><div class="toolbar-group">' +
        filterChip("Todas", ui.refPlatform === "todas", 'data-action="ref-filter" data-value="todas"') +
        platforms.map((pl) => filterChip(pl, ui.refPlatform === pl, 'data-action="ref-filter" data-value="' + esc(pl) + '"')).join("") +
        '</div><span class="small dim">' + esc(all.length + " en " + p.name) + "</span></div>";
    }
    if (!list.length) {
      html += all.length
        ? emptyBox("No hay referencias de esa plataforma", "Cambiá el filtro o cargá una nueva.")
        : emptyBox("Todavía no hay referencias", "Cargá una cuenta que te sirva, el gancho que usa y qué te llevás. El sistema la convierte en idea.", '<button class="btn btn-primary" data-action="ref-new">+ Nueva referencia</button>');
      return html;
    }
    html += '<div class="list">' + list.map((r) => {
      const url = safeUrl(r.url);
      return (
        '<article class="item">' +
          '<div class="meta-row" style="margin-top:0;margin-bottom:8px">' + badge(r.platform || "Red") + (r.format ? badge(r.format, "badge-dim") : "") + "</div>" +
          '<div class="item-title">' + esc(firstNonEmpty(r.title, r.author)) + "</div>" +
          '<div class="item-sub">' + esc(r.author || "Sin autor") + (url ? ' · <a href="' + esc(url) + '" target="_blank" rel="noopener">Ver pieza ↗</a>' : "") + "</div>" +
          (r.hook ? '<p class="quote" style="margin:10px 0 0">“' + esc(r.hook) + "”</p>" : "") +
          (r.takeaway ? '<div class="item-body">' + esc(r.takeaway) + "</div>" : "") +
          (r.tags ? '<div class="meta-row">' + String(r.tags).split(",").map((t) => t.trim()).filter(Boolean).map((t) => '<span class="tag">' + esc(t) + "</span>").join("") + "</div>" : "") +
          '<div class="item-actions">' +
            '<button class="btn btn-sm btn-primary" data-action="ref-to-idea" data-id="' + esc(r.id) + '">Usar como idea</button>' +
            '<button class="btn btn-sm" data-action="ref-edit" data-id="' + esc(r.id) + '">Editar</button>' +
            '<button class="btn btn-sm btn-danger" data-action="ref-delete" data-id="' + esc(r.id) + '">Eliminar</button>' +
          "</div>" +
        "</article>"
      );
    }).join("") + "</div>";
    return html;
  }

  // ---------- vista: audios ----------
  function audioForm(a) {
    const isNew = !a.id;
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nuevo audio" : "Editar audio") + "</div><h2>" + esc(isNew ? "Guardá un audio para probar" : a.name) + "</h2></div></div>" +
        '<form data-form="audio" data-id="' + esc(a.id || "") + '">' +
          '<div class="form-grid">' +
            field("Nombre *", '<input name="name" value="' + esc(a.name || "") + '" required placeholder="vintage vuitton">') +
            field("Artista", '<input name="artist" value="' + esc(a.artist || "") + '" placeholder="earfzilla">') +
            field("Plataforma", '<select name="platform">' + optionList(PLATFORMS, a.platform || "TikTok") + "</select>") +
            field("Uso", '<select name="usage">' + optionList(AUDIO_USAGES, a.usage || "Reel a cámara") + "</select>") +
            field("Clima / mood", '<input name="mood" value="' + esc(a.mood || "") + '" placeholder="lento, íntimo, con peso">') +
            field("Link", '<input name="link" value="' + esc(a.link || "") + '" placeholder="https://...">') +
            '<div class="field full"><label>Notas</label><textarea name="notes" rows="2" placeholder="Cómo se usa, volumen, referencia">' + esc(a.notes || "") + "</textarea></div>" +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Guardar audio" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="audio-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function renderAudios() {
    const all = items("audios");
    let html = pageHead("Audios", "Audios y clima", "Cada audio tiene un uso posible. Se asignan a una idea y entran al plan de grabación.", '<button class="btn btn-primary" data-action="audio-new">+ Nuevo audio</button>');
    if (ui.audioForm) {
      const editing = ui.audioForm !== "new" ? all.find((a) => a.id === ui.audioForm) : null;
      html += audioForm(editing || {});
    }
    if (!all.length) {
      html += emptyBox("Todavía no hay audios", "Guardá el primero y después asignalo a una idea.", '<button class="btn btn-primary" data-action="audio-new">+ Nuevo audio</button>');
      return html;
    }
    html += '<div class="list">' + all.map((a) => {
      const url = safeUrl(a.link);
      const usedIn = items("ideas").find((i) => i.audioId === a.id);
      return (
        '<article class="item">' +
          '<div class="meta-row" style="margin-top:0;margin-bottom:8px">' + badge(a.platform || "Red") + (a.usage ? badge(a.usage, "badge-dim") : "") + (a.mood ? badge(a.mood, "badge-dim") : "") + "</div>" +
          '<div class="item-title">' + esc(a.name || "Audio sin nombre") + (a.artist ? " · " + esc(a.artist) : "") + "</div>" +
          (url ? '<div class="item-sub"><a href="' + esc(url) + '" target="_blank" rel="noopener">Escuchar / ver audio ↗</a></div>' : "") +
          (a.notes ? '<div class="item-body">' + esc(a.notes) + "</div>" : "") +
          (usedIn ? '<p class="small dim" style="margin:8px 0 0">Asignado a la idea: “' + esc(usedIn.title) + "”</p>" : "") +
          '<div class="item-actions">' +
            '<button class="btn btn-sm btn-primary" data-action="audio-to-idea" data-id="' + esc(a.id) + '">Usar con una idea</button>' +
            '<button class="btn btn-sm" data-action="audio-edit" data-id="' + esc(a.id) + '">Editar</button>' +
            '<button class="btn btn-sm btn-danger" data-action="audio-delete" data-id="' + esc(a.id) + '">Eliminar</button>' +
          "</div>" +
        "</article>"
      );
    }).join("") + "</div>";
    return html;
  }

  // ---------- vista: mercado ----------
  function marketForm(m) {
    const isNew = !m.id;
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nueva cuenta observada" : "Editar cuenta") + "</div><h2>" + esc(isNew ? "Qué está pasando en el mercado" : m.account) + "</h2></div></div>" +
        '<form data-form="market" data-id="' + esc(m.id || "") + '">' +
          '<div class="form-grid cols-3">' +
            field("Cuenta *", '<input name="account" value="' + esc(m.account || "") + '" required placeholder="@cuenta">') +
            field("Plataforma", '<select name="platform">' + optionList(METRIC_PLATFORMS, m.platform || "Instagram") + "</select>") +
            field("Seguidores (opcional)", '<input name="followers" value="' + esc(m.followers || "") + '" placeholder="—">') +
            field("Nicho", '<input name="niche" value="' + esc(m.niche || "") + '" placeholder="Arquitectura · divulgación">', "full") +
            field("Link o fuente", '<input name="source" value="' + esc(m.source || "") + '" placeholder="https://...">', "full") +
            '<div class="field full"><label>Qué le funciona</label><textarea name="whatWorks" rows="2" placeholder="Formato, tono o tema que le da resultado">' + esc(m.whatWorks || "") + "</textarea></div>" +
            '<div class="field full"><label>Hueco / oportunidad</label><textarea name="gap" rows="2" placeholder="Qué no está cubriendo y podrías mostrar vos">' + esc(m.gap || "") + "</textarea></div>" +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Guardar cuenta" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="market-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function renderMercado() {
    const all = items("market");
    let html = pageHead("Mercado", "Qué se está haciendo", "Cuentas que mirás, qué les funciona y qué hueco dejan. El hueco se convierte en idea.", '<button class="btn btn-primary" data-action="market-new">+ Nueva cuenta</button>');
    if (ui.marketForm) {
      const editing = ui.marketForm !== "new" ? all.find((m) => m.id === ui.marketForm) : null;
      html += marketForm(editing || {});
    }
    if (!all.length) {
      html += emptyBox("Todavía no observás ninguna cuenta", "Agregá una cuenta del nicho, qué le funciona y qué no está cubriendo.", '<button class="btn btn-primary" data-action="market-new">+ Nueva cuenta</button>');
      return html;
    }
    html += '<div class="grid-2">' + all.map((m) => {
      const url = safeUrl(m.source);
      const already = items("ideas").some((i) => i.sourceMarketId === m.id);
      return (
        '<article class="item">' +
          '<div class="meta-row" style="margin-top:0;margin-bottom:8px">' + badge(m.platform || "Red") + (m.followers ? badge(fmtNum(m.followers) + " seguidores", "badge-dim") : "") + (m.niche ? badge(m.niche, "badge-dim") : "") + "</div>" +
          '<div class="item-title">' + esc(m.account || "Cuenta sin nombre") + "</div>" +
          (url ? '<div class="item-sub"><a href="' + esc(url) + '" target="_blank" rel="noopener">Ver cuenta / fuente ↗</a></div>' : "") +
          (m.whatWorks ? '<div class="item-body"><strong>Qué funciona:</strong> ' + esc(m.whatWorks) + "</div>" : "") +
          (m.gap ? '<p class="small" style="margin:8px 0 0"><strong>Hueco:</strong> ' + esc(m.gap) + "</p>" : "") +
          '<div class="item-actions">' +
            (m.gap ? '<button class="btn btn-sm btn-primary" data-action="market-to-idea" data-id="' + esc(m.id) + '">' + (already ? "Crear otra idea del hueco" : "Convertir hueco en idea") + "</button>" : "") +
            '<button class="btn btn-sm" data-action="market-edit" data-id="' + esc(m.id) + '">Editar</button>' +
            '<button class="btn btn-sm btn-danger" data-action="market-delete" data-id="' + esc(m.id) + '">Eliminar</button>' +
          "</div>" +
        "</article>"
      );
    }).join("") + "</div>";
    return html;
  }

  // ---------- vista: ideas ----------
  function ideaForm(idea) {
    const isNew = !idea.id;
    const audios = items("audios");
    const audioOpts = '<option value="">Sin audio</option>' + audios.map((a) => '<option value="' + esc(a.id) + '"' + (a.id === idea.audioId ? " selected" : "") + ">" + esc(a.name + (a.artist ? " — " + a.artist : "")) + "</option>").join("");
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nueva idea" : "Editar idea") + "</div><h2>" + esc(isNew ? "Una idea con gancho, tesis y prueba" : firstNonEmpty(idea.title, "Idea")) + "</h2></div></div>" +
        '<form data-form="idea" data-id="' + esc(idea.id || "") + '">' +
          '<div class="form-grid">' +
            field("Título *", '<input name="title" value="' + esc(idea.title || "") + '" required placeholder="No necesitás ser el que más sabe">', "full") +
            field("Gancho / primera línea en pantalla", '<textarea name="hook" rows="2" placeholder="La frase que frena el scroll. Podés usar saltos de línea.">' + esc(idea.hook || "") + "</textarea>", "full") +
            '<div class="field full"><label>Tesis</label><textarea name="thesis" rows="2" placeholder="Qué querés que el otro entienda">' + esc(idea.thesis || "") + "</textarea></div>" +
            '<div class="field full"><label>Prueba / dato</label><textarea name="proof" rows="2" placeholder="Un caso, un número, una decisión concreta">' + esc(idea.proof || "") + "</textarea></div>" +
            field("Formato", '<select name="format">' + optionList(FORMATS, idea.format || "Reel") + "</select>") +
            field("CTA", '<select name="cta">' + optionList(CTA_KEYS, idea.cta || "ESPACIO") + "</select>") +
            field("Estado", '<select name="status">' + optionList(IDEA_STATUSES, idea.status || "Semilla") + "</select>") +
            field("Audio", '<select name="audioId">' + audioOpts + "</select>") +
            '<div class="field full"><label>Notas</label><textarea name="notes" rows="2" placeholder="Cómo se cuenta, referencias, qué no hacer">' + esc(idea.notes || "") + "</textarea></div>" +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Guardar idea" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="idea-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function ideaCard(idea) {
    const audio = state.audios.find((a) => a.id === idea.audioId);
    const script = state.scripts.find((s) => s.ideaId === idea.id);
    const sameHook = (idea.hook || "").trim().toLowerCase() === (idea.title || "").trim().toLowerCase();
    return (
      '<article class="item">' +
        '<div class="meta-row" style="margin-top:0;margin-bottom:8px">' +
          badge(idea.status || "Semilla", idea.status === "Publicada" ? "badge-solid" : "") +
          badge(idea.format || "Reel") +
          badge("CTA " + (idea.cta || "—")) +
          (audio ? badge("Audio: " + audio.name) : "") +
          (script ? badge("Con guion") : "") +
        "</div>" +
        '<div class="item-title">' + esc(idea.title || "Idea sin título") + "</div>" +
        (idea.hook && !sameHook ? '<p class="quote" style="margin:8px 0 0">“' + esc(idea.hook) + "”</p>" : "") +
        (idea.thesis ? '<div class="item-body">' + esc(idea.thesis) + "</div>" : "") +
        (idea.proof ? '<p class="small muted" style="margin:8px 0 0">' + esc(idea.proof) + "</p>" : "") +
        (idea.notes ? '<p class="small dim" style="margin:8px 0 0">' + esc(idea.notes) + "</p>" : "") +
        '<div class="item-actions">' +
          (script
            ? '<button class="btn btn-sm btn-primary" data-action="open-script" data-id="' + esc(script.id) + '">Ver guion</button>'
            : '<button class="btn btn-sm btn-primary" data-action="idea-to-script" data-id="' + esc(idea.id) + '">Escribir guion</button>') +
          '<button class="btn btn-sm" data-action="idea-edit" data-id="' + esc(idea.id) + '">Editar</button>' +
          '<button class="btn btn-sm" data-action="idea-duplicate" data-id="' + esc(idea.id) + '">Duplicar</button>' +
          '<button class="btn btn-sm btn-danger" data-action="idea-delete" data-id="' + esc(idea.id) + '">Eliminar</button>' +
        "</div>" +
      "</article>"
    );
  }

  function renderIdeas() {
    const p = profile();
    const all = items("ideas");
    const list = all.filter((i) => (ui.ideaStatus === "todas" || i.status === ui.ideaStatus) && (ui.ideaFormat === "todos" || i.format === ui.ideaFormat));
    let html = pageHead("Ideas", "Una idea madre por semana", "Cada idea se traduce a reel, carrusel, secuencia, stories y pieza larga. El caption no repite el guion.", '<button class="btn btn-primary" data-action="idea-new">+ Nueva idea</button>');
    html += '<section class="card" style="margin-bottom:18px">' +
      '<div class="card-head"><div><div class="eyebrow">Sugerencias para ' + esc(p ? p.name : "") + '</div><h2>Materia prima para nuevas ideas</h2></div><button class="btn btn-sm" data-action="refresh-suggestions">Actualizar</button></div>' +
      renderSuggestions(buildSuggestions(p), 5) +
      "</section>";
    if (ui.ideaForm) {
      const editing = ui.ideaForm !== "new" ? all.find((i) => i.id === ui.ideaForm) : null;
      html += ideaForm(editing || {});
    }
    html += '<div class="toolbar"><div class="toolbar-group">' +
      filterChip("Todas", ui.ideaStatus === "todas", 'data-action="idea-status" data-value="todas"') +
      IDEA_STATUSES.map((s) => filterChip(s, ui.ideaStatus === s, 'data-action="idea-status" data-value="' + esc(s) + '"')).join("") +
      '</div><div class="toolbar-group">' +
      filterChip("Todos los formatos", ui.ideaFormat === "todos", 'data-action="idea-format" data-value="todos"') +
      FORMATS.map((f) => filterChip(f, ui.ideaFormat === f, 'data-action="idea-format" data-value="' + esc(f) + '"')).join("") +
      "</div></div>";
    if (!list.length) {
      html += emptyBox(
        all.length ? "No hay ideas con ese filtro" : "Todavía no hay ideas",
        all.length ? "Cambiá el filtro o creá una nueva." : "Creá una idea o guardá una sugerencia de arriba.",
        ui.ideaForm ? "" : '<button class="btn btn-primary" data-action="idea-new">+ Nueva idea</button>'
      );
    } else {
      html += '<div class="list">' + list.map(ideaCard).join("") + "</div>";
    }
    return html;
  }

  // ---------- vista: guiones ----------
  function newScriptForm() {
    const ideas = items("ideas");
    const opts = '<option value="">— Tema libre —</option>' + ideas.map((i) => '<option value="' + esc(i.id) + '">' + esc(short(i.title, 70)) + (state.scripts.some((s) => s.ideaId === i.id) ? " · ya tiene guion" : "") + "</option>").join("");
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">Nuevo guion</div><h2>Armar el paquete</h2></div></div>' +
        '<form data-form="script-new">' +
          '<div class="form-grid">' +
            field("Desde una idea", '<select name="ideaId">' + opts + "</select>") +
            field("Formato", '<select name="format">' + optionList(FORMATS, "Reel") + "</select>") +
            field("Tema libre (si no elegís idea)", '<input name="title" placeholder="Ej: por qué no mostrás tu proceso">') +
            field("CTA", '<select name="cta">' + optionList(CTA_KEYS, (profile() && profile().cta) || "ESPACIO") + "</select>") +
          "</div>" +
          '<p class="field-note">El borrador sale con el gancho y la tesis de la idea. El caption se arma aparte: diagnóstico y aplicación, sin repetir el guion.</p>' +
          '<p class="field-note">Secuencia es para TikTok: no lleva keyword; cierra pidiendo compartido y el comentario fijado abre una pregunta.</p>' +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">Crear guion</button>' +
            '<button class="btn btn-ghost" type="button" data-action="script-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function scriptSection(label, text, kind, id, note) {
    return (
      '<div class="script-section">' +
        '<div class="script-label"><span>' + esc(label) + "</span>" + copyBtn(kind, id) + "</div>" +
        '<pre class="pre">' + esc(text || "") + "</pre>" +
        (note ? '<p class="field-note">' + esc(note) + "</p>" : "") +
      "</div>"
    );
  }

  function scriptEditForm(s) {
    return (
      '<form data-form="script-edit" data-id="' + esc(s.id) + '" style="margin-bottom:18px;padding-bottom:4px;border-bottom:1px solid var(--line)">' +
        '<div class="form-grid">' +
          field("Título", '<input name="title" value="' + esc(s.title || "") + '" required>', "full") +
          field("Formato", '<select name="format">' + optionList(FORMATS, s.format || "Reel") + "</select>") +
          field("CTA", '<select name="cta">' + optionList(CTA_KEYS, s.cta || "ESPACIO") + "</select>") +
          '<div class="field full"><label>Primera línea en pantalla</label><textarea name="screen" rows="2">' + esc(s.screen || "") + "</textarea></div>" +
          '<div class="field full"><label>Guion</label><textarea name="guion" rows="12">' + esc(s.guion || "") + "</textarea></div>" +
          '<div class="field full"><label>Caption (bio del reel)</label><textarea name="caption" rows="11">' + esc(s.caption || "") + "</textarea></div>" +
          '<div class="field full"><label>Comentario fijado</label><textarea name="pinned" rows="3">' + esc(s.pinned || "") + "</textarea></div>" +
          '<div class="field full"><label>Plan de grabación</label><textarea name="recordPlan" rows="6">' + esc(s.recordPlan || "") + "</textarea></div>" +
        "</div>" +
        '<div class="form-actions">' +
          '<button class="btn btn-primary" type="submit">Guardar guion</button>' +
          '<button class="btn btn-ghost" type="button" data-action="script-edit-cancel">Cancelar</button>' +
        "</div>" +
      "</form>"
    );
  }

  function renderScriptDetail(s) {
    const idea = s.ideaId ? state.ideas.find((i) => i.id === s.ideaId) : null;
    let html = '<section class="card">';
    html += '<div class="card-head"><div><div class="eyebrow">Paquete completo</div><h2>' + esc(s.title) + '</h2><div class="meta-row">' +
      badge(s.format || "Reel") + (s.format === "Secuencia" ? badge("Sin keyword", "badge-dim") : badge("CTA " + (s.cta || "—"))) +
      (idea ? badge("Idea: " + short(idea.title, 36), "badge-dim") : badge("Tema libre", "badge-dim")) +
      "</div></div></div>";
    html += '<div class="item-actions" style="margin-top:0;margin-bottom:16px">' +
      copyBtn("all", s.id, "Copiar todo") +
      '<button class="btn btn-sm" data-action="script-edit" data-id="' + esc(s.id) + '">Editar</button>' +
      (idea ? '<button class="btn btn-sm" data-action="script-regen" data-id="' + esc(s.id) + '">Regenerar borrador</button>' : "") +
      '<button class="btn btn-sm btn-danger" data-action="script-delete" data-id="' + esc(s.id) + '">Eliminar</button>' +
      "</div>";
    if (ui.scriptEditId === s.id) html += scriptEditForm(s);
    if (s.screen) html += scriptSection("Primera línea en pantalla", s.screen, "screen", s.id);
    html += scriptSection("Guion", s.guion, "guion", s.id);
    html += scriptSection("Caption (bio del reel)", s.caption, "caption", s.id, "El caption no repite el guion: aporta diagnóstico y aplicación.");
    html += scriptSection("Comentario fijado", s.pinned, "pinned", s.id);
    html += scriptSection("Plan de grabación", s.recordPlan, "recordPlan", s.id);
    html += "</section>";
    return html;
  }

  function fullScriptText(s) {
    return [
      "GUION — " + s.title,
      "Formato: " + (s.format || "Reel") + (s.format === "Secuencia" ? " · Sin keyword" : " · CTA: " + (s.cta || "—")),
      "",
      "[PRIMERA LÍNEA EN PANTALLA]",
      s.screen || "",
      "",
      "[GUION]",
      s.guion || "",
      "",
      "[CAPTION / BIO DEL REEL]",
      s.caption || "",
      "",
      "[COMENTARIO FIJADO]",
      s.pinned || "",
      "",
      "[PLAN DE GRABACIÓN]",
      s.recordPlan || ""
    ].join("\n");
  }

  function renderGuiones() {
    const list = items("scripts").slice().sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    const current = list.find((s) => s.id === ui.scriptId) || list[0] || null;
    if (current) ui.scriptId = current.id;
    let html = pageHead("Guiones", "Paquete listo para grabar", "Guion, caption, comentario fijado y plan de grabación. El caption no repite el guion: aporta diagnóstico y aplicación.", '<button class="btn btn-primary" data-action="script-new">+ Nuevo guion</button>');
    if (ui.scriptForm) html += newScriptForm();
    if (!list.length) {
      if (!ui.scriptForm) {
        html += emptyBox("Todavía no hay guiones", "Elegí una idea y el sistema arma el borrador con guion, caption, comentario fijado y plan de grabación.", '<button class="btn btn-primary" data-action="script-new">Crear el primer guion</button>');
      }
      return html;
    }
    html += '<div class="split"><div class="script-list">' + list.map((s) =>
      '<button type="button" class="script-item' + (s.id === current.id ? " active" : "") + '" data-action="select-script" data-id="' + esc(s.id) + '">' +
        badge(s.format || "Reel") +
        '<div class="script-title">' + esc(s.title) + "</div>" +
        '<div class="script-sub">' + (s.format === "Secuencia" ? "Sin keyword" : "CTA " + (s.cta || "—")) + " · " + esc(fmtDate(s.updatedAt || s.createdAt)) + "</div>" +
      "</button>"
    ).join("") + '</div><div class="script-detail">' + renderScriptDetail(current) + "</div></div>";
    return html;
  }

  // ---------- vista: calendario ----------
  function currentWeekStart() {
    return addDaysISO(startOfWeekISO(new Date()), ui.weekOffset * 7);
  }

  function calItemForm(entry, ws) {
    const isNew = !entry || !entry.id;
    const p = profile();
    const today = todayISO();
    const defaultDate = (today >= ws && today <= addDaysISO(ws, 6)) ? today : ws;
    const e = entry || { date: defaultDate, title: "", format: "Reel", cta: p.cta || "ESPACIO", status: "Idea", ideaId: "", notes: "" };
    const ideas = items("ideas");
    const ctaOpts = '<option value="">Sin CTA</option>' + CTA_KEYS.map((k) => '<option value="' + esc(k) + '"' + (k === e.cta ? " selected" : "") + ">" + esc(k) + "</option>").join("");
    const ideaOpts = '<option value="">Sin idea vinculada</option>' + ideas.map((i) => '<option value="' + esc(i.id) + '"' + (i.id === e.ideaId ? " selected" : "") + ">" + esc(short(i.title, 64)) + "</option>").join("");
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Sumar pieza" : "Editar pieza") + "</div><h2>" + esc(isNew ? "Nueva pieza en el calendario" : firstNonEmpty(e.title, "Pieza")) + "</h2></div></div>" +
        '<form data-form="calendar" data-id="' + esc(e.id || "") + '">' +
          '<div class="form-grid cols-3">' +
            field("Fecha *", '<input type="date" name="date" value="' + esc(e.date || defaultDate) + '" required>') +
            field("Formato", '<select name="format">' + optionList(CAL_FORMATS, e.format || "Reel") + "</select>") +
            field("Estado", '<select name="status">' + optionList(CAL_STATUSES, e.status || "Idea") + "</select>") +
            field("CTA", '<select name="cta">' + ctaOpts + "</select>") +
            field("Idea vinculada", '<select name="ideaId">' + ideaOpts + "</select>") +
            field("Título", '<input name="title" value="' + esc(e.title || "") + '" placeholder="Si lo dejás vacío, usa el título de la idea">', "full") +
            '<div class="field full"><label>Notas</label><textarea name="notes" rows="2" placeholder="Qué publicar, dónde, con qué comentario fijado">' + esc(e.notes || "") + "</textarea></div>" +
          "</div>" +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Sumar al calendario" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="cal-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function dayItem(e) {
    return (
      '<div class="day-item">' +
        '<div class="meta-row" style="margin:0 0 5px">' + badge(e.format || "Pieza") + "</div>" +
        "<strong>" + esc(e.title || "Sin título") + "</strong>" +
        '<div class="small dim" style="margin-top:3px">' + esc((e.cta || "Sin CTA") + " · " + (e.status || "Idea")) + "</div>" +
        (e.notes ? '<div class="small dim" style="margin-top:4px">' + esc(short(e.notes, 90)) + "</div>" : "") +
        '<div class="mini-actions">' +
          '<button type="button" class="mini-link" data-action="cal-edit" data-id="' + esc(e.id) + '">Editar</button>' +
          '<button type="button" class="mini-link" data-action="cal-delete" data-id="' + esc(e.id) + '">Quitar</button>' +
        "</div>" +
      "</div>"
    );
  }

  function planWeek() {
    const p = profile();
    if (!p) return;
    const ws = currentWeekStart();
    const all = items("ideas").slice().sort((a, b) => (a.status === "Publicada" ? 1 : 0) - (b.status === "Publicada" ? 1 : 0));
    const mainIdea = all[0] || null;
    const scripts = items("scripts");
    const linkedScript = mainIdea ? scripts.find((s) => s.ideaId === mainIdea.id) : null;
    const slots = [
      { offset: 0, format: "Reel", def: "Reel de la semana" },
      { offset: 1, format: "Secuencia", def: "Secuencia TikTok" },
      { offset: 2, format: "Stories", def: "Stories: breakdown" },
      { offset: 3, format: "Reel", def: "Reel: segundo ángulo" },
      { offset: 4, format: "Carrusel", def: "Carrusel de la semana" },
      { offset: 5, format: "Pieza larga", def: "Pieza larga" },
      { offset: 6, format: "Stories", def: "Stories: recap" }
    ];
    let added = 0;
    slots.forEach((slot) => {
      const date = addDaysISO(ws, slot.offset);
      const exists = state.calendar.some((c) => c.profileId === p.id && c.date === date && c.format === slot.format);
      if (exists) return;
      const isLinkedFormat = linkedScript && linkedScript.format === slot.format;
      const cta = mainIdea ? (mainIdea.cta || p.cta || "ESPACIO") : (p.cta || "ESPACIO");
      state.calendar.push({
        id: uid("c"),
        profileId: p.id,
        date: date,
        title: mainIdea ? mainIdea.title : slot.def,
        format: slot.format,
        cta: (slot.format === "Carrusel" || slot.format === "Pieza larga") && mainIdea && CTA_KEYS.includes(mainIdea.cta) ? "SISTEMA" : cta,
        status: isLinkedFormat ? "Guion" : "Idea",
        ideaId: mainIdea ? mainIdea.id : "",
        notes: isLinkedFormat ? "Guion ya creado: " + linkedScript.title : (mainIdea ? "Sale de la idea madre: " + mainIdea.title : "")
      });
      added++;
    });
    save();
    if (added) toast("Semana armada: " + added + " pieza(s) nueva(s)");
    else toast("La semana ya estaba completa");
  }

  function renderCalendario() {
    const ws = currentWeekStart();
    const end = addDaysISO(ws, 6);
    const all = items("calendar");
    const weekEntries = all.filter((c) => c.date >= ws && c.date <= end);
    const today = todayISO();
    let html = pageHead("Calendario", weekLabel(ws), "Lunes a domingo. Una idea madre por semana, traducida a cada formato. Armá la semana y después ajustá lo que haga falta.", '<button class="btn btn-primary" data-action="plan-week">Armar semana</button><button class="btn btn-ghost" data-action="cal-new">+ Pieza</button>');
    html += '<div class="toolbar"><div class="toolbar-group">' +
      '<button type="button" class="btn btn-sm" data-action="week-prev">← Semana anterior</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-action="week-today">Hoy</button>' +
      '<button type="button" class="btn btn-sm" data-action="week-next">Semana siguiente →</button>' +
      '</div><span class="small dim">' + esc(weekEntries.length + " pieza(s) en la semana") + "</span></div>";
    if (ui.calForm) {
      html += calItemForm(ui.calForm === "new" ? null : all.find((c) => c.id === ui.calForm), ws);
    }
    html += '<div class="week-grid">' + weekDays(ws).map((d, i) => {
      const dt = parseISO(d);
      const entries = weekEntries.filter((e) => e.date === d);
      return (
        '<div class="day-col' + (d === today ? " is-today" : "") + '">' +
          "<h3>" + DAY_NAMES[i] + " " + dt.getDate() + "</h3>" +
          (entries.length ? entries.map(dayItem).join("") : '<p class="small dim" style="margin:0">—</p>') +
        "</div>"
      );
    }).join("") + "</div>";
    if (!ui.calForm) {
      html += '<p class="field-note" style="margin-top:14px">El botón Armar semana completa los huecos libres con la idea madre del perfil: reel, secuencia, stories, reel con segundo ángulo, carrusel, pieza larga y recap. No pisa lo que ya tenés cargado.</p>';
    }
    return html;
  }

  // ---------- vista: métricas ----------
  function metricForm(m) {
    const isNew = !m.id;
    const e = m.id ? m : { date: todayISO(), title: "", platform: "Instagram", format: "Reel", cta: (profile() && profile().cta) || "ESPACIO", alcance: "", interacciones: "", compartidos: "", consultas: "", notes: "" };
    const ctaOpts = '<option value="">Sin CTA</option>' + CTA_KEYS.map((k) => '<option value="' + esc(k) + '"' + (k === e.cta ? " selected" : "") + ">" + esc(k) + "</option>").join("");
    return (
      '<section class="card" style="margin-bottom:18px">' +
        '<div class="card-head"><div><div class="eyebrow">' + (isNew ? "Nueva métrica" : "Editar métrica") + "</div><h2>" + esc(isNew ? "Cómo rindió una pieza" : firstNonEmpty(e.title, "Métrica")) + "</h2></div></div>" +
        '<form data-form="metric" data-id="' + esc(e.id || "") + '">' +
          '<div class="form-grid cols-3">' +
            field("Fecha *", '<input type="date" name="date" value="' + esc(e.date || todayISO()) + '" required>') +
            field("Título *", '<input name="title" value="' + esc(e.title || "") + '" required placeholder="Pieza publicada">') +
            field("Plataforma", '<select name="platform">' + optionList(METRIC_PLATFORMS, e.platform || "Instagram") + "</select>") +
            field("Formato", '<select name="format">' + optionList(CAL_FORMATS, e.format || "Reel") + "</select>") +
            field("CTA usado", '<select name="cta">' + ctaOpts + "</select>") +
            field("Alcance", '<input type="number" min="0" step="1" name="alcance" value="' + esc(e.alcance === "" || e.alcance == null ? "" : e.alcance) + '" placeholder="0">') +
            field("Interacciones", '<input type="number" min="0" step="1" name="interacciones" value="' + esc(e.interacciones === "" || e.interacciones == null ? "" : e.interacciones) + '" placeholder="0">') +
            field("Compartidos", '<input type="number" min="0" step="1" name="compartidos" value="' + esc(e.compartidos === "" || e.compartidos == null ? "" : e.compartidos) + '" placeholder="0">') +
            field("Consultas (DMs o comentarios)", '<input type="number" min="0" step="1" name="consultas" value="' + esc(e.consultas === "" || e.consultas == null ? "" : e.consultas) + '" placeholder="0">') +
            '<div class="field full"><label>Notas</label><textarea name="notes" rows="2" placeholder="Qué pasó, qué probar la próxima">' + esc(e.notes || "") + "</textarea></div>" +
          "</div>" +
          '<p class="field-note">Tasa = (interacciones + compartidos) ÷ alcance. Para Instagram mirá consultas; para TikTok, compartidos.</p>' +
          '<div class="form-actions">' +
            '<button class="btn btn-primary" type="submit">' + (isNew ? "Guardar métrica" : "Guardar cambios") + "</button>" +
            '<button class="btn btn-ghost" type="button" data-action="metric-cancel">Cancelar</button>' +
          "</div>" +
        "</form>" +
      "</section>"
    );
  }

  function metricInsights(p) {
    const metrics = state.metrics.filter((m) => m.profileId === p.id);
    if (!metrics.length) return [];
    const out = [];
    const valid = metrics.filter((m) => num(m.alcance) > 0);
    if (!valid.length) {
      out.push({ title: "Sin alcance cargado", detail: "Cargá el alcance de al menos una pieza para calcular tasas." });
      return out;
    }
    const avgRate = valid.reduce((a, m) => a + rateOf(m), 0) / valid.length;
    out.push({ title: "Tasa media de respuesta: " + pct(avgRate), detail: "Calculada como (interacciones + compartidos) ÷ alcance sobre " + valid.length + " pieza(s)." });
    const byFormat = aggregate(valid, (m) => m.format).sort((a, b) => b.rate - a.rate);
    if (byFormat.length) {
      out.push({ title: "Mejor formato: " + byFormat[0].key + " (" + pct(byFormat[0].rate) + ")", detail: byFormat[0].n + " pieza(s), " + byFormat[0].shares + " compartidos y " + byFormat[0].consultas + " consultas." });
    }
    const shareFmt = aggregate(valid, (m) => m.format).sort((a, b) => b.shares - a.shares)[0];
    if (shareFmt && shareFmt.shares > 0) {
      out.push({ title: "Lo que más se comparte: " + shareFmt.key, detail: shareFmt.shares + " compartidos. Buen candidato para secuencias y alcance." });
    }
    const byCta = aggregate(valid.filter((m) => CTA_KEYS.includes(m.cta)), (m) => m.cta).filter((a) => a.consultas > 0).sort((a, b) => b.consultas - a.consultas)[0];
    if (byCta) {
      out.push({ title: "El CTA que más consultas trae: " + byCta.key, detail: byCta.consultas + " consulta(s) en " + byCta.n + " pieza(s)." });
    }
    const byPlat = aggregate(valid, (m) => m.platform).sort((a, b) => b.rate - a.rate);
    if (byPlat.length > 1 && byPlat[0].rate > byPlat[byPlat.length - 1].rate) {
      out.push({ title: "Mejor plataforma por tasa: " + byPlat[0].key, detail: byPlat[0].key + " " + pct(byPlat[0].rate) + " vs. " + byPlat[byPlat.length - 1].key + " " + pct(byPlat[byPlat.length - 1].rate) + "." });
    }
    return out;
  }

  function renderMetricas() {
    const p = profile();
    const all = items("metrics").slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const totalReach = all.reduce((a, m) => a + num(m.alcance), 0);
    const totalInter = all.reduce((a, m) => a + num(m.interacciones), 0);
    const totalShares = all.reduce((a, m) => a + num(m.compartidos), 0);
    const totalCons = all.reduce((a, m) => a + num(m.consultas), 0);
    const rateSum = all.filter((m) => num(m.alcance) > 0);
    const avgRate = rateSum.length ? rateSum.reduce((a, m) => a + rateOf(m), 0) / rateSum.length : 0;
    let html = pageHead("Métricas", "Qué funciona y qué no", "Cargá alcance, interacciones, compartidos y consultas. El sistema calcula tasas y ajusta las sugerencias.", '<button class="btn btn-primary" data-action="metric-new">+ Nueva métrica</button>');
    html += '<div class="stat-grid">' +
      statCard(all.length, "Piezas medidas") +
      statCard(totalReach, "Alcance total") +
      statCard(totalInter, "Interacciones") +
      statCard(totalShares, "Compartidos") +
      statCard(totalCons, "Consultas") +
      statCard(pct(avgRate), "Tasa media") +
      "</div>";
    const insights = metricInsights(p);
    if (insights.length) {
      html += '<section class="card" style="margin-bottom:18px"><div class="card-head"><h2>Lectura de las métricas</h2></div><div class="insight-list">' +
        insights.map((i) => '<div class="insight"><b>' + esc(i.title) + "</b><span>" + esc(i.detail) + "</span></div>").join("") +
        "</div></section>";
    }
    if (ui.metricForm) {
      const editing = ui.metricForm !== "new" ? all.find((m) => m.id === ui.metricForm) : null;
      html += metricForm(editing || {});
    }
    if (!all.length) {
      if (!ui.metricForm) html += emptyBox("Todavía no hay métricas", "Cuando tengas la primera pieza publicada, cargá alcance, interacciones, compartidos y consultas.", '<button class="btn btn-primary" data-action="metric-new">+ Nueva métrica</button>');
      return html;
    }
    html += '<div class="table-wrap"><table><thead><tr>' +
      "<th>Fecha</th><th>Pieza</th><th>Plataforma</th><th>Formato</th><th>CTA</th><th>Alcance</th><th>Inter.</th><th>Compart.</th><th>Consultas</th><th>Tasa</th><th></th>" +
      "</tr></thead><tbody>" + all.map((m) =>
        "<tr>" +
          "<td>" + esc(fmtDate(m.date)) + "</td>" +
          '<td class="wrap"><strong>' + esc(m.title || "Sin título") + "</strong></td>" +
          "<td>" + esc(m.platform || "—") + "</td>" +
          "<td>" + esc(m.format || "—") + "</td>" +
          "<td>" + esc(m.cta || "—") + "</td>" +
          '<td class="num-cell">' + fmtNum(m.alcance) + "</td>" +
          '<td class="num-cell">' + fmtNum(m.interacciones) + "</td>" +
          '<td class="num-cell">' + fmtNum(m.compartidos) + "</td>" +
          '<td class="num-cell">' + fmtNum(m.consultas) + "</td>" +
          '<td class="num-cell">' + pct(rateOf(m)) + "</td>" +
          '<td><div class="toolbar-group"><button class="btn btn-sm" data-action="metric-edit" data-id="' + esc(m.id) + '">Editar</button><button class="btn btn-sm btn-danger" data-action="metric-delete" data-id="' + esc(m.id) + '">Eliminar</button></div></td>' +
        "</tr>"
      ).join("") + "</tbody></table></div>";
    return html;
  }

  // ---------- vista: ajustes ----------
  function renderAjustes() {
    const bytes = new Blob([JSON.stringify(state)]).size;
    const counts = [
      ["Perfiles", state.profiles.length],
      ["Referencias", state.references.length],
      ["Audios", state.audios.length],
      ["Cuentas de mercado", state.market.length],
      ["Ideas", state.ideas.length],
      ["Guiones", state.scripts.length],
      ["Piezas en calendario", state.calendar.length],
      ["Métricas", state.metrics.length]
    ];
    return (
      pageHead("Ajustes", "Tus datos y las reglas", "ÓRBITA corre entera en este navegador. Nada se envía a un servidor. Exportá una copia si cambiás de dispositivo.") +
      '<div class="grid-2">' +
        '<div class="stack">' +
          '<section class="card">' +
            '<div class="card-head"><h2>Respaldo</h2><span class="small dim">' + esc((bytes / 1024).toFixed(1).replace(".", ",") + " KB en localStorage") + "</span></div>" +
            '<div class="stat-grid" style="margin-bottom:18px">' +
              counts.map((c) => statCard(c[1], c[0])).join("") +
            "</div>" +
            '<div class="copy-row">' +
              '<button class="btn btn-primary" data-action="export">Exportar copia (.json)</button>' +
              '<button class="btn" data-action="import-pick">Importar copia</button>' +
              '<button class="btn" data-action="reset-seed">Restaurar datos de ejemplo</button>' +
              '<button class="btn btn-danger" data-action="clear-all">Borrar todo</button>' +
            "</div>" +
            '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
            '<p class="field-note">Importar reemplaza todo lo que tengas cargado. Exportá antes si querés conservar lo actual.</p>' +
          "</section>" +
          '<section class="card card-soft">' +
            '<div class="card-head"><h2>Cómo funciona</h2></div>' +
            '<ul class="moves">' +
              '<li><div><strong>1 · Cargá el perfil</strong><span>Cliente o marca, a quién le habla, tono, oferta y CTA principal.</span></div></li>' +
              '<li><div><strong>2 · Alimentá el ecosistema</strong><span>Referencias con su gancho, audios, cuentas del mercado y métricas reales.</span></div></li>' +
              '<li><div><strong>3 · Dejá que sugiera</strong><span>El Panel y la vista Ideas cruzan todo y proponen qué guardar, qué escribir y qué repetir.</span></div></li>' +
              '<li><div><strong>4 · Escribí y programá</strong><span>Cada idea se vuelve un paquete de guion y después una pieza en el calendario.</span></div></li>' +
            "</ul>" +
          "</section>" +
        "</div>" +
        '<section class="card">' +
          '<div class="card-head"><h2>Reglas de la casa</h2></div>' +
          '<ul class="moves">' +
            '<li><div><strong>Bio = caption del reel</strong><span>Cuando se pide la bio, es el texto que va debajo del video. La presentación del perfil se edita en Perfiles.</span></div></li>' +
            '<li><div><strong>El caption no repite el guion</strong><span>El video lleva la idea y la emoción. El caption aporta diagnóstico y aplicación.</span></div></li>' +
            '<li><div><strong>CTAs vigentes: ESPACIO, SISTEMA, BUCLE</strong><span>No se inventa una palabra nueva por pieza. El comentario fijado lleva el CTA.</span></div></li>' +
            '<li><div><strong>Una idea madre por semana</strong><span>Se traduce a reel, carrusel, secuencia, stories, pieza larga y DM.</span></div></li>' +
            '<li><div><strong>Sin pedir guardado ni reposteo</strong><span>Cierre con una elección de dos opciones o una palabra.</span></div></li>' +
            '<li><div><strong>Voseo, frases cortas, sin adorno</strong><span>Primero el diagnóstico, después el paso.</span></div></li>' +
          "</ul>" +
          '<p class="field-note">Las sugerencias son reglas locales sobre tus datos. No hay inteligencia artificial externa ni scraping: lo que entra es lo que cargás o importás.</p>' +
        "</section>" +
      "</div>"
    );
  }

  // ---------- acciones ----------
  let toastTimer = null;

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function legacylCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    if (!ok) throw new Error("copy");
  }

  function copyText(text, okMsg) {
    if (!text) { toast("No hay texto para copiar."); return; }
    function fallback() {
      try { legacylCopy(text); toast(okMsg || "Copiado"); }
      catch (e) { toast("No se pudo copiar. Seleccioná el texto manualmente."); }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || "Copiado"); }, fallback);
    } else {
      fallback();
    }
  }

  function formData(form) {
    const d = {};
    new FormData(form).forEach(function (v, k) {
      d[k] = typeof v === "string" ? v.trim() : v;
    });
    return d;
  }

  function go(view) {
    if (!VIEWS.includes(view)) view = "panel";
    if (location.hash === "#" + view) {
      ui.view = view;
      render();
    } else {
      location.hash = view;
    }
  }

  function rerenderFocus(sel) {
    ui.focusSelector = sel || null;
    render();
  }

  function scriptCopyText(script, kind) {
    if (!script) return "";
    if (kind === "all") return fullScriptText(script);
    if (kind === "screen") return script.screen || "";
    if (kind === "guion") return script.guion || "";
    if (kind === "caption") return script.caption || "";
    if (kind === "pinned") return script.pinned || "";
    if (kind === "recordPlan") return script.recordPlan || "";
    return "";
  }

  function handleSuggestion(sugId) {
    const s = sugCache[sugId];
    if (!s || !s.action) return;
    const a = s.action;
    const p = profile();
    if (!p) return;
    if (a.type === "saveIdea") {
      const idea = Object.assign({ id: uid("i"), profileId: p.id, createdAt: todayISO() }, clone(a.draft));
      state.ideas.unshift(idea);
      save();
      render();
      toast("Idea guardada");
    } else if (a.type === "makeScript") {
      createScriptFromIdea(a.ideaId);
    } else if (a.type === "goto") {
      go(a.view);
    } else if (a.type === "planWeek") {
      planWeek();
      if (ui.view === "calendario") render();
      else go("calendario");
    } else if (a.type === "assignAudio") {
      const idea = state.ideas.find((i) => i.id === a.ideaId);
      const audio = state.audios.find((x) => x.id === a.audioId);
      if (!idea || !audio) { toast("No se encontró la idea o el audio."); return; }
      idea.audioId = audio.id;
      save();
      render();
      toast("Audio asignado a “" + short(idea.title, 32) + "”");
    }
  }

  function dataFromRef(ref) {
    const idea = draftFromRef(ref, profile());
    return Object.assign({ id: uid("i"), profileId: ref.profileId, createdAt: todayISO() }, idea);
  }

  function dataFromGap(m) {
    const idea = draftFromGap(m, profile());
    return Object.assign({ id: uid("i"), profileId: m.profileId, createdAt: todayISO() }, idea);
  }

  function assignAudioToIdea(audioId) {
    const p = profile();
    const audio = state.audios.find((a) => a.id === audioId && a.profileId === p.id);
    if (!audio) return;
    const list = items("ideas").filter((i) => i.status !== "Publicada");
    const idea = list.find((i) => !i.audioId) || list.find((i) => i.audioId !== audio.id);
    if (idea) {
      idea.audioId = audio.id;
      save();
      render();
      toast("Audio asignado a “" + short(idea.title, 34) + "”");
    } else {
      const newIdea = {
        id: uid("i"),
        profileId: p.id,
        title: "Idea con " + audio.name,
        hook: "Gancho a definir con " + audio.name + ".",
        thesis: "Qué querés que el otro entienda.",
        proof: "Una prueba concreta: caso, número o decisión.",
        format: "Reel",
        cta: CTA_KEYS.includes(p.cta) ? p.cta : "ESPACIO",
        status: "Semilla",
        audioId: audio.id,
        notes: "Creada desde Audios.",
        createdAt: todayISO()
      };
      state.ideas.unshift(newIdea);
      save();
      render();
      toast("Idea creada con el audio");
    }
  }

  // ---------- envío de formularios ----------
  function submitProfile(form) {
    const d = formData(form);
    const id = form.dataset.id;
    if (!d.name) { toast("Poné un nombre."); return; }
    const data = {
      name: d.name,
      handle: cleanHandle(d.handle),
      role: d.role || "",
      platforms: d.platforms || "",
      link: d.link || "",
      offer: d.offer || "",
      audience: d.audience || "",
      voice: d.voice || "",
      pillars: d.pillars || "",
      goal: d.goal || "",
      cta: CTA_KEYS.includes(d.cta) ? d.cta : "ESPACIO",
      about: d.about || ""
    };
    if (id) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      Object.assign(p, data);
      ui.profileForm = null;
      save();
      render();
      toast("Perfil actualizado");
    } else {
      const np = Object.assign({ id: uid("p"), createdAt: todayISO() }, data);
      state.profiles.push(np);
      state.activeProfileId = np.id;
      resetProfileUI();
      ui.profileForm = null;
      save();
      render();
      toast("Perfil creado y activo");
    }
  }

  function submitRef(form) {
    const d = formData(form);
    const id = form.dataset.id;
    if (!d.author) { toast("Poné la cuenta o autor."); return; }
    const data = {
      author: d.author,
      platform: PLATFORMS.includes(d.platform) ? d.platform : "TikTok",
      format: REF_FORMATS.includes(d.format) ? d.format : "Otro",
      url: d.url || "",
      title: d.title || "",
      hook: d.hook || "",
      takeaway: d.takeaway || "",
      tags: d.tags || ""
    };
    if (id) {
      const r = state.references.find((x) => x.id === id);
      if (!r) return;
      Object.assign(r, data);
      toast("Referencia actualizada");
    } else {
      state.references.unshift(Object.assign({ id: uid("r"), profileId: profile().id }, data));
      toast("Referencia guardada");
    }
    ui.refForm = null;
    save();
    render();
  }

  function submitAudio(form) {
    const d = formData(form);
    const id = form.dataset.id;
    if (!d.name) { toast("Poné el nombre del audio."); return; }
    const data = {
      name: d.name,
      artist: d.artist || "",
      platform: PLATFORMS.includes(d.platform) ? d.platform : "TikTok",
      usage: AUDIO_USAGES.includes(d.usage) ? d.usage : "Reel a cámara",
      mood: d.mood || "",
      link: d.link || "",
      notes: d.notes || ""
    };
    if (id) {
      const a = state.audios.find((x) => x.id === id);
      if (!a) return;
      Object.assign(a, data);
      toast("Audio actualizado");
    } else {
      state.audios.unshift(Object.assign({ id: uid("a"), profileId: profile().id }, data));
      toast("Audio guardado");
    }
    ui.audioForm = null;
    save();
    render();
  }

  function submitMarket(form) {
    const d = formData(form);
    const id = form.dataset.id;
    if (!d.account) { toast("Poné la cuenta."); return; }
    const data = {
      account: cleanHandle(d.account),
      platform: METRIC_PLATFORMS.includes(d.platform) ? d.platform : "Instagram",
      followers: d.followers || "",
      niche: d.niche || "",
      whatWorks: d.whatWorks || "",
      gap: d.gap || "",
      source: d.source || ""
    };
    if (id) {
      const m = state.market.find((x) => x.id === id);
      if (!m) return;
      Object.assign(m, data);
      toast("Cuenta actualizada");
    } else {
      state.market.unshift(Object.assign({ id: uid("m"), profileId: profile().id }, data));
      toast("Cuenta guardada");
    }
    ui.marketForm = null;
    save();
    render();
  }

  function submitIdea(form) {
    const d = formData(form);
    const id = form.dataset.id;
    const p = profile();
    if (!d.title) { toast("Poné un título."); return; }
    const audioOk = d.audioId && state.audios.some((a) => a.id === d.audioId && a.profileId === p.id);
    const data = {
      title: d.title,
      hook: d.hook || "",
      thesis: d.thesis || "",
      proof: d.proof || "",
      format: FORMATS.includes(d.format) ? d.format : "Reel",
      cta: CTA_KEYS.includes(d.cta) ? d.cta : "ESPACIO",
      status: IDEA_STATUSES.includes(d.status) ? d.status : "Semilla",
      audioId: audioOk ? d.audioId : "",
      notes: d.notes || ""
    };
    if (id) {
      const idea = state.ideas.find((x) => x.id === id);
      if (!idea) return;
      Object.assign(idea, data);
      toast("Idea actualizada");
    } else {
      state.ideas.unshift(Object.assign({ id: uid("i"), profileId: p.id, createdAt: todayISO() }, data));
      toast("Idea guardada");
    }
    ui.ideaForm = null;
    save();
    render();
  }

  function submitScriptNew(form) {
    const d = formData(form);
    const p = profile();
    const idea = d.ideaId ? state.ideas.find((i) => i.id === d.ideaId && i.profileId === p.id) : null;
    const title = d.title || (idea ? idea.title : "");
    if (!idea && !title) { toast("Elegí una idea o escribí un tema."); return; }
    const format = FORMATS.includes(d.format) ? d.format : "Reel";
    const cta = CTA_KEYS.includes(d.cta) ? d.cta : "ESPACIO";
    const src = idea || { title: title, hook: title, thesis: "", proof: "", notes: "", audioId: "" };
    const script = buildScriptObject(src, format, cta, p);
    script.ideaId = idea ? idea.id : "";
    state.scripts.unshift(script);
    if (idea) idea.status = "En guion";
    ui.scriptForm = false;
    ui.scriptId = script.id;
    ui.scriptEditId = null;
    save();
    render();
    toast("Guion creado");
  }

  function submitScriptEdit(form) {
    const d = formData(form);
    const id = form.dataset.id;
    const s = state.scripts.find((x) => x.id === id);
    if (!s) return;
    if (!d.title) { toast("Poné un título."); return; }
    const fmt = FORMATS.includes(d.format) ? d.format : "Reel";
    Object.assign(s, {
      title: d.title,
      format: fmt,
      cta: fmt === "Secuencia" ? "" : (CTA_KEYS.includes(d.cta) ? d.cta : "ESPACIO"),
      screen: d.screen || "",
      guion: d.guion || "",
      caption: d.caption || "",
      pinned: d.pinned || "",
      recordPlan: d.recordPlan || "",
      updatedAt: todayISO()
    });
    ui.scriptEditId = null;
    save();
    render();
    toast("Guion actualizado");
  }

  function submitCalendar(form) {
    const d = formData(form);
    const id = form.dataset.id;
    const p = profile();
    const idea = d.ideaId ? state.ideas.find((i) => i.id === d.ideaId && i.profileId === p.id) : null;
    let title = d.title || "";
    if (!title && idea) title = idea.title;
    if (!title) { toast("Poné un título o elegí una idea."); return; }
    const date = parseISO(d.date) ? d.date : todayISO();
    const data = {
      date: date,
      title: title,
      format: CAL_FORMATS.includes(d.format) ? d.format : "Reel",
      cta: CTA_KEYS.includes(d.cta) ? d.cta : "",
      status: CAL_STATUSES.includes(d.status) ? d.status : "Idea",
      ideaId: idea ? idea.id : "",
      notes: d.notes || ""
    };
    if (id) {
      const c = state.calendar.find((x) => x.id === id);
      if (!c) return;
      Object.assign(c, data);
      toast("Pieza actualizada");
    } else {
      state.calendar.push(Object.assign({ id: uid("c"), profileId: p.id }, data));
      toast("Pieza sumada al calendario");
    }
    ui.calForm = null;
    save();
    render();
  }

  function submitMetric(form) {
    const d = formData(form);
    const id = form.dataset.id;
    const p = profile();
    if (!d.title) { toast("Poné un título."); return; }
    const data = {
      date: parseISO(d.date) ? d.date : todayISO(),
      title: d.title,
      platform: METRIC_PLATFORMS.includes(d.platform) ? d.platform : "Otro",
      format: CAL_FORMATS.includes(d.format) ? d.format : "Reel",
      cta: CTA_KEYS.includes(d.cta) ? d.cta : "",
      alcance: Math.max(0, Math.round(Number(d.alcance) || 0)),
      interacciones: Math.max(0, Math.round(Number(d.interacciones) || 0)),
      compartidos: Math.max(0, Math.round(Number(d.compartidos) || 0)),
      consultas: Math.max(0, Math.round(Number(d.consultas) || 0)),
      notes: d.notes || ""
    };
    if (id) {
      const m = state.metrics.find((x) => x.id === id);
      if (!m) return;
      Object.assign(m, data);
      toast("Métrica actualizada");
    } else {
      state.metrics.unshift(Object.assign({ id: uid("met"), profileId: p.id }, data));
      toast("Métrica guardada");
    }
    ui.metricForm = null;
    save();
    render();
  }

  // ---------- export / import ----------
  function exportData() {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orbita-respaldo-" + todayISO() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast("Copia exportada");
  }

  function importFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = normalizeState(JSON.parse(String(reader.result)));
        if (!parsed) throw new Error("formato");
        if (!confirm("¿Importar esta copia? Se reemplaza todo lo que tenés cargado.")) return;
        state = parsed;
        save();
        resetProfileUI();
        ui.profileForm = null;
        ui.weekOffset = 0;
        render();
        toast("Copia importada");
      } catch (e) {
        console.warn(e);
        toast("El archivo no es una copia válida de ÓRBITA.");
      }
    };
    reader.onerror = function () { toast("No se pudo leer el archivo."); };
    reader.readAsText(file);
  }

  function resetToSeed() {
    if (!confirm("¿Restaurar los datos de ejemplo? Se reemplaza todo lo que tenés cargado.")) return;
    state = normalizeState(defaultState());
    save();
    resetProfileUI();
    ui.profileForm = null;
    ui.weekOffset = 0;
    render();
    toast("Datos de ejemplo restaurados");
  }

  function clearAll() {
    if (!confirm("¿Borrar todo? Se eliminan perfiles, referencias, ideas, guiones, calendario y métricas. No se puede deshacer.")) return;
    state = { version: 1, activeProfileId: "", profiles: [], references: [], audios: [], market: [], ideas: [], scripts: [], calendar: [], metrics: [] };
    save();
    resetProfileUI();
    ui.profileForm = null;
    ui.view = "perfiles";
    if (location.hash !== "#perfiles") {
      location.hash = "perfiles";
    } else {
      render();
    }
    toast("Todo borrado");
  }

  // ---------- eventos ----------
  document.addEventListener("click", function (e) {
    const nav = e.target.closest(".nav-item[data-view]");
    if (nav) {
      e.preventDefault();
      go(nav.dataset.view);
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id || "";

    switch (action) {
      case "goto":
        go(el.dataset.view);
        break;
      case "sug":
        handleSuggestion(el.dataset.sug);
        break;
      case "refresh-suggestions":
        render();
        toast("Sugerencias actualizadas");
        break;

      // perfiles
      case "profile-new":
        ui.profileForm = "new";
        rerenderFocus('form[data-form="profile"] input[name="name"]');
        break;
      case "profile-new-empty":
        ui.profileForm = "new";
        ui.focusSelector = 'form[data-form="profile"] input[name="name"]';
        go("perfiles");
        break;
      case "profile-edit":
        if (state.profiles.some((p) => p.id === id)) {
          ui.profileForm = id;
          rerenderFocus('form[data-form="profile"] input[name="name"]');
        }
        break;
      case "profile-cancel":
        ui.profileForm = null;
        render();
        break;
      case "profile-use": {
        const p = state.profiles.find((x) => x.id === id);
        if (!p) break;
        state.activeProfileId = id;
        resetProfileUI();
        save();
        render();
        toast("Perfil activo: " + p.name);
        break;
      }
      case "profile-delete": {
        const p = state.profiles.find((x) => x.id === id);
        if (!p) break;
        if (state.profiles.length <= 1) { toast("Dejá al menos un perfil."); break; }
        if (!confirm("¿Eliminar “" + p.name + "”? Se borran también sus ideas, guiones, referencias, audios, mercado, calendario y métricas.")) break;
        state.profiles = state.profiles.filter((x) => x.id !== id);
        ["references", "audios", "market", "ideas", "scripts", "calendar", "metrics"].forEach((k) => {
          state[k] = state[k].filter((x) => x.profileId !== id);
        });
        if (ui.profileForm === id) ui.profileForm = null;
        if (state.activeProfileId === id) {
          state.activeProfileId = state.profiles[0].id;
          resetProfileUI();
        }
        save();
        render();
        toast("Perfil eliminado");
        break;
      }

      // referencias
      case "ref-new":
        ui.refForm = "new";
        rerenderFocus('form[data-form="ref"] input[name="author"]');
        break;
      case "ref-edit":
        if (state.references.some((r) => r.id === id)) {
          ui.refForm = id;
          rerenderFocus('form[data-form="ref"] input[name="author"]');
        }
        break;
      case "ref-cancel":
        ui.refForm = null;
        render();
        break;
      case "ref-filter":
        ui.refPlatform = el.dataset.value || "todas";
        render();
        break;
      case "ref-to-idea": {
        const r = state.references.find((x) => x.id === id);
        if (!r) break;
        state.ideas.unshift(dataFromRef(r));
        save();
        go("ideas");
        toast("Idea guardada desde la referencia");
        break;
      }
      case "ref-delete": {
        const r = state.references.find((x) => x.id === id);
        if (!r) break;
        if (!confirm("¿Eliminar la referencia de " + (r.author || "este autor") + "?")) break;
        state.references = state.references.filter((x) => x.id !== id);
        if (ui.refForm === id) ui.refForm = null;
        save();
        render();
        toast("Referencia eliminada");
        break;
      }

      // audios
      case "audio-new":
        ui.audioForm = "new";
        rerenderFocus('form[data-form="audio"] input[name="name"]');
        break;
      case "audio-edit":
        if (state.audios.some((a) => a.id === id)) {
          ui.audioForm = id;
          rerenderFocus('form[data-form="audio"] input[name="name"]');
        }
        break;
      case "audio-cancel":
        ui.audioForm = null;
        render();
        break;
      case "audio-to-idea":
        assignAudioToIdea(id);
        break;
      case "audio-delete": {
        const a = state.audios.find((x) => x.id === id);
        if (!a) break;
        if (!confirm("¿Eliminar el audio “" + a.name + "”? Se quita de las ideas que lo usaban.")) break;
        state.audios = state.audios.filter((x) => x.id !== id);
        state.ideas.forEach((i) => { if (i.audioId === id) i.audioId = ""; });
        if (ui.audioForm === id) ui.audioForm = null;
        save();
        render();
        toast("Audio eliminado");
        break;
      }

      // mercado
      case "market-new":
        ui.marketForm = "new";
        rerenderFocus('form[data-form="market"] input[name="account"]');
        break;
      case "market-edit":
        if (state.market.some((m) => m.id === id)) {
          ui.marketForm = id;
          rerenderFocus('form[data-form="market"] input[name="account"]');
        }
        break;
      case "market-cancel":
        ui.marketForm = null;
        render();
        break;
      case "market-to-idea": {
        const m = state.market.find((x) => x.id === id);
        if (!m || !m.gap) break;
        state.ideas.unshift(dataFromGap(m));
        save();
        go("ideas");
        toast("Idea creada desde el hueco");
        break;
      }
      case "market-delete": {
        const m = state.market.find((x) => x.id === id);
        if (!m) break;
        if (!confirm("¿Eliminar la cuenta " + (m.account || "") + " del mercado?")) break;
        state.market = state.market.filter((x) => x.id !== id);
        if (ui.marketForm === id) ui.marketForm = null;
        save();
        render();
        toast("Cuenta eliminada");
        break;
      }

      // ideas
      case "idea-new":
        ui.ideaForm = "new";
        rerenderFocus('form[data-form="idea"] input[name="title"]');
        break;
      case "idea-edit":
        if (state.ideas.some((i) => i.id === id)) {
          ui.ideaForm = id;
          rerenderFocus('form[data-form="idea"] input[name="title"]');
        }
        break;
      case "idea-cancel":
        ui.ideaForm = null;
        render();
        break;
      case "idea-status":
        ui.ideaStatus = el.dataset.value || "todas";
        render();
        break;
      case "idea-format":
        ui.ideaFormat = el.dataset.value || "todos";
        render();
        break;
      case "idea-to-script":
        createScriptFromIdea(id);
        break;
      case "open-script": {
        const s = state.scripts.find((x) => x.id === id);
        if (!s) break;
        ui.scriptId = s.id;
        ui.scriptEditId = null;
        ui.scriptForm = false;
        go("guiones");
        break;
      }
      case "idea-duplicate": {
        const idea = state.ideas.find((x) => x.id === id);
        if (!idea) break;
        const copy = clone(idea);
        copy.id = uid("i");
        copy.title = idea.title + " (copia)";
        copy.status = "Semilla";
        copy.createdAt = todayISO();
        state.ideas.unshift(copy);
        save();
        render();
        toast("Idea duplicada");
        break;
      }
      case "idea-delete": {
        const idea = state.ideas.find((x) => x.id === id);
        if (!idea) break;
        if (!confirm("¿Eliminar la idea “" + idea.title + "”? Los guiones y piezas vinculadas se conservan sin la idea.")) break;
        state.ideas = state.ideas.filter((x) => x.id !== id);
        state.scripts.forEach((s) => { if (s.ideaId === id) s.ideaId = ""; });
        state.calendar.forEach((c) => { if (c.ideaId === id) c.ideaId = ""; });
        if (ui.ideaForm === id) ui.ideaForm = null;
        save();
        render();
        toast("Idea eliminada");
        break;
      }

      // guiones
      case "script-new":
        ui.scriptForm = true;
        ui.scriptEditId = null;
        rerenderFocus('form[data-form="script-new"] select[name="ideaId"]');
        break;
      case "script-cancel":
        ui.scriptForm = false;
        render();
        break;
      case "select-script":
        ui.scriptId = id;
        ui.scriptEditId = null;
        render();
        break;
      case "copy": {
        const s = state.scripts.find((x) => x.id === id);
        const kind = el.dataset.kind || "";
        copyText(scriptCopyText(s, kind), kind === "all" ? "Paquete copiado" : "Copiado");
        break;
      }
      case "script-edit":
        if (state.scripts.some((s) => s.id === id)) {
          ui.scriptId = id;
          ui.scriptEditId = id;
          rerenderFocus('form[data-form="script-edit"] input[name="title"]');
        }
        break;
      case "script-edit-cancel":
        ui.scriptEditId = null;
        render();
        break;
      case "script-regen": {
        const s = state.scripts.find((x) => x.id === id);
        const idea = s && s.ideaId ? state.ideas.find((i) => i.id === s.ideaId) : null;
        if (!s || !idea) { toast("Este guion no viene de una idea."); break; }
        if (!confirm("Se reemplazan guion, caption, comentario y plan por un borrador nuevo armado desde la idea. ¿Seguir?")) break;
        const fresh = buildScriptObject(idea, s.format, s.cta, profile());
        ["screen", "guion", "caption", "pinned", "recordPlan"].forEach((k) => { s[k] = fresh[k]; });
        s.updatedAt = todayISO();
        ui.scriptEditId = null;
        save();
        render();
        toast("Borrador regenerado");
        break;
      }
      case "script-delete": {
        const s = state.scripts.find((x) => x.id === id);
        if (!s) break;
        if (!confirm("¿Eliminar el guion “" + s.title + "”?")) break;
        state.scripts = state.scripts.filter((x) => x.id !== id);
        if (s.ideaId && !state.scripts.some((x) => x.ideaId === s.ideaId)) {
          const idea = state.ideas.find((i) => i.id === s.ideaId);
          if (idea && idea.status === "En guion") idea.status = "Lista";
        }
        if (ui.scriptId === id) ui.scriptId = null;
        if (ui.scriptEditId === id) ui.scriptEditId = null;
        save();
        render();
        toast("Guion eliminado");
        break;
      }

      // calendario
      case "week-prev":
        ui.weekOffset -= 1;
        render();
        break;
      case "week-next":
        ui.weekOffset += 1;
        render();
        break;
      case "week-today":
        ui.weekOffset = 0;
        render();
        break;
      case "plan-week":
        planWeek();
        if (ui.view === "calendario") render();
        else go("calendario");
        break;
      case "cal-new":
        ui.calForm = "new";
        rerenderFocus('form[data-form="calendar"] input[name="title"]');
        break;
      case "cal-edit":
        if (state.calendar.some((c) => c.id === id)) {
          ui.calForm = id;
          rerenderFocus('form[data-form="calendar"] input[name="title"]');
        }
        break;
      case "cal-cancel":
        ui.calForm = null;
        render();
        break;
      case "cal-delete": {
        const c = state.calendar.find((x) => x.id === id);
        if (!c) break;
        if (!confirm("¿Quitar “" + c.title + "” del calendario?")) break;
        state.calendar = state.calendar.filter((x) => x.id !== id);
        if (ui.calForm === id) ui.calForm = null;
        save();
        render();
        toast("Pieza quitada");
        break;
      }

      // métricas
      case "metric-new":
        ui.metricForm = "new";
        rerenderFocus('form[data-form="metric"] input[name="title"]');
        break;
      case "metric-edit":
        if (state.metrics.some((m) => m.id === id)) {
          ui.metricForm = id;
          rerenderFocus('form[data-form="metric"] input[name="title"]');
        }
        break;
      case "metric-cancel":
        ui.metricForm = null;
        render();
        break;
      case "metric-delete": {
        const m = state.metrics.find((x) => x.id === id);
        if (!m) break;
        if (!confirm("¿Eliminar la métrica de “" + m.title + "”?")) break;
        state.metrics = state.metrics.filter((x) => x.id !== id);
        if (ui.metricForm === id) ui.metricForm = null;
        save();
        render();
        toast("Métrica eliminada");
        break;
      }

      // ajustes
      case "export":
        exportData();
        break;
      case "import-pick": {
        const input = document.getElementById("importFile");
        if (input) input.click();
        break;
      }
      case "reset-seed":
        resetToSeed();
        break;
      case "clear-all":
        clearAll();
        break;
      default:
        break;
    }
  });

  document.addEventListener("submit", function (e) {
    const form = e.target.closest("form[data-form]");
    if (!form) return;
    e.preventDefault();
    switch (form.dataset.form) {
      case "profile": submitProfile(form); break;
      case "ref": submitRef(form); break;
      case "audio": submitAudio(form); break;
      case "market": submitMarket(form); break;
      case "idea": submitIdea(form); break;
      case "script-new": submitScriptNew(form); break;
      case "script-edit": submitScriptEdit(form); break;
      case "calendar": submitCalendar(form); break;
      case "metric": submitMetric(form); break;
      default: break;
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target.id === "activeProfile") {
      const val = e.target.value;
      if (!state.profiles.some((p) => p.id === val)) return;
      state.activeProfileId = val;
      resetProfileUI();
      ui.profileForm = null;
      save();
      render();
      toast("Perfil activo: " + (profile() ? profile().name : ""));
    } else if (e.target.id === "importFile") {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (file) importFile(file);
    }
  });

  window.addEventListener("hashchange", function () {
    const v = location.hash.replace(/^#/, "");
    if (VIEWS.includes(v)) {
      ui.view = v;
      render();
      window.scrollTo(0, 0);
    }
  });

  // ---------- render ----------
  function render() {
    ensureActive();
    const p = profile();
    const sel = $("#activeProfile");
    if (sel) {
      sel.innerHTML = state.profiles.length
        ? state.profiles.map(function (pr) {
          return '<option value="' + esc(pr.id) + '"' + (p && pr.id === p.id ? " selected" : "") + ">" + esc(pr.name) + "</option>";
        }).join("")
        : '<option value="">Sin perfiles</option>';
    }
    $$(".nav-item[data-view]").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === ui.view);
    });
    syncMobileNav(true);
    const viewEl = $("#view");
    if (!viewEl) return;

    if (!state.profiles.length && !(ui.view === "perfiles" && ui.profileForm === "new")) {
      viewEl.innerHTML =
        pageHead("ÓRBITA", "Empezá por un perfil", "Cargá un cliente o marca. Cada perfil tiene su propio ecosistema.") +
        emptyBox("Sin perfiles", "Creá el primero para empezar a cargar referencias, ideas y guiones.", '<button class="btn btn-primary" data-action="profile-new-empty">+ Nuevo perfil</button>');
      return;
    }

    let html = "";
    switch (ui.view) {
      case "panel": html = renderPanel(); break;
      case "perfiles": html = renderPerfiles(); break;
      case "referencias": html = renderReferencias(); break;
      case "audios": html = renderAudios(); break;
      case "mercado": html = renderMercado(); break;
      case "ideas": html = renderIdeas(); break;
      case "guiones": html = renderGuiones(); break;
      case "calendario": html = renderCalendario(); break;
      case "metricas": html = renderMetricas(); break;
      case "ajustes": html = renderAjustes(); break;
      default: html = renderPanel();
    }
    viewEl.innerHTML = html;

    if (ui.focusSelector) {
      const el = $(ui.focusSelector);
      if (el) {
        try { el.focus({ preventScroll: false }); } catch (err) { el.focus(); }
      }
      ui.focusSelector = null;
    }
  }

  // Nav en fila (pantallas angostas): centra la sección activa y marca si hay más para scrollear.
  function syncMobileNav(centerActive) {
    const nav = $("#nav");
    if (!nav) return;
    const max = nav.scrollWidth - nav.clientWidth;
    if (max > 1) {
      if (centerActive) {
        const active = nav.querySelector(".nav-item.active");
        if (active) {
          const nr = nav.getBoundingClientRect();
          const ar = active.getBoundingClientRect();
          const target = nav.scrollLeft + (ar.left - nr.left) - (nav.clientWidth - ar.width) / 2;
          nav.scrollLeft = Math.max(0, Math.min(max, target));
        }
      }
      nav.classList.toggle("fade-left", nav.scrollLeft > 1);
      nav.classList.toggle("fade-right", nav.scrollLeft < max - 1);
    } else {
      nav.classList.remove("fade-left", "fade-right");
    }
  }

  function init() {
    const initial = location.hash.replace(/^#/, "");
    ui.view = VIEWS.includes(initial) ? initial : "panel";
    const nav = $("#nav");
    if (nav) nav.addEventListener("scroll", function () { syncMobileNav(false); }, { passive: true });
    window.addEventListener("resize", function () { syncMobileNav(false); });
    const quick = $("#quickIdea");
    if (quick) {
      quick.addEventListener("click", function () {
        ui.ideaForm = "new";
        ui.focusSelector = 'form[data-form="idea"] input[name="title"]';
        if (ui.view === "ideas" && location.hash === "#ideas") render();
        else go("ideas");
      });
    }
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
