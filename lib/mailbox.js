const GMAIL_DOMAINS = ['gmail.com', 'googlemail.com'];

/**
 * Forma única da caixa de entrada: "ana+1@x.co" e "ana@x.co" chegam à mesma pessoa.
 * O Gmail também ignora os pontos. Serve só para não repetir a confirmação.
 */
export function toMailbox(email) {
  const [name, domain] = email.split('@');
  const [user] = name.split('+');
  return GMAIL_DOMAINS.includes(domain) ? `${user.replaceAll('.', '')}@gmail.com` : `${user}@${domain}`;
}
