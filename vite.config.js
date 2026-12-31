import { basename } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig, runnerImport } from 'vite';

// Nada do ambiente vai para o navegador: o build não lê .env, e nenhuma variável usa este prefixo.
const NO_ENV = { envDir: false, envPrefix: 'NEVER_EXPOSED_' };

/** Põe a página em inglês dentro do <noscript>. Com JavaScript, o navegador não a mostra. */
const staticPage = {
  name: 'static-page',
  transformIndexHtml: {
    order: 'post',
    async handler(html, { filename }) {
      const options = { ...NO_ENV, configFile: false, plugins: [react()] };
      const { module } = await runnerImport('./src/pages/static.jsx', options);
      return html.replace('%STATIC_PAGE%', () => module.staticPages[basename(filename)]);
    },
  },
};

export default defineConfig({
  ...NO_ENV,
  plugins: [react(), staticPage],
  build: {
    sourcemap: false,
    // Arquivo embutido como "data:" seria bloqueado pela CSP.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    // Mantém as alternativas do CSS para navegadores antigos, como 100vh antes de 100dvh.
    cssTarget: ['chrome87', 'safari14', 'ios14', 'firefox78'],
    rolldownOptions: { input: ['index.html', 'privacy.html'] },
  },
});
