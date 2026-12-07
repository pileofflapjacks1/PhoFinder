import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { loadAuthToken } from "./lib/auth-token";
import { initPush } from "./lib/push";

Promise.all([loadAuthToken(), initPush()])
  .catch((error) => console.error("App startup error:", error))
  .finally(() => createRoot(document.getElementById("root")!).render(<App />));
