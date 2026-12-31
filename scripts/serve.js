// Servidor local do dist/, com os cabeçalhos do vercel.json. A lista fica só em memória e some ao fechar.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

import { createJoinHandler } from '../lib/waitlist.js';

const PORT = process.env.PORT ?? 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
// E-mails que forçam um resultado, para ver cada aviso da página.
const FORCED = { 'limit@example.com': 'limited', 'error@example.com': 'unavailable' };
const WITHOUT_EMAIL = 'noemail@example.com';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));

const list = new Set();
async function join(email) {
  if (FORCED[email]) return FORCED[email];
  if (list.has(email)) return 'already_joined';
  list.add(email);
  return 'joined';
}

/** Aqui nenhum e-mail sai de verdade. */
async function sendConfirmation(email) {
  if (email === WITHOUT_EMAIL) throw new Error('falha simulada');
}

const joinWaitlist = createJoinHandler({ join, sendConfirmation });

async function sendApi(request, response) {
  const chunks = await request.toArray();
  const result = await joinWaitlist(
    new Request('http://localhost/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': request.headers['content-type'] ?? '' },
      body: Buffer.concat(chunks),
    }),
  );
  response.writeHead(result.status, { ...headers, 'Content-Type': 'application/json' });
  response.end(await result.text());
}

async function sendFile(pathname, response) {
  const path = pathname === '/' ? '/index.html' : pathname;
  const file = extname(path) ? path : `${path}.html`;
  try {
    const body = await readFile(new URL(`../dist${file}`, import.meta.url));
    response.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file)] ?? 'text/plain' });
    response.end(body);
  } catch {
    response.writeHead(404, headers).end('Not found');
  }
}

createServer((request, response) => {
  // new URL já resolve "..": o caminho nunca sai de dist/.
  const { pathname } = new URL(request.url, 'http://localhost');
  if (request.method === 'POST' && pathname === '/api/waitlist') sendApi(request, response);
  else sendFile(pathname, response);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT} (lista só em memória)`));
