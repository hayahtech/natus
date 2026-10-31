-- Casal em um login: cada transação, conta e meta pode ter um "dono" (membro da família).
-- pessoa_id NULL = do casal / da casa (sem dono individual).
-- Investimentos e consórcios guardam o dono em natus_registros.dados->>'pessoaId'.

alter table public.natus_transacoes        add column if not exists pessoa_id uuid references public.natus_registros(id) on delete set null;
alter table public.natus_contas            add column if not exists pessoa_id uuid references public.natus_registros(id) on delete set null;
alter table public.natus_metas_financeiras add column if not exists pessoa_id uuid references public.natus_registros(id) on delete set null;

create index if not exists natus_transacoes_pessoa_idx on public.natus_transacoes (pessoa_id) where pessoa_id is not null;
create index if not exists natus_contas_pessoa_idx     on public.natus_contas (pessoa_id)     where pessoa_id is not null;
create index if not exists natus_metas_pessoa_idx      on public.natus_metas_financeiras (pessoa_id) where pessoa_id is not null;

-- A FK sozinha aceitaria o id de um registro de OUTRO usuário (a checagem de FK ignora RLS).
-- SECURITY INVOKER: a consulta abaixo passa pela RLS de natus_registros, então só enxerga os
-- membros do próprio usuário logado.
create or replace function public.natus_validar_pessoa()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if new.pessoa_id is not null and not exists (
    select 1 from public.natus_registros r
    where r.id = new.pessoa_id and r.tipo = 'familia_membro'
  ) then
    raise exception 'pessoa_id inválido: não é um membro da sua família' using errcode = '23503';
  end if;
  return new;
end;
$$;
revoke execute on function public.natus_validar_pessoa() from public;
grant execute on function public.natus_validar_pessoa() to authenticated;

create trigger trg_natus_transacoes_pessoa before insert or update of pessoa_id on public.natus_transacoes
  for each row execute function public.natus_validar_pessoa();
create trigger trg_natus_contas_pessoa before insert or update of pessoa_id on public.natus_contas
  for each row execute function public.natus_validar_pessoa();
create trigger trg_natus_metas_pessoa before insert or update of pessoa_id on public.natus_metas_financeiras
  for each row execute function public.natus_validar_pessoa();
