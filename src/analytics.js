/** Tira da URL o que vem depois de "?" e "#": um link poderia trazer um e-mail ali. */
function removeQuery(event) {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: origin + pathname };
}

/** Vercel Web Analytics: só conta visitas. O filtro entra na fila antes de o script da Vercel existir na página. */
export function startAnalytics() {
  window.va = function queueCommand(...command) {
    window.vaq = window.vaq || [];
    window.vaq.push(command);
  };
  window.va("beforeSend", removeQuery);

  const script = document.createElement("script");
  script.src = "/_vercel/insights/script.js";
  script.defer = true;
  document.head.append(script);
}
