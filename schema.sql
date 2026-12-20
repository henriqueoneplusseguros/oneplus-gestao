-- One Plus Gestão — schema Supabase (Postgres)
-- Rode isto inteiro em: Supabase > SQL Editor > New query > Run

create extension if not exists pgcrypto;

-- ========== CLIENTES ==========
create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  titular_nome text not null,
  razao_social text,
  cnpj_cpf text,
  email text,
  telefone text,
  cpf text,
  data_nascimento date,
  produto text,               -- Saúde / Vida / Consórcio
  plano_nome text,             -- nome comercial do plano (ex: Amil Black)
  numero_carteirinha text,
  vendedor text,
  valor_por_beneficiario numeric(12,2),
  valor_contrato_total numeric(12,2),
  bonus_parcela4 numeric(12,2) default 0,
  data_inclusao date,
  vigencia_inicio date,
  vigencia_fim date,
  data_fechamento date,        -- usada no cálculo de comissão (parcelas)
  ultima_revisao date,
  status text default 'Ativo', -- Ativo / Cancelado
  dados_bancarios jsonb,        -- {banco, agencia, conta, tipo_conta, pix}
  observacoes text,
  criado_por text,
  criado_em timestamptz default now()
);

create table if not exists dependentes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  nome text not null,
  cpf text,
  data_nascimento date,
  numero_carteirinha text,
  valor_beneficiario numeric(12,2),
  criado_em timestamptz default now()
);

-- ========== TAREFAS / DEMANDAS / INCLUSÕES / EXCLUSÕES ==========
create table if not exists tarefas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'Tarefa',  -- Tarefa / Demanda / Inclusão / Exclusão
  titulo text not null,
  descricao text,
  cliente_id uuid references clientes(id) on delete set null,
  beneficiario_nome text,
  responsavel text,
  data_vencimento date,
  status text default 'Pendente',        -- Pendente / Em andamento / Concluída
  criado_por text,
  criado_em timestamptz default now()
);

-- ========== REEMBOLSOS ==========
create table if not exists reembolsos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  beneficiario_nome text,
  descricao text,
  valor_solicitado numeric(12,2),
  data_solicitacao date,
  status text default 'Solicitado', -- Solicitado / Em análise / Aprovado / Pago / Negado
  observacoes text,
  criado_por text,
  criado_em timestamptz default now()
);

-- ========== AGENDAMENTOS (consultas / exames) ==========
create table if not exists agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  beneficiario_nome text,
  tipo text default 'Consulta',   -- Consulta / Exame
  especialidade text,
  data_hora timestamptz,
  local text,
  status text default 'Agendado', -- Agendado / Realizado / Cancelado
  observacoes text,
  criado_por text,
  criado_em timestamptz default now()
);

-- ========== FUNIL COMERCIAL ==========
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  nome text,
  empresa text,
  produto text,
  vendedor text,
  valor_estimado numeric(12,2),
  origem text,
  etapa text default 'Qualificação',
  observacoes text,
  criado_por text,
  criado_em timestamptz default now()
  -- nota: quantidade_vidas, operadora, data_ganho, motivo_perda, etapa_atualizada_em
  -- e categoria_plano (2026-10-07) foram adicionadas depois via ALTER TABLE direto no
  -- Supabase (migrações pontuais, não refletidas neste arquivo de referência).
);

-- ========== PÓS-VENDA (interações) ==========
create table if not exists interacoes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  cliente_nome text,
  data date,
  canal text,
  tipo text,
  nota text,
  autor text,
  criado_em timestamptz default now()
);

-- ========== PARÂMETROS ==========
create table if not exists params (
  id int primary key default 1,
  taxa_imposto numeric(6,4) default 0.085,
  percentual_vitalicio numeric(6,4) default 0.02,
  parcelas_cheias int default 3,
  meta_mensal_padrao numeric(12,2) default 0,
  constraint params_singleton check (id = 1)
);
insert into params (id) values (1) on conflict (id) do nothing;

-- ========== SEGURANÇA (Row Level Security) ==========
-- Qualquer pessoa AUTENTICADA (login feito) pode ler/gravar.
-- Ninguém sem login acessa nada. Ajuste depois se quiser permissões mais finas por pessoa.
alter table clientes enable row level security;
alter table dependentes enable row level security;
alter table tarefas enable row level security;
alter table reembolsos enable row level security;
alter table agendamentos enable row level security;
alter table leads enable row level security;
alter table interacoes enable row level security;
alter table params enable row level security;

