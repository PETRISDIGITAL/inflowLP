import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const CHECK = fileURLToPath(new URL('../scripts/check.js', import.meta.url));
const SITE = {
  'dist/index.html': '<html><noscript><input type="email"/></noscript></html>',
  'dist/assets/a.js': 'e.innerHTML="<script>";console.error(1);`javascript:`',
  'src/Signup.jsx': 'export const Signup = () => <input type="email" />;',
};

/** Roda o check em um site de mentira, com um arquivo trocado. */
function check(files = {}, env = {}) {
  const root = mkdtempSync(join(tmpdir(), 'inflow-check-'));
  try {
    for (const [name, text] of Object.entries({ ...SITE, ...files })) {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), text);
    }
    const { status, stdout, stderr } = spawnSync(process.execPath, [CHECK, `--root=${root}`], { env: { ...process.env, ...env }, encoding: 'utf8' });
    return { status, output: stdout + stderr };
  } finally {
    rmSync(root, { recursive: true });
  }
}

test('o check aceita um site limpo, inclusive o código do React', () => {
  assert.deepEqual(check(), { status: 0, output: 'Pronto para publicar.\n' });
});

test('o check barra cada tipo de vazamento', () => {
  const leaks = {
    'dist/assets/a.js.map': '{}',
    'dist/.env': 'A=1',
    'dist/assets/b.js': ['//# sourceMappingURL=b.js.map', 'x="nodemailer"', 'rpc("join_waitlist")', '"waitlist_signups"', '"sb_secret_x"', '"C:\\\\Users\\\\ana\\\\x.js"', '"/vercel/path0/src"', 'VITE_VERCEL_GIT_COMMIT_AUTHOR_NAME'],
    'dist/privacy.html': ['<noscript>x</noscript><!-- docs -->', '<noscript>x</noscript><script>1</script>', '<noscript>x</noscript><p style="a">', '<noscript></noscript>', '<link href="https://x.test/a.css">', '<p>[DATE]</p>'],
    'dist/assets/a.css': 'a{background:url(https://x.test/a.png)}',
    'src/a.js': ['console.log(1)', 'localStorage.a', 'import.meta.env.X', 'process.env.X', 'import "../lib/store.js"', 'await import("../api/waitlist.js")', 'a.innerHTML = b', 'window.va("event")'],
    'src/B.jsx': ['<p dangerouslySetInnerHTML={x} />', '<p style={x} />', '<img src="https://x.test/a.png" />', '<input name="phone" />'],
  };
  for (const [name, texts] of Object.entries(leaks)) {
    for (const text of [texts].flat()) assert.equal(check({ [name]: text }).status, 1, `${name}: ${text}`);
  }
});

test('o check só aceita o contato público e os e-mails de exemplo, e não repete o endereço barrado', () => {
  const page = (email) => ({ 'dist/assets/b.js': `x="${email}"` });
  for (const email of ['helloinflowsupport@gmail.com', 'name@example.com', 'nome@exemplo.com', 'nombre@ejemplo.com']) {
    assert.equal(check(page(email)).status, 0, email);
  }
  for (const email of ['alguem@gmail.com', 'xhelloinflowsupport@gmail.com', 'ana@mail.example.com.br']) {
    const { status, output } = check(page(email));
    assert.equal(status, 1, email);
    assert.ok(!output.includes(email));
  }
});

test('um source map embutido é barrado sem prender o check', () => {
  const start = Date.now();
  const { status, output } = check({ 'dist/assets/b.js': `//# sourceMappingURL=data:;base64,${'a'.repeat(3_000_000)}` });
  assert.equal(status, 1);
  assert.match(output, /source map/);
  assert.ok(Date.now() - start < 10_000);
});

test('o check acha o valor de um segredo do ambiente e mostra só o nome', () => {
  const secret = 'abcd efgh ijkl';
  for (const variable of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'EMAIL_APP_PASSWORD', 'CRON_SECRET']) {
    for (const leaked of [secret, 'abcdefghijkl', Buffer.from(secret).toString('base64')]) {
      const { status, output } = check({ 'dist/assets/b.js': `x="${leaked}"` }, { [variable]: secret });
      assert.equal(status, 1);
      assert.ok(output.includes(variable));
      assert.ok(!output.includes(leaked));
    }
  }
});
