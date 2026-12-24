import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (text) => createHash('sha256').update(text).digest();
const isSame = (first, second) => timingSafeEqual(digest(first), digest(second));

/** Só a tarefa agendada da Vercel, que envia o CRON_SECRET, pode rodar a limpeza. */
export function createCleanupHandler({ clean, secret }) {
  return async function handleCleanup(request) {
    const received = request.headers.get('authorization') ?? '';
    if (!secret || !isSame(received, `Bearer ${secret}`)) return new Response(null, { status: 401 });
    try {
      await clean();
      return new Response(null, { status: 204 });
    } catch (failure) {
      console.error('Limpeza da lista de espera falhou:', failure.message);
      return new Response(null, { status: 503 });
    }
  };
}