create policy "auth read clientes" on clientes for select using (auth.role() = 'authenticated');
create policy "auth write clientes" on clientes for insert with check (auth.role() = 'authenticated');
create policy "auth update clientes" on clientes for update using (auth.role() = 'authenticated');
create policy "auth delete clientes" on clientes for delete using (auth.role() = 'authenticated');

create policy "auth all dependentes" on dependentes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all tarefas" on tarefas for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all reembolsos" on reembolsos for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all agendamentos" on agendamentos for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all leads" on leads for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all interacoes" on interacoes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all params" on params for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ========== DADOS DE EXEMPLO (apague quando cadastrar os reais) ==========
insert into clientes (titular_nome, razao_social, cnpj_cpf, email, telefone, cpf, data_nascimento, produto, plano_nome, numero_carteirinha, vendedor, valor_por_beneficiario, valor_contrato_total, data_inclusao, vigencia_inicio, data_fechamento, status, criado_por)
values (
  'João Ricardo Almeida (exemplo — apague)', 'Almeida Comércio Ltda', '12.345.678/0001-90',
  'joao@exemplo.com', '(11) 99999-0000', '123.456.789-00', '1985-03-22',
  'Saúde', 'Amil Black', '0001234567', 'Alana',
  2450.00, 2450.00, '2026-06-10', '2026-06-10', '2026-06-10', 'Ativo', 'One Plus'
);

-- ===================================================================
-- Migração aplicada em 2026-09-10 (recursos: múltiplos titulares,
-- endereço/CEP, vigência 12/24 meses, reajuste, tarefas do funil,
-- meta de vendas mensal). Já executada em produção via SQL Editor.
-- ===================================================================

-- Titulares adicionais / dependentes
alter table dependentes add column if not exists tipo text not null default 'Dependente';

-- Endereco em clientes (CEP automatico)
alter table clientes add column if not exists cep text;
alter table clientes add column if not exists endereco_rua text;
alter table clientes add column if not exists endereco_numero text;
alter table clientes add column if not exists endereco_complemento text;
alter table clientes add column if not exists endereco_bairro text;
alter table clientes add column if not exists endereco_cidade text;
alter table clientes add column if not exists endereco_uf text;

-- Vigencia 12/24 meses
alter table clientes add column if not exists duracao_contrato_meses int default 12;

-- Reajuste
alter table clientes add column if not exists percentual_reajuste numeric(6,2);
alter table clientes add column if not exists data_ultimo_reajuste date;

-- Tarefas ligadas ao funil, com data e hora e canal
alter table tarefas add column if not exists lead_id uuid references leads(id) on delete cascade;
alter table tarefas add column if not exists vencimento_em timestamptz;
alter table tarefas add column if not exists canal text;

-- Meta de vendas (contagem) no funil
alter table params add column if not exists meta_vendas_mensal int default 0;


-- ===================================================================
-- Migração 2026-09-10 (parte 2): tabelas que o app.js já usa
-- (metas mensais, implantação e equipe) mas que faltavam neste
-- schema.sql — e a coluna que liga um cliente ao lead que o originou.
-- Todos os comandos abaixo são seguros de rodar de novo (idempotentes).
-- ===================================================================

-- Liga o cliente ao negócio do funil que deu origem a ele
alter table clientes add column if not exists lead_id uuid references leads(id) on delete set null;

-- ========== METAS MENSAIS (meta de vendas em R$, editável mês a mês) ==========
create table if not exists metas_mensais (
    id uuid primary key default gen_random_uuid(),
    mes text not null unique,       -- formato "AAAA-MM"
  valor_meta numeric(12,2) default 0,
    criado_em timestamptz default now()
  );

-- ========== IMPLANTAÇÃO (checklist pós-fechamento de cada negócio ganho) ==========
create table if not exists implantacoes (
    id uuid primary key default gen_random_uuid(),
    lead_id uuid references leads(id) on delete cascade,
    responsavel text default 'Kelly',
    documentos_solicitados boolean default false,
    subiu_operadora boolean default false,
    implantacao_confirmada boolean default false,
    boleto_mes_referencia text,
    observacoes text,
    criado_por text,
    criado_em timestamptz default now()
  );

-- ========== EQUIPE (nome ⇄ e-mail de login, usado para saber quem está logado) ==========
create table if not exists equipe (
    id uuid primary key default gen_random_uuid(),
    nome text not null unique,
    email text,
    criado_em timestamptz default now()
  );

