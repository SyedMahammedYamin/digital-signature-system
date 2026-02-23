import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css"; // your Tailwind build

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);