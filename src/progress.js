// Progreso semanal por ejercicio, en libras. Formatos: CSV, Markdown, texto compacto (para modelos) y PDF.
import { exportJSON, weekKey } from "./storage.js";
import { toLb } from "./units.js";

const title = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
const clean = (n) => n.replace(/\s*★/g, "").replace(/\s*2s ISO/, "").trim();
const num = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

export function buildRows(DAYS) {
  const data = JSON.parse(exportJSON()).data;
  const rows = [];
  for (const key of Object.keys(data)) {
    const [wk, di, xk, si] = key.split(":");
    const day = DAYS[+di];
    const [bi, ei] = xk.split("-").map(Number);
    const ex = day && day.blocks[bi] && day.blocks[bi].exercises[ei];
    if (!ex) continue;
    const v = data[key];
    rows.push({ wk, di: +di, dia: day.dia, plan: title(day.name), bi, ei, ex: clean(ex.name), set: +si + 1, lb: toLb(v.kg), reps: v.reps, t: v.t });
  }
  rows.sort((a, b) => a.wk.localeCompare(b.wk) || a.di - b.di || a.bi - b.bi || a.ei - b.ei || a.set - b.set);
  return rows;
}

export function pickRows(rows, mode) {
  const weeks = [...new Set(rows.map((r) => r.wk))].sort();
  if (mode === "cur") return rows.filter((r) => r.wk === weekKey());
  if (mode === "last4") { const keep = new Set(weeks.slice(-4)); return rows.filter((r) => keep.has(r.wk)); }
  return rows;
}

// Agrupa: semana → día → ejercicio → {sets, top, vol}, con variación frente a la semana anterior del mismo ejercicio
export function summarize(allRows, rows) {
  const keyEx = (r) => `${r.di}|${r.bi}-${r.ei}`;
  const byWk = new Map();
  for (const r of allRows) {
    if (!byWk.has(r.wk)) byWk.set(r.wk, new Map());
    const m = byWk.get(r.wk), k = keyEx(r);
    if (!m.has(k)) m.set(k, { di: r.di, dia: r.dia, plan: r.plan, ex: r.ex, bi: r.bi, ei: r.ei, sets: [] });
    m.get(k).sets.push(r);
  }
  const stat = (e) => {
    const done = e.sets.filter((s) => s.lb != null && s.reps != null);
    const vol = done.reduce((a, s) => a + s.lb * s.reps, 0);
    const top = done.reduce((b, s) => (!b || s.lb > b.lb || (s.lb === b.lb && s.reps > b.reps) ? s : b), null);
    return { vol: Math.round(vol), top };
  };
  const weeks = [...byWk.keys()].sort();
  const want = new Set(rows.map((r) => r.wk));
  const out = [];
  for (const wk of weeks) {
    if (!want.has(wk)) continue;
    const prevWk = weeks[weeks.indexOf(wk) - 1];
    const days = new Map();
    for (const [k, e] of byWk.get(wk)) {
      const st = stat(e);
      const pe = prevWk && byWk.get(prevWk).get(k);
      const ps = pe ? stat(pe) : null;
      const item = { ...e, ...st, dVol: ps && ps.vol ? Math.round(((st.vol - ps.vol) / ps.vol) * 100) : null, dTop: ps && ps.top && st.top ? Math.round((st.top.lb - ps.top.lb) * 10) / 10 : null };
      if (!days.has(e.di)) days.set(e.di, { di: e.di, dia: e.dia, plan: e.plan, items: [] });
      days.get(e.di).items.push(item);
    }
    const ds = [...days.values()].sort((a, b) => a.di - b.di);
    ds.forEach((d) => d.items.sort((a, b) => a.bi - b.bi || a.ei - b.ei));
    out.push({ wk, days: ds });
  }
  return out;
}

const setTxt = (s) => `${s.lb == null ? "–" : num(s.lb)}x${s.reps == null ? "–" : s.reps}`;
const sgn = (n) => (n > 0 ? "+" : "") + n;
const stamp = () => new Date().toISOString().slice(0, 10);
const q = (v) => `"${String(v).replace(/"/g, '""')}"`;

