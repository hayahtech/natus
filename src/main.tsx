import { createRoot } from "react-dom/client";
// Fontes self-hosted (a CSP de produção só aceita font-src 'self').
// Switzer vem de /public/fonts e é declarada no index.css.
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/newsreader";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
