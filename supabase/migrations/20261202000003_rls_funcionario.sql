-- Policies de RLS da tabela funcionario.
-- Não existe policy de DELETE: ninguém apaga funcionário pela API
-- (o desligamento é feito preenchendo desligado_em).

-- Cada pessoa lê a própria linha enquanto a sessão tiver menos de 7 dias.
-- A Direção lê todas.
create policy "funcionario le a propria linha ou direcao le todas"
  on public.funcionario for select to authenticated
  using (
    (auth_user_id = (select auth.uid()) and (select privado.sessao_valida()))
    or (select privado.meu_perfil()) = 'Direção'
  );

create policy "direcao cadastra funcionario"
  on public.funcionario for insert to authenticated
  with check ((select privado.meu_perfil()) = 'Direção');

create policy "direcao edita funcionario"
  on public.funcionario for update to authenticated
  using      ((select privado.meu_perfil()) = 'Direção')
  with check ((select privado.meu_perfil()) = 'Direção');
