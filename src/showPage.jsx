import { createRoot } from "react-dom/client";

export function showPage({ lang, title, page }) {
  document.documentElement.lang = lang;
  document.title = title;
  createRoot(document.getElementById("root")).render(page);
}
