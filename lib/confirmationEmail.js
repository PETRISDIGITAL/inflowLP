// A limpeza mensal do Gmail busca por este assunto. Se mudar, anotar o antigo no README.
const SUBJECT = 'You’re on the InFlow waitlist';
const TITLE = 'You’re on the list.';
const PARAGRAPHS = [
  'Your email address is now on the InFlow waitlist. There’s nothing to click or confirm.',
  'You’ll get one more email, when InFlow launches. It’s coming to Android first.',
  'Didn’t sign up, or changed your mind? Reply to this email and your address will be deleted.',
];

const toHtml = (text) => `<p style="margin:16px 0 0;font-size:16px;line-height:1.5">${text}</p>`;

/** Texto fixo: nada do que a pessoa digitou entra no conteúdo do e-mail. */
export function createConfirmationEmail(siteUrl) {
  const policyUrl = new URL('/privacy', siteUrl).href;
  return {
    subject: SUBJECT,
    text: [TITLE, ...PARAGRAPHS, 'InFlow', `Privacy Policy: ${policyUrl}`].join('\n\n'),
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${SUBJECT}</title></head>
<body style="margin:0;padding:24px;background:#160806;color:#FFF6EE;font-family:'Bricolage Grotesque',Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;padding:32px 24px;border-radius:16px;background:#241310;color:#FFF6EE">
<h1 style="margin:0;font-size:28px;line-height:1.15;color:#FFE2B8">${TITLE}</h1>
${PARAGRAPHS.map(toHtml).join('\n')}
<p style="margin:24px 0 0;font-size:16px;font-weight:bold">InFlow</p>
<p style="margin:8px 0 0;font-size:14px"><a href="${policyUrl}" style="color:#D3C2B6">Privacy Policy</a></p>
</div>
</body>
</html>`,
  };
}
