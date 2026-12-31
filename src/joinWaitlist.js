// Maior que a soma das esperas do servidor: 8 s do banco e 8 s do e-mail.
const TIMEOUT = 20000;
const HAS_DOMAIN = /@[^@]+\.[^@.]+$/;

/** Devolve o código do problema, ou null se o e-mail pode ser enviado. */
export function findProblem(input) {
  const email = input.value.trim();
  if (!email) return "empty";
  if (!input.validity.valid || !HAS_DOMAIN.test(email)) return "invalid_email";
  return navigator.onLine ? null : "offline";
}

/** O servidor confere tudo de novo: esta página pode ser contornada. */
export async function joinWaitlist(email, lang) {
  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, lang }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    return (await response.json()).status;
  } catch {
    return navigator.onLine ? "unavailable" : "offline";
  }
}
