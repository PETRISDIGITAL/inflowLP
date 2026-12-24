import { fileURLToPath } from 'node:url';

// A limpeza mensal do Gmail busca por estes assuntos. Se mudar um, anotar o antigo em notas/README-completo.md.
// O título também está desenhado na imagem de cada idioma: mudar um pede refazer a outra.
const TEXTS = {
  en: {
    subject: 'Your seat on the InFlow waitlist is saved',
    preview: 'Nothing to click or confirm.',
    title: 'We saved your seat.',
    paragraphs: [
      'Your email is on the waitlist for InFlow, the study app for real days. If anyone asks, that chair is taken.',
      'There’s nothing to click or confirm. The next email will be the launch one, on Android first.',
    ],
    leave: 'Didn’t sign up, or changed your mind? Reply to this email and we’ll delete your address.',
    policy: 'InFlow Privacy Policy',
  },
  pt: {
    subject: 'Seu lugar na lista do InFlow está guardado',
    preview: 'Não precisa clicar nem confirmar nada.',
    title: 'Guardamos seu lugar.',
    paragraphs: [
      'Seu e-mail está na lista de espera do InFlow, o app de estudos para dias reais. Se alguém perguntar, essa cadeira já tem dono.',
      'Não precisa clicar nem confirmar nada. O próximo e-mail já é o do lançamento, primeiro no Android.',
    ],
    leave: 'Não foi você ou mudou de ideia? Responda a este e-mail e apagamos seu endereço.',
    policy: 'Política de Privacidade do InFlow (em inglês)',
  },
  es: {
    subject: 'Tu lugar en la lista de InFlow está guardado',
    preview: 'No tienes que hacer clic ni confirmar nada.',
    title: 'Te guardamos el lugar.',
    paragraphs: [
      'Tu correo está en la lista de espera de InFlow, la app de estudio para días reales. Si alguien pregunta, esa silla ya tiene dueño.',
      'No tienes que hacer clic ni confirmar nada. El próximo correo ya será el del lanzamiento, primero en Android.',
    ],
    leave: '¿No fuiste tú o cambiaste de idea? Responde a este correo y borramos tu dirección.',
    policy: 'Política de privacidad de InFlow (en inglés)',
  },
};
const LANGUAGES = Object.keys(TEXTS);

const IMAGE_ID = 'seat@inflow';
const IMAGES = {
  en: new URL('./assets/email-en.jpg', import.meta.url),
  pt: new URL('./assets/email-pt.jpg', import.meta.url),
  es: new URL('./assets/email-es.jpg', import.meta.url),
};
const FONT = "font-family:'Bricolage Grotesque',Arial,sans-serif";

/** A imagem vai dentro da mensagem: buscar no site ao abrir pareceria rastreio de leitura. */
const toAttachment = (language) => ({
  filename: 'inflow.jpg',
  path: fileURLToPath(IMAGES[language]),
  cid: IMAGE_ID,
  contentDisposition: 'inline',
});
const toHtml = (text) => `<p style="margin:16px 0 0;font-size:16px;line-height:24px;color:#FFF6EE">${text}</p>`;

/** Texto fixo: nada do que a pessoa digitou entra no conteúdo do e-mail. Idioma sem tradução vira inglês. */
export function createConfirmationEmail(siteUrl, lang) {
  const language = LANGUAGES.includes(lang) ? lang : 'en';
  const { subject, preview, title, paragraphs, leave, policy } = TEXTS[language];
  const policyUrl = new URL('/privacy', siteUrl).href;
  return {
    subject,
    text: [title, ...paragraphs, leave, `${policy}: ${policyUrl}`].join('\n\n'),
    html: `<!doctype html>
<html lang="${language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${subject}</title></head>
<body style="margin:0;padding:0">
<div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#C8401A" style="max-width:520px;border-radius:16px;overflow:hidden;background:#C8401A;${FONT}">
<tr><td><h1 style="margin:0;font-size:32px;line-height:36px;color:#FFF6EE"><img src="cid:${IMAGE_ID}" width="520" alt="${title}" style="display:block;width:100%;height:auto;border:0;border-radius:16px 16px 0 0"></h1></td></tr>
<tr><td align="left" style="padding:8px 24px 28px;${FONT}">
${paragraphs.map(toHtml).join('\n')}
<p style="margin:28px 0 0;padding:20px 0 0;border-top:1px solid #E2764F;font-size:14px;line-height:21px;color:#FFF6EE">${leave}</p>
<p style="margin:12px 0 0;font-size:14px;line-height:21px"><a href="${policyUrl}" style="color:#FFF6EE;text-decoration:underline">${policy}</a></p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`,
    attachments: [toAttachment(language)],
  };
}
