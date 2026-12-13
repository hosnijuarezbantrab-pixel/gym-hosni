// Seguimiento semanal en localStorage. Clave: gym:v1:<semana>:<dia>:<bloque-ej>:<set>
// Valor: {kg:number|null, reps:number|null, t:epochMs}
const PREFIX = "gym:v1:";
const KEY_RE = /^gym:v1:(\d{4}-W\d{2}):(\d):(\d{1,2}-\d{1,2}):(\d{1,2})$/;
let mem = new Map(); // respaldo si localStorage no está disponible
let okLS = true;

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { okLS = false; return mem.get(k) ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { okLS = false; mem.set(k, v); } },
  del(k) { try { localStorage.removeItem(k); } catch { okLS = false; } mem.delete(k); },
  keys() {
    try { return Object.keys(localStorage).filter(k => k.startsWith(PREFIX)); }
    catch { okLS = false; return [...mem.keys()]; }
  },
};
export const storageOk = () => okLS;

export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - n);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

const num = (v, max) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
};
const clean = (o) => ({ kg: num(o?.kg, 1000), reps: num(o?.reps, 1000), t: num(o?.t, 8.64e15) ?? Date.now() });
const mk = (wk, di, xk, si) => `${PREFIX}${wk}:${di}:${xk}:${si}`;

export function getSet(wk, di, xk, si) {
  const raw = ls.get(mk(wk, di, xk, si));
  if (!raw) return null;
  try { return clean(JSON.parse(raw)); } catch { return null; }
}
export function saveSet(wk, di, xk, si, kg, reps) {
  ls.set(mk(wk, di, xk, si), JSON.stringify(clean({ kg, reps, t: Date.now() })));
}
export function removeSet(wk, di, xk, si) { ls.del(mk(wk, di, xk, si)); }

// Último registro de ese set en una semana anterior
export function prevSet(wk, di, xk, si) {
  let best = null;
  for (const k of ls.keys()) {
    const m = KEY_RE.exec(k);
    if (!m || m[1] >= wk || +m[2] !== di || m[3] !== xk || +m[4] !== si) continue;
    if (!best || m[1] > best.wk) best = { wk: m[1], k };
  }
  if (!best) return null;
  try { return { wk: best.wk, ...clean(JSON.parse(ls.get(best.k))) }; } catch { return null; }
}

// Conjunto de sets completados de la semana: "di-bloque-ej-set"
export function weekDone(wk) {
  const out = new Set();
  for (const k of ls.keys()) {
    const m = KEY_RE.exec(k);
    if (m && m[1] === wk) out.add(`${m[2]}-${m[3]}-${m[4]}`);
  }
  return out;
}

export function stats() {
  const weeks = new Set(); let n = 0;
  for (const k of ls.keys()) { const m = KEY_RE.exec(k); if (m) { weeks.add(m[1]); n++; } }
  return { sets: n, weeks: weeks.size };
}

export function exportJSON() {
  const data = {};
  for (const k of ls.keys()) {
    const m = KEY_RE.exec(k);
    if (!m) continue;
    try { data[k.slice(PREFIX.length)] = clean(JSON.parse(ls.get(k))); } catch { /* omitir */ }
  }
  return JSON.stringify({ app: "gym-hosni", version: 1, exportedAt: new Date().toISOString(), data }, null, 1);
}

// Importación validada: solo claves con formato exacto, valores numéricos acotados.
export function importJSON(text) {
  if (typeof text !== "string" || text.length > 5_000_000) throw new Error("Archivo inválido o demasiado grande");
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error("No es un JSON válido"); }
  if (!obj || obj.app !== "gym-hosni" || obj.version !== 1 || typeof obj.data !== "object" || obj.data === null)
    throw new Error("No es un respaldo de Gym Hosni");
  let ok = 0, skipped = 0;
  for (const key of Object.keys(obj.data)) {
    if (!KEY_RE.test(PREFIX + key)) { skipped++; continue; } // descarta __proto__, constructor, etc.
    const v = obj.data[key];
    if (!v || typeof v !== "object") { skipped++; continue; }
    const c = clean(v);
    if (c.kg === null && c.reps === null) { skipped++; continue; }
    ls.set(PREFIX + key, JSON.stringify(c));
    ok++;
  }
  return { ok, skipped };
}

export function clearAll() { for (const k of ls.keys()) ls.del(k); }

export async function askPersist() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
