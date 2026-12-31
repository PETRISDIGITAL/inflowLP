import assert from 'node:assert/strict';
import { test } from 'node:test';

import { importSource, openPage } from './browser.js';

const openPolicy = async (language) => {
  const { document, find } = await openPage('privacy', { language });
  return { lang: document.documentElement.lang, title: document.title, main: find('main').innerHTML };
};

test('a política aparece no idioma do navegador, e em inglês nos demais', async () => {
  const expected = {
    'en-US': ['en', /^Waitlist Privacy Policy/],
    'pt-BR': ['pt', /^Política de Privacidade/],
    'es-MX': ['es', /^Política de privacidad/],
  };
  for (const [language, [lang, title]] of Object.entries(expected)) {
    const page = await openPolicy(language);
    assert.equal(page.lang, lang);
    assert.match(page.title, title);
  }
  const english = await openPolicy('en-US');
  for (const language of ['fr-FR', undefined]) assert.deepEqual(await openPolicy(language), english);
});

test('as traduções têm as mesmas seções, links e números do inglês', async () => {
  const outline = ({ main }) => ({
    tags: main.match(/<(h1|h2|p|strong|a)\b/g),
    links: main.match(/href="[^"]+"/g),
    numbers: main.match(/\d+/g).sort(),
  });
  const english = outline(await openPolicy('en-US'));
  assert.equal(english.tags.filter((tag) => tag === '<h2').length, 10);
  for (const language of ['pt', 'es']) assert.deepEqual(outline(await openPolicy(language)), english);
});

test('sem JavaScript, a política e a página inicial aparecem em inglês, com o aviso no formulário', async () => {
  const { staticPages } = await importSource('./src/pages/static.jsx');
  assert.ok(staticPages['privacy.html'].includes((await openPolicy('en-US')).main));
  assert.ok(staticPages['index.html'].includes('Bad days count too.'));
  assert.ok(staticPages['index.html'].includes('Turn on JavaScript to join.'));
});
