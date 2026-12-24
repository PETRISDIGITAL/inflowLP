const MAX_BODY = 1000;
const MAX_EMAIL = 254;
const LANGUAGES = ['en', 'pt', 'es'];
// A mesma regra da tabela. Barra espaços, aspas duplas, parênteses e ponto e vírgula.
// Começa com letra ou número: "=1+1@x.co" viraria fórmula ao abrir a lista no Excel.
const EMAIL = /^[a-z0-9][a-z0-9.!#$%&'*+/=?^_`{|}~-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

const HTTP_STATUS = {
  joined: 201,
  joined_without_email: 201,
  already_joined: 200,
  invalid_email: 400,
  limited: 429,
  unavailable: 503,
};

const reply = (status) =>
  Response.json({ status }, { status: HTTP_STATUS[status], headers: { 'Cache-Control': 'no-store' } });

/** Devolve o e-mail em minúsculas e sem espaços nas pontas, ou null se não for válido. */
export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= MAX_EMAIL && EMAIL.test(email) ? email : null;
}

/** Só idiomas com tradução. O resto vira inglês, sem recusar a inscrição. */
const normalizeLang = (value) => (LANGUAGES.includes(value) ? value : 'en');

/** Devolve { email, lang }. O e-mail vem null se não for válido. */
async function readSignup(request) {
  const body = await request.text();
  if (body.length > MAX_BODY) return { email: null };
  try {
    const signup = JSON.parse(body);
    return { email: normalizeEmail(signup?.email), lang: normalizeLang(signup?.lang) };
  } catch {
    return { email: null };
  }
}

/**
 * join(email, ip): grava e devolve 'joined', 'joined_without_email', 'already_joined' ou 'limited'.
 * sendConfirmation(email, lang): só em 'joined'. O banco decide, para ninguém encher a caixa de outra pessoa.
 */
export function createJoinHandler({ join, sendConfirmation }) {
  /** A inscrição já está gravada: uma falha no envio não pode virar "tente de novo". */
  const confirm = async (email, lang) => {
    try {
      await sendConfirmation(email, lang);
      return 'joined';
    } catch (failure) {
      console.error('Confirmação não enviada:', failure.message);
      return 'joined_without_email';
    }
  };

  return async function handleJoin(request) {
    // Exigir JSON impede que um formulário em outro site envie para cá.
    if (!request.headers.get('content-type')?.startsWith('application/json')) {
      return new Response(null, { status: 415 });
    }
    const { email, lang } = await readSignup(request);
    if (!email) return reply('invalid_email');
    try {
      const result = await join(email, request.headers.get('x-real-ip') ?? 'unknown');
      return reply(result === 'joined' ? await confirm(email, lang) : result);
    } catch (failure) {
      // Só o motivo: o e-mail nunca vai para o log.
      console.error('Lista de espera indisponível:', failure.message);
      return reply('unavailable');
    }
  };
}
