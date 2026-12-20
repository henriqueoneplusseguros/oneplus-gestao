-- ========== EVOLUÇÃO 2027: plano por caminhos, funil reverso, prospecção diária e organograma (dez/2026) ==========
-- Já rodado no Supabase em 20/12/2026.

create table if not exists plano_caminhos (
  id uuid primary key default gen_random_uuid(),
  ordem int not null,
  nome text not null unique,
  periodo text,
  descricao text,
  criado_em timestamptz default now()
);
create table if not exists plano_tarefas (
  id uuid primary key default gen_random_uuid(),
  caminho text not null,
  ordem int default 0,
  titulo text not null,
  responsavel text,
  prazo date,
  status text not null default 'A fazer' check (status in ('A fazer','Em andamento','Feito')),
  concluido_em timestamptz,
  criado_por text,
  criado_em timestamptz default now()
);
create table if not exists prospeccao_diaria (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  pessoa text not null,
  abordagens int default 0,
  conexoes int default 0,
  respostas int default 0,
  reunioes int default 0,
  propostas int default 0,
  observacoes text,
  criado_por text,
  criado_em timestamptz default now(),
  unique (data, pessoa)
);
create table if not exists organograma (
  id uuid primary key default gen_random_uuid(),
  ordem int default 0,
  nome text not null,
  cargo text,
  area text,
  reporta_a text,
  responsabilidades text,
  kpis text,
  rotina text,
  criado_por text,
  criado_em timestamptz default now()
);
alter table plano_caminhos enable row level security;
alter table plano_tarefas enable row level security;
alter table prospeccao_diaria enable row level security;
alter table organograma enable row level security;
do $$ declare t text; begin
  foreach t in array array['plano_caminhos','plano_tarefas','prospeccao_diaria','organograma'] loop
    execute format('alter table %I enable row level security', t);
    if not exists (select 1 from pg_policies where tablename = t and policyname = 'auth all '||t) then
      execute format('create policy %I on %I for all using (auth.role() = ''authenticated'') with check (auth.role() = ''authenticated'')', 'auth all '||t, t);
    end if;
  end loop;
end $$;

-- Premissas do funil reverso (editáveis na tela Evolução 2027 > Funil e metas)
alter table params add column if not exists ticket_medio numeric(12,2) default 3000;
alter table params add column if not exists conv_abordagem_reuniao numeric(6,4) default 0.10;
alter table params add column if not exists conv_reuniao_proposta numeric(6,4) default 0.50;
alter table params add column if not exists conv_proposta_venda numeric(6,4) default 0.30;
alter table params add column if not exists dias_uteis_mes int default 21;

-- Caminhos
insert into plano_caminhos (ordem, nome, periodo, descricao) values
  (1,'1. Organizar a casa','21 a 31/dez','Números reais: caixa, despesas, DRE, impostos, escritório e meta 2027.'),
  (2,'2. Rotina de gestor','1ª quinzena de jan','Organograma, agenda-padrão, KPIs e o ritual diário/semanal/mensal.'),
  (3,'3. Prospecção modelo Ultra','Janeiro','Cliente ideal, lista de empresas, roteiro e 30 abordagens por dia.'),
  (4,'4. Pós-venda pago','Jan a mar','Pacote de R$ 89,90, Asaas e adesão da carteira.'),
  (5,'5. IA no WhatsApp','Fev a mar','Atendimento com IA, regras de passagem para humano e LGPD.'),
  (6,'6. App nas lojas','2º semestre','App do cliente na Google Play e na App Store.')
on conflict (nome) do nothing;

