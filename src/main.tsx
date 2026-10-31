import { createRoot } from "react-dom/client";
// Fontes self-hosted (a CSP de produção só aceita font-src 'self').
// Switzer vem de /public/fonts e é declarada no index.css.
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/newsreader";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./index.css";
import App from "./App";
import { registerSW } from "virtual:pwa-register";
import { ligarHolofote } from "./lib/holofote";

// App instalável: quando um deploy novo termina de baixar, recarrega sozinho.
// Sem isso a primeira visita depois do deploy ainda mostrava a versão antiga do cache.
const UMA_HORA = 60 * 60 * 1000;
registerSW({
  immediate: true,
  onRegisteredSW(_url, registro) {
    // aba que fica aberta o dia todo também procura versão nova
    if (registro) setInterval(() => registro.update(), UMA_HORA);
  },
});

ligarHolofote();

createRoot(document.getElementById("root")!).render(<App />);
