-- Tabela de funcionários (somente estrutura, sem dados).
-- Exportada do banco de produção em 2026-12-02.

create table public.funcionario (
  id            uuid        primary key default gen_random_uuid(),
  auth_user_id  uuid        unique references auth.users (id),
  nome          text        not null,
  cpf           text        not null unique,
  email         text        unique,
  telefone      text        not null,
  cargo         text        not null,
  perfil        text        not null,
  escala        text        not null,
  admissao      date        not null,
  foto_url      text,
  acesso_ativo  boolean     not null default true,
  desligado_em  date,
  criado_em     timestamptz not null default now(),

  constraint funcionario_cargo_check check (cargo = any (array[
    'Recepcionista', 'Cuidador(a)', 'Psicólogo(a)', 'Assistente social',
    'Coordenador(a)', 'Diretor(a)', 'Pastora', 'Vigia',
    'Cozinheiro(a)', 'Auxiliar de limpeza'
  ])),

  constraint funcionario_perfil_check check (perfil = any (array[
    'Direção', 'Coordenação', 'Psicologia', 'Assistência Social',
    'Recepção', 'Cuidador(a)', 'Sem acesso'
  ])),

  constraint funcionario_escala_check check (escala = any (array[
    'Diurno A', 'Diurno B', 'Noturno A', 'Noturno B', 'Comercial'
  ])),

  -- Cuidador(a) não trabalha em escala noturna.
  constraint cuidador_so_de_dia check (
    not (cargo = 'Cuidador(a)' and escala like 'Noturno%')
  ),

  -- Quem tem login precisa de e-mail.
  constraint login_exige_email check (perfil = 'Sem acesso' or email is not null)
);

alter table public.funcionario enable row level security;