-- Tarefas (estado em 20/12/2026)
insert into plano_tarefas (caminho, ordem, titulo, responsavel, prazo, status, concluido_em, criado_por)
select v.* from (values
  ('1. Organizar a casa',1,'Levantar o saldo de caixa de hoje em todas as contas PJ','Henrique','2026-12-22'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',2,'Listar todas as despesas fixas (aluguel, salários, sistemas, contador, telefone) pelos extratos de set a nov','Henrique','2026-12-23'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',3,'Receita: decidido começar organizado a partir de jan/2027, lançando venda por venda (2026 não será levantado)','Henrique','2026-12-20'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',4,'Separar PF de PJ e definir um pró-labore fixo mensal','Henrique','2026-12-20'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',5,'Calcular a receita recorrente (vitalício) da carteira atual','Henrique','2026-12-20'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',6,'Montar o DRE no One Plus Gestão (Financeiro), já pensando em 2027','Henrique + Claude','2026-12-20'::date,'Feito',now(),'sistema'),
  ('1. Organizar a casa',7,'Reunião com o contador: regime tributário, Fator R e imposto previsto para 2027','Henrique','2026-12-30'::date,'A fazer',null::timestamptz,'sistema'),
  ('1. Organizar a casa',8,'Escritório: ler o contrato (aviso prévio, multa) e formalizar a devolução','Henrique','2026-12-30'::date,'A fazer',null::timestamptz,'sistema'),
  ('1. Organizar a casa',9,'Definir a meta 2027: faturamento, ponto de equilíbrio e reserva de caixa (meses de despesa)','Henrique','2026-12-31'::date,'Em andamento',null::timestamptz,'sistema'),
  ('1. Organizar a casa',10,'Montar o orçamento 2027 mês a mês (DRE projetado)','Henrique + Claude','2026-12-31'::date,'A fazer',null::timestamptz,'sistema'),
  ('2. Rotina de gestor',11,'Organograma 2027: papéis e responsabilidades de Henrique e Kelly','Henrique','2027-01-05'::date,'Em andamento',null::timestamptz,'sistema'),
  ('2. Rotina de gestor',12,'Agenda-padrão no Google Agenda: 10h-11h prospecção, treino, tempo com Deus, revisão semanal','Henrique','2027-01-05'::date,'A fazer',null::timestamptz,'sistema'),
  ('2. Rotina de gestor',13,'Definir os KPIs semanais: abordagens, reuniões, propostas, fechamentos, caixa','Henrique','2027-01-06'::date,'Em andamento',null::timestamptz,'sistema'),
  ('2. Rotina de gestor',14,'Ritual: 15 min diários no painel, reunião semanal com a Kelly (sexta), fechamento mensal do DRE','Henrique + Kelly','2027-01-07'::date,'A fazer',null::timestamptz,'sistema'),
  ('2. Rotina de gestor',15,'Levar metas e KPIs para dentro do One Plus Gestão','Henrique + Claude','2027-01-15'::date,'Feito',now(),'sistema'),
  ('3. Prospecção modelo Ultra',16,'Definir o cliente ideal: faturamento R$500 mil a R$30 mi, nº de vidas, região','Henrique','2027-01-08'::date,'A fazer',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',17,'Montar uma lista de 300 empresas-alvo no LinkedIn','Henrique','2027-01-12'::date,'A fazer',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',18,'Roteiro de abordagem + sequência de follow-up (LinkedIn, WhatsApp, telefone)','Henrique + Claude','2027-01-12'::date,'A fazer',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',19,'Case Ultra em 1 página (pedir autorização ao cliente)','Henrique + Claude','2027-01-14'::date,'A fazer',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',20,'Funil de grandes contas no CRM com etapas e metas','Henrique','2027-01-14'::date,'Em andamento',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',21,'Rotina rodando: 30 abordagens por dia, das 10h às 11h','Henrique','2027-01-15'::date,'A fazer',null::timestamptz,'sistema'),
  ('3. Prospecção modelo Ultra',22,'Plano de indicação com a carteira atual','Henrique','2027-01-20'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',23,'Definir o pacote: o que o cliente recebe por R$ 89,90','Henrique','2027-01-20'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',24,'Validar com contador/jurídico a cobrança do serviço e a emissão de nota','Henrique','2027-01-23'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',25,'Abrir conta Asaas PJ e configurar cobrança recorrente (boleto/Pix)','Kelly','2027-01-27'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',26,'Termo de adesão do serviço','Henrique + Claude','2027-01-30'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',27,'Comunicar a carteira (mensagem + apresentação de valor)','Henrique + Kelly','2027-02-05'::date,'A fazer',null::timestamptz,'sistema'),
  ('4. Pós-venda pago',28,'Bater a meta de adesão: 50% da carteira (~75 empresas, cerca de R$ 6,7 mil/mês)','Henrique + Kelly','2027-03-31'::date,'A fazer',null::timestamptz,'sistema'),
  ('5. IA no WhatsApp',29,'Listar as 30 perguntas mais comuns dos clientes','Kelly','2027-02-10'::date,'A fazer',null::timestamptz,'sistema'),
  ('5. IA no WhatsApp',30,'Escrever respostas-padrão e as regras de quando passar para humano','Henrique + Claude','2027-02-20'::date,'A fazer',null::timestamptz,'sistema'),
  ('5. IA no WhatsApp',31,'Escolher plataforma com a API oficial do WhatsApp','Henrique','2027-02-27'::date,'A fazer',null::timestamptz,'sistema'),
  ('5. IA no WhatsApp',32,'LGPD: consentimento e cuidado com dados de saúde','Henrique','2027-02-27'::date,'A fazer',null::timestamptz,'sistema'),
  ('5. IA no WhatsApp',33,'Piloto com 10 clientes','Henrique + Kelly','2027-03-20'::date,'A fazer',null::timestamptz,'sistema'),
  ('6. App nas lojas',34,'Validar pós-venda pago e IA (caminhos 4 e 5) antes de construir','Henrique','2027-06-30'::date,'A fazer',null::timestamptz,'sistema'),
  ('6. App nas lojas',35,'Definir as funções do app: reembolso, agendamento, relatório de uso','Henrique + Claude','2027-07-15'::date,'A fazer',null::timestamptz,'sistema'),
  ('6. App nas lojas',36,'Abrir contas de desenvolvedor na Apple e no Google','Henrique','2027-07-31'::date,'A fazer',null::timestamptz,'sistema'),
  ('6. App nas lojas',37,'Desenvolver a partir do One Plus Gestão e publicar nas lojas','Henrique + Claude','2027-10-31'::date,'A fazer',null::timestamptz,'sistema')
) as v(caminho, ordem, titulo, responsavel, prazo, status, concluido_em, criado_por)
where not exists (select 1 from plano_tarefas);

-- Organograma 2027
insert into organograma (ordem, nome, cargo, area, reporta_a, responsabilidades, kpis, rotina, criado_por)
select v.* from (values
  (1,'Henrique','Sócio-diretor','Comercial, prospecção e gestão',null,
   'Prospecção diária no LinkedIn (empresas porte Ultra)
Reuniões, propostas e fechamento
Relacionamento com a carteira e pedidos de indicação
Gestão: metas, DRE, caixa e decisões da empresa',
   'Abordagens por dia (meta 30)
Reuniões marcadas por semana
Propostas enviadas
Vendas no mês (R$ 15 mil jan-mar · R$ 30 mil abr-jun)
Consórcio: R$ 1 milhão em cartas por mês (jan-mar)',
   '10h-11h prospecção · revisão diária do painel (15 min) · reunião com a Kelly às sextas · fechamento do DRE no 1º dia útil','sistema'),
  (2,'Kelly','Administrativo, implantação e financeiro','Operação e pós-venda','Henrique',
   'Implantação de contratos (documentos, operadora, carteirinhas)
Inclusões, exclusões e demandas dos clientes
Financeiro: lançamentos, comissões recebidas e conferência do saldo
Pós-venda: boletos, reembolsos, agendamentos e cobrança do pós-venda pago
Apoio comercial: follow-up e preparação de propostas',
   'Implantações no prazo
Lançamentos financeiros em dia (até sexta)
Saldo do banco conferido toda semana
Demandas de clientes resolvidas no prazo',
   'Atualiza o Financeiro diariamente · confere o saldo às sextas · reunião com o Henrique às sextas','sistema')
) as v(ordem, nome, cargo, area, reporta_a, responsabilidades, kpis, rotina, criado_por)
where not exists (select 1 from organograma);
