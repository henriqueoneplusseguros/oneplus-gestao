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
