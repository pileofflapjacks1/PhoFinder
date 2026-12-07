import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { loadAuthToken } from "./lib/auth-token";

loadAuthToken()
  .catch((error) => console.error("Could not load login token:", error))
  .finally(() => createRoot(document.getElementById("root")!).render(<App />));
