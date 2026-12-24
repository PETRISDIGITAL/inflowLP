import { createHmac } from 'node:crypto';

import { toMailbox } from './mailbox.js';
import { toNetwork } from './network.js';

const TIMEOUT = 8000;
const SECRET_KEY = /^sb_secret_[A-Za-z0-9_-]+$/;
const RESULTS = ['joined', 'joined_without_email', 'already_joined', 'limited'];

export function createSupabaseStore({ url, secretKey }) {
  const toClientKey = (ip) => createHmac('sha256', secretKey).update(toNetwork(ip)).digest('hex');

  /** Os valores vão como parâmetros da função do banco, nunca dentro de um texto SQL. */
  const call = async (name, parameters = {}) => {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: secretKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(parameters),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) throw new Error(`banco respondeu ${response.status}`);
    return response;
  };

  const checkSettings = () => {
    if (!url || !secretKey) throw new Error('faltam SUPABASE_URL e SUPABASE_SECRET_KEY');
    // Com uma quebra de linha no meio, o erro do fetch levaria a chave inteira para o log.
    if (!SECRET_KEY.test(secretKey)) throw new Error('SUPABASE_SECRET_KEY com formato inválido');
  };

  return {
    async join(email, ip) {
      checkSettings();
      const parameters = {
        signup_email: email,
        signup_mailbox: toMailbox(email),
        signup_client_key: toClientKey(ip),
      };
      const result = await (await call('join_waitlist', parameters)).json();
      if (!RESULTS.includes(result)) throw new Error('resposta inesperada do banco');
      return result;
    },

    async clean() {
      checkSettings();
      await call('clean_waitlist');
    },
  };
}
