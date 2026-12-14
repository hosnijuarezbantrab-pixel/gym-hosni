// Los datos se guardan siempre en kg (compatibles con respaldos anteriores); la interfaz muestra libras.
export const LB = 2.2046226218;
export const toLb = (kg) => (kg == null ? null : Math.round(kg * LB * 10) / 10);
export const fromLb = (lb) => (lb == null ? null : Math.round((lb / LB) * 10000) / 10000);
export const fmtLb = (kg) => { const v = toLb(kg); return v == null ? "–" : String(v); };
