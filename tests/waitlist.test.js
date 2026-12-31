import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { createCleanupHandler } from '../lib/cleanup.js';
import { createGmailMailer } from '../lib/gmailMailer.js';
import { toMailbox } from '../lib/mailbox.js';
import { toNetwork } from '../lib/network.js';
import { createSupabaseStore } from '../lib/supabaseStore.js';
import { createJoinHandler, normalizeEmail } from '../lib/waitlist.js';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const send = (join, body, { type = 'application/json', sendConfirmation = async () => {} } = {}) =>
  createJoinHandler({ join, sendConfirmation })(
    new Request('http://localhost/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': type, 'x-real-ip': '203.0.113.7' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
const MAIL_SETTINGS = {
  user: 'lista@example.com',
  appPassword: 'senha-de-teste',
  siteUrl: 'https://site.test',
};
const neverCalled = () => assert.fail('não deveria chegar ao banco');

test('normaliza o e-mail antes de gravar', async () => {
  const saved = [];
  const response = await send(async (email) => (saved.push(email), 'joined'), {
    email: '  Ana@Example.COM ',
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { status: 'joined' });
  assert.deepEqual(saved, ['ana@example.com']);
});

test('avisa quando o e-mail já está na lista', async () => {
  const response = await send(async () => 'already_joined', { email: 'ana@example.com' });
  assert.deepEqual(await response.json(), { status: 'already_joined' });
});

test('textos de SQL injection e valores estranhos não chegam ao banco', async () => {
  const attacks = [
    "' OR 1=1 --",
    "a'); DROP TABLE waitlist_signups; --@example.com",
    'ana@example.com; DELETE FROM waitlist_signups',
    'ana@example.com\u0000',
    'ana@example.com\nBcc: x@example.com',
    'ana@example.com\r\nRCPT TO:<x@example.com>',
    'ana@example.com,x@example.com',
    'Ana <ana@example.com>',
    '"ana"@example.com',
    '<script>@example.com',
    '=1+1@example.com',
    '+1@example.com',
    `${'a'.repeat(250)}@example.com`,
    '',
    null,
    42,
    { $ne: null },
    ['ana@example.com'],
  ];
  for (const email of attacks) {
    assert.equal((await send(neverCalled, { email })).status, 400, String(email));
  }
  assert.equal((await send(neverCalled, 'não é json')).status, 400);
  assert.equal((await send(neverCalled, 'null')).status, 400);
  assert.equal((await send(neverCalled, { email: 'ana@example.com', x: 'a'.repeat(1000) })).status, 400);
});

test('apóstrofo é válido em e-mail e continua aceito', () => {
  assert.equal(normalizeEmail("o'brien@example.com"), "o'brien@example.com");
});

test('recusa formulário enviado de outro site', async () => {
  const response = await send(neverCalled, 'email=ana@example.com', { type: 'text/plain' });
  assert.equal(response.status, 415);
});

test('falha do banco vira aviso, sem expor o motivo nem registrar o e-mail', async (context) => {
  const log = context.mock.method(console, 'error', () => {});
  const response = await send(
    async () => {
      throw new Error('banco respondeu 500');
    },
    { email: 'ana@example.com' },
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'unavailable' });
  assert.ok(!JSON.stringify(log.mock.calls[0].arguments).includes('ana@'));
});

test('o e-mail vai ao banco como parâmetro e o IP vai codificado', async () => {
  let call;
  globalThis.fetch = async (url, options) => {
    call = { url, ...options };
    return Response.json('joined');
  };
  const { join } = createSupabaseStore({ url: 'https://db.test', secretKey: 'sb_secret_teste' });
  assert.equal(await join("o'brien@example.com", '203.0.113.7'), 'joined');
  assert.equal(call.url, 'https://db.test/rest/v1/rpc/join_waitlist');
  const { signup_email: email, signup_client_key: clientKey } = JSON.parse(call.body);
  assert.equal(email, "o'brien@example.com");
  assert.match(clientKey, /^[0-9a-f]{64}$/);
});

test('apelidos da mesma caixa de entrada contam como uma pessoa', () => {
  ['ana.b@gmail.com', 'anab+1@gmail.com', 'a.n.a.b+x+y@googlemail.com'].forEach((email) =>
    assert.equal(toMailbox(email), 'anab@gmail.com'),
  );
  assert.equal(toMailbox('ana.b+1@example.com'), 'ana.b@example.com');
});

test('só envia a confirmação quando o banco libera', async () => {
  const sent = [];
  const sendConfirmation = async (email) => sent.push(email);
  for (const result of ['joined', 'joined_without_email', 'already_joined', 'limited']) {
    await send(async () => result, { email: 'Ana@example.com' }, { sendConfirmation });
  }
  assert.deepEqual(sent, ['ana@example.com']);
});

test('o idioma chega ao envio; ausente ou desconhecido vira inglês, sem recusar', async () => {
  const sent = [];
  const sendConfirmation = async (email, lang) => sent.push(lang);
  const langs = ['en', 'pt', 'es', undefined, 'fr', 'PT', '', null, 42, ['pt'], '__proto__', '<b>pt</b>'];
  for (const lang of langs) {
    const response = await send(async () => 'joined', { email: 'ana@example.com', lang }, { sendConfirmation });
    assert.equal(response.status, 201, String(lang));
  }
  assert.deepEqual(sent, ['en', 'pt', 'es', ...Array(langs.length - 3).fill('en')]);
});

test('inscrição em português gera o e-mail em português', async () => {
  let message;
  const sendConfirmation = createGmailMailer(MAIL_SETTINGS, () => ({
    sendMail: async (mail) => (message = mail),
    close() {},
  }));
  await send(async () => 'joined', { email: 'ana@example.com', lang: 'pt' }, { sendConfirmation });
  assert.equal(message.subject, 'Seu lugar na lista do InFlow está guardado');
  assert.ok(message.html.includes('<html lang="pt">'));
  assert.ok(message.attachments[0].path.endsWith('email-pt.jpg'));
});

/** Roda page.js com uma página mínima e devolve os elementos e o que foi enviado. */
async function openPage(language, status) {
  const elements = {};
  const createElement = () => ({
    textContent: '',
    classList: { add() {}, remove() {} },
    listeners: {},
    setAttribute() {},
    removeAttribute() {},
    focus() {},
    addEventListener(type, listener) {
      this.listeners[type] = listener;
    },
    querySelector: (selector) => find(`done ${selector}`),
  });
  const find = (selector) => (elements[selector] ??= createElement());
  const input = Object.assign(createElement(), { value: 'ana@example.com', validity: { valid: true } });
  const form = Object.assign(find('form'), {
    action: '/api/waitlist',
    elements: { email: input },
    querySelector: () => find('button.btn'),
  });
  const document = { documentElement: {}, body: createElement(), querySelector: find, getElementById: find };
  const page = { document, find, input, sent: [] };
  runInNewContext(readFileSync(new URL('../public/page.js', import.meta.url), 'utf8'), {
    document,
    navigator: { language, onLine: true },
    AbortSignal,
    fetch: async (url, { body }) => {
      page.sent.push(JSON.parse(body));
      page.labelWhileSending = find('button.btn').textContent;
      return { json: async () => ({ status }) };
    },
  });
  page.submit = () => form.listeners.submit({ preventDefault() {} });
  return page;
}

test('a página mostra resultado, erro e botão no idioma da pessoa', async () => {
  const expected = {
    'en-US': ['en', 'Join the waitlist', 'Joining…', 'You’re already on the list.', /^Too many tries/, / on Instagram$/],
    'pt-BR': ['pt', 'Entrar na lista de espera', 'Entrando…', 'Este e-\u2060mail já está cadastrado.', /^Foram muitas tentativas/, / no Instagram$/],
    'es-MX': ['es', 'Unirme a la lista de espera', 'Enviando…', 'Ya estás en la lista.', /^Fueron demasiados intentos/, / en Instagram$/],
  };
  expected['fr-FR'] = expected['en-US'];
  for (const [language, [lang, label, sending, title, limited, social]] of Object.entries(expected)) {
    const refused = await openPage(language, 'limited');
    assert.equal(refused.document.documentElement.lang, lang);
    assert.match(refused.find('.social a').textContent, social);
    await refused.submit();
    assert.deepEqual(refused.sent, [{ email: 'ana@example.com', lang }]);
    assert.equal(refused.labelWhileSending, sending);
    assert.equal(refused.find('button.btn').textContent, label, 'o botão volta no mesmo idioma');
    assert.match(refused.find('error').textContent, limited);

    const known = await openPage(language, 'already_joined');
    await known.submit();
    assert.equal(known.find('done h2').textContent, title);
  }
});

test('se a confirmação falhar, a inscrição vale e a página fica sabendo', async (context) => {
  const log = context.mock.method(console, 'error', () => {});
  const refused = Object.assign(new Error('550 <ana@example.com> recusado'), { code: 'EENVELOPE', responseCode: 550 });
  const sendConfirmation = createGmailMailer(MAIL_SETTINGS, () => ({
    sendMail: async () => Promise.reject(refused),
    close() {},
  }));
  const response = await send(async () => 'joined', { email: 'ana@example.com' }, { sendConfirmation });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { status: 'joined_without_email' });
  assert.deepEqual(log.mock.calls[0].arguments, ['Confirmação não enviada:', 'Gmail não enviou: EENVELOPE 550']);
});

test('a confirmação vai só para quem se inscreveu, com texto fixo e conexão cifrada', async () => {
  let settings;
  let message;
  let isClosed = false;
  await createGmailMailer(MAIL_SETTINGS, (options) => {
    settings = options;
    return { sendMail: async (mail) => (message = mail), close: () => (isClosed = true) };
  })('ana@example.com');
  const { to, from, cc, bcc, html, text } = message;
  assert.deepEqual([settings.host, settings.port, settings.secure], ['smtp.gmail.com', 465, true]);
  assert.deepEqual([to.address, from.address, cc, bcc], ['ana@example.com', 'lista@example.com', undefined, undefined]);
  assert.ok(!`${html}${text}`.includes('ana@'));
  [html, text].forEach((body) => assert.ok(body.includes('https://site.test/privacy')));
  assert.ok(isClosed);
});

test('se o Gmail não responder, desiste a tempo de avisar a página', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const send = createGmailMailer(MAIL_SETTINGS, () => ({ sendMail: () => new Promise(() => {}), close() {} }));
  const result = assert.rejects(send('ana@example.com'), /TEMPO_ESGOTADO/);
  context.mock.timers.tick(8000);
  await result;
});

