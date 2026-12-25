import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createConfirmationEmail } from '../lib/confirmationEmail.js';

const SITE = 'https://site.test';
const LANGUAGES = ['en', 'pt', 'es'];

test('cada idioma tem o seu assunto, que a limpeza mensal do Gmail usa na busca', () => {
  assert.deepEqual(
    LANGUAGES.map((lang) => createConfirmationEmail(SITE, lang).subject),
    [
      'Your seat on the InFlow waitlist is saved',
      'Seu lugar na lista do InFlow está guardado',
      'Tu lugar en la lista de InFlow está guardado',
    ],
  );
});

test('idioma ausente ou desconhecido vira inglês e não entra no conteúdo', () => {
  const english = createConfirmationEmail(SITE, 'en');
  for (const lang of [undefined, null, '', 'fr', 'PT', '<b>x</b>', '__proto__', 'constructor', ['pt'], {}, 7]) {
    assert.deepEqual(createConfirmationEmail(SITE, lang), english, String(lang));
  }
});

test('o único link é o da política, no HTML e no texto puro', () => {
  for (const lang of LANGUAGES) {
    const { html, text } = createConfirmationEmail(SITE, lang);
    assert.ok(html.includes(`<html lang="${lang}">`));
    for (const body of [html, text]) assert.deepEqual(body.match(/https?:[^"\s]+/g), [`${SITE}/privacy`]);
  }
});

test('a imagem de cada idioma vai dentro da mensagem, e o título continua legível sem ela', () => {
  for (const lang of LANGUAGES) {
    const { html, text, attachments } = createConfirmationEmail(SITE, lang);
    assert.equal(attachments.length, 1);
    assert.ok(attachments[0].path.endsWith(`email-${lang}.jpg`));
    assert.ok(readFileSync(attachments[0].path).length < 100_000);
    assert.ok(html.includes(`src="cid:${attachments[0].cid}"`));
    assert.ok(html.includes(`alt="${text.split('\n')[0]}"`));
  }
});

test('o negrito aparece no HTML e não deixa marcas no texto puro', () => {
  for (const lang of LANGUAGES) {
    const { html, text } = createConfirmationEmail(SITE, lang);
    assert.ok(html.includes('<strong>'));
    assert.doesNotMatch(text, /[<>]/);
  }
});
