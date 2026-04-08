import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./auth";

console.log("[v0] main.tsx loading");
console.log("[v0] root element:", document.getElementById("root"));

console.log("[v0] About to create root and render");
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
);
console.log("[v0] Rendered successfully");
