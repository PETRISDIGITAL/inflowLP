import { createGmailMailer } from './gmailMailer.js';

/** A senha de app fica só nas variáveis de ambiente do projeto na Vercel. */
export const sendConfirmation = createGmailMailer({
  user: process.env.EMAIL_USER,
  appPassword: process.env.EMAIL_APP_PASSWORD,
  siteUrl: process.env.SITE_URL,
});
