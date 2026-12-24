// Barra a publicação se faltar preencher algo ou se a página quebrar as regras de privacidade.
// --draft: aceita os marcadores, para conferir o rascunho.
import { readdirSync, readFileSync } from 'node:fs';

const PUBLIC = new URL('../public/', import.meta.url);
const isDraft = process.argv.includes('--draft');

const PLACEHOLDERS = [/\[[A-Z][A-Z -]+\]/];
const FORBIDDEN = [
  [/<script(?![^>]*\ssrc=)|\son\w+=|javascript:/i, 'JavaScript dentro do HTML, que os cabeçalhos bloqueiam'],
  [/sb_secret_|service_role|EMAIL_(USER|APP)|smtp\./i, 'chave do banco ou dados do envio de e-mail'],
  [/document\.cookie|localStorage|sessionStorage|indexedDB/, 'dado guardado no navegador'],
  [/\bva\(\s*['"]event|\btrack\(/, 'evento de estatística: só visitas são contadas'],
  [/<style|\sstyle=/i, 'estilo dentro do HTML, que os cabeçalhos bloqueiam'],
  [/<(iframe|embed|object)/i, 'conteúdo de outro site'],
  [/(\bsrc=|<link[^>]*href=)["'](https?:)?\/\//i, 'arquivo carregado de outro site'],
  [/url\(["']?(https?:)?\/\/|@import/i, 'arquivo carregado de outro site'],
  [/api[_-]?key|authorization|bearer|token/i, 'possível chave de API'],
];

const files = readdirSync(PUBLIC).filter((name) => /\.(html|css|js)$/.test(name));
const problems = files.flatMap((name) => {
  const text = readFileSync(new URL(name, PUBLIC), 'utf8');
  const missing = PLACEHOLDERS.filter((pattern) => !isDraft && pattern.test(text));
  const broken = FORBIDDEN.filter(([pattern]) => pattern.test(text));
  return [
    ...missing.map((pattern) => `${name}: falta preencher ${pattern.source}`),
    ...broken.map(([, reason]) => `${name}: ${reason}`),
  ];
});

const fields = readFileSync(new URL('index.html', PUBLIC), 'utf8').match(/<input[^>]*>/g) ?? [];
const visible = fields.filter((field) => !field.includes('type="hidden"'));
if (visible.length !== 1 || !visible[0].includes('type="email"')) {
  problems.push('index.html: o formulário deve pedir só o e-mail');
}

problems.forEach((problem) => console.error(problem));
if (problems.length) process.exit(1);
console.log(isDraft ? 'Rascunho dentro das regras.' : 'Pronto para publicar.');
