// Inscreve um e-mail fictício duas vezes no banco real, pelo código do site, e o apaga.
// Não envia e-mail. A contagem por rede fica no banco até a limpeza diária.
import { createSupabaseStore } from '../lib/supabaseStore.js';

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !secretKey?.startsWith('sb_secret_')) {
  console.error('Preencha SUPABASE_URL e SUPABASE_SECRET_KEY (começa com sb_secret_) em site/.env.local.');
  process.exit(1);
}

const store = createSupabaseStore({ url, secretKey });
const email = `check-${Date.now()}@example.com`;
// Faixa reservada para exemplos (RFC 5737): não é a rede de ninguém.
const ip = `192.0.2.${Math.floor(Math.random() * 256)}`;

async function removeSignup() {
  const response = await fetch(`${url}/rest/v1/waitlist_signups?email=eq.${email}`, {
    method: 'DELETE',
    headers: { apikey: secretKey, Prefer: 'return=representation' },
  });
  const removed = response.ok ? await response.json() : [];
  if (removed.length !== 1) throw new Error(`não apagou ${email}: apague no painel do Supabase`);
}

try {
  const first = await store.join(email, ip);
  try {
    const second = await store.join(email, ip);
    console.log(`1ª inscrição: ${first}\n2ª inscrição: ${second}`);
    // Com o limite do dia esgotado, a primeira volta sem e-mail, e a conexão está certa.
    if (!first.startsWith('joined') || second !== 'already_joined') throw new Error('resultado inesperado');
  } finally {
    await removeSignup();
  }
  console.log('Conexão com o banco funcionando. Inscrição de teste apagada.');
} catch (error) {
  console.error(`Falhou: ${error.message}`);
  process.exitCode = 1;
}
