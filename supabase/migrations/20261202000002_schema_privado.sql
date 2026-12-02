-- Funções auxiliares de autorização.
-- Ficam no schema "privado", que não é exposto pela API REST do Supabase.
-- São SECURITY DEFINER para poderem ler public.funcionario e auth.sessions
-- sem cair nas próprias policies de RLS (evita recursão).

create schema if not exists privado;
grant usage on schema privado to authenticated;

-- A sessão atual (session_id do JWT) foi criada há menos de 7 dias?
-- Isso força um novo login com senha a cada 7 dias, mesmo que o
-- refresh token continue renovando o JWT.
create or replace function privado.sessao_valida()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and s.user_id = auth.uid()
      and s.created_at > now() - interval '7 days'
  )
$$;

-- Perfil do usuário logado, ou NULL se ele não tiver acesso
-- (inativo, desligado, perfil 'Sem acesso' ou sessão vencida).
create or replace function privado.meu_perfil()
returns text
language sql
stable
security definer
set search_path to ''
as $$
  select f.perfil from public.funcionario f
  where f.auth_user_id = auth.uid() and f.acesso_ativo and f.desligado_em is null
    and f.perfil <> 'Sem acesso'
    and privado.sessao_valida()
$$;

-- id do funcionário logado, ou NULL se ele não tiver acesso.
create or replace function privado.meu_funcionario_id()
returns uuid
language sql
stable
security definer
set search_path to ''
as $$
  select f.id from public.funcionario f
  where f.auth_user_id = auth.uid() and f.acesso_ativo and f.desligado_em is null
    and privado.sessao_valida()
$$;

revoke execute on function privado.sessao_valida() from public, anon;
grant execute on function privado.sessao_valida() to authenticated;

revoke execute on function privado.meu_perfil()         from public;
revoke execute on function privado.meu_funcionario_id() from public;
grant  execute on function privado.meu_perfil()         to authenticated, service_role;
grant  execute on function privado.meu_funcionario_id() to authenticated, service_role;
