// Abre as páginas de src/ em um navegador simulado (jsdom), com o mesmo HTML e código que vão para o build.
import { readFileSync } from 'node:fs';

import react from '@vitejs/plugin-react';
import { JSDOM } from 'jsdom';
import { runnerImport } from 'vite';

const OPTIONS = { configFile: false, envDir: false, plugins: [react()], logLevel: 'error' };
export const importSource = async (path) => (await runnerImport(path, OPTIONS)).module;

export const readRoot = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

const setGlobal = (name, value) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

/** Espera a tela chegar ao estado pedido, em vez de esperar um tempo fixo. */
export async function until(isReady) {
  const limit = Date.now() + 2000;
  while (!isReady()) {
    if (Date.now() > limit) throw new Error(`não aconteceu a tempo: ${isReady}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/** reply(corpo): o que o servidor responde. Só existe uma página aberta por vez. */
export async function openPage(name, { language, onLine = true, reply, url = 'https://site.test/' }) {
  const { window } = new JSDOM(readRoot(`${name}.html`), { url, pretendToBeVisual: true });
  const page = { window, document: window.document, sent: [], navigator: { language, onLine, userAgent: window.navigator.userAgent, platform: '' } };
  setGlobal('window', window);
  setGlobal('document', window.document);
  setGlobal('navigator', page.navigator);
  setGlobal('fetch', async (address, options) => {
    page.sent.push({ address, ...options, body: JSON.parse(options.body) });
    return { json: async () => ({ status: await reply() }) };
  });
  await importSource(`./src/pages/${name === 'index' ? 'home' : name}.jsx`);
  page.find = (selector) => page.document.querySelector(`#root ${selector}`);
  await until(() => page.find('main'));

  page.type = (value) => {
    page.find('input').value = value;
    page.find('input').dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  page.submit = () =>
    page.find('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  return page;
}
