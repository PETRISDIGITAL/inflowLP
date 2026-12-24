import nodemailer from 'nodemailer';

import { createConfirmationEmail } from './confirmationEmail.js';

const TOTAL_TIMEOUT = 8000;
const SERVER = {
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  connectionTimeout: 4000,
  greetingTimeout: 4000,
  socketTimeout: 6000,
};

/** Só os códigos: a mensagem de erro do Gmail pode repetir o e-mail da pessoa. */
const describe = ({ code, responseCode }) => [code, responseCode].filter(Boolean).join(' ') || 'sem código';

function rejectAfter(time) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject({ code: 'TEMPO_ESGOTADO' }), time);
  });
  return { expired, cancel: () => clearTimeout(timer) };
}

/** Envia a confirmação pela conta Gmail configurada. As respostas voltam para a mesma conta. */
export function createGmailMailer({ user, appPassword, siteUrl }, createTransport = nodemailer.createTransport) {
  return async function sendConfirmation(email, lang) {
    if (!user || !appPassword || !siteUrl) {
      throw new Error('faltam EMAIL_USER, EMAIL_APP_PASSWORD ou SITE_URL');
    }
    const transport = createTransport({ ...SERVER, auth: { user, pass: appPassword } });
    const { expired, cancel } = rejectAfter(TOTAL_TIMEOUT);
    const message = {
      from: { name: 'InFlow', address: user },
      to: { name: '', address: email },
      ...createConfirmationEmail(siteUrl, lang),
    };
    try {
      await Promise.race([transport.sendMail(message), expired]);
    } catch (failure) {
      throw new Error(`Gmail não enviou: ${describe(failure)}`);
    } finally {
      cancel();
      transport.close();
    }
  };
}
