import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { importSource, openPage, readRoot, until } from './browser.js';

const EMAIL = 'ana@example.com';
const isHidden = (page, selector) => page.find(selector).hidden;

test('a página mostra resultado, erro e botão no idioma da pessoa', async () => {
  const expected = {
    'en-US': ['en', 'Join the waitlist', 'Joining…', 'You’re already on the list.', /^Too many tries/, / on Instagram$/],
    'pt-BR': ['pt', 'Entrar na lista de espera', 'Entrando…', 'Este e-\u2060mail já está cadastrado.', /^Foram muitas tentativas/, / no Instagram$/],
    'es-MX': ['es', 'Unirme a la lista de espera', 'Enviando…', 'Ya estás en la lista.', /^Fueron demasiados intentos/, / en Instagram$/],
  };
  expected['fr-FR'] = expected['en-US'];
  const { texts } = await importSource('./src/texts.js');
  for (const [language, [lang, label, sending, title, limited, social]] of Object.entries(expected)) {
    let status = 'limited';
    let answer;
    const page = await openPage('index', { language, reply: () => new Promise((resolve) => (answer = () => resolve(status))) });
    const button = page.find('button.btn');
    assert.equal(page.document.documentElement.lang, lang);
    assert.equal(page.document.title, texts[lang].title);
    assert.match(page.find('.social a').textContent, social);
    assert.equal(button.textContent, label);

    page.type(EMAIL);
    page.submit();
    await until(() => button.textContent === sending);
    assert.equal(button.getAttribute('aria-disabled'), 'true');
    assert.equal(page.find('input').readOnly, true);
    assert.deepEqual(page.sent.map(({ address, body }) => [address, body]), [['/api/waitlist', { email: EMAIL, lang }]]);
    answer();
    await until(() => button.textContent === label);
    assert.equal(page.find('input').readOnly, false);
    assert.match(page.find('#error').textContent, limited);
    assert.equal(page.find('input').value, EMAIL, 'o e-mail digitado continua no campo');

    status = 'already_joined';
    page.submit();
    await until(() => button.textContent === sending);
    answer();
    await until(() => isHidden(page, 'form'));
    assert.equal(page.find('.done h2').textContent, title);
  }
});

test('cada resposta do servidor mostra o seu texto, e só inscrição concluída faz o personagem sorrir', async () => {
  const { texts } = await importSource('./src/texts.js');
  for (const lang of ['en', 'pt', 'es']) {
    for (const status of ['joined', 'joined_without_email', 'already_joined']) {
      const page = await openPage('index', { language: lang, reply: () => status });
      assert.ok(isHidden(page, '.done'));
      page.type(` ${EMAIL} `);
      page.submit();
      await until(() => !isHidden(page, '.done'));
      const { title, text } = texts[lang].feedback[status];
      assert.equal(page.find('.done h2').textContent, title);
      assert.equal(page.find('.done p').textContent, text(EMAIL));
      assert.equal(page.document.activeElement, page.find('.done'), 'o foco vai para o resultado');
      assert.ok(page.document.body.classList.contains('joined'));
    }
    for (const [status, code] of [['limited', 'limited'], ['unavailable', 'unavailable'], ['invalid_email', 'invalid_email'], ['toString', 'unavailable'], [undefined, 'unavailable']]) {
      const page = await openPage('index', { language: lang, reply: () => status });
      page.type(EMAIL);
      page.submit();
      await until(() => page.find('#error').textContent);
      assert.equal(page.find('#error').textContent, texts[lang].errors[code]);
      assert.ok(!page.document.body.classList.contains('joined'));
    }
  }
});

test('problemas no campo aparecem sem enviar nada, com foco, e somem ao digitar', async () => {
  const { texts } = await importSource('./src/texts.js');
  const page = await openPage('index', { language: 'pt-BR', reply: assert.fail });
  const { errors } = texts.pt;
  const input = page.find('input');
  for (const [value, code] of [['', 'empty'], ['   ', 'empty'], ['ana', 'invalid_email'], ['ana@example', 'invalid_email'], ['ana@example.', 'invalid_email']]) {
    page.type(value);
    await until(() => !page.find('#error').textContent);
    assert.equal(input.hasAttribute('aria-invalid'), false);
    input.blur();
    page.submit();
    await until(() => page.find('#error').textContent);
    assert.equal(page.find('#error').textContent, errors[code], value);
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.equal(page.document.activeElement, input);
  }
  page.type(EMAIL);
  page.navigator.onLine = false;
  page.submit();
  await until(() => page.find('#error').textContent === errors.offline);
  assert.equal(input.hasAttribute('aria-invalid'), false);
  assert.deepEqual(page.sent, []);
});

test('queda na rede vira aviso, e dois envios seguidos mandam um só', async () => {
  const { texts } = await importSource('./src/texts.js');
  const reply = async () => {
    throw new Error('sem resposta');
  };
  const page = await openPage('index', { language: 'en', reply });
  page.type(EMAIL);
  page.submit();
  page.submit();
  await until(() => page.find('#error').textContent === texts.en.errors.unavailable);
  assert.equal(page.sent.length, 1);
  assert.ok(page.sent[0].signal instanceof AbortSignal);
});

test('os olhos descem ao digitar, e o botão pausa e retoma a animação', async () => {
  const page = await openPage('index', { language: 'pt-BR' });
  const { classList } = page.document.body;
  page.find('input').focus();
  await until(() => classList.contains('typing'));
  page.find('input').blur();
  await until(() => !classList.contains('typing'));

  const motion = page.find('.motion');
  assert.equal(motion.getAttribute('aria-label'), 'Pausar animação');
  motion.click();
  await until(() => classList.contains('paused'));
  assert.equal(motion.getAttribute('aria-label'), 'Retomar animação');
  motion.click();
  await until(() => !classList.contains('paused'));
});

test('as estatísticas não recebem o que vem depois de "?" ou "#" na URL', async () => {
  const page = await openPage('index', { language: 'en' });
  const { window } = page;
  const [[name, beforeSend]] = window.vaq;
  assert.equal(name, 'beforeSend');
  const { type, url } = beforeSend({ type: 'pageview', url: 'https://site.test/?email=ana@example.com#ana' });
  assert.deepEqual([type, url], ['pageview', 'https://site.test/']);
});

test('o script de estatísticas só entra na página depois do filtro, e só na inicial', async () => {
  const page = await openPage('index', { language: 'en' });
  const scripts = [...page.document.querySelectorAll('script[src*="insights"]')];
  assert.deepEqual(scripts.map((script) => script.getAttribute('src')), ['/_vercel/insights/script.js']);
  assert.ok(!readRoot('index.html').includes('insights'), 'no HTML, ele poderia rodar antes do filtro');
  const source = readRoot('src/analytics.js');
  assert.ok(source.indexOf('"beforeSend"') < source.indexOf('createElement'));

  const policy = await openPage('privacy', { language: 'en' });
  assert.equal(policy.document.querySelector('script[src*="insights"]'), null);
  assert.equal(policy.window.va, undefined);
});

test('a prévia do link repete o título e a descrição, e a imagem existe', () => {
  const html = readRoot('index.html');
  const meta = (name) => html.match(new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`))?.[1];
  assert.ok(meta('description'));
  assert.equal(meta('og:title'), html.match(/<title>(.*)<\/title>/)[1]);
  assert.equal(meta('og:description'), meta('description'));
  const { pathname } = new URL(meta('og:image'));
  assert.ok(existsSync(new URL(`../public${pathname}`, import.meta.url)), `falta public${pathname}`);
});
