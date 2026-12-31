// Barra a publicação se o dist/ vazar algo ou se a página quebrar as regras de privacidade. Roda depois do vite build.
// --draft: aceita os marcadores, para conferir o rascunho.
// --root=<pasta>: confere outra pasta, usado nos testes.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const isDraft = args.includes('--draft');
const root = resolve(args.find((arg) => arg.startsWith('--root='))?.slice('--root='.length) ?? '.');

const PUBLISHED = ['.html', '.css', '.js', '.svg', '.png', '.jpg', '.webp', '.woff2', '.txt'];
const BINARY = ['.png', '.jpg', '.webp', '.woff2'];
const PRIVATE_VARIABLES = ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'EMAIL_APP_PASSWORD', 'CRON_SECRET'];
// Os únicos e-mails que podem ir ao ar: o contato público e os exemplos do campo.
const PUBLIC_EMAILS = ['helloinflowsupport@gmail.com', 'name@example.com', 'nome@exemplo.com', 'nombre@ejemplo.com'];
// O começo evita repetir a busca a cada letra: sem ele, um texto longo sem "@" prende o build por minutos.
const EMAIL = /(?<![\w.%+-])[\w.%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/gi;

const PLACEHOLDER = [/\[[A-Z][A-Z -]+\]/, 'falta preencher um marcador'];
const EXTERNAL_CSS = [/url\(["']?(https?:)?\/\/|@import/i, 'arquivo carregado de outro site'];
const SECRETS = [
  [/sb_secret_|service_role|SUPABASE_|EMAIL_(USER|APP)|CRON_SECRET|smtp\./i, 'chave do banco ou dados do envio de e-mail'],
  [/api[_-]?key|authorization|bearer|token/i, 'possível chave de API'],
  [/nodemailer|waitlist_(signups|attempts|confirmations)|(join|clean|reserve)_waitlist|signup_(email|mailbox|client_key)/i, 'código do servidor'],
  [/\b(VITE|VERCEL)_[A-Z]/, 'variável de ambiente'],
];
const LEAKS = [
  [/sourceMappingURL/, 'source map'],
  [/[a-z]:[\\/]+users[\\/]|\/(home|Users)\/\w|\/vercel\/path/i, 'caminho da máquina que fez o build'],
];
/** O HTML que vai ao ar. */
const MARKUP = [
  [/<script(?![^>]*\ssrc=)|\son\w+=|javascript:/i, 'JavaScript dentro do HTML, que os cabeçalhos bloqueiam'],
  [/<style|\sstyle=/i, 'estilo dentro do HTML, que os cabeçalhos bloqueiam'],
  [/<(iframe|embed|object)/i, 'conteúdo de outro site'],
  [/(\bsrc=|<link[^>]*href=)["'](https?:)?\/\//i, 'arquivo carregado de outro site'],
  [/<!--/, 'comentário interno'],
  [/%STATIC_PAGE%|<noscript>\s*<\/noscript>/, 'falta a página para quem está sem JavaScript'],
];
/** O nosso código. O do React, no dist/, tem alguns destes textos e daria alarme falso. */
const CODE = [
  [/document\.cookie|localStorage|sessionStorage|indexedDB/, 'dado guardado no navegador'],
  [/\bva\(\s*['"]event|\btrack\(/, 'evento de estatística: só visitas são contadas'],
  [/<(iframe|embed|object|style|script)\b|\sstyle=|javascript:/i, 'marcação que os cabeçalhos bloqueiam'],
  [/\bsrc\s*=\s*\{?["'`](https?:)?\/\//i, 'arquivo carregado de outro site'],
  [/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/i, 'HTML ou código montado a partir de texto'],
  [/\bconsole\./, 'console'],
  [/process\.env|import\.meta/, 'variável de ambiente no navegador'],
  [/(from|import)\s*\(?\s*["'][^"']*\/(api|lib|supabase)\//, 'código do servidor'],
];

const listFiles = (folder) =>
  readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll('\\', '/'));
const read = (name) => readFileSync(join(root, name), 'utf8');
const findBroken = (name, rules) => {
  const text = read(name);
  return rules.filter(([pattern]) => pattern.test(text)).map(([, reason]) => `${name}: ${reason}`);
};

/** Diz só o nome da variável, nunca o valor. Procura também em base64 e sem os espaços da senha de app. */
function findPrivateValues(name) {
  const text = read(name);
  return PRIVATE_VARIABLES.filter((variable) => {
    const value = process.env[variable]?.trim();
    if (!value) return false;
    const forms = [value, value.replaceAll(' ', ''), Buffer.from(value).toString('base64').replace(/=+$/, '')];
    return forms.some((form) => text.includes(form));
  }).map((variable) => `${name}: contém o valor de ${variable}`);
}

/** Não repete o endereço: o registro do build pode ser visto por outras pessoas. */
function findOtherEmails(name) {
  const emails = read(name).match(EMAIL) ?? [];
  return emails.every((email) => PUBLIC_EMAILS.includes(email.toLowerCase())) ? [] : [`${name}: e-mail que não é o contato público`];
}

function checkPublished(name) {
  const type = extname(name);
  const problems = findPrivateValues(name);
  if (!PUBLISHED.includes(type)) problems.push(`${name}: tipo de arquivo que não deveria ir ao ar`);
  if (BINARY.includes(type)) return problems;
  const rules = [...SECRETS, ...LEAKS];
  if (type === '.html') rules.push(...MARKUP);
  if (type === '.css') rules.push(EXTERNAL_CSS);
  if (type === '.html' && !isDraft) rules.push(PLACEHOLDER);
  return [...problems, ...findOtherEmails(name), ...findBroken(name, rules)];
}

const checkSource = (name) =>
  findBroken(name, [...SECRETS, ...LEAKS, ...CODE, EXTERNAL_CSS, ...(isDraft ? [] : [PLACEHOLDER])]);

/** O HTML publicado traz o formulário em inglês, para quem está sem JavaScript. */
function checkFields() {
  const fields = read('dist/index.html').match(/<input[^>]*>/g) ?? [];
  const visible = fields.filter((field) => !field.includes('type="hidden"'));
  const isEmailOnly = visible.length === 1 && visible[0].includes('type="email"');
  const sources = listFiles('src').filter((name) => /<(input|select|textarea)\b/.test(read(name)));
  const isOnlySignup = sources.length === 1 && read(sources[0]).match(/<(input|select|textarea)\b/g).length === 1;
  return isEmailOnly && isOnlySignup ? [] : ['index.html: o formulário deve pedir só o e-mail'];
}

if (!existsSync(join(root, 'dist/index.html'))) {
  console.error('Falta o dist/. Rode npm run build.');
  process.exit(1);
}
const problems = [
  ...listFiles('dist').flatMap(checkPublished),
  ...listFiles('src').flatMap(checkSource),
  ...checkFields(),
];

problems.forEach((problem) => console.error(problem));
if (problems.length) process.exit(1);
console.log(isDraft ? 'Rascunho dentro das regras.' : 'Pronto para publicar.');
