"use strict";

const $ = id => document.getElementById(id);

const CATEGORIES = [
  ["Astronomía","astronomía"],["Historia","historia"],["Ingeniería","ingeniería"],
  ["Arquitectura","arquitectura"],["Filosofía","filosofía"],["Ciencia","ciencia"],
  ["Arqueología","arqueología"],["Arte","arte contemporáneo"],["Naturaleza","naturaleza salvaje"],
  ["Física","física"],["Cine clásico","cine clásico"],["Geografía","geografía"],
  ["Inventos","inventos e ingeniería"],["Culturas del mundo","culturas del mundo"],
  ["Electrónica","electrónica DIY"],
  ["Documentales","documentales independientes"],["Fotografía","fotografía analógica"],
  ["Música","música"],["Tutoriales","tutoriales"],["Podcasts","podcasts"],
  ["Deportes","deportes"],["Motor","motor y automovilismo"]
];

const DEFAULTS = {
  instances: [
    "https://inv.nadeko.net",
    "https://invidious.nerdvpn.de",
    "https://yt.chocolatemoo53.com",
    "https://invidious.tiekoetter.com"
  ],
  blockedWords: [],
  blockedChannels: [],
  youtubeApiKey: "",
  hideShorts: true,
  hideHome: true,
  shuffle: true
};

let settings = {...DEFAULTS};
let selectedCategory = "";

function loadSettings() {
  return new Promise(resolve => {
    chrome.storage.local.get("aluluSettings", r => {
      settings = {...DEFAULTS, ...(r.aluluSettings || {})};
      resolve();
    });
  });
}

function shuffle(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

async function chooseFeedCategories() {
  const previous = await new Promise(resolve => {
    chrome.storage.local.get("aluluLastFeedCategories", result => {
      const categories = result.aluluLastFeedCategories;
      resolve(Array.isArray(categories) ? categories : []);
    });
  });
  let candidates = CATEGORIES.filter(([, query]) => !previous.includes(query));
  if (candidates.length < 4) candidates = CATEGORIES;
  const selected = shuffle(candidates).slice(0, 10);
  await new Promise(resolve => {
    chrome.storage.local.set({aluluLastFeedCategories: selected.map(([, query]) => query)}, resolve);
  });
  return selected;
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])
  );
}

function thumb(v) {
  const a = Array.isArray(v.videoThumbnails) ? v.videoThumbnails :
            Array.isArray(v.authorThumbnails) ? v.authorThumbnails : [];
  const t = a.find(x => x.quality === "medium") || a[a.length - 1];
  return t?.url || "";
}

function setStatus(s) { $("status").textContent = s; }

function showPanel(name) {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === name));
}

document.querySelectorAll(".tab").forEach(b =>
  b.addEventListener("click", () => showPanel(b.dataset.tab))
);

function buildCategories() {
  const box = $("categories");
  box.replaceChildren();
  CATEGORIES.forEach(([label, q]) => {
    const link = document.createElement("a");
    link.className = "chip";
    link.href = "#results";
    link.textContent = label;
    link.addEventListener("click", event => {
      event.preventDefault();
      box.querySelectorAll(".chip").forEach(x => x.classList.remove("selected"));
      link.classList.add("selected");
      selectedCategory = q;
      runSearch(q, "Categoría: " + label);
    });
    box.appendChild(link);
  });
}

function diversifyQuery(query) {
  const base = query.trim();
  return [base, base + " documental", base + " explicación", "mejor " + base];
}

async function fetchFromInstance(base, query, type = "video", page = 1) {
  const url = `${base.replace(/\/+$/, "")}/api/v1/search?q=${encodeURIComponent(query)}&type=${type}&page=${page}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { Accept: "application/json" }
    });
    clearTimeout(timeout);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

async function apiSearchParallel(queries, type = "video", page = 1) {
  const instances = (settings.instances?.length ? settings.instances : DEFAULTS.instances).slice(0, 4);
  const qs = queries.slice(0, 3);
  const tasks = [];
  for (const inst of instances) {
    for (const q of qs) tasks.push(fetchFromInstance(inst, q, type, page));
  }
  const results = await Promise.allSettled(tasks);
  return results.filter(r => r.status === "fulfilled").flatMap(r => r.value);
}

function requireYouTubeApiKey() {
  const apiKey = settings.youtubeApiKey?.trim();
  if (!apiKey) {
    throw new Error("Añade tu clave de YouTube Data API v3 en Ajustes para comprobar qué vídeos permiten inserción.");
  }
  return apiKey;
}

async function filterEmbeddableVideos(videos) {
  const apiKey = requireYouTubeApiKey();
  const embeddableIds = new Set();
  const ids = [...new Set(videos.map(video => video.videoId).filter(Boolean))];
  for (let i = 0; i < ids.length; i += 50) {
    const params = new URLSearchParams({
      part: "status",
      id: ids.slice(i, i + 50).join(","),
      key: apiKey
    });
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`, {
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { Accept: "application/json" }
    });
    const result = await response.json();
    if (!response.ok) {
      const message = result.error?.message || `HTTP ${response.status}`;
      throw new Error(`YouTube Data API: ${message}`);
    }
    for (const item of result.items || []) {
      if (item.status?.embeddable === true) embeddableIds.add(item.id);
    }
  }
  return videos.filter(video => embeddableIds.has(video.videoId));
}

