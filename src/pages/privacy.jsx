import { pickLanguage } from "../language.js";
import { Policy, policies } from "../Policy.jsx";
import { showPage } from "../showPage.jsx";

const lang = pickLanguage(policies);
showPage({ lang, title: policies[lang].title, page: <Policy lang={lang} /> });
