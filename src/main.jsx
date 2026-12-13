import React from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(<App />);

// Actualización controlada: el SW nuevo espera a que el usuario confirme.
const updateSW = registerSW({
  onNeedRefresh() {
    if (window.confirm("Hay una versión nueva de la app. ¿Actualizar ahora?")) updateSW(true);
  },
});
