import { startAnalytics } from "../analytics.js";
import { Home } from "../Home.jsx";
import { pickLanguage } from "../language.js";
import { showPage } from "../showPage.jsx";
import { texts } from "../texts.js";

const lang = pickLanguage(texts);
startAnalytics();
showPage({ lang, title: texts[lang].title, page: <Home lang={lang} /> });
