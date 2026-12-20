import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import "./styles";
import "material-react/styles";
import "./styles/icons.css";
import "./i18n";
import { isTauri } from "./platform";
import { initAppearance } from "./hooks/useAppearance";
import { loadNetworks, refreshNetworks } from "./data/networks";
import { decodeShare, loadProtocol } from "./protocol/qshareProtocol";
import { shareSites } from "./protocol/shareOrigin";

// whoever opens a link gets the page of contacts, not the whole app
const App = lazy(() => import("./App"));
const Receiver = lazy(() => import("./web/Receiver"));

initAppearance();

// the codes are read and written by WebAssembly: it has to be there first,
// and the networks are read before the first screen is drawn
Promise.all([loadProtocol(), loadNetworks()]).then(() => {
  // A link made by QShare opens the page with the contacts, not the app
  const shared = !isTauri && decodeShare(window.location.href, shareSites()) !== null;

  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <Suspense fallback={null}>
        {shared ? <Receiver href={window.location.href} /> : <App />}
      </Suspense>
    </React.StrictMode>
  );
});

// A newer list of networks is taken whenever there is the internet and used
// the next time the app starts
const catchUp = () => navigator.onLine && refreshNetworks();
window.addEventListener("online", catchUp);
setTimeout(catchUp, 4000);

// the website can be installed and opened without a network
if (!isTauri && !__DEBUG__ && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(console.error);
}
