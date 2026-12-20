-- ========== FINANCEIRO: caixa, lançamentos e DRE (dez/2026) ==========
-- Já rodado no Supabase em 20/12/2026.

-- 1) Lançamentos de receitas e despesas da empresa (o que entra e sai além das comissões por cliente)
create table if not exists lancamentos_financeiros (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  tipo text not null check (tipo in ('Receita','Despesa')),
  categoria text not null,
  descricao text,
  valor numeric(12,2) not null,
  recorrente boolean default false,
  criado_por text,
  criado_em timestamptz default now()
);
alter table lancamentos_financeiros enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'lancamentos_financeiros' and policyname = 'auth all lancamentos_financeiros') then
    create policy "auth all lancamentos_financeiros" on lancamentos_financeiros for all
      using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
end $$;

-- 2) Saldo de caixa conferido no banco (a "foto" do caixa numa data)
create table if not exists saldos_caixa (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  saldo numeric(12,2) not null,
  observacoes text,
  criado_por text,
  criado_em timestamptz default now()
);
alter table saldos_caixa enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'saldos_caixa' and policyname = 'auth all saldos_caixa') then
    create policy "auth all saldos_caixa" on saldos_caixa for all
      using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
end $$;

-- 3) Primeiro saldo conferido: 20/12/2026, com dezembro já pago
insert into saldos_caixa (data, saldo, observacoes, criado_por)
select '2026-12-20', 23000, 'Saldo informado pelo Henrique — despesas de dezembro já pagas', 'sistema'
where not exists (select 1 from saldos_caixa where data = '2026-12-20');

-- 4) Estrutura de custos de dezembro/2026 (informada pelo Henrique em 20/12/2026), marcada como fixa.
--    Datas no dia 10 só como referência: tudo já estava pago antes do saldo conferido de 20/12.
insert into lancamentos_financeiros (data, tipo, categoria, descricao, valor, recorrente, criado_por)
select v.data::date, v.tipo, v.categoria, v.descricao, v.valor, true, 'sistema'
from (values
  ('2026-12-10','Despesa','Estrutura (aluguel, condomínio, luz, internet)','Aluguel do escritório',3500.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Salário Alana',1900.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Salário Agatha',1600.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Salário Kelly',2500.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Condução Agatha e Alana',600.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Plano de saúde do time',400.00),
  ('2026-12-10','Despesa','Pessoal (salários e encargos)','Plano odontológico do time',200.00),
  ('2026-12-10','Despesa','Estrutura (aluguel, condomínio, luz, internet)','Luz',120.00),
  ('2026-12-10','Despesa','Estrutura (aluguel, condomínio, luz, internet)','Internet',200.00),
  ('2026-12-10','Despesa','Pró-labore','Pró-labore Henrique',10000.00),
  ('2026-12-10','Despesa','Pró-labore','Plano de saúde Henrique',1000.00),
  ('2026-12-10','Despesa','Empréstimos (parcelas)','Acordo empréstimo Porto Seguro (restam 25 parcelas)',6500.00),
  ('2026-12-10','Despesa','Investimentos (consórcio, aplicações)','Consórcio Porto (investimento)',2500.00),
  ('2026-12-10','Receita','Vitalício da carteira (total do mês)','Vitalício One Plus',5000.00)
) as v(data,tipo,categoria,descricao,valor)
where not exists (select 1 from lancamentos_financeiros where criado_por = 'sistema' and data = '2026-12-10');

-- 5) Complemento informado em 20/12/2026: contador, DAS e sistemas
insert into lancamentos_financeiros (data, tipo, categoria, descricao, valor, recorrente, criado_por)
select v.data::date, v.tipo, v.categoria, v.descricao, v.valor, true, 'sistema'
from (values
  ('2026-12-10','Despesa','Contabilidade e serviços','Contador',270.00),
  ('2026-12-10','Despesa','Impostos e taxas','DAS (média mensal)',3000.00),
  ('2026-12-10','Despesa','Sistemas e ferramentas','Sistemas (total do mês)',1000.00)
) as v(data,tipo,categoria,descricao,valor)
where not exists (select 1 from lancamentos_financeiros where criado_por = 'sistema' and descricao = 'Contador');

-- 6) Metas de venda 2027 (valor da mensalidade vendida no mês), definidas em 20/12/2026
insert into metas_mensais (mes, valor_meta) values
  ('2027-01',15000),('2027-02',15000),('2027-03',15000),
  ('2027-04',30000),('2027-05',30000),('2027-06',30000)
on conflict (mes) do update set valor_meta = excluded.valor_meta;

-- 7) Meta de consórcio 2027 (valor em cartas de crédito), definida em 20/12/2026
alter table metas_mensais add column if not exists meta_consorcio numeric(14,2) default 0;
insert into metas_mensais (mes, valor_meta, meta_consorcio) values
  ('2027-01',15000,1000000),('2027-02',15000,1000000),('2027-03',15000,1000000)
on conflict (mes) do update set meta_consorcio = excluded.meta_consorcio;
