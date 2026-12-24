import { createCleanupHandler } from '../lib/cleanup.js';
import { store } from '../lib/store.js';

// Chamada uma vez por dia pela Vercel (crons no vercel.json).
export const GET = createCleanupHandler({ clean: store.clean, secret: process.env.CRON_SECRET });
