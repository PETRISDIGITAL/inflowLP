// Vercel Web Analytics: só conta visitas. Precisa vir antes do script da Vercel.
window.va = function queueCommand(...command) {
  window.vaq = window.vaq || [];
  window.vaq.push(command);
};

/** Tira da URL o que vem depois de "?" e "#": um link poderia trazer um e-mail ali. */
window.va('beforeSend', (event) => {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: origin + pathname };
});
