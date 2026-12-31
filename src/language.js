/** Idioma sem tradução fica todo em inglês, inclusive o lang da página e o do e-mail. */
export function pickLanguage(translations) {
  const lang = (navigator.language || "en").split("-")[0].toLowerCase();
  return Object.hasOwn(translations, lang) ? lang : "en";
}
