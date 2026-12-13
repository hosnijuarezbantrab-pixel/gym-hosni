import DATA from "./shopData.json";

export const PLAN_DAYS = DATA.days.map((d) => d.name);
export const CATALOG = Object.fromEntries(DATA.catalog.map((c) => [c.id, c]));
export const GENERATED = DATA.generado;
export const CAT_ORDER = ["Carnes y pescado", "Lácteos y huevos", "Granos y cereales", "Verduras y frutas", "Despensa", "Suplementos"];
export const VER_LABEL = { verificado: "Visto en el sitio", estimado: "Estimado", referencia: "Referencia tuya" };

export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmtQ = (n) => "Q" + r2(n).toFixed(2);

export function fmtQty(n, unit) {
  if (unit === "g") return n >= 1000 ? `${(n / 1000).toFixed(2)} kg (${(n / 453.6).toFixed(1)} lb)` : `${Math.round(n)} g (${(n / 453.6).toFixed(2)} lb)`;
  if (unit === "ml") return `${Math.round(n)} ml`;
  const v = Math.round(n * 100) / 100;
  return `${v} ${unit === "ud" ? "ud" : unit === "diente" ? (v === 1 ? "diente" : "dientes") : unit === "lata" ? (v === 1 ? "lata" : "latas") : unit === "scoop" ? (v === 1 ? "scoop" : "scoops") : unit}`;
}

// Mantiene el orden del plan (Lunes..Domingo) aunque se marquen en otro orden.
export function daysOf(sel) { return DATA.days.filter((_, i) => sel.includes(i)); }

const keep = (g, supps) => supps || CATALOG[g.id].cat !== "Suplementos";

export function consolidate(sel, supps = false) {
  const need = {};
  for (const d of daysOf(sel)) for (const m of d.meals) for (const g of m.ings) if (keep(g, supps)) need[g.id] = (need[g.id] || 0) + g.b;
  const lines = Object.entries(need).map(([id, n]) => {
    const c = CATALOG[id];
    const packs = Math.max(1, Math.ceil(n / c.pack - 1e-9));
    return { ...c, need: n, packs, costBuy: r2(packs * c.price), costUse: r2((n / c.pack) * c.price) };
  });
  lines.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || a.nombre.localeCompare(b.nombre, "es"));
  return {
    lines,
    totalBuy: r2(lines.reduce((s, l) => s + l.costBuy, 0)),
    totalUse: r2(lines.reduce((s, l) => s + l.costUse, 0)),
    unverified: lines.filter((l) => l.ver !== "verificado").length,
  };
}

// Detalle por comida con costo de lo consumido en cada ingrediente
export function mealDetail(sel, supps = false) {
  return daysOf(sel).map((d) => ({
    ...d,
    meals: d.meals.map((m) => {
      const ings = m.ings.filter((g) => keep(g, supps)).map((g) => {
        const c = CATALOG[g.id];
        return { ...g, cost: r2((g.b / c.pack) * c.price), ver: c.ver, tienda: c.tienda };
      });
      return { ...m, ings, cost: r2(ings.reduce((s, x) => s + x.cost, 0)) };
    }),
  }));
}
