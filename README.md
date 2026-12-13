# Gym Hosni — PWA (Upper/Lower 4 días)

## Publicar (lo más simple)
1. Entra a https://app.netlify.com/drop (o Cloudflare Pages → "Upload assets").
2. Arrastra la carpeta **dist/**. Ya incluye `_headers` con CSP y cabeceras de seguridad.
3. Abre la URL https en el teléfono → Compartir/⋮ → "Añadir a pantalla de inicio".

## Reconstruir
Requiere Node 22 LTS (>=20.19).
    npm ci
    npm run build      # genera dist/
    npm audit --omit=dev   # debe decir 0 vulnerabilidades

## Datos
localStorage, clave gym:v1:<semana>:<día>:<bloque-ejercicio>:<set> = {kg, reps}.
Pestaña DATOS: exportar/importar JSON (validado) y proteger almacenamiento.
Safari y la app instalada guardan datos por separado: instala primero y registra datos después.

## Versiones fijadas (verificadas 13-dic-2026)
react/react-dom 19.3.1 · vite 8.4.2 · @vitejs/plugin-react 6.3.1 · vite-plugin-pwa 2.0.0

## Compras (v5.1)
Pestaña COMPRAS: elige los días del plan alimenticio, ve la lista consolidada (cantidades, presentación, costo)
y descarga Excel o PDF con detalle por comida y hoja de fuentes.
Datos: scripts/build-shop-data.py -> src/shopData.json (precios vistos en walmart.com.gt y latorre.com.gt, con fecha y enlace;
los marcados "Estimado" o "Referencia" no se encontraron en línea).
Librerías (carga diferida): write-excel-file 4.1.1 (4.1.2+ arrastra una dependencia con avisos moderados), jspdf 4.2.1, jspdf-autotable 5.0.9.