alter table metas_mensais enable row level security;
alter table implantacoes enable row level security;
alter table equipe enable row level security;

create policy "auth all metas_mensais" on metas_mensais for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all implantacoes" on implantacoes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all equipe" on equipe for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');


-- ===================================================================
-- Migração 2026-09-10 (parte 3): quadro kanban de tarefas + tarefas
-- concluídas somem da lista/kanban automaticamente após 10 dias.
-- ===================================================================

-- Guarda quando a tarefa foi marcada como concluída, para o sistema
-- saber quando escondê-la (10 dias depois). Fica null se a tarefa
-- não está concluída, ou se foi concluída antes desta atualização.
alter table tarefas add column if not exists concluido_em timestamptz;


-- ===================================================================
-- Migração 2026-09-11 (parte 4): tabela de preços negociada por
-- cliente (por ano de vigência, com as categorias/faixas etárias
-- contratadas) + histórico de reajustes anuais aplicados a cada
-- cliente. Cada cliente/empresa/pessoa física tem sua própria tabela
-- (não é um catálogo compartilhado por operadora/ano), e clientes
-- diferentes podem ter categorias diferentes mesmo na mesma
-- operadora/plano.
-- ===================================================================

-- Categoria contratada (ex: Enfermaria, Quarto, Apartamento) pelo
-- titular e por cada dependente — cada um pode estar em uma categoria
-- diferente dentro da mesma tabela do cliente.
alter table clientes add column if not exists categoria_contratada text;
alter table dependentes add column if not exists categoria_contratada text;

-- Uma linha por cliente + ano de vigência. "tabela" guarda o grid
-- completo categoria → faixa etária → valor, em jsonb, ex:
-- { "Enfermaria": { "0 a 18 anos": 450.00, "19 a 23 anos": 520.00, ... },
--   "Quarto": { ... } }
create table if not exists tabelas_precos_cliente (
    id uuid primary key default gen_random_uuid(),
    cliente_id uuid references clientes(id) on delete cascade,
    ano_vigencia int not null,
    operadora text,
    tabela jsonb not null default '{}'::jsonb,
    observacoes text,
    criado_por text,
    criado_em timestamptz default now(),
    unique(cliente_id, ano_vigencia)
  );

-- Um registro por reajuste anual aplicado a um cliente: só o índice
-- percentual é digitado — o sistema aplica sobre a tabela vigente e
-- gera a tabela do ano seguinte automaticamente, preservando as
-- tabelas anteriores intactas (histórico completo, ano a ano).
create table if not exists historico_reajustes (
    id uuid primary key default gen_random_uuid(),
    cliente_id uuid references clientes(id) on delete cascade,
    data_reajuste date not null default current_date,
    indice_percentual numeric(7,3) not null,
    tabela_anterior_id uuid references tabelas_precos_cliente(id) on delete set null,
    tabela_nova_id uuid references tabelas_precos_cliente(id) on delete set null,
    valor_total_antes numeric(12,2),
    valor_total_depois numeric(12,2),
    observacoes text,
    criado_por text,
    criado_em timestamptz default now()
  );

alter table tabelas_precos_cliente enable row level security;
alter table historico_reajustes enable row level security;
create policy "auth all tabelas_precos_cliente" on tabelas_precos_cliente for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth all historico_reajustes" on historico_reajustes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');


-- ===================================================================
-- Migração 2026-09-11 (parte 5): botão de concluir implantação (some
-- da aba Implantação quando vira cliente) + controle mensal de envio
-- de boleto recorrente por cliente.
-- ===================================================================

-- Corrige bug: o app.js já usa o campo "boas_vindas_enviada" (checkbox
-- que só aparece quando a implantação está pronta), mas essa coluna
-- nunca foi criada em nenhuma migração anterior.
alter table implantacoes add column if not exists boas_vindas_enviada boolean default false;

-- Marca que a implantação foi concluída — a partir daí ela some da
-- aba Implantação (o negócio continua "Ganho" no funil e o cadastro
-- continua existindo normalmente em Clientes).
alter table implantacoes add column if not exists concluida boolean default false;
alter table implantacoes add column if not exists concluida_em timestamptz;

