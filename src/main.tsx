import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ConnectGate from "./components/ConnectGate";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ConnectGate>
      <App />
    </ConnectGate>
  </React.StrictMode>,
);