export function toCsv(rows) {
  const head = ["semana", "dia", "plan", "ejercicio", "serie", "peso_lb", "reps", "volumen_lb", "fecha"];
  const lines = rows.map((r) => [r.wk, r.dia, r.plan, q(r.ex), r.set, r.lb ?? "", r.reps ?? "", r.lb != null && r.reps != null ? Math.round(r.lb * r.reps) : "", new Date(r.t).toISOString().slice(0, 10)].join(","));
  return "﻿" + [head.join(","), ...lines].join("\r\n") + "\r\n";
}

export function toMarkdown(allRows, rows) {
  const S = summarize(allRows, rows);
  let o = `# Progreso de entrenamiento: Gym Hosni\n\nGenerado: ${stamp()} · Pesos en libras (lb) · Volumen = lb × repeticiones\n`;
  for (const w of S) {
    o += `\n## Semana ${w.wk}\n`;
    for (const d of w.days) {
      o += `\n### ${d.dia}: ${d.plan}\n\n| Ejercicio | Series (lb x reps) | Mejor serie | Volumen (lb) | Cambio vs semana previa |\n|---|---|---|---|---|\n`;
      for (const it of d.items) {
        const ch = it.dVol == null ? "–" : `${sgn(it.dVol)}% vol${it.dTop != null && it.dTop !== 0 ? `, ${sgn(it.dTop)} lb` : ""}`;
        o += `| ${it.ex} | ${it.sets.map(setTxt).join(", ")} | ${it.top ? setTxt(it.top) : "–"} | ${it.vol} | ${ch} |\n`;
      }
    }
  }
  return o;
}

// Formato reducido: pocas palabras por línea para pegarlo en un modelo sin gastar contexto
export function toCompact(allRows, rows) {
  const S = summarize(allRows, rows);
  const L = { Lunes: "L", Martes: "M", Jueves: "J", Viernes: "V" };
  let o = "GYMLOG v1 | lb | formato lb x reps por serie | vol = suma lb*reps | d = cambio vs semana previa\nPlan: 4 dias fuerza (L Upper A, M Lower A, J Upper B, V Lower B), recomposicion corporal\n";
  for (const w of S) {
    for (const d of w.days) {
      o += `\n${w.wk} ${L[d.dia] || d.dia.slice(0, 3)} ${d.plan}\n`;
      for (const it of d.items) {
        o += `${it.ex}: ${it.sets.map(setTxt).join(" ")} | vol ${it.vol}${it.dVol != null ? ` d${sgn(it.dVol)}%` : ""}\n`;
      }
    }
  }
  return o;
}

export async function toPdf(allRows, rows) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const M = 36;
  doc.setFont("helvetica", "bold").setFontSize(16).text("Progreso de entrenamiento: Gym Hosni", M, 44);
  doc.setFont("helvetica", "normal").setFontSize(9.5).text(`Generado ${stamp()}. Pesos en libras (lb). Volumen = lb x repeticiones.`, M, 62);
  let y = 78;
  for (const w of summarize(allRows, rows)) {
    for (const d of w.days) {
      autoTable(doc, {
        startY: y, margin: { left: M, right: M },
        head: [[`Semana ${w.wk} · ${d.dia}: ${d.plan}`, "Series (lb x reps)", "Mejor", "Vol. lb", "Cambio"]],
        body: d.items.map((it) => [it.ex, it.sets.map(setTxt).join("  "), it.top ? setTxt(it.top) : "-", String(it.vol), it.dVol == null ? "-" : `${sgn(it.dVol)}%${it.dTop ? `, ${sgn(it.dTop)} lb` : ""}`]),
        styles: { fontSize: 8.5, cellPadding: 3 }, headStyles: { fillColor: [30, 45, 61] },
        columnStyles: { 0: { cellWidth: 150 }, 1: { cellWidth: 190 } },
      });
      y = doc.lastAutoTable.finalY + 12;
    }
  }
  return { blob: doc.output("blob"), name: `progreso-gym-${stamp()}.pdf`, mime: "application/pdf" };
}

export const fileOf = (text, ext, mime) => ({ blob: new Blob([text], { type: mime + ";charset=utf-8" }), name: `progreso-gym-${stamp()}.${ext}`, mime });
