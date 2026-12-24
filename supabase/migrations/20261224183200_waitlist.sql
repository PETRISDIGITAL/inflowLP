-- Lista de espera. Rodar em um projeto do Supabase separado do app (SQL Editor).
-- Só a função do site, com a chave secreta, chega a estas tabelas.

create table public.waitlist_signups (
  email text primary key,
  -- Caixa de entrada sem apelidos (ana+1@ = ana@), para confirmar uma vez por pessoa.
  mailbox text not null,
  created_at timestamptz not null default now(),
  constraint email_is_normalized check (email = lower(email)),
  constraint email_is_valid check (
    length(email) <= 254 and email ~ '^[a-z0-9][a-z0-9.!#$%&''*+/=?^_`{|}~-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$'
  )
);

create index waitlist_signups_mailbox_idx on public.waitlist_signups (mailbox);

-- Tentativas por visitante na hora atual. client_key é um código do IP, nunca o IP.
-- As antigas saem na limpeza diária ou na próxima inscrição.
create table public.waitlist_attempts (
  client_key text not null,
  hour timestamptz not null,
  attempts integer not null default 1,
  primary key (client_key, hour)
);

-- Confirmações liberadas, para limitar os envios por rede e no total do dia. Não guarda o e-mail.
create table public.waitlist_confirmations (
  id bigint generated always as identity primary key,
  client_key text not null,
  sent_at timestamptz not null default now()
);

-- Sem políticas: com a chave pública ninguém lê nem grava.
alter table public.waitlist_signups enable row level security;
alter table public.waitlist_attempts enable row level security;
alter table public.waitlist_confirmations enable row level security;
revoke all on public.waitlist_signups, public.waitlist_attempts, public.waitlist_confirmations
  from public, anon, authenticated;
grant select, insert, update, delete
  on public.waitlist_signups, public.waitlist_attempts, public.waitlist_confirmations to service_role;

-- Apaga o que já não conta para nenhum limite: nem a última hora, nem o dia em UTC.
create function public.clean_waitlist_confirmations()
returns void
language sql
set search_path = ''
as $$
  delete from public.waitlist_confirmations
  where sent_at < least(now() - interval '1 hour', date_trunc('day', now(), 'UTC'));
$$;

-- Reserva um envio e devolve true, ou false se algum limite acabou.
create function public.reserve_waitlist_confirmation(signup_client_key text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  max_per_hour constant integer := 5;
  -- O Gmail bloqueia a conta acima de 500 por dia. Em 24 horas corridas, saem no máximo 100.
  max_per_day constant integer := 50;
begin
  perform public.clean_waitlist_confirmations();
  if (select count(*) from public.waitlist_confirmations
      where client_key = signup_client_key and sent_at > now() - interval '1 hour') >= max_per_hour
    or (select count(*) from public.waitlist_confirmations
      where sent_at >= date_trunc('day', now(), 'UTC')) >= max_per_day then
    return false;
  end if;
  insert into public.waitlist_confirmations (client_key) values (signup_client_key);
  return true;
end;
$$;

-- Devolve 'joined' (enviar a confirmação), 'joined_without_email', 'already_joined' ou 'limited'.
create function public.join_waitlist(signup_email text, signup_mailbox text, signup_client_key text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  -- Folga para redes compartilhadas, como a de uma escola.
  max_attempts constant integer := 30;
  current_hour constant timestamptz := date_trunc('hour', now());
  used integer;
  is_known_mailbox boolean;
begin
  delete from public.waitlist_attempts where hour < current_hour;

  insert into public.waitlist_attempts as saved (client_key, hour)
  values (signup_client_key, current_hour)
  on conflict (client_key, hour) do update set attempts = saved.attempts + 1
  returning saved.attempts into used;
  if used > max_attempts then
    return 'limited';
  end if;

  -- Uma inscrição por vez: sem isto, pedidos simultâneos passariam dos limites de envio.
  perform pg_advisory_xact_lock(hashtext('waitlist_signups'));

  is_known_mailbox := exists (
    select from public.waitlist_signups where mailbox = signup_mailbox
  );
  insert into public.waitlist_signups (email, mailbox)
  values (signup_email, signup_mailbox) on conflict do nothing;
  if not found then
    return 'already_joined';
  end if;
  if is_known_mailbox or not public.reserve_waitlist_confirmation(signup_client_key) then
    return 'joined_without_email';
  end if;
  return 'joined';
end;
$$;

-- Cumpre os prazos da política de privacidade. Roda uma vez por dia.
create function public.clean_waitlist()
returns void
language sql
set search_path = ''
as $$
  delete from public.waitlist_signups where created_at < now() - interval '12 months';
  delete from public.waitlist_attempts where hour < date_trunc('hour', now());
  select public.clean_waitlist_confirmations();
$$;

revoke execute on function
  public.join_waitlist(text, text, text),
  public.reserve_waitlist_confirmation(text),
  public.clean_waitlist_confirmations(),
  public.clean_waitlist()
  from public, anon, authenticated;
grant execute on function
  public.join_waitlist(text, text, text),
  public.reserve_waitlist_confirmation(text),
  public.clean_waitlist_confirmations(),
  public.clean_waitlist()
  to service_role;
