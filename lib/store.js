import { createSupabaseStore } from './supabaseStore.js';

/** As chaves ficam só nas variáveis de ambiente do projeto na Vercel. */
export const store = createSupabaseStore({
  url: process.env.SUPABASE_URL,
  secretKey: process.env.SUPABASE_SECRET_KEY,
});