-- ========== BOLETO MENSAL (clientes que recebem envio recorrente de boleto) ==========
-- boleto_ativo: liga/desliga o serviço de envio de boleto para o cliente.
-- boleto_dia_vencimento: dia do mês (1 a 31) em que o boleto desse cliente vence — cada
-- cliente pode ter um dia diferente.
alter table clientes add column if not exists boleto_ativo boolean default false;
alter table clientes add column if not exists boleto_dia_vencimento int;

-- Um registro por cliente + mês de referência (formato "AAAA-MM"), recriado todo mês
-- automaticamente pela tela (não precisa cadastrar nada com antecedência) — guarda se o
-- boleto daquele mês já foi enviado, preservando o histórico dos meses anteriores.
create table if not exists boletos_clientes (
    id uuid primary key default gen_random_uuid(),
    cliente_id uuid references clientes(id) on delete cascade,
    mes_referencia text not null,
    data_vencimento date,
    enviado boolean default false,
    enviado_em timestamptz,
    observacoes text,
    criado_por text,
    criado_em timestamptz default now(),
    unique(cliente_id, mes_referencia)
  );

alter table boletos_clientes enable row level security;
create policy "auth all boletos_clientes" on boletos_clientes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ========== Migração 2026-09-11 (parte 6): plano anterior, coparticipação e CARÊNCIAS ==========
-- Campos novos no cadastro do cliente (aba Implantação / Clientes):
-- plano_atual_tem / plano_atual_nome: se o cliente já tinha plano de saúde antes e qual.
-- compra_carencias / coparticipacao: sim ou não.
-- carencia_modelo_id + carencia_categoria: qual "quadro de carências" (modelo) e qual
-- faixa/coluna daquele quadro se aplica a esse cliente — usados para calcular
-- automaticamente a data em que cada carência termina, a partir da vigência (início).
alter table clientes add column if not exists plano_atual_tem boolean;
alter table clientes add column if not exists plano_atual_nome text;
alter table clientes add column if not exists compra_carencias boolean;
alter table clientes add column if not exists coparticipacao boolean;
alter table clientes add column if not exists carencia_modelo_id uuid;
alter table clientes add column if not exists carencia_categoria text;

-- Modelos de carência: cada linha é um "quadro" tipo o da Porto Seguro (Linha P) — nome,
-- operadora, as colunas (categorias, ex: "10 a 29 vidas") e as linhas (itens/procedimentos,
-- cada um com a carência em dias/meses por coluna) ficam guardados como JSON, editáveis
-- pela tela Parâmetros > Modelos de carência.
create table if not exists carencia_modelos (
    id uuid primary key default gen_random_uuid(),
    nome text not null,
    operadora text,
    categorias jsonb not null default '[]'::jsonb,
    itens jsonb not null default '[]'::jsonb,
    criado_por text,
    criado_em timestamptz default now()
  );

alter table carencia_modelos enable row level security;
create policy "auth all carencia_modelos" on carencia_modelos for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Semente: já deixa cadastrado o quadro da Porto Seguro (Linha P) que o Henrique mandou de
-- exemplo, pra não precisar digitar tudo de novo na tela. Observação: como a "vigência
-- (início)" do cliente é só a data (sem hora), toda célula "24 horas" do quadro original
-- foi guardada como "1 dia" — o resultado da data de liberação é idêntico, só muda o rótulo.
insert into carencia_modelos (nome, operadora, categorias, itens)
select 'Porto Seguro — Linha P', 'Porto Seguro',
  '["03 a 09 vidas (dentro do prazo)","10 a 29 vidas (dentro do prazo)","Fora do prazo (03 a 9 vidas)","Redução 01","Redução 02"]'::jsonb,
  $json$[
    {"nome":"Urgência e Emergência","unidade":"dias","valores":[1,1,1,1,0]},
    {"nome":"Consultas, exames simples e pequenas cirurgias (porte anestésico zero) em ambulatório","unidade":"dias","valores":[15,15,15,1,0]},
    {"nome":"Terapias especiais","unidade":"dias","valores":[180,180,180,180,180]},
    {"nome":"Exames especiais","unidade":"dias","valores":[180,0,180,60,0]},
    {"nome":"Internações clínicas e/ou cirúrgicas, inclusive psiquiátricas","unidade":"dias","valores":[180,0,180,60,0]},
    {"nome":"Parto a termo","unidade":"dias","valores":[300,300,300,300,300]},
    {"nome":"Terapias Simples e Fisioterapia","unidade":"dias","valores":[90,90,90,60,60]},
    {"nome":"CPT - doenças e lesões preexistentes","unidade":"meses","valores":[24,24,24,24,24]}
  ]$json$::jsonb
