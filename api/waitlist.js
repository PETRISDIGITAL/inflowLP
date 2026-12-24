import { sendConfirmation } from '../lib/mailer.js';
import { store } from '../lib/store.js';
import { createJoinHandler } from '../lib/waitlist.js';

export const POST = createJoinHandler({ join: store.join, sendConfirmation });