test('sem a conta de e-mail configurada, não tenta enviar', async () => {
  await assert.rejects(createGmailMailer({}, neverCalled)('ana@example.com'), /faltam/);
});

test('sem as chaves configuradas, não tenta gravar', async () => {
  globalThis.fetch = neverCalled;
  await assert.rejects(createSupabaseStore({}).join('ana@example.com', '203.0.113.7'), /faltam/);
});

test('chave colada com erro é recusada sem aparecer na mensagem', async () => {
  globalThis.fetch = neverCalled;
  for (const secretKey of ['sb_secret_abc\ndef', 'sb_secret_abc\n', ' sb_secret_abc', 'outra-chave']) {
    const store = createSupabaseStore({ url: 'https://db.test', secretKey });
    for (const run of [() => store.join('ana@example.com', '203.0.113.7'), () => store.clean()]) {
      await assert.rejects(run, { message: 'SUPABASE_SECRET_KEY com formato inválido' });
    }
  }
});

test('endereços IPv6 da mesma rede contam juntos, mesmo abreviados', () => {
  const network = toNetwork('2a01:4f8::1');
  ['2a01:4f8::2', '2A01:04F8:0:0::3', '2a01:4f8:0:0:9:8:7:6'].forEach((ip) =>
    assert.equal(toNetwork(ip), network),
  );
  assert.notEqual(toNetwork('2a01:4f8:0:1::1'), network);
  assert.equal(toNetwork('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(toNetwork('203.0.113.7'), '203.0.113.7');
});

test('as estatísticas não recebem o que vem depois de "?" ou "#" na URL', () => {
  const window = {};
  runInNewContext(readFileSync(new URL('../public/analytics.js', import.meta.url), 'utf8'), { window, URL });
  const [[name, beforeSend]] = window.vaq;
  assert.equal(name, 'beforeSend');
  const { type, url } = beforeSend({ type: 'pageview', url: 'https://site.test/?email=ana@example.com#ana' });
  assert.deepEqual([type, url], ['pageview', 'https://site.test/']);
});

test('a prévia do link repete o título e a descrição, e a imagem existe', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const meta = (name) => html.match(new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`))?.[1];
  assert.ok(meta('description'));
  assert.equal(meta('og:title'), html.match(/<title>(.*)<\/title>/)[1]);
  assert.equal(meta('og:description'), meta('description'));
  const { pathname } = new URL(meta('og:image'));
  assert.ok(existsSync(new URL(`../public${pathname}`, import.meta.url)), `falta public${pathname}`);
});

test('a limpeza só roda com o segredo da tarefa agendada', async () => {
  let runs = 0;
  const run = (secret, authorization) =>
    createCleanupHandler({ clean: async () => (runs += 1), secret })(
      new Request('http://localhost/api/cleanup', { headers: authorization ? { authorization } : {} }),
    );
  assert.equal((await run('segredo')).status, 401);
  assert.equal((await run('segredo', 'Bearer outro')).status, 401);
  assert.equal((await run(undefined, 'Bearer undefined')).status, 401);
  assert.equal(runs, 0);
  assert.equal((await run('segredo', 'Bearer segredo')).status, 204);
  assert.equal(runs, 1);
});
