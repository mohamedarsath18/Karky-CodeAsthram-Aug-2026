import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initializeAllModules } from "./modules/initializer.js";
import { initTheme } from './utils/theme.js';

// This single call will handle the registration of all blocks and generators
// for all modules, and it will only run once.
initializeAllModules();
initTheme();

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (import.meta.env.PROD && !isLocalHost) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  } else {
    navigator.serviceWorker.getRegistrations?.().then((regs) => {
      regs.forEach((r) => r.unregister());
    }).catch(() => {});
  }
}
