import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./styles/fonts.css";
import "./styles/app.css";

const FONT_PATIENCE = 3000;
const FACES = ['400 1em "Libre Caslon Condensed"', 'italic 400 1em "Libre Caslon Condensed"'];

const fontsReady = Promise.allSettled(FACES.map((face) => document.fonts.load(face)));
const patience = new Promise((resolve) => window.setTimeout(resolve, FONT_PATIENCE));

void Promise.race([fontsReady, patience]).then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