where not exists (select 1 from carencia_modelos where nome = 'Porto Seguro — Linha P');

-- ========== FUNIL ESTILO PIPEDRIVE ==========
-- Campos que o app.js já usa em "leads" mas que faltavam aqui (foram criados direto no
-- Supabase em algum momento) — adiciono de forma segura (if not exists) pra o schema.sql
-- voltar a refletir o banco real, sem risco pra quem já tiver essas colunas.
alter table leads add column if not exists quantidade_vidas int;
alter table leads add column if not exists operadora text;
alter table leads add column if not exists data_ganho date;

-- Novidades do funil: probabilidade (override manual, padrão vem da etapa no app),
-- motivo da perda e data da última movimentação de etapa (usada pro selo de "negócio parado").
alter table leads add column if not exists probabilidade numeric(5,2);
alter table leads add column if not exists motivo_perda text;
alter table leads add column if not exists etapa_atualizada_em timestamptz default now();

-- Notas do negócio (painel de detalhes, estilo Pipedrive) — separado das tarefas/atividades.
create table if not exists lead_notas (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  texto text not null,
  autor text,
  criado_em timestamptz default now()
);
alter table lead_notas enable row level security;
create policy "auth all lead_notas" on lead_notas for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ========== BOLETOS: anexos, data de envio e conferência ==========
alter table boletos_clientes add column if not exists data_envio_planejada date;
alter table boletos_clientes add column if not exists valor_boleto numeric(12,2);
alter table boletos_clientes add column if not exists boleto_arquivo_path text;
alter table boletos_clientes add column if not exists demonstrativo_arquivo_path text;
alter table boletos_clientes add column if not exists conferido boolean default false;

-- Bucket privado pra guardar os PDFs do boleto e do demonstrativo analítico
-- (só quem estiver logado consegue subir/ver — mesma regra das tabelas).
insert into storage.buckets (id, name, public)
values ('boletos', 'boletos', false)
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'auth all boletos storage') then
    create policy "auth all boletos storage" on storage.objects for all
      using (bucket_id = 'boletos' and auth.role() = 'authenticated')
      with check (bucket_id = 'boletos' and auth.role() = 'authenticated');
  end if;
end $$;

-- ========== CLIENTES: responsável financeiro (quem recebe o boleto) ==========
alter table clientes add column if not exists responsavel_financeiro text;

-- ========== DEPENDENTES: vínculo com o titular responsável ==========
-- Contratos com mais de um titular (ex: sócios de uma mesma empresa) — cada dependente
-- pode estar ligado a um "Titular adicional" específico (outra linha desta mesma tabela)
-- em vez de ficar só embaixo do titular principal do cadastro. Nulo = titular principal.
alter table dependentes add column if not exists titular_ref_id uuid references dependentes(id) on delete set null;

-- ========== CLIENTES: link da pasta no Drive ==========
alter table clientes add column if not exists drive_link text;

-- ========== PRÉ-CADASTRO NA IMPLANTAÇÃO + RG ==========
-- O negócio só vira "Cliente" de verdade depois do onboard (ver ESTAGIO_ONBOARD no app.js).
-- Antes disso, RG/CPF/dependentes/plano ficam guardados aqui (rascunho), sem criar linha em
-- "clientes" — assim a Kelly já recebe e organiza os documentos durante a implantação, sem
-- correr o risco de cadastrar um cliente que a operadora ainda pode negar.
alter table clientes add column if not exists rg text;
alter table implantacoes add column if not exists pre_cadastro jsonb;

-- ========== FINANCEIRO (acesso restrito no app a Henrique e Kelly) ==========
alter table clientes add column if not exists baixado_financeiro boolean default false;
alter table clientes add column if not exists baixado_financeiro_em timestamptz;

create table if not exists comissoes_recebidas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  valor numeric(12,2) not null,
  data_recebimento date,
  mes_referencia text,
  observacoes text,
  arquivo_path text,
  criado_por text,
  criado_em timestamptz default now()
);
alter table comissoes_recebidas enable row level security;
create policy "auth all comissoes_recebidas" on comissoes_recebidas for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

insert into storage.buckets (id, name, public)
values ('financeiro', 'financeiro', false)
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'auth all financeiro storage') then
    create policy "auth all financeiro storage" on storage.objects for all
      using (bucket_id = 'financeiro' and auth.role() = 'authenticated')
      with check (bucket_id = 'financeiro' and auth.role() = 'authenticated');
  end if;