function agePass(v, days) {
  if (days === "any" || !v.publishedText) return true;
  const m = String(v.publishedText).match(/(\d+)\s+(second|minute|hour|day|week|month|year)/i);
  if (!m) return true;
  const n = Number(m[1]), unit = m[2].toLowerCase();
  const factor = unit.startsWith("second") ? 1/86400 :
                 unit.startsWith("minute") ? 1/1440 :
                 unit.startsWith("hour") ? 1/24 :
                 unit.startsWith("day") ? 1 :
                 unit.startsWith("week") ? 7 :
                 unit.startsWith("month") ? 30 : 365;
  return n * factor <= Number(days);
}

function locallyFilter(items) {
  const words = (settings.blockedWords || []).map(w => w.toLowerCase()).filter(Boolean);
  const channels = new Set(settings.blockedChannels || []);
  const hideShorts = settings.hideShorts !== false;
  const maxAge = $("freshness")?.value || "any";

  return items.filter(v => {
    if (!v || v.type !== "video" || typeof v.videoId !== "string" || !v.title) return false;
    const title = (v.title || "").toLowerCase();
    const authorId = v.authorId || "";
    if (channels.has(authorId)) return false;
    if (words.some(w => title.includes(w))) return false;
    if (!agePass(v, maxAge)) return false;
    if (hideShorts && typeof v.lengthSeconds === "number" && v.lengthSeconds > 0 && v.lengthSeconds < 61) return false;
    return true;
  });
}

function diversifyByChannel(items, max = 2) {
  const count = new Map();
  const out = [];
  for (const v of items) {
    const id = v.authorId || "x";
    const c = count.get(id) || 0;
    if (c < max) {
      out.push(v);
      count.set(id, c + 1);
    }
  }
  return out;
}

function renderVideos(items, layout = "list") {
  const box = $("results");
  box.classList.toggle("home-grid", layout === "grid");
  box.replaceChildren();
  if (!items.length) {
    box.innerHTML = `<div class="empty">No hay resultados con estos filtros.</div>`;
    return;
  }
  for (const v of items) {
    const a = document.createElement("a");
    a.className = "video";
    a.href = "#player";
    a.addEventListener("click", event => {
      event.preventDefault();
      openVideo(v);
    });

    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = "";
    img.src = thumb(v);

    const d = document.createElement("div");
    const t = document.createElement("div");
    t.className = "vtitle";
    t.textContent = v.title;
    const m = document.createElement("div");
    m.className = "vmeta";
    m.textContent = (v.author || "Canal") + (v.publishedText ? " · " + v.publishedText : "");
    d.append(t, m);
    a.append(img, d);
    box.append(a);
  }
}

function openVideo(video) {
  const player = $("player");
  $("playerTitle").textContent = video.title;
  const origin = encodeURIComponent(`chrome-extension://${chrome.runtime.id}`);
  const videoId = encodeURIComponent(video.videoId);
  $("playerFrame").src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&origin=${origin}`;
  $("openOnYouTube").href = `https://www.youtube.com/watch?v=${videoId}`;
  player.showModal();
}

function closeVideo() {
  $("player").close();
}

$("closePlayer").addEventListener("click", closeVideo);
$("player").addEventListener("click", event => {
  if (event.target === $("player")) closeVideo();
});
$("player").addEventListener("close", () => {
  $("playerFrame").src = "about:blank";
});

async function runSearch(query, title) {
  if (!query.trim()) return;
  $("results").classList.remove("home-grid");
  $("resultTitle").textContent = title;
  setStatus("Buscando vídeos…");
  $("results").innerHTML = `<div class="empty">Consultando fuentes independientes…</div>`;

  try {
    requireYouTubeApiKey();
    let data = await apiSearchParallel(diversifyQuery(query), "video");
    const seen = new Set();
    data = data.filter(v => {
      if (!v?.videoId || seen.has(v.videoId)) return false;
      seen.add(v.videoId);
      return true;
    });
    data = locallyFilter(data);
    setStatus("Comprobando vídeos insertables…");
    data = await filterEmbeddableVideos(data);
    data = diversifyByChannel(data, 2);
    if (settings.shuffle) data = shuffle(data);
    const items = data.slice(0, 36);
    renderVideos(items);
    setStatus(items.length + " resultados · fuentes paralelas");
  } catch (e) {
    $("results").innerHTML = `<div class="empty error">Error: ${esc(e.message)}</div>`;
    setStatus("Error");
  }
}

