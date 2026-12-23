import { createRoot, hydrateRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App, { preloadPublicPage } from "./App.tsx";
import "./index.css";
import "./styles/paper.css";
import { applyThemeForPath } from "./lib/paper-routes";
import { startVisitorStats } from "./lib/visitor-stats";
import { MotionGlobalConfig } from "framer-motion";

// Screenshot tests (vite --mode e2e) need still frames: decorative animations jump to their end
// state. Production builds compile this away (MODE is "production").
if (import.meta.env.MODE === "e2e") MotionGlobalConfig.skipAnimations = true;

// Consumer pages use the light "paper" theme; B2B portals stay dark. App keeps this in sync on
// navigation; setting it here first avoids a flash of the wrong theme.
applyThemeForPath(window.location.pathname);
startVisitorStats();

const root = document.getElementById("root")!;
const app = (
  <HelmetProvider>
    <App />
  </HelmetProvider>
);

// Public pages arrive pre-rendered (scripts/prerender.mjs): attach to that HTML instead of
// replacing it. Everything else gets the empty app shell.
if (root.firstElementChild) preloadPublicPage(window.location.pathname).then(() => hydrateRoot(root, app));
else createRoot(root).render(app);