end $$;

-- ========== FINANCEIRO: comissionamento (300% em até 3 parcelas cheias + vitalício opcional) ==========
-- Vitalício varia contrato a contrato (às vezes não tem, e o % pode variar às vezes),
-- por isso fica editável aqui em vez de fixo — diferente do padrão global em "params".
alter table clientes add column if not exists comissao_vitalicio boolean default false;
alter table clientes add column if not exists comissao_vitalicio_pct numeric(5,2) default 2;

-- Cada lançamento de comissão agora identifica a qual parcela pertence (1, 2, 3 ou Vitalício) —
-- em alguns contratos só vêm 2 parcelas cheias em vez de 3, por isso isso também é manual.
alter table comissoes_recebidas add column if not exists parcela text;

-- ========== FUNIL: contato, idades e documentos (out/2026) ==========
-- (mesmo conteúdo de migracao-funil-2026-10.sql)
-- 1) Contato e idades no negócio (funil comercial)
alter table leads add column if not exists email text;
alter table leads add column if not exists telefone text;
alter table leads add column if not exists idades jsonb default '[]'::jsonb;

-- 2) Documentos do negócio (propostas, cotações enviadas)
create table if not exists lead_anexos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  nome_arquivo text not null,
  path text not null,
  tamanho bigint,
  tipo text,
  criado_por text,
  criado_em timestamptz default now()
);
alter table lead_anexos enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'lead_anexos' and policyname = 'auth all lead_anexos') then
    create policy "auth all lead_anexos" on lead_anexos for all
      using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
end $$;

-- 3) Pasta privada para os arquivos (só quem está logado vê)
insert into storage.buckets (id, name, public)
values ('leads', 'leads', false)
on conflict (id) do nothing;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'auth all leads storage') then
    create policy "auth all leads storage" on storage.objects for all
      using (bucket_id = 'leads' and auth.role() = 'authenticated')
      with check (bucket_id = 'leads' and auth.role() = 'authenticated');
  end if;
end $$;

-- ========== Tabela comercializada na implantação (out/2026) ==========
alter table tabelas_precos_cliente add column if not exists lead_id uuid references leads(id) on delete set null;
alter table tabelas_precos_cliente alter column cliente_id drop not null;
create index if not exists tabelas_precos_cliente_lead_idx on tabelas_precos_cliente(lead_id);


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


-- ========== PLAYBOOK DE PROSPECÇÃO (dez/2026) ==========
-- Cliente ideal, cadência de 14 dias e objeções. Pensado para depois enviar pelo sistema (Twilio).
create table if not exists playbook (
  id uuid primary key default gen_random_uuid(),
  secao text not null check (secao in ('icp','cadencia','objecoes')),
  ordem int default 0,
  canal text,
  dia int,
  titulo text not null,
  texto text not null,
  criado_por text,
  criado_em timestamptz default now()
);
alter table playbook enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'playbook' and policyname = 'auth all playbook') then
    create policy "auth all playbook" on playbook for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
end $$;

