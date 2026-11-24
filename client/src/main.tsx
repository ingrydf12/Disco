import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { OllamaStatusProvider } from "./contexts/OllamaRunningContext.tsx";
import { ThreadsProvider } from "./contexts/ThreadsContext.tsx";

createRoot(document.getElementById("root")!).render(
  <ThreadsProvider>
    <OllamaStatusProvider>
      <App />
    </OllamaStatusProvider>
  </ThreadsProvider>
);