async function loadInitialRecommendations() {
  $("results").classList.add("home-grid");
  $("resultTitle").textContent = "Descubrimiento";
  setStatus("Buscando en varias categorías…");
  $("results").innerHTML = `<div class="empty">Cargando vídeos de distintas categorías…</div>`;

  try {
    requireYouTubeApiKey();
    const categories = await chooseFeedCategories();
    let data = [];
    const embeddableVideos = [];
    const seen = new Set();
    for (let page = 1; page <= 3 && data.length < 100; page++) {
      const groups = await Promise.all(
        categories.map(([, query]) => apiSearchParallel([query], "video", page))
      );
      const pageVideos = [];
      groups.flat().forEach(video => {
        if (!video?.videoId || seen.has(video.videoId)) return;
        seen.add(video.videoId);
        pageVideos.push(video);
      });
      setStatus("Comprobando vídeos insertables…");
      const verified = await filterEmbeddableVideos(locallyFilter(pageVideos));
      embeddableVideos.push(...verified);
      data = diversifyByChannel(shuffle(locallyFilter(embeddableVideos)), 10);
    }
    const items = data.slice(0, 100);
    renderVideos(items, "grid");
    setStatus("");
  } catch (e) {
    $("results").innerHTML = `<div class="empty error">Error: ${esc(e.message)}</div>`;
    setStatus("Error al cargar");
  }
}

async function discoverChannels(q) {
  if (!q.trim()) return;
  $("resultTitle").textContent = "Canales: " + q;
  setStatus("Buscando canales…");
  $("results").innerHTML = `<div class="empty">Buscando…</div>`;

  try {
    let data = await apiSearchParallel([q, q + " canal", q + " channel"], "channel");
    const videos = await apiSearchParallel([q], "video");
    data = data.concat(videos);

    const map = new Map();
    data.forEach(x => {
      if (x?.authorId && !map.has(x.authorId)) map.set(x.authorId, x);
    });

    let channels = [...map.values()];
    if (settings.shuffle) channels = shuffle(channels);
    channels = channels.slice(0, 28);

    const box = $("results");
    box.classList.remove("home-grid");
    box.replaceChildren();
    if (!channels.length) {
      box.innerHTML = `<div class="empty">No se encontraron canales.</div>`;
      setStatus("0 canales");
      return;
    }
    for (const ch of channels) {
      const a = document.createElement("a");
      a.className = "video";
      a.href = "https://www.youtube.com/channel/" + encodeURIComponent(ch.authorId);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const img = document.createElement("img");
      img.loading = "lazy";
      img.src = thumb(ch);
      const d = document.createElement("div");
      const t = document.createElement("div");
      t.className = "vtitle";
      t.textContent = ch.author || ch.title || "Canal";
      const m = document.createElement("div");
      m.className = "vmeta";
      m.textContent = "Abrir canal";
      d.append(t, m);
      a.append(img, d);
      box.append(a);
    }
    setStatus(channels.length + " canales");
  } catch (e) {
    $("results").innerHTML = `<div class="empty error">Error: ${esc(e.message)}</div>`;
    setStatus("Error");
  }
}

$("searchBtn").addEventListener("click", () => {
  const q = $("query").value.trim();
  runSearch(q, "Búsqueda: " + q);
});
$("query").addEventListener("keydown", e => { if (e.key === "Enter") $("searchBtn").click(); });
$("findChannels").addEventListener("click", () => discoverChannels($("channelQuery").value.trim()));
$("surprise").addEventListener("click", () => {
  const c = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  runSearch(c[1], "Sorpresa: " + c[0]);
});
$("settings").addEventListener("click", () => chrome.runtime.openOptionsPage());
$("homeLink").addEventListener("click", event => {
  event.preventDefault();
  selectedCategory = "";
  document.querySelectorAll(".chip.selected").forEach(link => link.classList.remove("selected"));
  showPanel("discover");
  loadInitialRecommendations();
  window.scrollTo({top: 0, behavior: "smooth"});
});
$("freshness").addEventListener("change", () => {
  if (selectedCategory) runSearch(selectedCategory, "Categoría seleccionada");
});

(async () => {
  await loadSettings();
  buildCategories();
  await loadInitialRecommendations();
})();