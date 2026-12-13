// Se carga bajo demanda (import dinámico) para no engordar el arranque de la app.
import { CAT_ORDER, GENERATED, PLAN_DAYS, VER_LABEL, consolidate, fmtQ, fmtQty, mealDetail } from "./shop.js";

const stamp = () => new Date().toISOString().slice(0, 10);
const dayLabel = (sel) => (sel.length === PLAN_DAYS.length ? "Semana completa" : PLAN_DAYS.filter((_, i) => sel.includes(i)).join(", "));
export const fileBase = (sel) => `compras-gym-${sel.length === 7 ? "semana" : sel.slice().sort().map((i) => PLAN_DAYS[i].slice(0, 3).toLowerCase()).join("-")}-${stamp()}`;

const NOTE = `Precios vistos en walmart.com.gt y latorre.com.gt (fecha de consulta por producto en la hoja Fuentes). Los precios cambian y pueden diferir en tienda: confirma antes de comprar. "Estimado" = no se encontró en línea; "Referencia" = dato tuyo.`;

export async function buildXlsx(sel, withMeals, supps = false) {
  const { default: writeXlsx } = await import("write-excel-file/browser");
  const { lines, totalBuy, totalUse, unverified } = consolidate(sel, supps);
  const H = (v) => ({ value: v, fontWeight: "bold", backgroundColor: "#1E2D3D", textColor: "#FFFFFF" });
  const B = (v) => ({ value: v, fontWeight: "bold" });
  const money = (v, bold) => ({ value: v, type: Number, format: "#,##0.00", ...(bold ? { fontWeight: "bold" } : {}) });
  const sheets = [];

  sheets.push({
    sheet: "Resumen",
    columns: [{ width: 28 }, { width: 70 }],
    data: [
      [B("Lista de compras — Gym Hosni")],
      [{ value: "Días incluidos" }, { value: dayLabel(sel) }],
      [{ value: "Generado (precios al)" }, { value: GENERATED }],
      [{ value: "Productos distintos" }, { value: lines.length, type: Number }],
      [B("Costo de compra (paquetes completos)"), money(totalBuy, true)],
      [{ value: "Costo de lo que consumes (prorrateado)" }, money(totalUse)],
      [{ value: "Productos sin precio verificado" }, { value: unverified, type: Number }],
      [{ value: "Suplementos" }, { value: supps ? "Incluidos (precio de referencia tuyo)" : "No incluidos" }],
      [{ value: "Aviso" }, { value: NOTE, wrap: true }],
    ],
  });

  const head = ["Categoría", "Producto", "Cantidad necesaria", "Presentación a comprar", "Paquetes", "Precio paquete (Q)", "Costo de compra (Q)", "Costo consumo (Q)", "Tienda", "Estado del precio", "Notas"];
  const rows = [head.map(H)];
  for (const l of lines) rows.push([l.cat, l.nombre, fmtQty(l.need, l.unit), l.pres, { value: l.packs, type: Number }, money(l.price), money(l.costBuy), money(l.costUse), l.tienda, VER_LABEL[l.ver], l.nota || ""].map((c) => (typeof c === "string" ? { value: c } : c)));
  rows.push([B("TOTAL"), null, null, null, null, null, money(totalBuy, true), money(totalUse, true), null, null, null].map((c) => c ?? { value: "" }));
  sheets.push({
    sheet: "Lista de compras",
    stickyRowsCount: 1,
    columns: [{ width: 20 }, { width: 28 }, { width: 24 }, { width: 44 }, { width: 10 }, { width: 16 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 18 }, { width: 46 }],
    data: rows,
  });

  if (withMeals) {
    const mr = [["Día", "Hora", "Comida", "kcal", "Proteína (g)", "Carbs", "Ingrediente", "Cantidad", "Costo (Q)", "Tienda", "Estado del precio"].map(H)];
    for (const d of mealDetail(sel, supps)) {
      for (const m of d.meals) {
        for (const g of m.ings) mr.push([d.name, m.t, m.n, { value: m.kcal, type: Number }, { value: m.prot, type: Number }, m.carb, g.n, g.q, money(g.cost), g.tienda, VER_LABEL[g.ver]].map((c) => (typeof c === "string" ? { value: c } : c)));
        mr.push([{ value: d.name }, { value: m.t }, B(`Subtotal: ${m.n}`), { value: "" }, { value: "" }, { value: "" }, { value: "" }, { value: "" }, money(m.cost, true), { value: "" }, { value: "" }]);
      }
    }
    sheets.push({
      sheet: "Detalle por comida",
      stickyRowsCount: 1,
      columns: [{ width: 11 }, { width: 8 }, { width: 38 }, { width: 8 }, { width: 12 }, { width: 8 }, { width: 30 }, { width: 14 }, { width: 11 }, { width: 14 }, { width: 18 }],
      data: mr,
    });
  }

  const fr = [["Producto", "Tienda", "Presentación", "Precio (Q)", "Estado", "Fecha de consulta", "Enlace", "Notas"].map(H)];
  for (const l of lines) fr.push([l.nombre, l.tienda, l.pres, money(l.price), VER_LABEL[l.ver], l.fecha, l.url || "—", l.nota || ""].map((c) => (typeof c === "string" ? { value: c } : c)));
  sheets.push({ sheet: "Fuentes", stickyRowsCount: 1, columns: [{ width: 28 }, { width: 14 }, { width: 46 }, { width: 11 }, { width: 18 }, { width: 16 }, { width: 70 }, { width: 46 }], data: fr });

  const blob = await writeXlsx(sheets).toBlob();
  return { blob, name: fileBase(sel) + ".xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
}

// Helvetica estándar solo soporta Latin-1/WinAnsi: se limpian símbolos fuera de ese rango.
const safe = (s) => String(s ?? "").replace(/≈/g, "~").replace(/→/g, "->").replace(/[^ -ÿ–—•]/g, "");

export async function buildPdf(sel, withMeals, supps = false) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const { lines, totalBuy, totalUse, unverified } = consolidate(sel, supps);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 36;
  doc.setFont("helvetica", "bold").setFontSize(16).text("Lista de compras — Gym Hosni", M, 44);
  doc.setFont("helvetica", "normal").setFontSize(9.5);
  doc.text(safe(`Días: ${dayLabel(sel)}`), M, 62, { maxWidth: W - 2 * M });
  doc.text(`Precios al ${GENERATED} · Walmart y La Torre Guatemala`, M, 76);
  doc.setFont("helvetica", "bold").setFontSize(11);
  doc.text(`Costo de compra: ${fmtQ(totalBuy)}   ·   Costo consumido: ${fmtQ(totalUse)}`, M, 96);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
  doc.text(doc.splitTextToSize(safe(NOTE), W - 2 * M), M, 110);
  doc.setTextColor(0);

  const body = [];
  for (const cat of CAT_ORDER) {
    const ls = lines.filter((l) => l.cat === cat);
    if (!ls.length) continue;
    body.push([{ content: safe(cat), colSpan: 6, styles: { fillColor: [30, 45, 61], textColor: 255, fontStyle: "bold" } }]);
    for (const l of ls) body.push([safe(l.nombre), safe(fmtQty(l.need, l.unit)), safe(`${l.packs} x ${l.pres}`), fmtQ(l.costBuy), safe(l.tienda), safe(l.ver === "verificado" ? "Visto" : VER_LABEL[l.ver])]);
  }
  autoTable(doc, {
    startY: 134,
    head: [["Producto", "Necesitas", "Comprar", "Costo", "Tienda", "Precio"]],
    body,
    foot: [[{ content: "TOTAL DE COMPRA", colSpan: 3, styles: { halign: "right" } }, fmtQ(totalBuy), "", ""]],
    styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
    headStyles: { fillColor: [212, 150, 63], textColor: 0 },
    footStyles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 100 }, 1: { cellWidth: 82 }, 2: { cellWidth: 156 }, 3: { cellWidth: 48, halign: "right" }, 4: { cellWidth: 54 }, 5: { cellWidth: 48 } },
    margin: { left: M, right: M },
  });
  if (unverified) {
    const y = doc.lastAutoTable.finalY + 12;
    doc.setFontSize(8).setTextColor(150, 90, 0).text(safe(`${unverified} producto(s) sin precio visto en línea (Estimado/Referencia): confirma en tienda.`), M, y);
    doc.setTextColor(0);
  }

  if (withMeals) {
    for (const d of mealDetail(sel, supps)) {
      doc.addPage();
      doc.setFont("helvetica", "bold").setFontSize(14).text(safe(`${d.name} — ${d.type}`), M, 44);
      doc.setFont("helvetica", "normal").setFontSize(9).text(`${d.kcal} kcal · ${d.prot} g proteína (objetivo del día)`, M, 60);
      const rows = [];
      for (const m of d.meals) {
        rows.push([{ content: safe(`${m.t}  ${m.n}  ·  ${m.kcal} kcal · ${m.prot} g prot · carbs ${m.carb}  ·  ${fmtQ(m.cost)}`), colSpan: 3, styles: { fillColor: [30, 45, 61], textColor: 255, fontStyle: "bold" } }]);
        for (const g of m.ings) rows.push([safe(g.n), safe(g.q), fmtQ(g.cost)]);
      }
      autoTable(doc, { startY: 72, head: [["Ingrediente", "Cantidad", "Costo"]], body: rows, styles: { fontSize: 8.5, cellPadding: 3 }, headStyles: { fillColor: [212, 150, 63], textColor: 0 }, columnStyles: { 1: { cellWidth: 90 }, 2: { cellWidth: 60, halign: "right" } }, margin: { left: M, right: M } });
    }
  }

  doc.addPage();
  doc.setFont("helvetica", "bold").setFontSize(14).text("Fuentes de precios", M, 44);
  autoTable(doc, {
    startY: 56,
    head: [["Producto", "Tienda", "Precio", "Estado", "Consulta", "Sitio"]],
    body: lines.map((l) => [safe(l.nombre), safe(l.tienda), fmtQ(l.price), safe(VER_LABEL[l.ver]), l.fecha, safe(l.url ? l.url.replace("https://www.", "") : "—")]),
    styles: { fontSize: 7, cellPadding: 2.5, overflow: "linebreak" },
    headStyles: { fillColor: [212, 150, 63], textColor: 0 },
    columnStyles: { 0: { cellWidth: 100 }, 5: { cellWidth: 190 } },
    margin: { left: M, right: M },
  });
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7).setTextColor(130).text(`Gym Hosni · ${i}/${n}`, W - M, doc.internal.pageSize.getHeight() - 18, { align: "right" }); }
  return { blob: doc.output("blob"), name: fileBase(sel) + ".pdf", mime: "application/pdf" };
}

// Móvil: hoja de compartir (iOS no descarga blobs en modo app). Escritorio: descarga directa.
export async function saveFile({ blob, name, mime }) {
  const file = new File([blob], name, { type: mime });
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  try {
    if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return "compartido"; }
  } catch (e) { if (e && e.name === "AbortError") return "cancelado"; }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "descargado";
}
