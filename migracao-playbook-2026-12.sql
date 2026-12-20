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
