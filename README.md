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
