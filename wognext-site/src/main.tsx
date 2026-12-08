import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App.tsx";
import { printPlate } from "./console-plate";
import { startMotion } from "./motion";
import { startFavicon } from "./favicon";
import { startNegative } from "./negative";

// Before the first paint: motion is on unless the visitor asked for reduced motion.
startMotion();
printPlate();
startFavicon();
startNegative();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
