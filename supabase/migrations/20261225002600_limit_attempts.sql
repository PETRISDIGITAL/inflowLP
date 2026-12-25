-- Baixa de 30 para 5 as tentativas por IP em cada hora. Rodar no SQL Editor, depois da primeira.
-- Só troca a função: não apaga dados, e as permissões continuam as mesmas.

-- Devolve 'joined' (enviar a confirmação), 'joined_without_email', 'already_joined' ou 'limited'.
create or replace function public.join_waitlist(signup_email text, signup_mailbox text, signup_client_key text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  max_attempts constant integer := 5;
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