insert into playbook (secao, ordem, canal, dia, titulo, texto)
select v.* from (values
  ('icp',1,'Perfil',null::int,'Perfil A — porte Ultra (contas grandes)','Empresas de São Paulo e Grande SP com 50 vidas ou mais (ou mensalidade do plano acima de R$ 20 mil).
Decisor: sócio, CEO ou diretor financeiro. RH/DP influencia, mas raramente decide sozinho.
Abordagem: personalizada, com pesquisa prévia da empresa e contato pelo decisor no LinkedIn + telefone.
Meta: 1 contrato desse porte a cada 3 a 6 meses. Um deles vale quase 3 meses de meta.'),
  ('icp',2,'Perfil',null::int,'Perfil B — volume (ticket médio ~R$ 3.500)','Empresas com 10 a 49 vidas, faturamento de R$ 500 mil a R$ 10 milhões, em São Paulo e Grande SP.
Decisor: sócio ou responsável pelo RH/DP.
Abordagem: cadência de 14 dias (aba Cadência), 30 abordagens por dia das 10h às 11h.
Meta: 4 a 5 vendas por mês de jan a mar; 8 a 9 por mês de abr a jun.'),
  ('icp',3,'Sinais',null::int,'Sinais de compra (priorize quem tem)','- Aniversário do contrato nos próximos 60 a 90 dias
- Reajuste alto recente (o reajuste pode chegar a 30–40%)
- Empresa contratando ou abrindo nova unidade
- Ainda sem plano empresarial, ou com plano pequeno que ficou caro
- Reclamação de rede, reembolso ou atendimento do plano atual'),
  ('icp',4,'LinkedIn',null::int,'Onde encontrar (filtros do LinkedIn)','Localização: São Paulo e Grande São Paulo
Tamanho: 11–50 e 51–200 funcionários (Perfil A: 51–500)
Cargos: Sócio, CEO, Diretor(a) Financeiro, Diretor(a) Administrativo, Gerente de RH, Head de Pessoas
Setores para começar: tecnologia, serviços profissionais (advocacia, contabilidade, consultoria), indústria, saúde, educação
Dica: salve as buscas e trabalhe a lista de cima para baixo, sem pular dias.'),
  ('icp',5,'Qualificação',null::int,'O que descobrir na primeira conversa','1. Quantas vidas hoje (titulares e dependentes)?
2. Qual operadora e plano?
3. Qual o mês de aniversário do contrato?
4. Quanto pagam por mês hoje?
5. Estão satisfeitos com a rede e o atendimento?
6. Quem decide e quem mais participa da decisão?
Com isso dá para cadastrar a oportunidade no Funil e montar a proposta.'),
  ('cadencia',1,'LinkedIn',1,'Convite de conexão (até 300 caracteres)','Olá, {nome}! Sou o Henrique, da One Plus. Há 8 anos ajudo empresas de São Paulo a pagar menos no plano de saúde sem perder a rede — hoje são mais de 2 mil vidas sob nossa gestão. Vi a {empresa} e acho que faz sentido estarmos conectados.'),
  ('cadencia',2,'LinkedIn',2,'Depois que aceitar o convite','Obrigado por aceitar, {nome}!

Uma pergunta direta: quando é o aniversário do plano de saúde da {empresa}? Pergunto porque é nessa hora que o reajuste pesa — e ele pode chegar a 30–40%.

Na One Plus fazemos uma análise gratuita do contrato atual e mostramos, em números, se dá para economizar mantendo a mesma rede. Já geramos mais de R$ 3 milhões em economia para nossos clientes.

Faz sentido conversarmos 15 minutos esta semana?'),
  ('cadencia',3,'Telefone',4,'Ligação — roteiro','ABERTURA
"Oi, {nome}, aqui é o Henrique, da One Plus. Te mandei uma mensagem no LinkedIn sobre o plano de saúde da {empresa}. Você tem 2 minutos?"

SE CAIR NA RECEPÇÃO
"Bom dia! Quem cuida do plano de saúde dos colaboradores aí na {empresa}? Pode me passar o nome e o melhor horário para falar com essa pessoa?"

PERGUNTAS (escolha 2 ou 3)
- Hoje vocês têm quantas vidas no plano?
- Qual operadora? Estão satisfeitos com a rede?
- Quando é o aniversário do contrato? Como foi o último reajuste?

FECHAMENTO
"Pelo que você me contou, vale a pena eu fazer uma análise do contrato. Você me manda a última fatura e eu te apresento os números em 15 minutos. Quinta às 10h ou sexta às 15h fica melhor?"

Depois da ligação: registre no Funil Comercial e no Registro do dia.'),
  ('cadencia',4,'LinkedIn',6,'Follow-up com caso real','{nome}, compartilho um caso recente: ajudamos uma empresa de [SETOR] com [Nº] vidas a [RESULTADO — ex.: reduzir o custo por vida em X% / conter o reajuste], mantendo a rede que os colaboradores usavam.

Se quiser, te mostro em 15 minutos como ficou e analiso o contrato da {empresa} sem compromisso.

(Use o case da Ultra só depois da autorização do cliente.)'),
  ('cadencia',5,'WhatsApp',9,'Mensagem curta no WhatsApp','Oi, {nome}, tudo bem? Aqui é o Henrique, da One Plus — falamos pelo LinkedIn. Consigo fazer uma análise gratuita do plano de saúde da {empresa} (rede, reajuste e custo por vida). Prefere que eu te mande os pontos por aqui ou marcamos 15 minutos na quinta?'),
  ('cadencia',6,'LinkedIn',14,'Encerramento (sem insistir)','{nome}, imagino que a agenda esteja corrida, então não vou insistir 🙂

Fica só uma dica: o melhor momento para revisar o plano de saúde é 60 dias antes do aniversário do contrato — dá tempo de negociar ou trocar sem correria.

Quando chegar essa época na {empresa}, me chama que faço a análise sem custo.'),
  ('objecoes',1,'Objeção',null::int,'“Já tenho corretor.”','Ótimo, sinal de que vocês cuidam do benefício. Não estou propondo trocar ninguém agora — ofereço uma segunda opinião sobre o contrato. Se estiver tudo certo, você confirma que está no caminho certo; se não, vê em números onde dá para melhorar.'),
  ('objecoes',2,'Objeção',null::int,'“Acabamos de renovar.”','Perfeito, então é a melhor hora para se planejar com calma. Me diz o mês do aniversário que eu volto 60 dias antes com a análise pronta.
(Registre em Contatos futuros com a data.)'),
  ('objecoes',3,'Objeção',null::int,'“Manda por e-mail.”','Mando sim! Para não te mandar algo genérico: quantas vidas são hoje e qual a operadora? Com isso já mando uma comparação específica para a {empresa}.'),
  ('objecoes',4,'Objeção',null::int,'“Está caro / não temos orçamento.”','Justamente por isso vale a análise: o objetivo não é aumentar custo, é reduzir o custo por vida ou segurar o próximo reajuste. Se não houver economia, eu mesmo te digo para manter o que tem.'),
  ('objecoes',5,'Objeção',null::int,'“Não tenho tempo.”','Entendo. São 15 minutos e eu preparo tudo antes — você só confirma os números. Se preferir, me manda a última fatura por aqui e eu te devolvo o resumo por escrito.'),
  ('objecoes',6,'Objeção',null::int,'“Quem cuida disso é o RH.”','Faz sentido. Quem seria a pessoa certa no RH? Posso dizer que conversamos e que você achou válido olhar os números?')
) as v(secao, ordem, canal, dia, titulo, texto)
where not exists (select 1 from playbook);

-- Plano 2027: cliente ideal e roteiro entregues (para revisão)
update plano_tarefas set status = 'Em andamento' where status = 'A fazer' and titulo in (
  'Definir o cliente ideal: faturamento R$500 mil a R$30 mi, nº de vidas, região',
  'Roteiro de abordagem + sequência de follow-up (LinkedIn, WhatsApp, telefone)');

select 'playbook ok' as resultado, (select count(*) from playbook) as itens;


-- ========== PROSPECÇÃO: ligações separadas do digital (dez/2026) ==========
-- Rotina: 10h-11h LinkedIn/WhatsApp · 14h-15h ligações (14h-16h a partir de abril). Já rodado no Supabase em 20/12/2026.
alter table prospeccao_diaria add column if not exists ligacoes int default 0;
alter table prospeccao_diaria add column if not exists ligacoes_atendidas int default 0;
alter table prospeccao_diaria add column if not exists horario_ligacoes text;

update organograma set rotina = '10h-11h prospecção digital (LinkedIn e WhatsApp) · 14h-15h ligações (14h-16h a partir de abril) · revisão diária do painel (15 min) · reunião com a Kelly às sextas · fechamento do DRE no 1º dia útil'
where nome = 'Henrique';
update organograma set kpis = replace(kpis, 'Abordagens por dia (meta 30)', 'Abordagens digitais por dia (meta 30)
Ligações por dia e % atendidas')
where nome = 'Henrique' and kpis like '%Abordagens por dia (meta 30)%';

update plano_tarefas set titulo = 'Rotina rodando: 10h-11h LinkedIn/WhatsApp (30 abordagens) + 14h-15h ligações'
where titulo = 'Rotina rodando: 30 abordagens por dia, das 10h às 11h';
update plano_tarefas set titulo = 'Agenda-padrão no Google Agenda: 10h-11h prospecção digital, 14h-15h ligações, treino, tempo com Deus, revisão semanal'
where titulo like 'Agenda-padrão no Google Agenda%';

update playbook set texto = replace(texto, '30 abordagens por dia das 10h às 11h.', '30 abordagens digitais das 10h às 11h + ligações das 14h às 15h.')
where secao = 'icp' and ordem = 2;

select 'ligacoes ok' as resultado,
  (select count(*) from information_schema.columns where table_name = 'prospeccao_diaria' and column_name in ('ligacoes','ligacoes_atendidas','horario_ligacoes')) as colunas,
  (select rotina from organograma where nome = 'Henrique') as rotina;
