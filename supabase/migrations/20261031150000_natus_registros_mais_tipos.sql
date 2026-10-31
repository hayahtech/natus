-- Amplia natus_registros com os módulos que ainda eram mock:
-- dívidas, compras planejadas, garantias, seguros e documentos importantes.
alter table public.natus_registros drop constraint if exists natus_registros_tipo_check;
alter table public.natus_registros add constraint natus_registros_tipo_check check (tipo in (
  'investimento', 'consorcio',
  'familia_membro', 'familia_mesada', 'familia_gasto_mesada',
  'familia_evento', 'familia_regra_divisao',
  'divida', 'compra_planejada', 'garantia', 'seguro', 'documento'));
