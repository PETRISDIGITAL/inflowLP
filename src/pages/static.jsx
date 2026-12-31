// Só roda no build: gera o HTML em inglês para quem está sem JavaScript.
import { renderToStaticMarkup } from "react-dom/server";

import { Home } from "../Home.jsx";
import { Policy } from "../Policy.jsx";

export const staticPages = {
  "index.html": renderToStaticMarkup(<Home lang="en" isStatic />),
  "privacy.html": renderToStaticMarkup(<Policy lang="en" />),
};
