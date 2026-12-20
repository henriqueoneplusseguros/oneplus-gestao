(function(){
"use strict";

/* ================= SETUP ================= */
var cfg = window.ONEPLUS_CONFIG || {};
if(!cfg.SUPABASE_URL || cfg.SUPABASE_URL.indexOf("COLE_AQUI") === 0){
  document.body.innerHTML = '<div style="max-width:520px;margin:80px auto;font-family:sans-serif;padding:24px;border:1px solid #ddd;border-radius:12px;">' +
        '<h2>Falta configurar</h2>' +
    '<p>Abra o arquivo <code>config.js</code> e cole a Project URL e a anon public key do seu projeto Supabase (Settings &gt; API). Depois recarregue esta página.</p></div>';
  return;
}
var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

var TEAM = ["Henrique","Alana","Agatha","Kelly"];
var VENDEDORES = ["Henrique","Kelly","Alana"];
var PRODUTOS = ["Saúde","Vida","Consórcio"];
var ETAPAS = ["Qualificação","Primeiro Contato","Proposta Enviada","Negociação","Ganho","Perdido"];
var LIMITE_DIAS_PARADO = 14; // acima disso o cartão ganha o selo de "negócio parado"
var MOTIVOS_PERDA = ["Preço","Concorrência","Sem retorno do cliente","Desistiu","Desistência após fechamento (durante a implantação)","Recusa da operadora (sem solução)","Outro"];
var OPERADORAS = ["Omint","Care Plus","Amil","SulAmérica","Bradesco","NotreDame","Prevent Sênior","MedSênior","Porto Seguro","Seguros Unimed","São Cristóvão","Ever","Alice","Outros"];
var CANAIS = ["WhatsApp","Ligação","E-mail","Presencial"];
var CANAIS_TAREFA = ["Ligar","Reunião","WhatsApp","E-mail","Outro"];
var ATIVIDADE_ICON = {"Ligar":"📞","Reunião":"🤝","WhatsApp":"💬","E-mail":"✉️","Outro":"•"};
var TIPOS_TITULARIDADE = ["Dependente","Titular adicional"];
var TIPOS_INTERACAO = ["Conteúdo educativo","Agendamento de consulta/exame","Ajuda com reembolso","Pedido de indicação","Aviso de renovação/revisão","Outro"];
var TIPOS_TAREFA = ["Tarefa","Demanda","Inclusão","Exclusão"];
var STATUS_TAREFA = ["Pendente","Em andamento","Concluída"];
var STATUS_REEMBOLSO = ["Solicitado","Em análise","Aprovado","Pago","Negado"];
var TIPOS_AGENDAMENTO = ["Consulta","Exame"];
var STATUS_AGENDAMENTO = ["Agendado","Realizado","Cancelado"];
var ANS_BANDS = [
  {max:18, label:"0 a 18 anos"},{max:23, label:"19 a 23 anos"},{max:28, label:"24 a 28 anos"},
  {max:33, label:"29 a 33 anos"},{max:38, label:"34 a 38 anos"},{max:43, label:"39 a 43 anos"},
  {max:48, label:"44 a 48 anos"},{max:53, label:"49 a 53 anos"},{max:58, label:"54 a 58 anos"},
  {max:Infinity, label:"59 anos ou mais"}
];
var CONTENT_TEMPLATES = {
  "Como funciona a coparticipação do plano": "Oi {nome}! Passando para explicar rapidinho: coparticipação é quando você paga uma parte pequena de alguns procedimentos (geralmente consultas e exames), o que ajuda a manter a mensalidade do seu plano mais baixa. Qualquer dúvida sobre o seu plano específico, é só chamar 😊",
  "Como usar o aplicativo da operadora": "Oi {nome}! Você já usa o aplicativo do seu plano? Nele dá pra achar médicos credenciados perto de você, ver sua carteirinha digital e acompanhar reembolsos. Se quiser, te ajudo a configurar — é rapidinho.",
  "Benefícios e descontos disponíveis no plano": "Oi {nome}! Seu plano tem alguns benefícios que muita gente não usa — descontos em farmácia e check-ups preventivos, por exemplo. Quer que eu te mande a lista completa do seu plano?",
  "Como economizar nos custos do plano de saúde": "Oi {nome}! De tempos em tempos vale revisar o plano de saúde — às vezes existe uma opção com cobertura parecida e mensalidade menor. Quer que eu dê uma olhada no seu caso?",
  "Como agendar consulta/exame pelo app": "Oi {nome}! Lembrando que dá pra agendar consulta e exame direto pelo app do seu plano, sem precisar ligar. Se preferir, também posso agendar pra você — é só me chamar com a especialidade que precisa.",
  "Lembrete: hora de revisar o plano (2 anos)": "Oi {nome}! Já faz um tempinho desde a última revisão do seu plano, e o reajuste anual pode pesar bastante com o tempo. Vamos agendar 15 minutinhos para eu revisar as opções e ver se dá pra economizar?",
  "Pedido de indicação": "Oi {nome}! Fico muito feliz em poder cuidar da sua saúde. Se souber de alguém (amigo, familiar ou empresa) que também precise de um plano de saúde, vida ou consórcio, me manda o contato — cuido com todo o carinho, igual cuido do seu 🙏"
};

var state = {
  session: null,
  tab: "painel",
    clientes: [], dependentes: [], tarefas: [], reembolsos: [], agendamentos: [], leads: [], interacoes: [], metas_mensais: [], implantacoes: [], equipe: [], tabelas_precos_cliente: [], historico_reajustes: [], boletos_clientes: [], carencia_modelos: [], lead_notas: [], comissoes_recebidas: [], lead_anexos: [], lead_eventos: [], operadoras_central: [], consorcio_leads: [], consorcio_tarefas: [], consorcio_notas: [], lancamentos_financeiros: [], saldos_caixa: [], plano_tarefas: [], plano_caminhos: [], prospeccao_diaria: [], organograma: [], playbook: [], perfil: null, acessoNome: null,
  params: {taxa_imposto:0.085, percentual_vitalicio:0.02, parcelas_cheias:3, meta_mensal_padrao:0, meta_vendas_mensal:0},
  loading: true
};

/* ================= helpers: datas / dinheiro ================= */
function pad2(n){return (n<10?"0":"")+n;}
function todayISO(){var d=new Date(); return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());}
function parseISO(s){ if(!s) return null; var p=String(s).slice(0,10).split("-"); return new Date(parseInt(p[0]),parseInt(p[1])-1,parseInt(p[2]||1)); }
function monthKeyFromISO(s){ if(!s) return null; var p=String(s).slice(0,10).split("-"); return p[0]+"-"+p[1]; }
function monthKeyAdd(mk,n){ var p=mk.split("-"); var y=parseInt(p[0]), m=parseInt(p[1])-1+n; y+=Math.floor(m/12); m=((m%12)+12)%12; return y+"-"+pad2(m+1); }
function monthLabel(mk){ var p=mk.split("-"); var names=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"]; return names[parseInt(p[1])-1]+"/"+p[0]; }
/* Data de vencimento de um "dia do mês" (1-31) dentro do mês mk ("AAAA-MM") — se o mês não
   tiver esse dia (ex: dia 31 em fevereiro), usa o último dia do mês. */
function vencimentoDoMes(mk, dia){
  if(!mk || !dia) return null;
  var p = mk.split("-"); var y=parseInt(p[0],10), m=parseInt(p[1],10)-1;
  var ultimoDia = new Date(y, m+1, 0).getDate();
  var d = Math.min(parseInt(dia,10)||1, ultimoDia);
  return y+"-"+pad2(m+1)+"-"+pad2(d);
}
function fmtMoney(v){ v = v||0; var neg = v<0; v=Math.abs(v); var s = v.toFixed(2).replace(".",","); var parts=s.split(","); parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,"."); return (neg?"-":"")+"R$ "+parts[0]+","+parts[1]; }
function fmtPct(v){ return (v*100).toFixed(1).replace(".",",")+"%"; }
/* Aceita valores digitados no formato brasileiro (1.876,29 ou 1876,29 ou 1876.29) e devolve number. */
function parseMoneyBR(str){
  if(str==null) return 0;
  str = String(str).trim();
  if(!str) return 0;
  str = str.replace(/[^\d,.\-]/g,"");
  if(str.indexOf(",")>=0){ str = str.replace(/\./g,"").replace(",","."); }
  var v = parseFloat(str);
  return isNaN(v) ? 0 : v;
}
function moneyDisplay(v){ if(v==null || v==="" || isNaN(v)) return ""; return fmtMoney(v).replace("R$ ",""); }
/* Máscara de CNPJ (00.000.000/0000-00) e CPF (000.000.000-00) — formata enquanto digita,
   sempre a partir só dos dígitos (cola de qualquer jeito que a pessoa digitar/colar). */
function maskCNPJ(v){
  var d = String(v||"").replace(/\D/g,"").slice(0,14);
  d = d.replace(/^(\d{2})(\d)/,"$1.$2");
  d = d.replace(/^(\d{2})\.(\d{3})(\d)/,"$1.$2.$3");
  d = d.replace(/\.(\d{3})(\d)/,".$1/$2");
  d = d.replace(/(\d{4})(\d)/,"$1-$2");
  return d;
}
function maskCPF(v){
  var d = String(v||"").replace(/\D/g,"").slice(0,11);
  d = d.replace(/(\d{3})(\d)/,"$1.$2");
  d = d.replace(/(\d{3})(\d)/,"$1.$2");
  d = d.replace(/(\d{3})(\d{1,2})$/,"$1-$2");
  return d;
}
/* UUID v4 gerado no navegador — usado pra já saber o id de um dependente/titular antes de
   salvar, assim um dependente pode referenciar o titular adicional dele no mesmo lote de
   inserção (crypto.randomUUID quando existe, senão um gerador simples de reserva). */
function genUUID(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){
    var r = Math.random()*16|0, v = c==='x'?r:(r&0x3|0x8);
    return v.toString(16);
  });
}
/* Campo de dinheiro em texto (aceita vírgula), formatado ao perder o foco. */
function moneyFieldHtml(id, value, label, extraAttrs){
  return '<div class="field"><label>'+label+'</label><input type="text" inputmode="decimal" class="money-input" id="'+id+'" value="'+escapeHtml(moneyDisplay(value))+'" placeholder="0,00" '+(extraAttrs||"")+'></div>';
}
function wireMoneyInputs(root){
  var scope = root || document;
  Array.prototype.forEach.call(scope.querySelectorAll(".money-input"), function(el){
    el.addEventListener("blur", function(){
      var v = parseMoneyBR(el.value);
      el.value = v ? moneyDisplay(v) : "";
    });
  });
}
/* Campo de data + hora em dois inputs nativos separados (mais fácil de usar que datetime-local). */
function dateTimeFieldHtml(prefix, isoValue, label, opts){
  opts = opts || {};
  var dataVal = "", horaVal = opts.defaultHora || "";
  if(isoValue){
    var d = new Date(isoValue);
    if(!isNaN(d.getTime())){
      dataVal = d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
      horaVal = pad2(d.getHours())+":"+pad2(d.getMinutes());
    }
  }
  return '<div class="field"><label>'+label+'</label><div class="rowflex" style="flex-wrap:nowrap;">'+
    '<input type="date" id="'+prefix+'-data" value="'+dataVal+'" style="flex:1.3;">'+
    '<input type="time" id="'+prefix+'-hora" value="'+horaVal+'" style="flex:1;">'+
    '</div></div>';
}
/* Lê os dois campos de dateTimeFieldHtml e devolve {iso, dateOnly} ou null se não preenchido. */
function readDateTime(prefix, horaPadrao){
  var elData = document.getElementById(prefix+"-data");
  var elHora = document.getElementById(prefix+"-hora");
  if(!elData || !elData.value) return null;
  var hora = (elHora && elHora.value) ? elHora.value : (horaPadrao || "09:00");
  var iso = new Date(elData.value+"T"+hora+":00").toISOString();
  return {iso: iso, dateOnly: elData.value, hora: hora};
}
function fmtDateISO(s){ if(!s) return "—"; var p=String(s).slice(0,10).split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
function fmtDateTime(s){ if(!s) return "—"; var d=new Date(s); return pad2(d.getDate())+"/"+pad2(d.getMonth()+1)+"/"+d.getFullYear()+" "+pad2(d.getHours())+":"+pad2(d.getMinutes()); }
function todayMonthKey(){ return monthKeyFromISO(todayISO()); }
function addYearsISO(s,n){ var p=String(s).slice(0,10).split("-"); var y=parseInt(p[0])+n; return y+"-"+p[1]+"-"+p[2]; }
function addMonthsISO(s,n){
  if(!s) return null;
  var p=String(s).slice(0,10).split("-");
  var y=parseInt(p[0]), m=parseInt(p[1])-1+n, d=parseInt(p[2]||1);
  y += Math.floor(m/12); m = ((m%12)+12)%12;
  var dt = new Date(y, m, d);
  return dt.getFullYear()+"-"+pad2(dt.getMonth()+1)+"-"+pad2(dt.getDate());
}
function daysBetween(aISO,bISO){ return Math.round((parseISO(bISO)-parseISO(aISO))/86400000); }
function addDaysISO(s,n){
  if(!s) return null;
  var d = parseISO(s);
  d.setDate(d.getDate()+parseInt(n,10));
  return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
}
/* Calcula, para um cliente (vigência início + modelo + categoria escolhidos), quando
   cada procedimento do quadro de carências fica liberado. Retorna null se faltar algum
   dos três dados; retorna um array de {nome, unidade, valor, liberadoEm} caso contrário. */
function calcularCarencias(vigInicio, modeloId, categoriaNome){
  if(!vigInicio || !modeloId || !categoriaNome) return null;
  var modelo = state.carencia_modelos.filter(function(m){ return m.id===modeloId; })[0];
  if(!modelo) return null;
  var ci = (modelo.categorias||[]).indexOf(categoriaNome);
  if(ci<0) return null;
  return (modelo.itens||[]).map(function(item){
    var v = item.valores ? item.valores[ci] : null;
    var liberadoEm = null;
    if(v!=null && v!==""){
      liberadoEm = item.unidade==="meses" ? addMonthsISO(vigInicio, v) : addDaysISO(vigInicio, v);
    }
    return {nome:item.nome, unidade:item.unidade, valor:v, liberadoEm:liberadoEm};
  });
}
function carenciaCategoriaOptionsHtml(modeloId, selected){
  var modelo = state.carencia_modelos.filter(function(m){ return m.id===modeloId; })[0];
  var cats = modelo ? (modelo.categorias||[]) : [];
  return '<option value="">—</option>'+cats.map(function(cat){ return '<option'+(selected===cat?' selected':'')+'>'+escapeHtml(cat)+'</option>'; }).join("");
}
function carenciasTableHtml(rows){
  if(!rows || !rows.length) return '<div class="empty">Escolha o modelo, a faixa/categoria e a vigência (início) para calcular as datas.</div>';
  var hoje = todayISO();
  return '<div class="tablewrap"><table class="grid"><thead><tr><th>Procedimento</th><th>Carência</th><th>Liberado em</th></tr></thead><tbody>'+
    rows.map(function(r){
      var carenciaTxt = (r.valor==null||r.valor==="") ? "—" : (r.valor===0 ? "Isento" : r.valor+" "+(r.unidade==="meses"?"meses":"dias"));
      var liberadoTxt = r.liberadoEm ? fmtDateISO(r.liberadoEm) : "—";
      var badge = r.liberadoEm ? (r.liberadoEm<=hoje ? ' <span class="pill pill-ok">já liberado</span>' : ' <span class="pill pill-warn">aguardando</span>') : "";
      return '<tr><td>'+escapeHtml(r.nome)+'</td><td>'+carenciaTxt+'</td><td>'+liberadoTxt+badge+'</td></tr>';
    }).join("")+
  '</tbody></table></div>';
}
function ageOnISO(birthISO, atISO){
  var b=parseISO(birthISO), a=parseISO(atISO);
  var age = a.getFullYear()-b.getFullYear();
  var hadBday = (a.getMonth()>b.getMonth())||(a.getMonth()===b.getMonth()&&a.getDate()>=b.getDate());
  if(!hadBday) age--;
  return age;
}
function escapeHtml(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }

function computeFaixa(birthISO){
  if(!birthISO) return null;
  var age = ageOnISO(birthISO, todayISO());
  var band=null, idx=-1;
  for(var i=0;i<ANS_BANDS.length;i++){ if(age<=ANS_BANDS[i].max){ band=ANS_BANDS[i]; idx=i; break; } }
  if(!band) return null;
  var nextChangeISO=null;
  if(idx < ANS_BANDS.length-1){
    var nextBoundaryAge = band.max+1;
    var b=parseISO(birthISO);
    var year = b.getFullYear()+nextBoundaryAge;
    nextChangeISO = year+"-"+pad2(b.getMonth()+1)+"-"+pad2(b.getDate());
  }
  return {label:band.label, nextChangeISO:nextChangeISO};
}

function computeSchedule(cliente, params){
  var base = cliente.data_fechamento || cliente.data_inclusao;
  var p1 = monthKeyFromISO(base);
  if(!p1) return null;
  var p2 = monthKeyAdd(p1,1), p3 = monthKeyAdd(p1,2);
  var bonusMonth = monthKeyAdd(p1,3), vitalicioStart = monthKeyAdd(p1,3);
  var valor = cliente.valor_contrato_total || cliente.valor_por_beneficiario || 0;
  var netParcela = valor * (1-params.taxa_imposto);
  var netBonus = (cliente.bonus_parcela4||0) * (1-params.taxa_imposto);
  var netVitalicio = valor * params.percentual_vitalicio * (1-params.taxa_imposto);
  return {p1:p1,p2:p2,p3:p3,bonusMonth:bonusMonth,vitalicioStart:vitalicioStart,netParcela:netParcela,netBonus:netBonus,netVitalicio:netVitalicio};
}
function faturamentoDoMes(mk, clientes, params){ return faturamentoDoMesDetalhe(mk, clientes, params).total; }
function nextRevisao(c){
  var base = c.ultima_revisao || c.data_fechamento || c.data_inclusao;
  if(!base) return null;
  var due = addYearsISO(base,2);
  return {date:due, overdue: due < todayISO()};
}
function depsOf(clienteId){ return state.dependentes.filter(function(d){ return d.cliente_id===clienteId; }); }

/* ================= toast ================= */
var toastTimer=null;
function toast(msg){
  var el=document.getElementById("toast");
  el.textContent=msg; el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){ el.classList.remove("show"); }, 2600);
}

/* ================= AUTH ================= */
var loginForm = document.getElementById("login-form");
var loginError = document.getElementById("login-error");
var loginBtn = document.getElementById("login-btn");

loginForm.addEventListener("submit", async function(e){
  e.preventDefault();
  loginError.classList.remove("show");
  loginBtn.disabled = true; loginBtn.textContent = "Entrando…";
  var email = document.getElementById("login-email").value.trim();
  var password = document.getElementById("login-password").value;
  try{
    var res = await sb.auth.signInWithPassword({email:email, password:password});
    if(res.error){ throw res.error; }
    // onAuthStateChange cuida do resto
  }catch(err){
    loginError.textContent = err && err.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : ("Erro ao entrar: "+(err&&err.message||err));
    loginError.classList.add("show");
  }finally{
    loginBtn.disabled = false; loginBtn.textContent = "Entrar";
  }
});

document.getElementById("btn-logout").addEventListener("click", async function(){
  await sb.auth.signOut();
  location.reload();
});

document.getElementById("btn-notif").addEventListener("click", function(e){
  e.stopPropagation();
  notifOpen = !notifOpen;
  renderNotifBell();
});
document.addEventListener("click", function(e){
  if(!notifOpen) return;
  var panel = document.getElementById("notif-panel");
  var btn = document.getElementById("btn-notif");
  if(panel && !panel.contains(e.target) && btn && !btn.contains(e.target)){
    notifOpen = false;
    renderNotifBell();
  }
});
document.getElementById("notif-panel").addEventListener("click", function(e){
  var btn = e.target.closest("[data-concluir-notif]");
    if(btn){ setTarefaStatus(btn.getAttribute("data-concluir-notif"), "Concluída"); }
});

sb.auth.onAuthStateChange(function(event, session){
  state.session = session;
  if(event === "PASSWORD_RECOVERY"){
    state.inRecovery = true;
    showRecoveryScreen();
    return;
  }
  if(state.inRecovery){
    // Ainda estamos na tela de "definir nova senha" — não deixa um evento
    // posterior (TOKEN_REFRESHED, SIGNED_IN, etc.) sobrescrever essa tela.
    return;
  }
  if(session){
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("app-shell").style.display = "flex";
    document.getElementById("current-email").textContent = session.user.email;
    iniciarSessao();
  } else {
    if(state.perfil){ location.reload(); return; } /* saiu da conta: limpa tudo da memória */
    document.getElementById("login-screen").style.display = "flex";
    document.getElementById("app-shell").style.display = "none";
  }
});

function showRecoveryScreen(){
  document.getElementById("app-shell").style.display = "none";
  var screen = document.getElementById("login-screen");
  screen.style.display = "flex";
  screen.innerHTML = '<div class="login-card">' +
    '<div class="login-mark">1+</div>' +
    '<h1>Defina sua senha</h1>' +
    '<div class="sub">Crie a senha que vai usar para entrar no sistema a partir de agora.</div>' +
    '<form id="recovery-form">' +
      '<div class="field" style="margin-bottom:12px;"><label>Nova senha</label><input type="password" id="recovery-password" required minlength="6" autocomplete="new-password"></div>' +
      '<div class="field" style="margin-bottom:14px;"><label>Confirmar senha</label><input type="password" id="recovery-password-2" required minlength="6" autocomplete="new-password"></div>' +
      '<button class="btn btn-primary" type="submit" id="recovery-btn" style="width:100%;">Salvar senha e entrar</button>' +
      '<div class="login-error" id="recovery-error"></div>' +
    '</form>' +
  '</div>';
  document.getElementById("recovery-form").addEventListener("submit", async function(e){
    e.preventDefault();
    var errEl = document.getElementById("recovery-error");
    errEl.classList.remove("show");
    var p1 = document.getElementById("recovery-password").value;
    var p2 = document.getElementById("recovery-password-2").value;
    if(p1.length < 6){ errEl.textContent = "A senha precisa ter pelo menos 6 caracteres."; errEl.classList.add("show"); return; }
    if(p1 !== p2){ errEl.textContent = "As senhas não coincidem."; errEl.classList.add("show"); return; }
    var btn = document.getElementById("recovery-btn");
    btn.disabled = true; btn.textContent = "Salvando…";
    try{
      var res = await sb.auth.updateUser({password:p1});
      if(res.error) throw res.error;
      location.reload();
    }catch(err){
      errEl.textContent = "Erro ao salvar senha: " + (err && err.message || err);
      errEl.classList.add("show");
      btn.disabled = false; btn.textContent = "Salvar senha e entrar";
    }
  });
}

/* ================= data loading ================= */
/* Descobre o perfil de acesso de quem entrou (banco: usuarios_perfis via meu_acesso()).
   'total' carrega o sistema inteiro; 'consorcio' carrega só o Funil Consórcio; sem perfil = sem acesso.
   A proteção de verdade está no banco (políticas restritivas); aqui só decide o que mostrar. */
async function iniciarSessao(){
  var r = await sb.rpc("meu_acesso");
  if(r.error){ console.error(r.error); state.perfil = "erro"; state.loading = false; render(); return; }
  var a = r.data || null;
  state.perfil = a && a.perfil ? a.perfil : "nenhum";
  state.acessoNome = (a && a.nome) || null;
  if(state.perfil==="total"){ await loadAll(); return; }
  if(state.perfil==="consorcio"){
    state.tab = "consorcio"; state.loading = true; render();
    await loadConsorcio();
  }
  state.loading = false;
  render();
}
async function loadAll(){
  state.loading = true;
  try{
    var results = await Promise.all([
      sb.from("clientes").select("*").order("titular_nome"),
      sb.from("dependentes").select("*"),
      sb.from("tarefas").select("*").order("data_vencimento"),
      sb.from("reembolsos").select("*").order("data_solicitacao", {ascending:false}),
      sb.from("agendamentos").select("*").order("data_hora"),
      sb.from("leads").select("*").order("criado_em", {ascending:false}),
      sb.from("interacoes").select("*").order("data", {ascending:false}),
      sb.from("params").select("*").eq("id",1).single(),
      sb.from("metas_mensais").select("*"),
      sb.from("implantacoes").select("*"),
            sb.from("equipe").select("*"),
            sb.from("tabelas_precos_cliente").select("*").order("ano_vigencia",{ascending:false}),
            sb.from("historico_reajustes").select("*").order("data_reajuste",{ascending:false}),
            sb.from("boletos_clientes").select("*"),
            sb.from("carencia_modelos").select("*").order("nome"),
            sb.from("lead_notas").select("*").order("criado_em",{ascending:false}),
            sb.from("comissoes_recebidas").select("*").order("data_recebimento",{ascending:false})
    ]);
    var errs = results.filter(function(r){return r.error;});
    if(errs.length){ console.error(errs); toast("Alguns dados não carregaram — veja o console."); }
    state.clientes = results[0].data || [];
    state.dependentes = results[1].data || [];
    state.tarefas = results[2].data || [];
    state.reembolsos = results[3].data || [];
    state.agendamentos = results[4].data || [];
    state.leads = results[5].data || [];
    state.interacoes = results[6].data || [];
    if(results[7].data) state.params = results[7].data;
    state.metas_mensais = results[8].data || [];
    state.implantacoes = results[9].data || [];
    state.equipe = results[10].data || [];
    state.tabelas_precos_cliente = results[11].data || [];
    state.historico_reajustes = results[12].data || [];
    state.boletos_clientes = results[13].data || [];
    state.carencia_modelos = results[14].data || [];
    state.lead_notas = results[15].data || [];
    state.comissoes_recebidas = results[16].data || [];
    var anx = await sb.from("lead_anexos").select("*").order("criado_em",{ascending:false});
    state.lead_anexos = anx.error ? [] : (anx.data || []);
    var finL = await sb.from("lancamentos_financeiros").select("*").order("data");
    state.lancamentos_financeiros = finL.error ? null : (finL.data || []);
    var finS = await sb.from("saldos_caixa").select("*").order("data",{ascending:false});
    state.saldos_caixa = finS.error ? [] : (finS.data || []);
    var evo = await Promise.all([
      sb.from("plano_tarefas").select("*").order("ordem"),
      sb.from("plano_caminhos").select("*").order("ordem"),
      sb.from("prospeccao_diaria").select("*").order("data",{ascending:false}),
      sb.from("organograma").select("*").order("ordem")
    ]);
    state.plano_tarefas = evo[0].error ? null : (evo[0].data || []);
    state.plano_caminhos = evo[1].error ? [] : (evo[1].data || []);
    state.prospeccao_diaria = evo[2].error ? [] : (evo[2].data || []);
    state.organograma = evo[3].error ? [] : (evo[3].data || []);
    var pbR = await sb.from("playbook").select("*").order("ordem");
    state.playbook = pbR.error ? null : (pbR.data || []);
    var evs = await sb.from("lead_eventos").select("*").order("criado_em");
    state.lead_eventos = evs.error ? [] : (evs.data || []);
    var opc = await sb.from("operadoras_central").select("*").order("operadora");
    state.operadoras_central = opc.error ? [] : (opc.data || []);
    await loadConsorcio();
  }catch(e){ console.error(e); toast("Erro ao carregar dados."); }
  state.loading = false;
  render();
}
async function reload(table){
  var map = {
    clientes: function(){ return sb.from("clientes").select("*").order("titular_nome"); },
    dependentes: function(){ return sb.from("dependentes").select("*"); },
    tarefas: function(){ return sb.from("tarefas").select("*").order("data_vencimento"); },
    reembolsos: function(){ return sb.from("reembolsos").select("*").order("data_solicitacao",{ascending:false}); },
    agendamentos: function(){ return sb.from("agendamentos").select("*").order("data_hora"); },
    leads: function(){ return sb.from("leads").select("*").order("criado_em",{ascending:false}); },
    interacoes: function(){ return sb.from("interacoes").select("*").order("data",{ascending:false}); },
    metas_mensais: function(){ return sb.from("metas_mensais").select("*"); },
    implantacoes: function(){ return sb.from("implantacoes").select("*"); },
        equipe: function(){ return sb.from("equipe").select("*"); },
        tabelas_precos_cliente: function(){ return sb.from("tabelas_precos_cliente").select("*").order("ano_vigencia",{ascending:false}); },
        historico_reajustes: function(){ return sb.from("historico_reajustes").select("*").order("data_reajuste",{ascending:false}); },
        boletos_clientes: function(){ return sb.from("boletos_clientes").select("*"); },
        carencia_modelos: function(){ return sb.from("carencia_modelos").select("*").order("nome"); },
        lead_notas: function(){ return sb.from("lead_notas").select("*").order("criado_em",{ascending:false}); },
        comissoes_recebidas: function(){ return sb.from("comissoes_recebidas").select("*").order("data_recebimento",{ascending:false}); },
        lead_anexos: function(){ return sb.from("lead_anexos").select("*").order("criado_em",{ascending:false}); },
        lead_eventos: function(){ return sb.from("lead_eventos").select("*").order("criado_em"); },
        operadoras_central: function(){ return sb.from("operadoras_central").select("*").order("operadora"); },
        consorcio_leads: function(){ return sb.from("consorcio_leads").select("*").order("criado_em",{ascending:false}); },
        consorcio_tarefas: function(){ return sb.from("consorcio_tarefas").select("*").order("vencimento_em"); },
        consorcio_notas: function(){ return sb.from("consorcio_notas").select("*").order("criado_em",{ascending:false}); },
        lancamentos_financeiros: function(){ return sb.from("lancamentos_financeiros").select("*").order("data"); },
        saldos_caixa: function(){ return sb.from("saldos_caixa").select("*").order("data",{ascending:false}); },
        plano_tarefas: function(){ return sb.from("plano_tarefas").select("*").order("ordem"); },
        plano_caminhos: function(){ return sb.from("plano_caminhos").select("*").order("ordem"); },
        prospeccao_diaria: function(){ return sb.from("prospeccao_diaria").select("*").order("data",{ascending:false}); },
        organograma: function(){ return sb.from("organograma").select("*").order("ordem"); },
        playbook: function(){ return sb.from("playbook").select("*").order("ordem"); }
  };
  var r = await map[table]();
  if(r.error){ console.error(r.error); toast("Erro ao atualizar "+table); return; }
  state[table] = r.data || [];
  render();
}

function currentUser(){ return (state.session && state.session.user && state.session.user.email) || "—"; }
/* Descobre o nome (TEAM) da pessoa logada a partir do e-mail, usando a tabela "equipe". */
function currentUserName(){
  var email = currentUser().toLowerCase();
  var e = state.equipe.filter(function(x){ return (x.email||"").toLowerCase()===email; })[0];
  return e ? e.nome : (state.acessoNome || null);
}
function emailDoResponsavel(nome){
  var e = state.equipe.filter(function(x){ return x.nome===nome; })[0];
  return e ? e.email : null;
}
/* Relatórios de vendas e previsão de comissão: só o Henrique. */
function podeVerRelatorios(){ return currentUserName()==="Henrique"; }
/* Financeiro é restrito — só Henrique e Kelly veem esse setor. */
function podeVerFinanceiro(){
  var nome = currentUserName();
  return nome==="Henrique" || nome==="Kelly";
}
/* Tarefas do usuário logado que já venceram ou vencem hoje e ainda não foram concluídas. */
function minhasTarefasPendentes(){
  var nome = currentUserName();
  if(!nome) return [];
  var hoje = todayISO();
  return state.tarefas.filter(function(t){
    if(t.responsavel!==nome || t.status==="Concluída") return false;
    if(t.vencimento_em) return t.vencimento_em <= new Date().toISOString();
    return t.data_vencimento && t.data_vencimento<=hoje;
  }).sort(function(a,b){ return (a.vencimento_em||a.data_vencimento||"")<(b.vencimento_em||b.data_vencimento||"")?-1:1; });
}
var notifOpen = false;
function renderNotifBell(){
  var pend = minhasTarefasPendentes();
  var bolPend = boletosAlertaParaMim();
  var total = pend.length + bolPend.length;
  var badge = document.getElementById("notif-badge");
  var btn = document.getElementById("btn-notif");
  if(!btn) return;
  if(total){ badge.textContent = total; badge.style.display = "inline-flex"; }
  else { badge.style.display = "none"; }
  var panel = document.getElementById("notif-panel");
  if(notifOpen){
    panel.style.display = "block";
    var htmlBol = bolPend.length ? '<div class="notif-item" style="border-left:3px solid #c0392b;"><div class="notif-item-title">📄 '+bolPend.length+' boleto(s) para enviar agora</div><div class="notif-item-meta">'+
      bolPend.slice(0,5).map(function(x){ return escapeHtml(clienteLabel(x.c))+' — vence '+fmtDateISO(x.venc); }).join("<br>")+(bolPend.length>5 ? '<br>…e mais '+(bolPend.length-5) : '')+
      '</div><button class="linklike" data-ir-boletos="1">abrir boletos</button></div>' : '';
    var htmlTar = pend.map(function(t){
      var quando = t.vencimento_em ? fmtDateTime(t.vencimento_em) : fmtDateISO(t.data_vencimento);
      return '<div class="notif-item"><div class="notif-item-title">'+escapeHtml(t.titulo)+'</div><div class="notif-item-meta">'+quando+'</div><button class="linklike" data-concluir-notif="'+t.id+'">concluir</button></div>';
    }).join("");
    panel.innerHTML = total===0 ? '<div class="empty" style="padding:14px;">Nada pendente para você. 🎉</div>' : htmlBol + htmlTar;
  } else {
    panel.style.display = "none";
  }
}

async function dbInsert(table, data, reloadAlso){
  data.criado_por = currentUser();
  var r = await sb.from(table).insert(data).select();
  if(r.error){ console.error(r.error); toast("Erro ao salvar: "+r.error.message); return null; }
  toast("Salvo.");
  await reload(table);
  if(reloadAlso) await reload(reloadAlso);
  return r.data && r.data[0];
}
async function dbUpdate(table, id, data){
  var r = await sb.from(table).update(data).eq("id", id);
  if(r.error){ console.error(r.error); toast("Erro ao atualizar: "+r.error.message); return false; }
  toast("Atualizado.");
  await reload(table);
  return true;
}
async function dbDelete(table, id, reloadAlso){
  var r = await sb.from(table).delete().eq("id", id);
  if(r.error){ console.error(r.error); toast("Erro ao remover: "+r.error.message); return false; }
  toast("Removido.");
  await reload(table);
  if(reloadAlso){ for(var i=0;i<reloadAlso.length;i++){ await reload(reloadAlso[i]); } }
  return true;
}
async function saveParams(p){
  var r = await sb.from("params").update(p).eq("id",1);
  if(r.error){ console.error(r.error); toast("Erro ao salvar parâmetros."); return; }
  toast("Parâmetros salvos.");
  var res = await sb.from("params").select("*").eq("id",1).single();
  if(res.data) state.params = res.data;
  render();
}

/* ================= nav / shell ================= */
var NAV = [
  {id:"painel", label:"Painel", icon:"grid"},
  {id:"evolucao", label:"Evolução 2027", icon:"chart"},
  {id:"clientes", label:"Clientes", icon:"users"},
  {id:"funil", label:"Funil Comercial", icon:"filter"},
  {id:"playbook", label:"Playbook de prospecção", icon:"message"},
  {id:"consorcio", label:"Funil Consórcio", icon:"coins"},
  {id:"consorcio_clientes", label:"Clientes Consórcio", icon:"coins"},
  {id:"retornos", label:"Contatos futuros", icon:"clock"},
  {id:"relatorios", label:"Relatórios", icon:"chart"},
  {id:"empresas", label:"Empresas", icon:"building"},
  {id:"operadoras", label:"Operadoras", icon:"shield"},
  {id:"implantacao", label:"Implantação", icon:"flag"},
  {id:"tarefas", label:"Tarefas", icon:"check"},
  {id:"agenda", label:"Agenda", icon:"calendar"},
  {id:"posvenda", label:"Pós-venda", icon:"message"},
  {id:"financeiro", label:"Financeiro", icon:"receipt"},
  {id:"parametros", label:"Parâmetros", icon:"sliders"}
];
var ICONS = {
  grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="8.5" r="2.6"/><path d="M15.5 14.2c2.7.4 4.5 2.6 4.5 5.8"/></svg>',
  filter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16l-6 7.5V19l-4 2v-8.5z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/></svg>',
  calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.5-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5c-2.3 4.5-9.3 9-9.3 9z"/></svg>',
  message:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v11H8l-4 4z"/></svg>',
  sliders:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h9M17 6h3M4 12h3M9 12h11M4 18h13M20 18h0"/><circle cx="14" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
  flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 21V4"/><path d="M5 4h13l-3 4.5L18 13H5"/></svg>',
  shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4" stroke-linecap="round"/></svg>',
  building:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 9h4a1 1 0 0 1 1 1v11"/><path d="M3 21h18M8 8h3M8 12h3M8 16h3"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  coins:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/></svg>',
  receipt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-2.5-1.6L13 21l-2.5-1.6L8 21l-2-1.6z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>'
};
var NAV_GRUPOS = [
  {nome:null, itens:["painel","evolucao"]},
  {nome:null, itens:["clientes"]},
  {nome:"Comercial", itens:["funil","playbook","consorcio","retornos","relatorios","empresas"]},
  {nome:null, itens:["implantacao"]},
  {nome:"Concierge", itens:["tarefas","agenda","posvenda"]},
  {nome:"Gestão", itens:["financeiro","parametros"]}
];
function navGrupoAberto(nome){ try { return localStorage.getItem("op-menu-"+nome) === "1"; } catch(e){ return false; } } /* pastas começam fechadas; abrem sozinhas quando a tela atual está dentro */
/* Navegação no modelo do Koter: trilho estreito de seções (ícone + rótulo pequeno)
   e, ao lado, a coluna com as telas da seção atual. */
var NAV_SECOES = [
  {id:"inicio", label:"Início", icon:"grid", itens:["painel","evolucao"]},
  {id:"clientes", label:"Clientes", icon:"users", itens:["clientes","consorcio_clientes"]},
  {id:"comercial", label:"Comercial", icon:"filter", itens:["funil","playbook","consorcio","retornos","relatorios","empresas","operadoras"]},
  {id:"implantacao", label:"Implantação", icon:"flag", itens:["implantacao"]},
  {id:"concierge", label:"Concierge", icon:"heart", itens:["tarefas","agenda","posvenda"]},
  {id:"gestao", label:"Gestão", icon:"sliders", itens:["financeiro","parametros"]}
];
function renderNav(){
  var nav = document.getElementById("nav");
  var sub = document.getElementById("subnav");
  var tit = document.getElementById("subnav-titulo");
  var bell = document.getElementById("btn-notif"); if(bell) bell.style.display = state.perfil==="total" ? "" : "none";
  var itens = state.perfil==="total"
    ? NAV.filter(function(n){ if(n.id==="financeiro") return podeVerFinanceiro(); if(n.id==="relatorios") return podeVerRelatorios(); return true; })
    : NAV.filter(function(n){ return state.perfil==="consorcio" && (n.id==="consorcio" || n.id==="consorcio_clientes"); });
  var porId = {}; itens.forEach(function(n){ porId[n.id]=n; });
  var secoes = NAV_SECOES.map(function(sc){ return {id:sc.id, label:sc.label, icon:sc.icon, itens: sc.itens.map(function(id){ return porId[id]; }).filter(Boolean)}; })
    .filter(function(sc){ return sc.itens.length; });
  var atual = secoes.filter(function(sc){ return sc.itens.some(function(n){ return n.id===state.tab; }); })[0] || secoes[0];
  if(nav) nav.innerHTML = secoes.map(function(sc){
    var on = atual && sc.id===atual.id;
    return '<button type="button" class="railitem'+(on?' active':'')+'" data-secao="'+sc.id+'" title="'+escapeHtml(sc.label)+'" aria-current="'+(on?'page':'false')+'">'+
      '<span class="rail-ic">'+ICONS[sc.icon]+'</span><span class="rail-lb">'+escapeHtml(sc.label)+'</span></button>';
  }).join("");
  if(tit) tit.textContent = atual ? atual.label : "";
  if(sub) sub.innerHTML = atual ? atual.itens.map(function(n){
    return '<div class="navitem'+(state.tab===n.id?' active':'')+'" data-tab="'+n.id+'" role="button" tabindex="0">'+ICONS[n.icon]+'<span>'+n.label+'</span></div>';
  }).join("") : "";
  if(nav) Array.prototype.forEach.call(nav.querySelectorAll(".railitem"), function(el){
    el.addEventListener("click", function(){
      var sc = secoes.filter(function(x){ return x.id===el.getAttribute("data-secao"); })[0]; if(!sc) return;
      if(sc.itens.some(function(n){ return n.id===state.tab; })) return;
      state.tab = sc.itens[0].id; render();
    });
  });
  if(sub) Array.prototype.forEach.call(sub.querySelectorAll(".navitem"), function(el){
    var ir = function(){ state.tab = el.getAttribute("data-tab"); render(); };
    el.addEventListener("click", ir);
    el.addEventListener("keydown", function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); ir(); } });
  });
}

function render(){
  var main = document.getElementById("main");
  if(state.perfil!=="total"){
    /* Perfil restrito ou ainda não identificado: nunca desenha telas da carteira. */
    renderNav();
    if(state.loading || state.perfil===null){ main.innerHTML = '<div class="empty">Carregando…</div>'; return; }
    if(state.perfil==="consorcio"){
      if(state.tab!=="consorcio_clientes") state.tab = "consorcio";
      renderNav();
      main.innerHTML = state.tab==="consorcio_clientes" ? viewConsorcioClientes() : viewConsorcio();
      wireConsorcio(); wireConsorcioClientes(); return;
    }
    main.innerHTML = state.perfil==="erro"
      ? '<div class="card" style="max-width:560px;margin:40px auto;"><div class="card-body"><h2 style="margin-top:0;">Não foi possível verificar o seu acesso</h2><p>Recarregue a página. Se continuar, fale com o Henrique.</p></div></div>'
      : viewSemAcesso();
    return;
  }
  renderNav();
  renderNotifBell();
  if(state.loading){ main.innerHTML = '<div class="empty">Carregando…</div>'; return; }
  if(state.tab==="painel") main.innerHTML = viewPainel();
  else if(state.tab==="evolucao") main.innerHTML = viewEvolucao();
  else if(state.tab==="playbook") main.innerHTML = viewPlaybook();
  else if(state.tab==="clientes") main.innerHTML = viewClientes();
  else if(state.tab==="funil") main.innerHTML = viewFunil();
  else if(state.tab==="consorcio") main.innerHTML = viewConsorcio();
  else if(state.tab==="consorcio_clientes") main.innerHTML = viewConsorcioClientes();
  else if(state.tab==="empresas") main.innerHTML = viewEmpresas();
  else if(state.tab==="operadoras") main.innerHTML = viewOperadoras();
  else if(state.tab==="retornos") main.innerHTML = viewRetornos();
  else if(state.tab==="relatorios") main.innerHTML = podeVerRelatorios()? viewRelatorios() : '<div class="empty">Você não tem acesso a este setor.</div>';
  else if(state.tab==="implantacao") main.innerHTML = viewImplantacao();
  else if(state.tab==="tarefas") main.innerHTML = viewTarefas();
  else if(state.tab==="agenda") main.innerHTML = viewAgenda();
  else if(state.tab==="atendimentos"){ posvendaSection="atendimentos"; main.innerHTML = viewPosvenda(); }
  else if(state.tab==="posvenda") main.innerHTML = viewPosvenda();
  else if(state.tab==="boletos"){ posvendaSection="boletos"; main.innerHTML = viewPosvenda(); }
  else if(state.tab==="financeiro") main.innerHTML = podeVerFinanceiro()? viewFinanceiro() : '<div class="empty">Você não tem acesso a este setor.</div>';
  else if(state.tab==="parametros") main.innerHTML = viewParametros();
  wireActions();
  wireConsorcio();
  wireConsorcioClientes();
}
function tile(label,value,sub){ return '<div class="tile"><div class="label">'+label+'</div><div class="value">'+value+'</div><div class="sub">'+(sub||"")+'</div></div>'; }
function tabbtn(group,id,label,current){ return '<div class="tab2'+(current===id?' active':'')+'" data-'+group+'-tab="'+id+'">'+label+'</div>'; }
function clienteLabel(c){ return c ? (c.razao_social || c.titular_nome || "Cliente") : "—"; }

/* ================= MODAL helper ================= */
function openModal(title, bodyHtml, onSave, saveLabel){
  var root=document.getElementById("modal-root");
  root.innerHTML = '<div class="modal-backdrop" id="modal-backdrop"><div class="modal">'+
    '<div class="modal-head"><h3>'+title+'</h3><button class="modal-close" id="modal-close">&times;</button></div>'+
    '<div class="modal-body" id="modal-body">'+bodyHtml+'</div>'+
    '<div class="modal-foot"><button class="btn btn-ghost" id="modal-cancel">Cancelar</button><button class="btn btn-primary" id="modal-save">'+(saveLabel||"Salvar")+'</button></div>'+
  '</div></div>';
  function close(){ root.innerHTML=""; }
  document.getElementById("modal-close").onclick = close;
  document.getElementById("modal-cancel").onclick = close;
  document.getElementById("modal-backdrop").addEventListener("click", function(e){ if(e.target.id==="modal-backdrop") close(); });
  document.getElementById("modal-save").onclick = function(){ onSave(close); };
  wireMoneyInputs(document.getElementById("modal-body"));
  return close;
}

/* ================= PAINEL ================= */
function viewPainel(){
  var ativos = state.clientes.filter(function(c){ return c.status!=="Cancelado"; });
  var mesAtual = todayMonthKey();
  var fatMes = faturamentoDoMes(mesAtual, state.clientes, state.params);
  var meta = state.params.meta_mensal_padrao||0;
  var funilAberto = state.leads.filter(function(l){ return l.etapa!=="Ganho" && l.etapa!=="Perdido"; });
  var valorFunil = funilAberto.reduce(function(s,l){ return s+(l.valor_estimado||0); },0);
  var hoje = todayISO();
  var revisoes = ativos.map(function(c){ return {c:c,r:nextRevisao(c)}; }).filter(function(x){ return x.r && daysBetween(hoje,x.r.date)<=60; });
  var tarefasPendHoje = state.tarefas.filter(function(t){ return t.status!=="Concluída" && t.data_vencimento && t.data_vencimento<=hoje; });
  var agend7 = state.agendamentos.filter(function(a){ return a.status==="Agendado" && a.data_hora && daysBetween(hoje, a.data_hora.slice(0,10))<=7 && daysBetween(hoje,a.data_hora.slice(0,10))>=0; });
  var reembAberto = state.reembolsos.filter(function(r){ return r.status!=="Pago" && r.status!=="Negado"; });

  var months=[]; for(var i=-1;i<6;i++){ months.push(monthKeyAdd(mesAtual,i)); }

  return '<div class="topbar"><div><h1>Painel</h1><div class="desc">Visão geral — '+monthLabel(mesAtual)+'</div></div></div>'+
  painelBoletosAlertaHtml()+'<div class="tiles">'+
    (state.plano_tarefas&&state.plano_tarefas.length? (function(){ var r=planoResumo(state.plano_tarefas); return '<div class="tile" style="cursor:pointer;" id="painel-plano-tile"><div class="label">Plano 2027</div><div class="value">'+pctTxt(r.pct)+'</div><div class="sub">'+barraProgresso(r.pct)+'<div style="margin-top:6px;">'+r.feitas+' de '+r.n+' feitas'+(r.atrasadas? ' · <span style="color:var(--danger)">'+r.atrasadas+' atrasada(s)</span>':'')+'</div></div></div>'; })() : '')+
    tile("Clientes ativos", ativos.length, (state.clientes.length-ativos.length)+" cancelado(s)")+
    tile("Faturamento líquido — "+monthLabel(mesAtual), fmtMoney(fatMes), meta? ("Meta: "+fmtMoney(meta)+" · "+fmtPct(meta?fatMes/meta:0)+" atingido") : "Defina uma meta em Parâmetros")+
    tile("Tarefas em aberto (vencidas/hoje)", tarefasPendHoje.length, "")+
    tile("Agendamentos (7 dias)", agend7.length, "")+
    tile("Reembolsos em aberto", reembAberto.length, "")+
    tile("Em negociação no funil", fmtMoney(valorFunil), funilAberto.length+" oportunidade(s)")+
  '</div>'+
  '<div class="card"><div class="card-head"><h2>Projeção de faturamento líquido</h2><div class="meta">parcelas + vitalício</div></div>'+
    '<div class="card-body tablewrap"><table class="grid"><thead><tr><th>Mês</th><th class="num">Previsto</th><th class="num">Meta</th><th class="num">Diferença</th></tr></thead><tbody>'+
      months.map(function(mk){ var v=faturamentoDoMes(mk,state.clientes,state.params); var diff=meta-v;
        return '<tr><td>'+monthLabel(mk)+(mk===mesAtual?' <span class="tag">atual</span>':'')+'</td><td class="num">'+fmtMoney(v)+'</td><td class="num">'+fmtMoney(meta)+'</td><td class="num" style="color:'+(diff>0?'var(--danger)':'var(--success)')+'">'+fmtMoney(diff)+'</td></tr>';
      }).join("")+
    '</tbody></table></div></div>'+
  '<div class="card"><div class="card-head"><h2>Revisões de plano (60 dias)</h2></div><div class="card-body">'+
    (revisoes.length===0? '<div class="empty">Nada pendente.</div>' :
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Situação</th><th>Data</th></tr></thead><tbody>'+
      revisoes.map(function(x){ return '<tr><td>'+escapeHtml(clienteLabel(x.c))+'</td><td>'+(x.r.overdue?'<span class="pill pill-bad">Atrasada</span>':'<span class="pill pill-warn">Próxima</span>')+'</td><td>'+fmtDateISO(x.r.date)+'</td></tr>'; }).join("")+
    '</tbody></table></div>')+
  '</div></div>';
}

/* ================= CLIENTES ================= */
var clientesFilter = "";
function viewClientes(){
  var list = state.clientes.filter(function(c){
    if(!clientesFilter) return true;
    var q=clientesFilter.toLowerCase();
    return (c.titular_nome||"").toLowerCase().indexOf(q)>=0 || (c.razao_social||"").toLowerCase().indexOf(q)>=0 || (c.cnpj_cpf||"").toLowerCase().indexOf(q)>=0 || (c.cpf||"").indexOf(q)>=0;
  });
  return '<div class="topbar"><div><h1>Clientes</h1><div class="desc">'+state.clientes.length+' contrato(s)</div></div>'+
  '<div class="rowflex">'+
    '<button class="btn btn-ghost" id="btn-modelo-excel">Baixar modelo Excel</button>'+
    '<button class="btn btn-ghost" id="btn-importar-excel">Importar Excel</button>'+
    '<button class="btn btn-ghost" id="btn-exportar-excel">Exportar relatório</button>'+
    '<input type="file" id="input-importar-excel" accept=".xlsx,.xls" style="display:none;">'+
    '<button class="btn btn-primary" id="btn-novo-cliente">+ Novo cliente</button>'+
  '</div></div>'+
  '<div class="rowflex" style="margin-bottom:14px;"><input style="max-width:300px" placeholder="Buscar por nome, razão social, CNPJ ou CPF…" id="cli-search" value="'+escapeHtml(clientesFilter)+'"></div>'+
  (list.length===0? '<div class="card"><div class="card-body"><div class="empty">Nenhum cliente cadastrado ainda.</div></div></div>' :
  '<div class="client-cards">'+list.map(function(c){
    var faixa = computeFaixa(c.data_nascimento);
    var rev = nextRevisao(c);
    var deps = depsOf(c.id);
    var nTitularesExtra = deps.filter(function(d){ return d.tipo==="Titular adicional"; }).length;
    var nDeps = deps.length - nTitularesExtra;
    var nVidas = 1 + deps.length;
    var nTitulares = 1 + nTitularesExtra;
    return '<div class="client-card">'+
      '<div class="client-card-head">'+
        '<div>'+
          '<h3>'+escapeHtml(clienteLabel(c))+'</h3>'+
          (c.razao_social && c.titular_nome? '<div class="muted">'+escapeHtml(c.titular_nome)+'</div>' : '')+
          '<div class="muted">'+escapeHtml(c.cnpj_cpf||c.cpf||"—")+'</div>'+
        '</div>'+
        '<div class="rowflex" style="gap:6px;">'+
          (c.status==="Cancelado"?'<span class="pill pill-bad">Cancelado</span>':'<span class="pill pill-ok">Ativo</span>')+
          (c.boleto_ativo? '<span class="tag">Boleto dia '+(c.boleto_dia_vencimento||"?")+'</span>' : '')+
        '</div>'+
      '</div>'+
      '<div class="info-grid">'+
        '<div class="info-item"><span class="k">Contato</span><span>'+(c.responsavel_financeiro? escapeHtml(c.responsavel_financeiro)+' · ' : '')+escapeHtml(c.telefone||"—")+'</span></div>'+
        '<div class="info-item"><span class="k">Plano</span><span>'+escapeHtml(c.plano_nome||c.produto||"—")+'</span></div>'+
        '<div class="info-item"><span class="k">Vendedor(a)</span><span>'+escapeHtml(c.vendedor||"—")+'</span></div>'+
        '<div class="info-item"><span class="k">Vigência</span><span>'+fmtDateISO(c.vigencia_inicio)+(c.vigencia_fim? ' – '+fmtDateISO(c.vigencia_fim):'')+'</span></div>'+
        '<div class="info-item"><span class="k">Valor contrato</span><span><b>'+fmtMoney(c.valor_contrato_total)+'</b></span></div>'+
        '<div class="info-item"><span class="k">Vidas</span><span>'+nVidas+' <span class="muted">('+nTitulares+' titular'+(nTitulares===1?'':'es')+' · '+nDeps+' dep.)</span></span></div>'+
        '<div class="info-item"><span class="k">Faixa etária (titular)</span><span>'+(faixa? faixa.label+(faixa.nextChangeISO?' <span class="muted">· muda '+fmtDateISO(faixa.nextChangeISO)+'</span>':'') : '—')+'</span></div>'+
        '<div class="info-item"><span class="k">Revisão</span><span>'+(rev? (rev.overdue?'<span class="pill pill-bad">atrasada</span>':fmtDateISO(rev.date)) : '—')+'</span></div>'+
      '</div>'+
      vidasValoresHtml(c)+
      oportunidadesDoClienteHtml(c)+
      '<div class="client-card-foot">'+
        (c.status!=="Cancelado"? '<button type="button" class="btn-oportunidade" data-oport-cliente="'+c.id+'" title="Criar uma nova oportunidade no Funil Comercial com os dados deste cliente. O contrato atual continua na carteira.">+ Criar oportunidade</button>' : '')+
        '<button class="linklike" data-edit-cliente="'+c.id+'">editar</button> <button class="linklike" data-hist-cliente="'+c.id+'">tabela & upgrade</button>'+(c.boleto_ativo? ' <button class="linklike" data-boleto-cliente="'+c.id+'">boletos</button>' : '')+' <button class="linklike" data-carencias-cliente="'+c.id+'">carências</button> <button class="linklike" data-acesso-cliente="'+c.id+'">'+(c.portal_login||c.portal_senha? '🔑 acesso' : 'acesso')+'</button>'+(podeVerFinanceiro()? ' <button class="linklike" data-fin-cliente="'+c.id+'">💰 financeiro</button>' : '')+(c.drive_link? ' <a class="linklike" href="'+escapeHtml(c.drive_link)+'" target="_blank" rel="noopener">📁 Drive</a>' : '')+posvendaClienteBtnHtml(c)+' <button class="linklike" data-del-cliente="'+c.id+'" style="color:var(--danger);">excluir</button>'+
      '</div>'+
    '</div>';
  }).join("")+'</div>');
}

/* ================= CLIENTES: acesso ao portal da operadora (login/senha da empresa) ================= */
function acessoPortalModal(c){
  var url = c.portal_url || "";
  var href = url && !/^https?:\/\//i.test(url) ? "https://"+url : url;
  var body = '<div class="kv-list">'+
    '<div class="kv-row"><span class="k">Portal</span><span>'+(href? '<a class="linklike" href="'+escapeHtml(href)+'" target="_blank" rel="noopener">'+escapeHtml(url)+'</a>' : '<span class="muted">—</span>')+'</span></div>'+
    '<div class="kv-row"><span class="k">Login</span><span>'+(c.portal_login? '<b>'+escapeHtml(c.portal_login)+'</b> <button type="button" class="linklike" id="ap-copiar-login">copiar</button>' : '<span class="muted">—</span>')+'</span></div>'+
    '<div class="kv-row"><span class="k">Senha</span><span>'+(c.portal_senha? '<b id="ap-senha">••••••••</b> <button type="button" class="linklike" id="ap-mostrar">mostrar</button> <button type="button" class="linklike" id="ap-copiar-senha">copiar</button>' : '<span class="muted">—</span>')+'</span></div>'+
  '</div>'+
  (!c.portal_login && !c.portal_senha? '<div class="muted" style="margin-top:10px;">Ainda não cadastrado. Clique em "editar" no cliente e preencha a parte "Acesso ao portal da operadora".</div>' : '');
  openModal("Acesso ao portal — "+clienteLabel(c), body, function(fechar){ fechar(); }, "Fechar");
  function copiar(txt, msg){
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ toast(msg); }, function(){ toast("Não consegui copiar — selecione e copie manualmente."); }); }
    else toast("Não consegui copiar — selecione e copie manualmente.");
  }
  var bl = document.getElementById("ap-copiar-login"); if(bl) bl.onclick = function(){ copiar(c.portal_login, "Login copiado."); };
  var bs = document.getElementById("ap-copiar-senha"); if(bs) bs.onclick = function(){ copiar(c.portal_senha, "Senha copiada."); };
  var bm = document.getElementById("ap-mostrar"); if(bm) bm.onclick = function(){
    var el = document.getElementById("ap-senha"); var vis = bm.textContent==="ocultar";
    el.textContent = vis ? "••••••••" : c.portal_senha; bm.textContent = vis ? "mostrar" : "ocultar";
  };
}

function clienteFormHtml(c, deps, opts){
  c = c || {produto:"Saúde", vendedor:"Henrique", status:"Ativo"};
  deps = deps || [];
  opts = opts || {};
  /* Modo pré-cadastro (Implantação, antes dos documentos chegarem): esconde CPF/RG/
     carteirinha e data de nascimento do titular (ainda não dá pra preencher — isso é
     feito depois, ao cadastrar titular do plano e dependentes) e renomeia "Titular" pra
     "Responsável", já que nesse momento é só o contato da empresa. Os campos continuam
     no DOM (só escondidos), pra não quebrar readClienteForm() nem o cadastro completo
     depois — eles reaparecem normalmente quando o mesmo formulário é usado em "Editar
     cliente" (clientes.html, opts.preCadastro ausente). */
  var pc = !!opts.preCadastro;
  var banco = c.dados_bancarios || {};
  var linhaDoc = pc ?
    '<div class="field"><label>CNPJ (empresa)</label><input id="f-cnpj" value="'+escapeHtml(c.cnpj_cpf||"")+'" placeholder="00.000.000/0000-00" maxlength="18"></div>'+
    '<div style="display:none;"><input id="f-cpf" value="'+escapeHtml(c.cpf||"")+'"><input id="f-rg" value="'+escapeHtml(c.rg||"")+'"></div>'
    : '<div class="field row3"><div class="field"><label>CNPJ (empresa)</label><input id="f-cnpj" value="'+escapeHtml(c.cnpj_cpf||"")+'" placeholder="00.000.000/0000-00" maxlength="18"></div><div class="field"><label>CPF (titular)</label><input id="f-cpf" value="'+escapeHtml(c.cpf||"")+'" placeholder="000.000.000-00" maxlength="14"></div><div class="field"><label>RG (titular)</label><input id="f-rg" value="'+escapeHtml(c.rg||"")+'"></div></div>';
  var linhaContato = pc ?
    '<div class="field row2"><div class="field"><label>E-mail</label><input type="email" id="f-email" value="'+escapeHtml(c.email||"")+'"></div><div class="field"><label>Telefone (WhatsApp)</label><input id="f-telefone" value="'+escapeHtml(c.telefone||"")+'"></div></div>'+
    '<div style="display:none;"><input id="f-carteirinha" value="'+escapeHtml(c.numero_carteirinha||"")+'"></div>'
    : '<div class="field row3"><div class="field"><label>E-mail</label><input type="email" id="f-email" value="'+escapeHtml(c.email||"")+'"></div><div class="field"><label>Telefone (WhatsApp)</label><input id="f-telefone" value="'+escapeHtml(c.telefone||"")+'"></div><div class="field"><label>Nº da carteirinha</label><input id="f-carteirinha" value="'+escapeHtml(c.numero_carteirinha||"")+'"></div></div>';
  return ''+
  '<fieldset><legend>'+(pc?'Responsável':'Titular')+'</legend>'+
  '<div class="field row2"><div class="field"><label>'+(pc?'Nome do responsável':'Nome do titular')+'</label><input id="f-titular" value="'+escapeHtml(c.titular_nome||"")+'"></div><div class="field"><label>Razão social (se PJ)</label><input id="f-razao" value="'+escapeHtml(c.razao_social||"")+'"></div></div>'+
  linhaDoc+
  '<div class="muted" id="f-cnpj-status" style="font-size:11.5px;"></div>'+
  (pc?
    '<div style="display:none;"><input type="date" id="f-nasc" value="'+(c.data_nascimento||"")+'"><span id="f-idade-out"></span></div>'
    :'<div class="field row2"><div class="field"><label>Data de nascimento <span id="f-idade-out" class="muted"></span></label><input type="date" id="f-nasc" value="'+(c.data_nascimento||"")+'"></div><div class="field"></div></div>')+
  linhaContato+
  '<div class="field"><label>Responsável financeiro (quem recebe o boleto, se for diferente do titular)</label><input id="f-resp-financeiro" value="'+escapeHtml(c.responsavel_financeiro||"")+'" placeholder="ex: nome de quem cuida do financeiro na empresa"></div>'+
  '<div class="field"><label>Link da pasta no Drive (documentos do cliente)</label><input id="f-drive-link" value="'+escapeHtml(c.drive_link||"")+'" placeholder="https://drive.google.com/..."></div>'+
  '</fieldset>'+
  '<fieldset><legend>Acesso ao portal da operadora (login da empresa)</legend>'+
  '<div class="field"><label>Site do portal</label><input id="f-portal-url" value="'+escapeHtml(c.portal_url||"")+'" placeholder="ex: https://portal.operadora.com.br"></div>'+
  '<div class="field row2"><div class="field"><label>Login</label><input id="f-portal-login" autocomplete="off" value="'+escapeHtml(c.portal_login||"")+'"></div>'+
    '<div class="field"><label>Senha</label><div class="rowflex" style="flex-wrap:nowrap;"><input id="f-portal-senha" type="password" autocomplete="new-password" style="flex:1" value="'+escapeHtml(c.portal_senha||"")+'"><button type="button" class="btn btn-ghost btn-sm" id="f-portal-mostrar">mostrar</button></div></div></div>'+
  '<div class="muted" style="font-size:11.5px;">Fica visível só para a equipe logada no sistema.</div>'+
  '</fieldset>'+
  '<fieldset><legend>Endereço</legend>'+
  '<div class="field row3"><div class="field"><label>CEP</label><input id="f-cep" value="'+escapeHtml(c.cep||"")+'" placeholder="00000-000" maxlength="9"></div><div class="field"><label>Número</label><input id="f-end-numero" value="'+escapeHtml(c.endereco_numero||"")+'"></div><div class="field"><label>Complemento (apto/bloco)</label><input id="f-end-compl" value="'+escapeHtml(c.endereco_complemento||"")+'"></div></div>'+
  '<div class="field row3"><div class="field"><label>Rua</label><input id="f-end-rua" value="'+escapeHtml(c.endereco_rua||"")+'"></div><div class="field"><label>Bairro</label><input id="f-end-bairro" value="'+escapeHtml(c.endereco_bairro||"")+'"></div><div class="field"><label>Cidade / UF</label><div class="rowflex"><input id="f-end-cidade" style="flex:1" value="'+escapeHtml(c.endereco_cidade||"")+'"><input id="f-end-uf" style="max-width:64px" maxlength="2" value="'+escapeHtml(c.endereco_uf||"")+'"></div></div></div>'+
  '<div class="muted" id="f-cep-status" style="font-size:11.5px;"></div>'+
  '</fieldset>'+
  '<fieldset><legend>Contrato</legend>'+
  '<div class="field row3"><div class="field"><label>Produto</label><select id="f-produto">'+PRODUTOS.map(function(p){return '<option'+(c.produto===p?' selected':'')+'>'+p+'</option>';}).join("")+'</select></div><div class="field"><label>Nome do plano</label><input id="f-plano" value="'+escapeHtml(c.plano_nome||"")+'" placeholder="ex: Amil Black"></div><div class="field"><label>Vendedor(a)</label><select id="f-vendedor">'+VENDEDORES.map(function(v){return '<option'+(c.vendedor===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></div></div>'+
  '<div class="field row3"><div class="field"><label>Data de inclusão</label><input type="date" id="f-inclusao" value="'+(c.data_inclusao||"")+'"></div><div class="field"><label>Vigência (início)</label><input type="date" id="f-vig-inicio" value="'+(c.vigencia_inicio||"")+'"></div><div class="field"><label>Vigência (duração)</label><select id="f-vig-meses"><option value="12"'+((c.duracao_contrato_meses||12)==12?' selected':'')+'>12 meses</option><option value="24"'+((c.duracao_contrato_meses||12)==24?' selected':'')+'>24 meses</option></select></div></div>'+
  '<div class="field row2"><div class="field"><label>Vigência (fim, calculado)</label><input type="date" id="f-vig-fim" value="'+(c.vigencia_fim||"")+'"></div><div class="field"><label>&nbsp;</label><div class="muted" style="font-size:11.5px;padding-top:8px;">Calculado a partir do início + duração — pode ajustar manualmente se precisar.</div></div></div>'+
  '<div class="field row2"><div class="field"><label>Categoria contratada (da tabela)</label><select id="f-categoria" data-atual="'+escapeHtml(c.categoria_contratada||"")+'"><option value="">—</option></select><span class="muted op-valor-hint" id="f-categoria-hint"></span></div>'+
    '<div class="field"><label>&nbsp;</label><div class="op-soma-tabela" id="f-soma-tabela"></div></div></div>'+
  '<div class="field row3">'+moneyFieldHtml("f-valor-benef", c.valor_por_beneficiario, "Valor do titular (R$)")+moneyFieldHtml("f-valor-total", c.valor_contrato_total, "Valor do contrato total (R$)")+moneyFieldHtml("f-bonus", c.bonus_parcela4||0, "Bônus parcela 4 (R$, opcional)")+'</div>'+iofBoxHtml("f")+
  '<div class="field row3"><div class="field"><label>Data de fechamento (p/ comissão)</label><input type="date" id="f-fechamento" value="'+(c.data_fechamento||c.data_inclusao||"")+'"></div><div class="field"><label>Última revisão de plano</label><input type="date" id="f-revisao" value="'+(c.ultima_revisao||"")+'"></div><div class="field"><label>Status</label><select id="f-status"><option'+(c.status==="Ativo"?' selected':'')+'>Ativo</option><option'+(c.status==="Cancelado"?' selected':'')+'>Cancelado</option></select></div></div>'+
  '<div class="field row3"><div class="field"><label>Reajuste (índice %)</label><input type="number" step="0.01" id="f-reajuste-pct" value="'+(c.percentual_reajuste||"")+'" placeholder="ex: 8,5"></div><div class="field"><label>&nbsp;</label><button type="button" class="btn btn-ghost" id="btn-aplicar-reajuste">Aplicar reajuste ao valor do contrato</button></div><div class="field"><label>Último reajuste em</label><input type="date" id="f-reajuste-data" value="'+(c.data_ultimo_reajuste||"")+'" readonly></div></div>'+
  '</fieldset>'+
  '<fieldset><legend>Plano anterior e carências</legend>'+
  '<div class="field row2"><div class="field"><label>Já possuía plano de saúde?</label><select id="f-plano-atual-tem"><option value="">—</option><option value="Sim"'+(c.plano_atual_tem===true?' selected':'')+'>Sim</option><option value="Não"'+(c.plano_atual_tem===false?' selected':'')+'>Não</option></select></div>'+
    '<div class="field" id="f-plano-atual-nome-wrap" style="'+(c.plano_atual_tem?"":"display:none;")+'"><label>Qual plano?</label><input id="f-plano-atual-nome" value="'+escapeHtml(c.plano_atual_nome||"")+'" placeholder="ex: Bradesco"></div></div>'+
  '<div class="field row2"><div class="field"><label>Compra de carências?</label><select id="f-compra-carencias"><option value="">—</option><option value="Sim"'+(c.compra_carencias===true?' selected':'')+'>Sim</option><option value="Não"'+(c.compra_carencias===false?' selected':'')+'>Não</option></select></div>'+
    '<div class="field"><label>Coparticipação?</label><select id="f-coparticipacao"><option value="">—</option><option value="Sim"'+(c.coparticipacao===true?' selected':'')+'>Sim</option><option value="Não"'+(c.coparticipacao===false?' selected':'')+'>Não</option></select></div></div>'+
  '<div class="field row2"><div class="field"><label>Modelo de carência (quadro da operadora)</label><select id="f-carencia-modelo"><option value="">—</option>'+
    state.carencia_modelos.map(function(m){ return '<option value="'+m.id+'"'+(c.carencia_modelo_id===m.id?' selected':'')+'>'+escapeHtml(m.nome)+'</option>'; }).join("")+
  '</select></div><div class="field"><label>Faixa / categoria</label><select id="f-carencia-categoria">'+carenciaCategoriaOptionsHtml(c.carencia_modelo_id, c.carencia_categoria)+'</select></div></div>'+
  (state.carencia_modelos.length===0? '<div class="muted" style="font-size:11.5px;">Nenhum modelo cadastrado ainda — cadastre em Parâmetros &gt; Modelos de carência.</div>' : '')+
  '<div id="carencia-preview" style="margin-top:6px;"></div>'+
  '</fieldset>'+
  '<fieldset><legend>Boleto mensal</legend>'+
  '<div class="field row2">'+
    '<label class="rowflex" style="font-weight:400;"><input type="checkbox" id="f-boleto-ativo" '+(c.boleto_ativo?'checked':'')+'> Enviamos boleto mensalmente para este cliente (recorrente)</label>'+
    '<div class="field"><label>Dia do vencimento (1 a 31)</label><input type="number" id="f-boleto-dia" min="1" max="31" value="'+(c.boleto_dia_vencimento||"")+'" placeholder="ex: 10"></div>'+
  '</div>'+
  '</fieldset>'+
  '<fieldset><legend>Dados bancários do titular (opcional)</legend>'+
  '<div class="field row3"><div class="field"><label>Banco</label><input id="f-banco" value="'+escapeHtml(banco.banco||"")+'"></div><div class="field"><label>Agência</label><input id="f-agencia" value="'+escapeHtml(banco.agencia||"")+'"></div><div class="field"><label>Conta</label><input id="f-conta" value="'+escapeHtml(banco.conta||"")+'"></div></div>'+
  '<div class="field row2"><div class="field"><label>Tipo de conta</label><input id="f-tipo-conta" value="'+escapeHtml(banco.tipo_conta||"")+'" placeholder="Corrente / Poupança"></div><div class="field"><label>Chave PIX</label><input id="f-pix" value="'+escapeHtml(banco.pix||"")+'"></div></div>'+
  '</fieldset>'+
  '<fieldset><legend>Titulares e dependentes</legend>'+
  '<div class="muted" style="font-size:11.5px;margin-bottom:8px;">Contratos com mais de um titular (ex: sócios da mesma empresa): cadastre cada um como "Titular adicional" e depois escolha, em cada dependente, a qual titular ele pertence.</div>'+
  '<div id="dep-list">'+(function(){
    var oldIdToRowIndex = {};
    deps.forEach(function(d,i){ if(d.id) oldIdToRowIndex[d.id] = String(i); });
    return deps.map(function(d,i){
      var hint = (d.titular_ref_id && oldIdToRowIndex.hasOwnProperty(d.titular_ref_id)) ? oldIdToRowIndex[d.titular_ref_id] : "";
      return depRowHtml(d, i, hint);
    }).join("");
  })()+'</div>'+
  '<button type="button" class="linklike" id="btn-add-dep" style="margin-top:6px;">+ adicionar dependente</button></fieldset>'+
  '<div class="field"><label>Observações</label><textarea id="f-obs">'+escapeHtml(c.observacoes||"")+'</textarea></div>';
}

/* ===== Valor de cada vida pela tabela do contrato (titular e dependentes) ===== */
function tabelaParaFormulario(c){
  if(c && c.id){ var t = tabelaAtualDoCliente(c.id); if(t) return t; }
  if(c && c.lead_id){ var tl = tabelasDoLead(c.lead_id)[0]; if(tl) return tl; }
  return null;
}
function wireValoresPorFaixa(c){
  var tabela = tabelaParaFormulario(c);
  var sel = document.getElementById("f-categoria");
  if(!sel) return;
  var cats = categoriasDaTabela(tabela);
  var atual = sel.getAttribute("data-atual") || "";
  if(!atual && c && c.lead_id){
    var lead = state.leads.filter(function(l){ return l.id===c.lead_id; })[0];
    var palpite = lead && lead.categoria_plano ? cats.filter(function(k){ return k.toLowerCase().indexOf(String(lead.categoria_plano).toLowerCase())===0; })[0] : null;
    if(palpite) atual = palpite;
  }
  sel.innerHTML = '<option value="">—</option>'+cats.map(function(k){ return '<option'+(k===atual?' selected':'')+'>'+escapeHtml(k)+'</option>'; }).join("");
  var catHint = document.getElementById("f-categoria-hint");
  if(!cats.length && catHint) catHint.textContent = "Cadastre a tabela comercializada (implantação ou “tabela & upgrade”) para o sistema calcular o valor de cada vida.";
  function valorDe(nasc, cat){
    if(!tabela || !cat || !nasc) return null;
    var f = computeFaixa(nasc); if(!f) return null;
    var v = valorNaTabela(tabela, cat, f.label);
    return v==null ? null : {valor:v, faixa:f.label};
  }
  function dica(input){
    var h = input.nextElementSibling;
    if(!h || !h.classList || !h.classList.contains("op-valor-hint")){ h = document.createElement("span"); h.className = "op-valor-hint"; input.insertAdjacentElement("afterend", h); }
    return h;
  }
  function pintar(preencherVazios){
    var cat = sel.value;
    var soma = 0, n = 0, completos = 0;
    var nascT = document.getElementById("f-nasc").value;
    var rT = valorDe(nascT, cat);
    var inT = document.getElementById("f-valor-benef");
    var hT = dica(inT);
    if(hT) hT.textContent = rT ? "Tabela: "+fmtMoney(rT.valor)+" · "+rT.faixa : "";
    if(rT){ if(preencherVazios && !inT.value) inT.value = moneyDisplay(rT.valor); soma += rT.valor; completos++; }
    n++;
    Array.prototype.forEach.call(document.querySelectorAll("[data-dep-row]"), function(row){
      var nasc = row.querySelector(".dep-nasc").value;
      if(!nasc && !row.querySelector(".dep-nome").value) return;
      n++;
      var catDep = (row.querySelector(".dep-categoria")||{}).value || cat;
      var r = valorDe(nasc, catDep);
      var inp = row.querySelector(".dep-valor");
      var h = dica(inp);
      if(h) h.textContent = r ? "Tabela: "+fmtMoney(r.valor)+" · "+r.faixa : (nasc && cat ? "Sem valor nessa faixa" : "");
      if(r){ if(preencherVazios && !inp.value) inp.value = moneyDisplay(r.valor); soma += r.valor; completos++; }
    });
    var box = document.getElementById("f-soma-tabela");
    if(box){
      box.innerHTML = (cat && completos) ? '<div class="op-soma-linha"><span>Soma pela tabela ('+completos+' de '+n+' vida'+(n===1?'':'s')+')</span><b>'+fmtMoney(soma)+'</b></div><button type="button" class="linklike" id="f-usar-soma">usar como valor do contrato</button>' : '';
      var usar = document.getElementById("f-usar-soma");
      if(usar) usar.onclick = function(){ document.getElementById("f-valor-total").value = moneyDisplay(Math.round(soma*100)/100); toast("Valor do contrato atualizado pela soma da tabela."); };
    }
  }
  sel.addEventListener("change", function(){ pintar(true); });
  var form = document.getElementById("modal-body") || document;
  form.addEventListener("input", function(e){ if(e.target.matches && e.target.matches("#f-nasc, .dep-nasc, .dep-nome")) pintar(true); });
  form.addEventListener("click", function(e){ if(e.target && (e.target.id==="btn-add-dep" || e.target.hasAttribute("data-remove-dep"))) setTimeout(function(){ pintar(false); }, 0); });
  pintar(true);
}
/* Lista "vidas e valores" no cartão do cliente */
function vidasValoresHtml(c){
  var tabela = tabelaAtualDoCliente(c.id);
  var pessoas = [{nome: c.titular_nome || clienteLabel(c), tipo:"Titular", nasc:c.data_nascimento, valor:c.valor_por_beneficiario, cat:c.categoria_contratada}]
    .concat(depsOf(c.id).map(function(d){ return {nome:d.nome, tipo:d.tipo||"Dependente", nasc:d.data_nascimento, valor:d.valor_beneficiario, cat:d.categoria_contratada||c.categoria_contratada}; }));
  var total = 0, algum = false;
  var linhas = pessoas.map(function(p){
    var f = p.nasc ? computeFaixa(p.nasc) : null;
    var idade = p.nasc ? ageOnISO(p.nasc, todayISO()) : null;
    var v = (p.valor!=null && p.valor!=="" && Number(p.valor)>0) ? Number(p.valor) : null, origem = "";
    if(v==null && tabela && p.cat && f){ v = valorNaTabela(tabela, p.cat, f.label); origem = v!=null ? ' <span class="muted" title="calculado pela tabela do contrato">· tabela</span>' : ''; }
    if(v!=null){ total += v; algum = true; }
    return '<div class="op-vida"><span class="op-vida-nome">'+escapeHtml(p.nome||"—")+' <span class="muted">'+escapeHtml(p.tipo)+(idade!=null? ' · '+idade+' anos':'')+'</span></span>'+
      '<span class="op-vida-faixa">'+(f? f.label : '<span class="muted">sem nascimento</span>')+'</span>'+
      '<span class="op-vida-valor">'+(v!=null? fmtMoney(v)+origem : '<span class="muted">—</span>')+'</span></div>';
  }).join("");
  return '<details class="op-vidas"'+(pessoas.length<=4?' open':'')+'><summary><span>Vidas e valores</span><span class="muted">'+pessoas.length+' vida'+(pessoas.length===1?'':'s')+(algum? ' · '+fmtMoney(total)+'/mês' : '')+(c.categoria_contratada? ' · '+escapeHtml(c.categoria_contratada) : '')+'</span></summary>'+linhas+(!algum && tabela && !c.categoria_contratada? '<div class="op-vida muted" style="display:block;font-size:12.5px;">Escolha a <b>categoria contratada</b> em “editar” para o sistema mostrar o valor de cada vida pela tabela.</div>' : '')+'</details>';
}

function depRowHtml(d,i,titularHint){
  d=d||{};
  var tipo = d.tipo||"Dependente";
  return '<div class="deprow" data-dep-row="'+i+'">'+
    '<div class="deprow-fields">'+
      '<div class="field"><label>Nome</label><input class="dep-nome" value="'+escapeHtml(d.nome||"")+'"></div>'+
      '<div class="field"><label>CPF</label><input class="dep-cpf" value="'+escapeHtml(d.cpf||"")+'"></div>'+
      '<div class="field"><label>Nascimento <span class="dep-idade-out muted">'+(d.data_nascimento? "("+ageOnISO(d.data_nascimento, todayISO())+" ano"+(ageOnISO(d.data_nascimento, todayISO())===1?"":"s")+")" : "")+'</span></label><input type="date" class="dep-nasc" value="'+(d.data_nascimento||"")+'"></div>'+
      '<div class="field"><label>Nº carteirinha</label><input class="dep-carteirinha" value="'+escapeHtml(d.numero_carteirinha||"")+'"></div>'+
      '<div class="field"><label>Tipo</label><select class="dep-tipo">'+TIPOS_TITULARIDADE.map(function(t){return '<option'+(tipo===t?' selected':'')+'>'+t+'</option>';}).join("")+'</select></div>'+
      '<div class="field"><label>Valor benefíc. (R$)</label><input type="text" inputmode="decimal" class="money-input dep-valor" value="'+escapeHtml(moneyDisplay(d.valor_beneficiario))+'" placeholder="0,00"><input type="hidden" class="dep-categoria" value="'+escapeHtml(d.categoria_contratada||"")+'"></div>'+
      '<button type="button" class="iconbtn" data-remove-dep="'+i+'">✕</button>'+
    '</div>'+
    '<div class="field dep-titular-wrap" style="margin-top:6px;'+(tipo==="Dependente"?"":"display:none;")+'"><label>Titular responsável</label><select class="dep-titular-ref" data-dep-titular-value="'+escapeHtml(titularHint||"")+'"><option value="">Titular principal</option></select></div>'+
  '</div>';
}
function wireClienteFormDeps(){
  var list = document.getElementById("dep-list");
  if(!list) return;
  document.getElementById("btn-add-dep").onclick = function(){
    var idx = list.querySelectorAll("[data-dep-row]").length;
    var div = document.createElement("div");
    div.innerHTML = depRowHtml({}, idx);
    list.appendChild(div.firstChild);
    wireDepRemovals();
    refreshTitularSelects();
  };
  wireDepRemovals();
  list.addEventListener("change", function(e){
    if(e.target.classList.contains("dep-tipo")){
      var wrap = e.target.closest("[data-dep-row]").querySelector(".dep-titular-wrap");
      if(wrap) wrap.style.display = e.target.value==="Dependente" ? "" : "none";
      refreshTitularSelects();
    }
  });
  list.addEventListener("input", function(e){
    if(e.target.classList.contains("dep-nome")) refreshTitularSelects();
    if(e.target.classList.contains("dep-nasc")){
      var out = e.target.closest("[data-dep-row]").querySelector(".dep-idade-out");
      if(!out) return;
      if(!e.target.value){ out.textContent = ""; return; }
      var idade = ageOnISO(e.target.value, todayISO());
      out.textContent = "("+idade+" ano"+(idade===1?"":"s")+")";
    }
  });
  refreshTitularSelects();
}
function wireDepRemovals(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-dep]"), function(btn){
    btn.onclick = function(){ btn.closest("[data-dep-row]").remove(); refreshTitularSelects(); };
  });
}
/* Recalcula as opções de "Titular responsável" de todo mundo, a partir das linhas
   marcadas como "Titular adicional" no momento — chamado sempre que alguém adiciona,
   remove ou muda o tipo/nome de uma linha, pra manter a lista de titulares em dia. */
function refreshTitularSelects(){
  var list = document.getElementById("dep-list");
  if(!list) return;
  var rows = Array.prototype.slice.call(list.querySelectorAll("[data-dep-row]"));
  var titulares = rows.map(function(row){
    var tipoEl = row.querySelector(".dep-tipo");
    var nomeEl = row.querySelector(".dep-nome");
    return {rowIndex: row.getAttribute("data-dep-row"), tipo: tipoEl?tipoEl.value:"Dependente", nome: nomeEl?nomeEl.value.trim():""};
  }).filter(function(r){ return r.tipo==="Titular adicional"; });
  rows.forEach(function(row){
    var sel = row.querySelector(".dep-titular-ref");
    if(!sel) return;
    var current = sel.value || sel.getAttribute("data-dep-titular-value") || "";
    sel.innerHTML = '<option value="">Titular principal</option>'+titulares.map(function(t){ return '<option value="'+t.rowIndex+'">'+escapeHtml(t.nome||("Titular adicional (linha "+(parseInt(t.rowIndex,10)+1)+")"))+'</option>'; }).join("");
    if(titulares.some(function(t){return t.rowIndex===current;})) sel.value = current;
    sel.removeAttribute("data-dep-titular-value");
  });
}
function wireClienteFormExtra(){
wireIofBox("f-valor-total", "f", function(){ var v = function(id){ var e = document.getElementById(id); return e ? e.value : ""; }; return v("f-plano")+" "+v("f-categoria"); });
  var btnMostrarSenha = document.getElementById("f-portal-mostrar");
  if(btnMostrarSenha) btnMostrarSenha.onclick = function(){ var el = document.getElementById("f-portal-senha"); var vis = el.type==="text"; el.type = vis ? "password" : "text"; btnMostrarSenha.textContent = vis ? "mostrar" : "ocultar"; };
  var elNasc = document.getElementById("f-nasc");
  var elIdadeOut = document.getElementById("f-idade-out");
  function updateIdade(){
    if(!elNasc.value){ elIdadeOut.textContent = ""; return; }
    var idade = ageOnISO(elNasc.value, todayISO());
    elIdadeOut.textContent = "("+idade+" ano"+(idade===1?"":"s")+")";
  }
  if(elNasc){ elNasc.addEventListener("input", updateIdade); updateIdade(); }

  var elCnpj = document.getElementById("f-cnpj");
  var elCnpjStatus = document.getElementById("f-cnpj-status");
  if(elCnpj){
    elCnpj.addEventListener("input", function(){ elCnpj.value = maskCNPJ(elCnpj.value); });
    elCnpj.addEventListener("blur", async function(){
      var digits = elCnpj.value.replace(/\D/g,"");
      if(digits.length !== 14){ return; }
      elCnpjStatus.textContent = "Buscando empresa na Receita Federal…";
      try{
        var resp = await fetch("https://brasilapi.com.br/api/cnpj/v1/"+digits);
        if(!resp.ok){ elCnpjStatus.textContent = "CNPJ não encontrado."; return; }
        var data = await resp.json();
        var elRazao = document.getElementById("f-razao");
        if(elRazao && !elRazao.value.trim()) elRazao.value = data.razao_social || data.nome_fantasia || "";
        elCnpjStatus.textContent = "Empresa encontrada: "+(data.razao_social||data.nome_fantasia||"—")+" — confira os demais dados.";
      }catch(e){
        console.error(e);
        elCnpjStatus.textContent = "Não foi possível buscar o CNPJ agora — preencha manualmente.";
      }
    });
  }
  var elCpf = document.getElementById("f-cpf");
  if(elCpf){ elCpf.addEventListener("input", function(){ elCpf.value = maskCPF(elCpf.value); }); }

  var elCep = document.getElementById("f-cep");
  var elCepStatus = document.getElementById("f-cep-status");
  if(elCep){
    elCep.addEventListener("blur", async function(){
      var digits = elCep.value.replace(/\D/g,"");
      if(digits.length !== 8){ return; }
      elCepStatus.textContent = "Buscando endereço…";
      try{
        var resp = await fetch("https://viacep.com.br/ws/"+digits+"/json/");
        var data = await resp.json();
        if(data.erro){ elCepStatus.textContent = "CEP não encontrado."; return; }
        document.getElementById("f-end-rua").value = data.logradouro || "";
        document.getElementById("f-end-bairro").value = data.bairro || "";
        document.getElementById("f-end-cidade").value = data.localidade || "";
        document.getElementById("f-end-uf").value = data.uf || "";
        elCepStatus.textContent = "Endereço preenchido automaticamente — confira o número e complemento.";
      }catch(e){
        console.error(e);
        elCepStatus.textContent = "Não foi possível buscar o CEP agora — preencha manualmente.";
      }
    });
  }

  var elVigInicio = document.getElementById("f-vig-inicio");
  var elVigMeses = document.getElementById("f-vig-meses");
  var elVigFim = document.getElementById("f-vig-fim");
  function updateVigFim(){
    if(!elVigInicio.value) return;
    elVigFim.value = addMonthsISO(elVigInicio.value, parseInt(elVigMeses.value,10)) || elVigFim.value;
  }
  if(elVigInicio){ elVigInicio.addEventListener("change", updateVigFim); }
  if(elVigMeses){ elVigMeses.addEventListener("change", updateVigFim); }

  var elPlanoAtualTem = document.getElementById("f-plano-atual-tem");
  var elPlanoAtualNomeWrap = document.getElementById("f-plano-atual-nome-wrap");
  if(elPlanoAtualTem && elPlanoAtualNomeWrap){
    elPlanoAtualTem.addEventListener("change", function(){ elPlanoAtualNomeWrap.style.display = elPlanoAtualTem.value==="Sim" ? "" : "none"; });
  }
  var elCarModelo = document.getElementById("f-carencia-modelo");
  var elCarCategoria = document.getElementById("f-carencia-categoria");
  function updateCarenciaPreview(){
    var preview = document.getElementById("carencia-preview");
    if(!preview) return;
    var vig = elVigInicio ? elVigInicio.value : "";
    var modeloId = elCarModelo ? elCarModelo.value : "";
    var categoria = elCarCategoria ? elCarCategoria.value : "";
    var rows = calcularCarencias(vig, modeloId, categoria);
    preview.innerHTML = rows ? ('<div class="muted" style="font-size:11.5px;margin-bottom:4px;">Carências calculadas a partir da vigência (início):</div>'+carenciasTableHtml(rows)) : '';
  }
  if(elCarModelo){
    elCarModelo.addEventListener("change", function(){
      if(elCarCategoria) elCarCategoria.innerHTML = carenciaCategoriaOptionsHtml(elCarModelo.value, "");
      updateCarenciaPreview();
    });
  }
  if(elCarCategoria){ elCarCategoria.addEventListener("change", updateCarenciaPreview); }
  if(elVigInicio){ elVigInicio.addEventListener("change", updateCarenciaPreview); }
  updateCarenciaPreview();

  var btnReajuste = document.getElementById("btn-aplicar-reajuste");
  if(btnReajuste){
    btnReajuste.onclick = function(){
      var pct = parseFloat(document.getElementById("f-reajuste-pct").value);
      if(!pct){ toast("Informe o percentual de reajuste."); return; }
      var elValor = document.getElementById("f-valor-total");
      var atual = parseMoneyBR(elValor.value);
      var novo = atual * (1 + pct/100);
      elValor.value = moneyDisplay(novo);
      document.getElementById("f-reajuste-data").value = todayISO();
      toast("Reajuste de "+pct+"% aplicado ao valor do contrato.");
    };
  }
}
function readClienteForm(){
  var rows = Array.prototype.slice.call(document.querySelectorAll("[data-dep-row]"));
  var rowIdMap = {};
  rows.forEach(function(row){ rowIdMap[row.getAttribute("data-dep-row")] = genUUID(); });
  var deps=[];
  rows.forEach(function(row){
    var idx = row.getAttribute("data-dep-row");
    var nome = row.querySelector(".dep-nome").value.trim();
    var cpf = row.querySelector(".dep-cpf").value.trim();
    var nasc = row.querySelector(".dep-nasc").value;
    var carteirinhaEl = row.querySelector(".dep-carteirinha");
    var carteirinha = carteirinhaEl ? carteirinhaEl.value.trim() : "";
    var valor = parseMoneyBR(row.querySelector(".dep-valor").value);
    var catEl = row.querySelector(".dep-categoria");
    var catTit = document.getElementById("f-categoria");
    var categoriaDep = (catEl && catEl.value) || (catTit && catTit.value) || null;
    var tipoEl = row.querySelector(".dep-tipo");
    var tipo = tipoEl ? tipoEl.value : "Dependente";
    var titularSel = row.querySelector(".dep-titular-ref");
    var titularRefRowIndex = (tipo==="Dependente" && titularSel && titularSel.value) ? titularSel.value : null;
    if(nome||cpf||nasc) deps.push({
      id: rowIdMap[idx], nome:nome, cpf:cpf, data_nascimento:nasc||null, numero_carteirinha:carteirinha, valor_beneficiario:valor, tipo:tipo, categoria_contratada:categoriaDep,
      titular_ref_id: titularRefRowIndex ? rowIdMap[titularRefRowIndex] : null
    });
  });
  // titulares adicionais precisam ser inseridos antes dos dependentes que apontam pra eles
  // (a chave estrangeira é checada linha a linha, na ordem do insert).
  deps.sort(function(a,b){ return (a.tipo==="Titular adicional"?0:1) - (b.tipo==="Titular adicional"?0:1); });
  var banco = {
    banco: document.getElementById("f-banco").value.trim(),
    agencia: document.getElementById("f-agencia").value.trim(),
    conta: document.getElementById("f-conta").value.trim(),
    tipo_conta: document.getElementById("f-tipo-conta").value.trim(),
    pix: document.getElementById("f-pix").value.trim()
  };
  return {
    data: {
      titular_nome: document.getElementById("f-titular").value.trim(),
      razao_social: document.getElementById("f-razao").value.trim(),
      cnpj_cpf: document.getElementById("f-cnpj").value.trim(),
      cpf: document.getElementById("f-cpf").value.trim(),
      rg: document.getElementById("f-rg").value.trim(),
      responsavel_financeiro: document.getElementById("f-resp-financeiro").value.trim(),
      drive_link: document.getElementById("f-drive-link").value.trim(),
      data_nascimento: document.getElementById("f-nasc").value || null,
      email: document.getElementById("f-email").value.trim(),
      telefone: document.getElementById("f-telefone").value.trim(),
      numero_carteirinha: document.getElementById("f-carteirinha").value.trim(),
      produto: document.getElementById("f-produto").value,
      plano_nome: document.getElementById("f-plano").value.trim(),
      vendedor: document.getElementById("f-vendedor").value,
      data_inclusao: document.getElementById("f-inclusao").value || null,
      vigencia_inicio: document.getElementById("f-vig-inicio").value || null,
      vigencia_fim: document.getElementById("f-vig-fim").value || null,
      duracao_contrato_meses: parseInt(document.getElementById("f-vig-meses").value,10)||12,
      valor_por_beneficiario: parseMoneyBR(document.getElementById("f-valor-benef").value),
      categoria_contratada: (document.getElementById("f-categoria") && document.getElementById("f-categoria").value) || null,
      valor_contrato_total: parseMoneyBR(document.getElementById("f-valor-total").value),
      bonus_parcela4: parseMoneyBR(document.getElementById("f-bonus").value),
      data_fechamento: document.getElementById("f-fechamento").value || null,
      ultima_revisao: document.getElementById("f-revisao").value || null,
      status: document.getElementById("f-status").value,
      percentual_reajuste: parseFloat(document.getElementById("f-reajuste-pct").value)||null,
      data_ultimo_reajuste: document.getElementById("f-reajuste-data").value || null,
      boleto_ativo: document.getElementById("f-boleto-ativo").checked,
      boleto_dia_vencimento: parseInt(document.getElementById("f-boleto-dia").value,10) || null,
      plano_atual_tem: (function(){ var v=document.getElementById("f-plano-atual-tem").value; return v===""?null:(v==="Sim"); })(),
      plano_atual_nome: document.getElementById("f-plano-atual-nome").value.trim(),
      compra_carencias: (function(){ var v=document.getElementById("f-compra-carencias").value; return v===""?null:(v==="Sim"); })(),
      coparticipacao: (function(){ var v=document.getElementById("f-coparticipacao").value; return v===""?null:(v==="Sim"); })(),
      carencia_modelo_id: document.getElementById("f-carencia-modelo").value || null,
      carencia_categoria: document.getElementById("f-carencia-categoria").value || null,
      cep: document.getElementById("f-cep").value.trim(),
      endereco_numero: document.getElementById("f-end-numero").value.trim(),
      endereco_complemento: document.getElementById("f-end-compl").value.trim(),
      endereco_rua: document.getElementById("f-end-rua").value.trim(),
      endereco_bairro: document.getElementById("f-end-bairro").value.trim(),
      endereco_cidade: document.getElementById("f-end-cidade").value.trim(),
      endereco_uf: document.getElementById("f-end-uf").value.trim(),
      dados_bancarios: banco,
      portal_url: document.getElementById("f-portal-url").value.trim() || null,
      portal_login: document.getElementById("f-portal-login").value.trim() || null,
      portal_senha: document.getElementById("f-portal-senha").value || null,
      observacoes: document.getElementById("f-obs").value.trim()
    },
    deps: deps
  };
}
function openClienteModal(existing, afterSave, seedDeps){
  var isEdit = !!(existing && existing.id);
  var deps = isEdit? depsOf(existing.id) : (seedDeps || []);
  openModal(isEdit?"Editar cliente":"Novo cliente", clienteFormHtml(existing, deps), async function(closeFn){
    var parsed = readClienteForm();
    if(existing && existing.lead_id) parsed.data.lead_id = existing.lead_id;
    if(!parsed.data.titular_nome && !parsed.data.razao_social){ toast("Informe o nome do titular ou a razão social."); return; }
    var clienteId;
    if(isEdit){
      var ok = await dbUpdate("clientes", existing.id, parsed.data);
      if(!ok) return;
      clienteId = existing.id;
      await sb.from("dependentes").delete().eq("cliente_id", clienteId);
    } else {
      var created = await dbInsert("clientes", parsed.data);
      if(!created) return;
      clienteId = created.id;
    }
    if(parsed.deps.length){
      var rows = parsed.deps.map(function(d){ d.cliente_id = clienteId; return d; });
      await sb.from("dependentes").insert(rows);
    }
    await reload("dependentes");
    closeFn();
    if(typeof afterSave === "function") afterSave(clienteId);
  });
  wireClienteFormDeps();
  wireClienteFormExtra();
  wireValoresPorFaixa(existing);
}

/* ================= BOLETOS (envio mensal recorrente) =================
   Cliente com boleto_ativo=true tem um dia de vencimento fixo (boleto_dia_vencimento).
   Cada mês gera, sob demanda, um registro em boletos_clientes (mes_referencia "AAAA-MM")
   guardando vencimento, data planejada de envio, valor conferido, anexos e se já foi
   enviado — histórico completo, mês a mês. */
function boletoDoMes(clienteId, mk){
  return state.boletos_clientes.filter(function(b){ return b.cliente_id===clienteId && b.mes_referencia===mk; })[0];
}
/* Sugestão de data de envio: 10 dias antes do vencimento, mas nunca cai em fim de semana
   (Agatha só manda segunda e sexta) — se cair sábado ou domingo, volta pra sexta anterior,
   nunca empurra pra frente, senão furaria os 10 dias de antecedência. Continua editável. */
function sugerirDataEnvio(vencISO){
  if(!vencISO) return null;
  var d = addDaysISO(vencISO, -10);
  var dow = parseISO(d).getDay(); // 0=domingo … 6=sábado
  if(dow===6) d = addDaysISO(d, -1);
  else if(dow===0) d = addDaysISO(d, -2);
  return d;
}
/* Valor esperado do boleto = valor do contrato mantido no cadastro do cliente (é o campo
   que a equipe já atualiza quando entra/sai beneficiário — não criamos um livro-razão novo). */
/* ================= IOF DAS SEGURADORAS (2,38%) =================
   Omint, SulAmérica, Bradesco, Porto e Seguros Unimed cobram IOF sobre o prêmio.
   Regra da casa: o valor guardado no negócio (valor_estimado) e no cliente
   (valor_contrato_total) é o PRÊMIO SEM IOF — é a base da comissão, da meta e dos
   relatórios. O total com IOF é calculado na hora (boleto e conferência). */
var IOF_ALIQUOTA = 0.0238;
var IOF_RE = /omint|sul ?am[eé]rica|bradesco|porto|seguros unimed/i;
function cobraIOF(txt){ return IOF_RE.test(String(txt||"")); }
function clienteCobraIOF(c){ return !!c && cobraIOF((c.plano_nome||"")+" "+(c.categoria_contratada||"")); }
function comIOF(v){ return Math.round((v||0)*(1+IOF_ALIQUOTA)*100)/100; }
function semIOF(total){ return Math.round((total||0)/(1+IOF_ALIQUOTA)*100)/100; }
function iofBoxHtml(pref){ return '<div class="helpbox" id="'+pref+'-iof-box" style="display:none;margin:-4px 0 12px;"></div>'; }
function wireIofBox(valorId, pref, getTexto){
  var box = document.getElementById(pref+"-iof-box"), valEl = document.getElementById(valorId);
  if(!box || !valEl) return;
  function atualizar(){
    if(!cobraIOF(getTexto())){ box.style.display = "none"; return; }
    box.style.display = "";
    if(!document.getElementById(pref+"-iof-total")){
      box.innerHTML = '<div style="font-weight:600;margin-bottom:4px;">Seguradora com IOF de 2,38%</div>'+
        '<div style="font-size:13px;">O valor acima é o <b>prêmio sem IOF</b> — base da comissão, da meta e dos relatórios. Total do boleto (com IOF): <b id="'+pref+'-iof-calc">—</b></div>'+
        '<div class="rowflex" style="margin-top:8px;gap:8px;align-items:center;font-size:13px;flex-wrap:wrap;">Só tem o total com IOF? '+
        '<input type="text" inputmode="decimal" id="'+pref+'-iof-total" placeholder="total com IOF" style="max-width:160px;"> '+
        '<button type="button" class="btn btn-ghost" id="'+pref+'-iof-usar">calcular sem IOF</button></div>';
      document.getElementById(pref+"-iof-usar").onclick = function(){
        var tot = parseMoneyBR(document.getElementById(pref+"-iof-total").value);
        if(!tot) return;
        valEl.value = moneyDisplay(semIOF(tot));
        atualizar();
      };
    }
    var base = parseMoneyBR(valEl.value) || 0;
    document.getElementById(pref+"-iof-calc").textContent = base ? fmtMoney(comIOF(base)) : "—";
  }
  valEl.addEventListener("input", atualizar);
  valEl.addEventListener("blur", atualizar);
  ["l-operadora","l-operadora-outros","l-categoria-plano","f-plano","f-categoria"].forEach(function(id){
    var el = document.getElementById(id);
    if(el){ el.addEventListener("change", atualizar); el.addEventListener("input", atualizar); }
  });
  atualizar();
}
function valorEsperadoCliente(c){ var v = c.valor_contrato_total || 0; return clienteCobraIOF(c) ? comIOF(v) : v; }
/* Teve alguma tarefa de Inclusão/Exclusão de beneficiário vencendo neste mês pra este cliente? */
function clienteTeveAlteracaoNoMes(clienteId, mk){
  return state.tarefas.some(function(t){
    return t.cliente_id===clienteId && (t.tipo==="Inclusão"||t.tipo==="Exclusão") && t.data_vencimento && monthKeyFromISO(t.data_vencimento)===mk;
  });
}
function conferenciaBadgeHtml(valorEsperado, valorBoleto){
  if(valorBoleto==null || valorBoleto==="") return '<div class="muted" style="font-size:12px;">Informe o valor do boleto pra conferir.</div>';
  var diff = Math.round((valorBoleto-valorEsperado)*100)/100;
  if(Math.abs(diff)<0.01) return '<span class="pill pill-ok">✓ bate com o esperado</span>';
  return '<span class="pill pill-bad">não bate — diferença de '+fmtMoney(Math.abs(diff))+(diff>0?" a mais":" a menor")+'</span>';
}
async function salvarCampoBoleto(cliente, mk, patch){
  var b = boletoDoMes(cliente.id, mk);
  if(b){ await dbUpdate("boletos_clientes", b.id, patch); }
  else {
    var venc = vencimentoDoMes(mk, cliente.boleto_dia_vencimento);
    var data = Object.assign({cliente_id:cliente.id, mes_referencia:mk, data_vencimento:venc}, patch);
    await dbInsert("boletos_clientes", data);
  }
  openBoletoModal(cliente, mk);
}
async function uploadBoletoAnexo(cliente, mk, tipo, file){
  var ext = (file.name.split(".").pop()||"pdf").toLowerCase();
  var path = cliente.id+"/"+mk+"/"+tipo+"."+ext;
  var up = await sb.storage.from("boletos").upload(path, file, {upsert:true});
  if(up.error){ toast("Erro ao enviar arquivo: "+up.error.message); return; }
  var patch = {}; patch[tipo==="boleto"?"boleto_arquivo_path":"demonstrativo_arquivo_path"] = path;
  await salvarCampoBoleto(cliente, mk, patch);
}
async function baixarBoletoAnexo(path){
  var r = await sb.storage.from("boletos").createSignedUrl(path, 3600);
  if(r.error || !r.data){ toast("Erro ao gerar link do arquivo."); return; }
  window.open(r.data.signedUrl, "_blank");
}
function arquivoFieldHtml(prefix, path){
  return '<div class="rowflex">'+
    '<input type="file" accept="application/pdf,image/*" id="'+prefix+'-file">'+
    (path? '<button type="button" class="linklike" data-baixar-anexo="'+escapeHtml(path)+'">baixar atual</button>' : '<span class="muted" style="font-size:12px;">nenhum arquivo ainda</span>')+
  '</div>';
}
/* ================= BOLETOS — janela de envio (regra D-10, cruzando meses) =================
   Antes a tela só mostrava o mês corrente: boleto que vence no começo do mês seguinte
   (com envio no fim deste mês) ficava invisível até ser tarde. Agora a lista é montada
   pela DATA DE ENVIO, olhando mês passado, atual e os dois próximos. */
var BOLETO_MESES_EXT = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function boletosJanela(){
  var hoje = todayISO(), mk0 = todayMonthKey(), limite = addDaysISO(hoje, 45), recente = addDaysISO(hoje, -3);
  var out = [];
  state.clientes.forEach(function(c){
    if(!c.boleto_ativo || c.status==="Cancelado") return;
    [-1,0,1,2].forEach(function(off){
      var mk = monthKeyAdd(mk0, off);
      var b = boletoDoMes(c.id, mk);
      var venc = (b && b.data_vencimento) || vencimentoDoMes(mk, c.boleto_dia_vencimento);
      if(!venc || venc>limite) return;
      var enviado = !!(b && b.enviado);
      if(venc<hoje && (enviado || venc<recente)) return;
      var envio = (b && b.data_envio_planejada) || sugerirDataEnvio(venc);
      var dias = daysBetween(hoje, venc);
      var status = enviado ? "enviado" : venc<hoje ? "vencido" : envio<hoje ? "atrasado" : envio===hoje ? "hoje" : "proximo";
      out.push({c:c, mk:mk, b:b, venc:venc, envio:envio, dias:dias, status:status, critico: !enviado && dias<=7});
    });
  });
  return out.sort(function(a,b){ return a.envio<b.envio ? -1 : a.envio>b.envio ? 1 : (a.venc<b.venc ? -1 : 1); });
}
function boletosParaEnviarAgora(){
  return boletosJanela().filter(function(x){ return x.status==="vencido" || x.status==="atrasado" || x.status==="hoje"; });
}
/* Sino: a Agatha vê tudo que já devia ter saído; o Henrique só o que está a 7 dias
   ou menos do vencimento sem envio (escalonamento). */
function boletosAlertaParaMim(){
  var nome = currentUserName();
  if(nome!=="Agatha" && nome!=="Henrique") return [];
  var l = boletosParaEnviarAgora();
  return nome==="Agatha" ? l : l.filter(function(x){ return x.critico; });
}
function primeiroNome(s){ return String(s||"").trim().split(/\s+/)[0] || ""; }
function mensagemBoletoWhats(x){
  var c = x.c, b = x.b || {};
  var nome = primeiroNome(c.responsavel_financeiro || c.titular_nome);
  var eu = currentUserName();
  var quem = eu ? ((eu==="Henrique" ? "o " : "a ")+eu+", da One Plus") : "a equipe da One Plus";
  var mes = x.venc ? BOLETO_MESES_EXT[parseInt(x.venc.split("-")[1],10)-1] : "";
  var valor = (b.valor_boleto!=null && b.valor_boleto!=="") ? b.valor_boleto : null;
  var plano = c.plano_nome ? "do plano "+c.plano_nome : "do seu plano";
  return "Olá"+(nome ? ", "+nome : "")+"! Tudo bem? 😊\n\n"+
    "Aqui é "+quem+". Segue o boleto "+plano+(mes ? " de "+mes : "")+(valor ? ", no valor de "+fmtMoney(valor) : "")+(x.venc ? ", com vencimento em "+fmtDateISO(x.venc) : "")+".\n\n"+
    "Pode me confirmar que recebeu, por favor? Qualquer dúvida, é só me chamar por aqui. 💙";
}
function patchEnviado(v){
  return v ? {enviado:true, enviado_em:new Date().toISOString(), enviado_por:(currentUserName()||currentUser())}
           : {enviado:false, enviado_em:null, enviado_por:null};
}
async function salvarBoletoRapido(cliente, mk, patch){
  var b = boletoDoMes(cliente.id, mk);
  if(b) return dbUpdate("boletos_clientes", b.id, patch);
  var data = Object.assign({cliente_id:cliente.id, mes_referencia:mk, data_vencimento:vencimentoDoMes(mk, cliente.boleto_dia_vencimento)}, patch);
  return dbInsert("boletos_clientes", data);
}
async function marcarBoletosEnviados(lista){
  var p = patchEnviado(true), erros = 0;
  for(var i=0;i<lista.length;i++){
    var x = lista[i], r;
    if(x.b) r = await sb.from("boletos_clientes").update(p).eq("id", x.b.id);
    else r = await sb.from("boletos_clientes").insert(Object.assign({cliente_id:x.c.id, mes_referencia:x.mk, data_vencimento:x.venc, criado_por:currentUser()}, p));
    if(r.error){ erros++; console.error(r.error); }
  }
  await reload("boletos_clientes");
  toast(erros ? ("Erro em "+erros+" boleto(s) — confira.") : (lista.length+" boleto(s) marcados como enviados."));
}
function painelBoletosAlertaHtml(){
  var l = boletosParaEnviarAgora();
  if(!l.length) return '';
  var crit = l.filter(function(x){ return x.critico; }).length;
  return '<div class="helpbox" style="border-left:4px solid #c0392b;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;">'+
    '<div>📄 <b>'+l.length+' boleto(s) para enviar agora</b>'+(crit ? ' — '+crit+' vence(m) em até 7 dias' : '')+'.</div>'+
    '<button class="btn btn-primary" data-ir-boletos="1">Abrir boletos</button></div>';
}
document.addEventListener("click", function(e){
  var el = e.target && e.target.closest && e.target.closest("[data-ir-boletos]");
  if(!el) return;
  notifOpen = false;
  state.tab = "boletos";
  posvendaSection = "boletos";
  render();
});
function boletoLinhaHtml(x){
  var c = x.c, b = x.b || {};
  var temTel = !!linkWhatsApp(c.telefone);
  var st = x.status==="enviado" ? '<span class="pill pill-ok">enviado'+(b.enviado_em ? ' em '+fmtDateISO(String(b.enviado_em).slice(0,10)) : '')+(b.enviado_por ? ' · '+escapeHtml(b.enviado_por) : '')+'</span>'
    : x.status==="vencido" ? '<span class="pill pill-bad">venceu sem envio registrado</span>'
    : x.status==="atrasado" ? '<span class="pill pill-bad">envio atrasado '+Math.abs(daysBetween(todayISO(), x.envio))+' dia(s)</span>'
    : x.status==="hoje" ? '<span class="pill pill-warn">enviar hoje</span>'
    : '<span class="pill">envio em '+fmtDateISO(x.envio)+'</span>';
  var vence = x.dias===0 ? "vence hoje" : x.dias===1 ? "vence amanhã" : x.dias<0 ? "venceu há "+Math.abs(x.dias)+" dia(s)" : "vence em "+x.dias+" dias";
  var acoes = x.status==="enviado"
    ? '<button class="linklike" data-boleto-desfazer="'+c.id+'" data-mk="'+x.mk+'">desfazer</button>'
    : (temTel ? '<button class="btn btn-ghost" data-boleto-whats="'+c.id+'" data-mk="'+x.mk+'">📲 WhatsApp</button> ' : '<span class="muted" style="font-size:12px;">sem telefone</span> ')+
      '<button class="btn btn-primary" data-boleto-enviado="'+c.id+'" data-mk="'+x.mk+'">✓ enviado</button>';
  return '<tr class="rowlink" data-abrir-boleto-linha="'+c.id+'" data-mk="'+x.mk+'" style="cursor:pointer;">'+
    '<td>'+escapeHtml(clienteLabel(c))+(clienteTeveAlteracaoNoMes(c.id, x.mk) ? ' <span class="tag">alteração no mês</span>' : '')+'</td>'+
    '<td>'+fmtDateISO(x.venc)+'<div class="muted" style="font-size:12px;">'+vence+'</div></td>'+
    '<td>'+fmtDateISO(x.envio)+'</td>'+
    '<td>'+st+(b.conferido ? ' <span class="pill pill-ok">conferido</span>' : '')+'</td>'+
    '<td>'+(b.boleto_arquivo_path ? '📎' : '—')+'</td>'+
    '<td style="white-space:nowrap;">'+acoes+' <button class="linklike" data-boleto-historico="'+c.id+'">histórico</button></td>'+
  '</tr>';
}
function boletoGrupoHtml(titulo, desc, lista, extra){
  if(!lista.length) return '';
  return '<div class="card"><div class="card-head"><h2>'+titulo+'</h2><div class="meta">'+lista.length+' · '+desc+(extra||'')+'</div></div>'+
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Vencimento</th><th>Envio (D-10)</th><th>Status</th><th>PDF</th><th></th></tr></thead><tbody>'+
    lista.map(boletoLinhaHtml).join("")+'</tbody></table></div></div>';
}
function viewBoletos(){
  var hoje = todayISO();
  var ativos = state.clientes.filter(function(c){ return c.boleto_ativo && c.status!=="Cancelado"; });
  var header = '<div class="topbar"><div><h1>Boletos</h1><div class="desc">Regra da casa: o boleto sai para o cliente 10 dias antes do vencimento. A lista cruza os meses — o que vence no começo do mês que vem já aparece aqui.</div></div></div>';
  if(ativos.length===0) return header + '<div class="card"><div class="card-body"><div class="empty">Nenhum cliente com envio de boleto ativo — marque "Enviamos boleto mensalmente" no cadastro do cliente (aba Clientes).</div></div></div>';
  var semDia = ativos.filter(function(c){ return !c.boleto_dia_vencimento; });
  var j = boletosJanela();
  var agora = j.filter(function(x){ return x.status==="vencido" || x.status==="atrasado" || x.status==="hoje"; });
  var fimSemana = addDaysISO(hoje, 7);
  var semana = j.filter(function(x){ return x.status==="proximo" && x.envio<=fimSemana; });
  var depois = j.filter(function(x){ return x.status==="proximo" && x.envio>fimSemana; });
  var enviados = j.filter(function(x){ return x.status==="enviado"; });
  var crit = agora.filter(function(x){ return x.critico; }).length;
  var resumo = '<div class="tiles">'+
    tile("Enviar agora", agora.length, crit ? (crit+" vence(m) em até 7 dias") : "nada urgente")+
    tile("Próximos 7 dias", semana.length, "")+
    tile("Já enviados", enviados.length, "vencimentos daqui pra frente")+
    tile("Clientes com boleto", ativos.length, semDia.length ? (semDia.length+" sem dia de vencimento") : "")+
    '</div>';
  var bulk = agora.length>1 ? ' · <button class="linklike" data-boleto-enviar-todos="1">marcar todos como enviados</button>' : '';
  var aviso = semDia.length ? '<div class="helpbox">⚠️ '+semDia.length+' cliente(s) com boleto ativo sem dia de vencimento no cadastro — ficam fora dos alertas: '+semDia.map(function(c){ return escapeHtml(clienteLabel(c)); }).join(", ")+'.</div>' : '';
  return header + resumo + aviso +
    (agora.length ? boletoGrupoHtml("🔴 Enviar agora", "a data de envio já chegou", agora, bulk) : '<div class="card"><div class="card-body"><div class="empty">Nenhum boleto atrasado. 🎉</div></div></div>')+
    boletoGrupoHtml("🟡 Próximos 7 dias", "já dá para preparar", semana)+
    boletoGrupoHtml("Mais adiante", "até 45 dias", depois)+
    boletoGrupoHtml("✅ Enviados", "vencimentos daqui pra frente", enviados);
}
function openBoletoHistoricoModal(cliente){
  var rows = state.boletos_clientes.filter(function(b){ return b.cliente_id===cliente.id; })
    .sort(function(a,b){ return (b.mes_referencia||"")<(a.mes_referencia||"")?-1:1; });
  var mesAtual = todayMonthKey();
  var meses = rows.map(function(b){ return b.mes_referencia; });
  if(meses.indexOf(mesAtual)===-1) meses = [mesAtual].concat(meses);
  var body = '<fieldset><legend>Histórico de boletos'+(cliente.boleto_dia_vencimento? ' — vencimento todo dia '+cliente.boleto_dia_vencimento : '')+'</legend>'+
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Mês</th><th>Vencimento</th><th>Status</th><th>Anexos</th><th></th></tr></thead><tbody>'+
    meses.map(function(mk){
      var b = rows.filter(function(x){ return x.mes_referencia===mk; })[0] || {};
      var venc = b.data_vencimento || vencimentoDoMes(mk, cliente.boleto_dia_vencimento);
      return '<tr>'+
        '<td>'+monthLabel(mk)+'</td>'+
        '<td>'+(venc? fmtDateISO(venc) : '—')+'</td>'+
        '<td>'+(b.enviado? '<span class="pill pill-ok">enviado</span>' : '<span class="pill pill-warn">pendente</span>')+(b.conferido? ' <span class="pill pill-ok">conferido</span>' : '')+'</td>'+
        '<td>'+(b.boleto_arquivo_path?'📎':'—')+' '+(b.demonstrativo_arquivo_path?'📎':'—')+'</td>'+
        '<td><button class="linklike" data-abrir-boleto-mes="'+mk+'">abrir</button></td>'+
        '</tr>';
    }).join("")+
    '</tbody></table></div></fieldset>';
  openModal("Histórico de boletos — "+clienteLabel(cliente), body, function(closeFn){ closeFn(); }, "Fechar");
  Array.prototype.forEach.call(document.querySelectorAll("[data-abrir-boleto-mes]"), function(btn){
    btn.onclick = function(){ openBoletoModal(cliente, btn.getAttribute("data-abrir-boleto-mes")); };
  });
}
function openBoletoModal(cliente, mk){
  var b = boletoDoMes(cliente.id, mk) || {};
  var venc = b.data_vencimento || vencimentoDoMes(mk, cliente.boleto_dia_vencimento);
  var sugestao = sugerirDataEnvio(venc);
  var valorEsperado = valorEsperadoCliente(cliente);
  var alerta = clienteTeveAlteracaoNoMes(cliente.id, mk);
  var body =
    '<div class="field row2"><div class="field"><label>Mês de referência</label><input value="'+monthLabel(mk)+'" disabled></div><div class="field"><label>Vencimento</label><input value="'+(venc? fmtDateISO(venc) : "—")+'" disabled></div></div>'+
    '<div class="field"><label>Data planejada de envio (segunda ou sexta)</label><input type="date" id="bm-envio" value="'+(b.data_envio_planejada||sugestao||"")+'"></div>'+
    (alerta? '<div class="helpbox">⚠️ Teve inclusão/exclusão de beneficiário registrada neste mês — confira o valor com atenção.</div>' : '')+
    '<div class="field row2">'+
      '<div class="field"><label>Valor esperado (cadastro do cliente)</label><input value="'+moneyDisplay(valorEsperado)+'" disabled></div>'+
      moneyFieldHtml("bm-valor-boleto", b.valor_boleto, "Valor do boleto baixado (R$)")+
    '</div>'+
    '<div id="bm-conferencia" style="margin:-6px 0 10px;">'+conferenciaBadgeHtml(valorEsperado, b.valor_boleto)+'</div>'+
    '<fieldset><legend>Anexos (baixados do site da operadora)</legend>'+
      '<div class="field"><label>Boleto (PDF)</label>'+arquivoFieldHtml("bm-boleto", b.boleto_arquivo_path)+'</div>'+
      '<div class="field"><label>Demonstrativo analítico (PDF)</label>'+arquivoFieldHtml("bm-demonstrativo", b.demonstrativo_arquivo_path)+'</div>'+
    '</fieldset>'+
    '<label class="rowflex" style="font-weight:400;"><input type="checkbox" id="bm-conferido" '+(b.conferido?"checked":"")+'> Conferi o valor e está tudo certo</label>'+
    '<label class="rowflex" style="font-weight:400;margin-top:6px;"><input type="checkbox" id="bm-enviado" '+(b.enviado?"checked":"")+'> Já enviei este boleto pro cliente no WhatsApp</label>'+(linkWhatsApp(cliente.telefone)? '<div style="margin-top:12px;"><button type="button" class="btn btn-ghost" id="bm-whats">📲 Abrir WhatsApp com a mensagem pronta</button></div>' : '');

  openModal("Boleto — "+monthLabel(mk)+" · "+clienteLabel(cliente), body, function(closeFn){ closeFn(); }, "Fechar");

  var valorBoletoEl = document.getElementById("bm-valor-boleto");
  if(valorBoletoEl){
    valorBoletoEl.addEventListener("input", function(){
      var v = valorBoletoEl.value===""? null : parseMoneyBR(valorBoletoEl.value);
      document.getElementById("bm-conferencia").innerHTML = conferenciaBadgeHtml(valorEsperado, v);
    });
    valorBoletoEl.addEventListener("blur", function(){
      var v = valorBoletoEl.value===""? null : parseMoneyBR(valorBoletoEl.value);
      salvarCampoBoleto(cliente, mk, {valor_boleto:v});
    });
  }
  var envioEl = document.getElementById("bm-envio");
  if(envioEl) envioEl.addEventListener("change", function(){ salvarCampoBoleto(cliente, mk, {data_envio_planejada: envioEl.value||null}); });
  var conferidoEl = document.getElementById("bm-conferido");
  if(conferidoEl) conferidoEl.addEventListener("change", function(){ salvarCampoBoleto(cliente, mk, {conferido: conferidoEl.checked}); });
  var whatsEl = document.getElementById("bm-whats");
if(whatsEl) whatsEl.onclick = function(){ var bb = boletoDoMes(cliente.id, mk); window.open(linkWhatsApp(cliente.telefone)+"?text="+encodeURIComponent(mensagemBoletoWhats({c:cliente, mk:mk, b:bb, venc:venc})), "_blank"); };
var enviadoEl = document.getElementById("bm-enviado");
  if(enviadoEl) enviadoEl.addEventListener("change", function(){ salvarCampoBoleto(cliente, mk, patchEnviado(enviadoEl.checked)); });
  var boletoFileEl = document.getElementById("bm-boleto-file");
  if(boletoFileEl) boletoFileEl.addEventListener("change", function(){ if(boletoFileEl.files[0]) uploadBoletoAnexo(cliente, mk, "boleto", boletoFileEl.files[0]); });
  var demoFileEl = document.getElementById("bm-demonstrativo-file");
  if(demoFileEl) demoFileEl.addEventListener("change", function(){ if(demoFileEl.files[0]) uploadBoletoAnexo(cliente, mk, "demonstrativo", demoFileEl.files[0]); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-baixar-anexo]"), function(btn){
    btn.onclick = function(){ baixarBoletoAnexo(btn.getAttribute("data-baixar-anexo")); };
  });
}

/* ================= FINANCEIRO (acesso restrito: só Henrique e Kelly) =================
   Comissionamento recebido por cliente (com anexo do demonstrativo) e baixa de cliente.
   Reaproveita o bucket de storage próprio "financeiro" e a tabela comissoes_recebidas. */
/* Comissionamento (empresarial): até 3 parcelas cheias (100% cada, então "300%" do valor do
   contrato) + 2% vitalício a partir da 4ª parcela em diante — mas na prática cada contrato
   pode variar (às vezes só vêm 2 parcelas cheias, nem todo contrato tem vitalício, e o %
   pode não ser sempre 2), por isso tudo isso fica manual, lançamento por lançamento. */
var PARCELAS_COMISSAO = ["Parcela 1","Parcela 2","Parcela 3","Vitalício"];
function totalComissoesCliente(clienteId){
  return state.comissoes_recebidas.filter(function(c){ return c.cliente_id===clienteId; }).reduce(function(s,c){ return s+(c.valor||0); },0);
}
function comissaoLiquida(bruto){ return bruto * (1-(state.params.taxa_imposto||0)); }
function resumoComissoesCliente(clienteId){
  var rows = state.comissoes_recebidas.filter(function(c){ return c.cliente_id===clienteId; });
  var vitalicio = rows.filter(function(r){ return r.parcela==="Vitalício"; });
  var parcelas = rows.filter(function(r){ return r.parcela!=="Vitalício"; });
  var brutoParcelas = parcelas.reduce(function(s,r){ return s+(r.valor||0); },0);
  var brutoVitalicio = vitalicio.reduce(function(s,r){ return s+(r.valor||0); },0);
  return {
    brutoParcelas: brutoParcelas, liquidoParcelas: comissaoLiquida(brutoParcelas),
    brutoVitalicio: brutoVitalicio, liquidoVitalicio: comissaoLiquida(brutoVitalicio),
    brutoTotal: brutoParcelas+brutoVitalicio, liquidoTotal: comissaoLiquida(brutoParcelas+brutoVitalicio)
  };
}
async function uploadFinanceiroArquivo(clienteId, tipo, file){
  var ext = (file.name.split(".").pop()||"pdf").toLowerCase();
  var path = clienteId+"/"+tipo+"-"+Date.now()+"."+ext;
  var up = await sb.storage.from("financeiro").upload(path, file, {upsert:true});
  if(up.error){ toast("Erro ao enviar arquivo: "+up.error.message); return null; }
  return path;
}
async function baixarFinanceiroArquivo(path){
  var r = await sb.storage.from("financeiro").createSignedUrl(path, 3600);
  if(r.error || !r.data){ toast("Erro ao gerar link do arquivo."); return; }
  window.open(r.data.signedUrl, "_blank");
}
function openFinanceiroModal(cliente){
  var comissoes = state.comissoes_recebidas.filter(function(c){ return c.cliente_id===cliente.id; })
    .sort(function(a,b){ return (b.data_recebimento||"")<(a.data_recebimento||"")?-1:1; });
  var resumo = resumoComissoesCliente(cliente.id);
  var esperado300 = (cliente.valor_contrato_total||0)*3;
  var vitalicioPct = cliente.comissao_vitalicio_pct!=null ? cliente.comissao_vitalicio_pct : 2;
  var taxaImposto = state.params.taxa_imposto||0;
  var body =
    '<div class="kv-list" style="margin-bottom:12px;">'+
      '<div class="kv-row"><span class="k">Início de vigência</span><span><b>'+(cliente.vigencia_inicio? fmtDateISO(cliente.vigencia_inicio) : '<span class="muted">não preenchido</span>')+'</b>'+(cliente.vigencia_fim? ' <span class="muted">até '+fmtDateISO(cliente.vigencia_fim)+'</span>' : '')+'</span></div>'+
      '<div class="kv-row"><span class="k">Data de fechamento</span><span>'+fmtDateISO(cliente.data_fechamento || cliente.data_inclusao)+'</span></div>'+
      '<div class="kv-row"><span class="k">Valor do contrato</span><span>'+fmtMoney(cliente.valor_contrato_total)+'</span></div>'+
      '<div class="kv-row"><span class="k">Comissão esperada (3 parcelas · 300%)</span><span>'+fmtMoney(esperado300)+'</span></div>'+
    '</div>'+
    '<label class="rowflex" style="font-weight:400;margin-bottom:12px;"><input type="checkbox" id="fin-baixado" '+(cliente.baixado_financeiro?"checked":"")+'> Baixa feita (parcelas conferidas)</label>'+
    '<div class="muted" style="font-size:11.5px;margin:-6px 0 12px;">A baixa não tira o vitalício da previsão. Para encerrar o cliente de vez, mude o status para "Cancelado" no cadastro.</div>'+
    comissaoCfgFormHtml(cliente)+
    '<fieldset style="margin-top:12px;"><legend>Lançar comissionamento recebido</legend>'+
      '<div class="field row3"><div class="field"><label>Parcela</label><select id="fin-parcela">'+PARCELAS_COMISSAO.map(function(p){ return '<option>'+p+'</option>'; }).join("")+'</select></div>'+moneyFieldHtml("fin-valor", null, "Valor recebido (R$)")+'<div class="field"><label>Data de recebimento</label><input type="date" id="fin-data" value="'+todayISO()+'"></div></div>'+
      '<div class="field row2"><div class="field"><label>Mês de referência</label><input id="fin-mes" placeholder="ex: 2026-09"></div><div class="field"><label>Observações</label><input id="fin-obs"></div></div>'+
      '<div class="field"><label>Demonstrativo (opcional)</label><input type="file" id="fin-arquivo" accept="application/pdf,image/*"></div>'+
      '<button type="button" class="btn btn-primary" id="fin-add" style="margin-top:6px;">+ lançar</button>'+
    '</fieldset>'+
    '<fieldset style="margin-top:12px;"><legend>Resumo (líquido já descontando '+fmtPct(taxaImposto)+' de imposto)</legend>'+
      '<div class="kv-list">'+
        '<div class="kv-row"><span class="k">Recebido em parcelas</span><span>'+fmtMoney(resumo.brutoParcelas)+' <span class="muted">→ líquido '+fmtMoney(resumo.liquidoParcelas)+'</span></span></div>'+
        '<div class="kv-row"><span class="k">Recebido em vitalício</span><span>'+fmtMoney(resumo.brutoVitalicio)+' <span class="muted">→ líquido '+fmtMoney(resumo.liquidoVitalicio)+'</span></span></div>'+
        '<div class="kv-row"><span class="k">Total recebido</span><span><b>'+fmtMoney(resumo.brutoTotal)+'</b> <span class="muted">→ líquido <b>'+fmtMoney(resumo.liquidoTotal)+'</b></span></span></div>'+
        '<div class="kv-row"><span class="k">% do esperado (300%) já recebido</span><span>'+(esperado300>0? fmtPct(resumo.brutoParcelas/esperado300) : '—')+'</span></div>'+
      '</div>'+
    '</fieldset>'+
    '<fieldset style="margin-top:12px;"><legend>Histórico</legend>'+
      (comissoes.length? comissoes.map(function(c){
        return '<div class="activity-item" style="margin-top:6px;">'+
          '<div><b>'+fmtMoney(c.valor)+'</b>'+(c.parcela? ' · '+escapeHtml(c.parcela):'')+(c.mes_referencia? ' · '+monthLabel(c.mes_referencia):'')+'</div>'+
          '<div class="meta">'+(c.data_recebimento? fmtDateISO(c.data_recebimento):"—")+(c.observacoes? ' · '+escapeHtml(c.observacoes):'')+(c.arquivo_path? ' · <button class="linklike" data-baixar-financeiro="'+escapeHtml(c.arquivo_path)+'">baixar demonstrativo</button>':'')+'</div>'+
        '</div>';
      }).join("") : '<div class="empty">Nenhum lançamento ainda.</div>')+
    '</fieldset>';
  openModal("Financeiro — "+clienteLabel(cliente), body, function(closeFn){ closeFn(); }, "Fechar");
  wireComissaoCfgForm(cliente, openFinanceiroModal);

  var baixadoEl = document.getElementById("fin-baixado");
  if(baixadoEl) baixadoEl.onchange = function(){
    dbUpdate("clientes", cliente.id, {baixado_financeiro: baixadoEl.checked, baixado_financeiro_em: baixadoEl.checked? new Date().toISOString() : null});
  };
  var vitalicioSnEl = document.getElementById("fin-vitalicio-sn");
  var vitalicioPctWrap = document.getElementById("fin-vitalicio-pct-wrap");
  if(vitalicioSnEl) vitalicioSnEl.onchange = function(){
    vitalicioPctWrap.style.display = vitalicioSnEl.value==="sim" ? "" : "none";
    dbUpdate("clientes", cliente.id, {comissao_vitalicio: vitalicioSnEl.value==="sim"}).then(function(){ openFinanceiroModal(cliente); });
  };
  var vitalicioPctEl = document.getElementById("fin-vitalicio-pct");
  if(vitalicioPctEl) vitalicioPctEl.addEventListener("blur", function(){
    var pct = parseFloat(vitalicioPctEl.value)||0;
    dbUpdate("clientes", cliente.id, {comissao_vitalicio_pct: pct});
  });
  var addBtn = document.getElementById("fin-add");
  if(addBtn) addBtn.onclick = async function(){
    var valor = parseMoneyBR(document.getElementById("fin-valor").value);
    if(!valor){ toast("Informe o valor recebido."); return; }
    var fileEl = document.getElementById("fin-arquivo");
    var arquivoPath = null;
    if(fileEl.files[0]) arquivoPath = await uploadFinanceiroArquivo(cliente.id, "demonstrativo", fileEl.files[0]);
    var parcelaLancada = document.getElementById("fin-parcela").value;
    var mParc = /^Parcela (\d)$/.exec(parcelaLancada);
    if(mParc){
      var cfgL = Object.assign({}, comissaoCfg(cliente) || {});
      cfgL["p"+mParc[1]] = {status:"recebida", mes: monthKeyFromISO(document.getElementById("fin-data").value || todayISO())};
      await salvarComissaoCfg(cliente, cfgL);
      cliente = state.clientes.filter(function(x){ return x.id===cliente.id; })[0] || cliente;
    }
    await dbInsert("comissoes_recebidas", {
      cliente_id: cliente.id, valor: valor,
      parcela: parcelaLancada,
      data_recebimento: document.getElementById("fin-data").value || null,
      mes_referencia: document.getElementById("fin-mes").value.trim() || null,
      observacoes: document.getElementById("fin-obs").value.trim(),
      arquivo_path: arquivoPath
    });
    openFinanceiroModal(cliente);
  };
  Array.prototype.forEach.call(document.querySelectorAll("[data-baixar-financeiro]"), function(btn){
    btn.onclick = function(){ baixarFinanceiroArquivo(btn.getAttribute("data-baixar-financeiro")); };
  });
  wireMoneyInputs(document.getElementById("modal-body"));
}

/* ================= COMISSÃO POR CLIENTE (previsão / fluxo de caixa) =================
   clientes.comissao_parcelas (jsonb) guarda, por cliente, o que já entrou e o que falta:
     { p1:{status, mes}, p2:{...}, p3:{...}, vitalicio:true|false|null, vitalicio_inicio:"AAAA-MM",
       conferido_em, conferido_por }
   status: "recebida" | "a_receber" | "nao_tem"; mes = mês previsto (AAAA-MM).
   O que não foi conferido segue a regra antiga: parcelas nos 3 meses a partir do fechamento
   e vitalício de params.percentual_vitalicio a partir do 4º mês (por isso a previsão não
   "zera" enquanto a carteira está sendo conferida). Valores sempre líquidos de imposto. */
var COMISSAO_STATUS = [["","— definir —"],["a_receber","A receber"],["recebida","Já recebida"],["nao_tem","Não tem"]];
function nParcelasCheias(){ return (state.params && state.params.parcelas_cheias) || 3; }
function comissaoCfg(c){
  var x = c && c.comissao_parcelas;
  if(typeof x === "string"){ try { x = JSON.parse(x); } catch(e){ x = null; } }
  return (x && typeof x === "object") ? x : null;
}
function comissaoConferida(c){
  var cfg = comissaoCfg(c); if(!cfg) return false;
  if(cfg.vitalicio === undefined || cfg.vitalicio === null) return false;
  for(var i=1;i<=nParcelasCheias();i++){ if(!cfg["p"+i] || !cfg["p"+i].status) return false; }
  return true;
}
function valorBaseComissao(c){ return c.valor_contrato_total || c.valor_por_beneficiario || 0; }
function vitalicioDoCliente(c, params){
  var cfg = comissaoCfg(c);
  var informado = !!(cfg && cfg.vitalicio !== undefined && cfg.vitalicio !== null);
  var tem = informado && cfg.vitalicio === true;
  var pct = c.comissao_vitalicio_pct != null ? c.comissao_vitalicio_pct/100 : (params.percentual_vitalicio||0);
  var s = computeSchedule(c, params);
  var inicio = (cfg && cfg.vitalicio_inicio) || (s ? s.vitalicioStart : null) || todayMonthKey();
  return {tem: tem, pct: pct, inicio: inicio, presumido: !informado};
}
/* Lista das parcelas cheias do cliente com status e mês em que entram na previsão. */
function parcelasComissaoCliente(c, params){
  /* 100% manual: só vale o que foi marcado. Parcela sem marcação = "indefinida" e fica fora da previsão. */
  var cfg = comissaoCfg(c), hoje = todayMonthKey(), out = [];
  for(var i=1;i<=nParcelasCheias();i++){
    var p = cfg && cfg["p"+i];
    var status = (p && p.status) ? p.status : "indefinida";
    var mes = (p && p.mes) || null;
    var atrasada = status==="a_receber" && mes && mes < hoje;
    out.push({n:i, status:status, mes:mes, mesPrevisao: status==="a_receber" ? (atrasada || !mes ? hoje : mes) : null, atrasada:atrasada, presumido: status==="indefinida"});
  }
  return out;
}
/* Comissão líquida prevista de UM cliente num mês: {parcelas, bonus, vitalicio}. */
function comissaoClienteNoMes(c, mk, params){
  var r = {parcelas:0, bonus:0, vitalicio:0};
  if(c.status==="Cancelado") return r;
  var valor = valorBaseComissao(c), liq = 1 - (params.taxa_imposto||0);
  parcelasComissaoCliente(c, params).forEach(function(p){ if(p.mesPrevisao===mk) r.parcelas += valor * liq; });
  var s = computeSchedule(c, params);
  if(s && (c.bonus_parcela4||0) > 0 && s.bonusMonth===mk) r.bonus += (c.bonus_parcela4||0) * liq;
  var v = vitalicioDoCliente(c, params);
  if(v.tem && v.inicio && mk >= v.inicio) r.vitalicio += valor * v.pct * liq;
  return r;
}
function faturamentoDoMesDetalhe(mk, clientes, params){
  var t = {parcelas:0, bonus:0, vitalicio:0};
  clientes.forEach(function(c){ var r = comissaoClienteNoMes(c, mk, params); t.parcelas += r.parcelas; t.bonus += r.bonus; t.vitalicio += r.vitalicio; });
  t.total = t.parcelas + t.bonus + t.vitalicio;
  return t;
}
function resumo300Html(c){
  var ps = parcelasComissaoCliente(c, state.params);
  var indef = ps.filter(function(p){ return p.status==="indefinida"; });
  var falta = ps.filter(function(p){ return p.status==="a_receber"; });
  if(indef.length===ps.length) return '<span class="pill pill-muted">não definido</span>';
  var txt;
  if(falta.length) txt = '<span class="pill '+(falta.some(function(p){ return p.atrasada; })?'pill-bad':'pill-warn')+'">falta '+falta.map(function(p){ return 'P'+p.n; }).join(", ")+'</span>';
  else if(ps.every(function(p){ return p.status==="nao_tem" || p.status==="indefinida"; })) txt = '<span class="muted">sem parcelas</span>';
  else txt = '<span class="pill pill-ok">recebido</span>';
  return txt + (indef.length? ' <span class="muted" style="font-size:11.5px;">('+indef.map(function(p){ return 'P'+p.n; }).join(", ")+' sem definir)</span>' : '');
}
function resumoVitalicioHtml(c){
  var v = vitalicioDoCliente(c, state.params);
  if(v.presumido) return '<span class="muted">não informado</span>';
  return v.tem ? '<span class="pill pill-ok">sim · '+fmtPct(v.pct)+'</span>' : '<span class="pill pill-muted">não</span>';
}
async function salvarComissaoCfg(cliente, cfg, extra){
  cfg.conferido_em = new Date().toISOString(); cfg.conferido_por = currentUser();
  var patch = Object.assign({comissao_parcelas: cfg}, extra||{});
  if(cfg.vitalicio !== undefined && cfg.vitalicio !== null) patch.comissao_vitalicio = !!cfg.vitalicio;
  var r = await sb.from("clientes").update(patch).eq("id", cliente.id);
  if(r.error){ console.error(r.error); toast(/comissao_parcelas/.test(r.error.message||"") ? "Falta a atualização do banco (comissão por cliente)." : "Erro ao salvar: "+r.error.message); return false; }
  state.clientes = state.clientes.map(function(x){ return x.id===cliente.id ? Object.assign({}, x, patch) : x; });
  return true;
}
/* Atalho: "já recebi os 300%" — marca as parcelas cheias como recebidas (mantém o vitalício). */
async function marcar300Recebido(cliente){
  var cfg = Object.assign({}, comissaoCfg(cliente) || {});
  parcelasComissaoCliente(cliente, state.params).forEach(function(p){ cfg["p"+p.n] = {status:"recebida", mes: p.mes || null}; });
  var ok = await salvarComissaoCfg(cliente, cfg);
  if(ok){ toast("300% marcado como recebido — fica só o vitalício."); render(); }
}
async function definirVitalicioRapido(cliente, valor){
  var cfg = Object.assign({}, comissaoCfg(cliente) || {});
  cfg.vitalicio = valor==="" ? null : (valor==="sim");
  if(cfg.vitalicio && !cfg.vitalicio_inicio){ var v = vitalicioDoCliente(cliente, state.params); cfg.vitalicio_inicio = v.inicio || todayMonthKey(); }
  var ok = await salvarComissaoCfg(cliente, cfg);
  if(ok){ toast(valor==="sim" ? "Vitalício: sim." : (valor==="nao" ? "Vitalício: não." : "Vitalício: não informado.")); render(); }
}
function comissaoCfgFormHtml(c){
  var ps = parcelasComissaoCliente(c, state.params), v = vitalicioDoCliente(c, state.params), cfg = comissaoCfg(c) || {};
  var vitSel = (cfg.vitalicio === true) ? "sim" : (cfg.vitalicio === false ? "nao" : "");
  var pctAtual = c.comissao_vitalicio_pct != null ? c.comissao_vitalicio_pct : (state.params.percentual_vitalicio||0)*100;
  return '<fieldset><legend>Comissão deste contrato (o que já entrou e o que falta)</legend>'+
    '<div class="helpbox" style="margin-bottom:8px;">Tudo aqui é <b>manual</b>: marque o que <b>já recebeu</b> e o que <b>ainda vai receber</b>, com o mês. Só entra no fluxo de caixa a parcela marcada "A receber" e o vitalício marcado "Sim" — o que estiver "— definir —" fica de fora. Nada aqui lança dinheiro no financeiro.</div>'+
    (c.vigencia_inicio? '<div class="rowflex" style="margin-bottom:8px;gap:8px;align-items:center;"><span class="muted" style="font-size:12.5px;">Pela vigência ('+fmtDateISO(c.vigencia_inicio)+'): '+[0,1,2].slice(0,nParcelasCheias()).map(function(k){ return 'P'+(k+1)+' '+monthLabel(monthKeyAdd(monthKeyFromISO(c.vigencia_inicio),k)); }).join(' · ')+'</span><button type="button" class="linklike" id="cc-meses-vig">usar esses meses</button></div>' : '<div class="muted" style="font-size:12.5px;margin-bottom:8px;">Início de vigência não preenchido no cadastro do cliente.</div>')+
    '<div class="rowflex" style="margin-bottom:8px;"><button type="button" class="btn btn-ghost btn-sm" id="cc-300-ok">✓ Já recebi os '+(nParcelasCheias()*100)+'% (só vitalício daqui pra frente)</button></div>'+
    ps.map(function(p){
      var stSel = p.status==="indefinida" ? "" : p.status;
      return '<div class="field row2" style="align-items:end;"><div class="field"><label>Parcela '+p.n+'</label><select id="cc-p'+p.n+'-status">'+
        COMISSAO_STATUS.map(function(o){ return '<option value="'+o[0]+'"'+(stSel===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join("")+'</select></div>'+
        '<div class="field"><label>Mês previsto / recebido</label><input type="month" id="cc-p'+p.n+'-mes" value="'+escapeHtml(p.mes||"")+'"></div></div>';
    }).join("")+
    '<div class="field row3" style="margin-top:6px;"><div class="field"><label>Tem vitalício?</label><select id="cc-vit"><option value=""'+(vitSel===""?' selected':'')+'>Não informado</option><option value="sim"'+(vitSel==="sim"?' selected':'')+'>Sim</option><option value="nao"'+(vitSel==="nao"?' selected':'')+'>Não</option></select></div>'+
      '<div class="field"><label>% vitalício</label><input type="number" step="0.1" min="0" id="cc-vit-pct" value="'+pctAtual+'"></div>'+
      '<div class="field"><label>Vitalício a partir de</label><input type="month" id="cc-vit-inicio" value="'+escapeHtml(cfg.vitalicio_inicio || v.inicio || "")+'"></div></div>'+
    '<button type="button" class="btn btn-primary btn-sm" id="cc-salvar" style="justify-self:start;margin-top:6px;">Salvar comissão</button>'+
    (cfg.conferido_em? '<div class="muted" style="font-size:11.5px;">Conferido em '+fmtDateTime(cfg.conferido_em)+(cfg.conferido_por? ' · '+escapeHtml(String(cfg.conferido_por).split("@")[0]) : '')+'</div>' : '')+
  '</fieldset>';
}
function wireComissaoCfgForm(cliente, reabrir){
  var bMeses = document.getElementById("cc-meses-vig");
  if(bMeses) bMeses.onclick = function(){
    var base = monthKeyFromISO(cliente.vigencia_inicio);
    for(var i=1;i<=nParcelasCheias();i++){ var m = document.getElementById("cc-p"+i+"-mes"); if(m) m.value = monthKeyAdd(base, i-1); }
    var vi = document.getElementById("cc-vit-inicio"); if(vi && !((comissaoCfg(cliente)||{}).vitalicio_inicio)) vi.value = monthKeyAdd(base, nParcelasCheias());
    toast("Meses preenchidos pela vigência — confira e clique em Salvar comissão.");
  };
  var b300 = document.getElementById("cc-300-ok");
  if(b300) b300.onclick = function(){
    for(var i=1;i<=nParcelasCheias();i++){ var s = document.getElementById("cc-p"+i+"-status"); if(s) s.value = "recebida"; }
    toast("Parcelas marcadas como recebidas — confira o vitalício e clique em Salvar comissão.");
  };
  var bs = document.getElementById("cc-salvar");
  if(bs) bs.onclick = async function(){
    var cfg = Object.assign({}, comissaoCfg(cliente) || {});
    for(var i=1;i<=nParcelasCheias();i++){
      cfg["p"+i] = {status: document.getElementById("cc-p"+i+"-status").value || null, mes: document.getElementById("cc-p"+i+"-mes").value || null};
    }
    var vit = document.getElementById("cc-vit").value;
    cfg.vitalicio = vit==="" ? null : (vit==="sim");
    cfg.vitalicio_inicio = document.getElementById("cc-vit-inicio").value || null;
    var pct = parseFloat(String(document.getElementById("cc-vit-pct").value).replace(",", "."));
    var ok = await salvarComissaoCfg(cliente, cfg, isNaN(pct) ? {} : {comissao_vitalicio_pct: pct});
    if(ok){ toast("Comissão do cliente salva."); var atual = state.clientes.filter(function(x){ return x.id===cliente.id; })[0]; if(reabrir && atual) reabrir(atual); render(); }
  };
}

/* ---- tela Financeiro: fluxo de caixa + comissão por cliente ---- */
var finFiltro = {busca:"", pendentes:false};
function viewFinanceiroFluxo(){
  var p = state.params, hoje = todayMonthKey(), meta = p.meta_mensal_padrao||0;
  var meses = []; for(var i=0;i<12;i++){ meses.push(monthKeyAdd(hoje,i)); }
  var linhas = meses.map(function(mk){ return {mk:mk, d:faturamentoDoMesDetalhe(mk, state.clientes, p)}; });
  var aReceber = 0, atrasadas = 0;
  state.clientes.forEach(function(c){
    if(c.status==="Cancelado") return;
    parcelasComissaoCliente(c, p).forEach(function(x){ if(x.status==="a_receber"){ aReceber += valorBaseComissao(c)*(1-(p.taxa_imposto||0)); if(x.atrasada) atrasadas++; } });
  });
  var naoConferidos = state.clientes.filter(function(c){ return c.status!=="Cancelado" && !comissaoConferida(c); }).length;
  var tiles = '<div class="tiles">'+
    tile("Previsto "+monthLabel(hoje), fmtMoney(linhas[0].d.total), "parcelas "+fmtMoney(linhas[0].d.parcelas+linhas[0].d.bonus)+" · vitalício "+fmtMoney(linhas[0].d.vitalicio))+
    tile("Próximos 3 meses", fmtMoney(linhas.slice(0,3).reduce(function(s,l){ return s+l.d.total; },0)), "líquido")+
    tile("Parcelas cheias a receber", fmtMoney(aReceber), atrasadas? atrasadas+" parcela(s) atrasada(s)" : "nenhuma atrasada")+
    tile("Vitalício por mês (hoje)", fmtMoney(linhas[0].d.vitalicio), "carteira recorrente")+
    tile("Clientes a definir", naoConferidos, naoConferidos? "ficam fora da previsão até você marcar" : "tudo definido ✓")+
  '</div>';
  var tabela = '<div class="card"><div class="card-head"><h2>Fluxo de caixa de comissões — próximos 12 meses</h2><div class="meta">líquido de '+fmtPct(p.taxa_imposto||0)+' de imposto</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th>Mês</th><th class="num">Parcelas cheias</th><th class="num">Vitalício</th><th class="num">Total previsto</th>'+(meta? '<th class="num">Meta</th><th class="num">Diferença</th>' : '')+'</tr></thead><tbody>'+
    linhas.map(function(l){
      var diff = l.d.total - meta;
      return '<tr><td>'+monthLabel(l.mk)+(l.mk===hoje? ' <span class="tag">atual</span>' : '')+'</td><td class="num">'+fmtMoney(l.d.parcelas+l.d.bonus)+'</td><td class="num">'+fmtMoney(l.d.vitalicio)+'</td><td class="num"><b>'+fmtMoney(l.d.total)+'</b></td>'+
        (meta? '<td class="num">'+fmtMoney(meta)+'</td><td class="num" style="color:'+(diff<0?'var(--danger)':'var(--success)')+'">'+fmtMoney(diff)+'</td>' : '')+'</tr>';
    }).join("")+
    '<tr><td><b>Total 12 meses</b></td><td class="num">'+fmtMoney(linhas.reduce(function(s,l){ return s+l.d.parcelas+l.d.bonus; },0))+'</td><td class="num">'+fmtMoney(linhas.reduce(function(s,l){ return s+l.d.vitalicio; },0))+'</td><td class="num"><b>'+fmtMoney(linhas.reduce(function(s,l){ return s+l.d.total; },0))+'</b></td>'+(meta? '<td class="num">'+fmtMoney(meta*12)+'</td><td></td>' : '')+'</tr>'+
    '</tbody></table></div><div class="muted" style="font-size:12px;margin-top:8px;">Só entra o que você marcou à mão: parcela "A receber" (no mês escolhido; se o mês já passou, entra no mês atual como atrasada) e vitalício "Sim". Cliente ainda sem definição não entra. Vendas que ainda estão na Implantação aparecem nos Relatórios.</div></div></div>';
  return tiles + tabela;
}

function viewFinanceiroComissoes(){
  var header = '<div class="rowflex" style="justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-primary" id="fin-importar-extrato">📄 Importar extrato da operadora</button></div>';
  var todos = state.clientes.slice().sort(function(a,b){ return clienteLabel(a).localeCompare(clienteLabel(b)); });
  if(!todos.length) return header + '<div class="card"><div class="card-body"><div class="empty">Nenhum cliente cadastrado ainda.</div></div></div>';
  var q = (finFiltro.busca||"").toLowerCase();
  var lista = todos.filter(function(c){
    if(finFiltro.pendentes && (comissaoConferida(c) || c.status==="Cancelado")) return false;
    if(q && (clienteLabel(c)+" "+(c.titular_nome||"")+" "+(c.cnpj_cpf||"")).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });
  var hoje = todayMonthKey();
  var filtros = '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar cliente</label><input id="fin-busca" placeholder="Nome, razão social ou CNPJ" value="'+escapeHtml(finFiltro.busca)+'"></div>'+
    '<label class="rowflex" style="font-weight:400;font-size:12.5px;padding-bottom:9px;white-space:nowrap;"><input type="checkbox" id="fin-pendentes" '+(finFiltro.pendentes?'checked':'')+'> só os que faltam definir</label>'+
  '</div>';
  var tabela = '<div class="card"><div class="card-head"><h2>Comissão por cliente</h2><div class="meta">'+lista.length+' de '+todos.length+' · tudo manual: marque o que já recebeu, o que falta e se tem vitalício</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th style="min-width:200px;">Cliente</th><th class="num">Valor contrato</th><th>Início vigência</th><th>300%</th><th>Vitalício</th><th class="num">Previsto '+monthLabel(hoje)+'</th><th class="num">Lançado</th><th>Status</th><th></th>'+
    '</tr></thead><tbody>'+
    lista.map(function(c){
      var cfg = comissaoCfg(c) || {}, vitSel = cfg.vitalicio===true ? "sim" : (cfg.vitalicio===false ? "nao" : "");
      var prev = comissaoClienteNoMes(c, hoje, state.params);
      var falta = parcelasComissaoCliente(c, state.params).some(function(p){ return p.status==="a_receber" || p.status==="indefinida"; });
      return '<tr>'+
        '<td><b>'+escapeHtml(clienteLabel(c))+'</b>'+(c.titular_nome && c.razao_social? '<div class="muted" style="font-size:12px;">'+escapeHtml(c.titular_nome)+'</div>' : '')+'</td>'+
        '<td class="num" style="white-space:nowrap;">'+fmtMoney(c.valor_contrato_total)+'</td>'+
        '<td style="white-space:nowrap;">'+(c.vigencia_inicio? fmtDateISO(c.vigencia_inicio) : '<span class="muted" title="Fechamento">fech. '+fmtDateISO(c.data_fechamento || c.data_inclusao)+'</span>')+'</td>'+
        '<td style="white-space:nowrap;">'+resumo300Html(c)+(falta? ' <button class="linklike" data-fin-300="'+c.id+'" title="Marcar as parcelas cheias como já recebidas">✓ recebido</button>' : '')+ultimaParcelaOperadoraHtml(c)+'</td>'+
        '<td><select class="fin-vit-rapido" data-fin-vit="'+c.id+'" style="min-width:96px;"><option value=""'+(vitSel===""?' selected':'')+'>?</option><option value="sim"'+(vitSel==="sim"?' selected':'')+'>Sim</option><option value="nao"'+(vitSel==="nao"?' selected':'')+'>Não</option></select></td>'+
        '<td class="num" style="white-space:nowrap;">'+fmtMoney(prev.parcelas+prev.bonus+prev.vitalicio)+'</td>'+
        '<td class="num" style="white-space:nowrap;">'+fmtMoney(totalComissoesCliente(c.id))+'</td>'+
        '<td style="white-space:nowrap;">'+(c.status==="Cancelado"? '<span class="pill pill-bad">cancelado</span>' : ((comissaoConferida(c)? '<span class="pill pill-ok">definido</span>' : '<span class="pill pill-warn">a definir</span>')+(c.baixado_financeiro? ' <span class="pill pill-muted">baixa feita</span>' : '')))+'</td>'+
        '<td><button class="linklike" data-abrir-financeiro-cliente="'+c.id+'">abrir</button></td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div>'+(lista.length? '' : '<div class="empty">Nenhum cliente com esses filtros.</div>')+'</div></div>';
  return header + viewFinanceiroFluxo() + filtros + tabela;
}
function wireFinanceiro(){
  if(state.tab!=="financeiro" || !podeVerFinanceiro()) return;
  var busca = document.getElementById("fin-busca");
  if(busca) busca.oninput = function(){ finFiltro.busca = busca.value; render(); var el = document.getElementById("fin-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  var pend = document.getElementById("fin-pendentes"); if(pend) pend.onchange = function(){ finFiltro.pendentes = pend.checked; render(); };
  var impExt = document.getElementById("fin-importar-extrato"); if(impExt) impExt.onclick = openImportarExtratoModal;
  function cli(id){ return state.clientes.filter(function(x){ return x.id===id; })[0]; }
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-300]"), function(b){ b.onclick = function(){ var c = cli(b.getAttribute("data-fin-300")); if(c) marcar300Recebido(c); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-vit]"), function(s){ s.onchange = function(){ var c = cli(s.getAttribute("data-fin-vit")); if(c) definirVitalicioRapido(c, s.value); }; });
}

/* ================= EXTRATO DE COMISSÃO DA OPERADORA (importar PDF) =================
   Lê o PDF do extrato (hoje: Amil — TsCms1005JR), monta as linhas, encontra o cliente de
   cada contrato e, ao confirmar, lança em comissoes_recebidas e dá baixa nas parcelas 1-3.
   Cada fatura vira um lançamento; a fatura fica registrada nas observações para não lançar
   duas vezes. O nº do contrato na operadora fica guardado no cliente
   (comissao_parcelas.contratos_operadora) para casar sozinho nos próximos meses. */
var PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
var PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
function carregarPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise(function(ok, falha){
    var s = document.createElement("script"); s.src = PDFJS_URL;
    s.onload = function(){ window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; ok(window.pdfjsLib); };
    s.onerror = function(){ falha(new Error("Não consegui carregar o leitor de PDF.")); };
    document.head.appendChild(s);
  });
}
/* Junta os pedaços de texto do PDF em linhas (mesma altura na página), da esquerda pra direita. */
async function pdfParaLinhas(arrayBuffer, pdfjs){
  var doc = await pdfjs.getDocument({data: arrayBuffer}).promise, linhas = [];
  for(var p=1; p<=doc.numPages; p++){
    var page = await doc.getPage(p), tc = await page.getTextContent(), grupos = [];
    var vp = page.getViewport({scale:1});
    tc.items.forEach(function(it){
      if(!it.str || !it.str.trim()) return;
      var t = pdfjs.Util.transform(vp.transform, it.transform); /* coordenadas da página já girada (y para baixo) */
      var y = -t[5], x = t[4];
      var g = null;
      for(var i=0;i<grupos.length;i++){ if(Math.abs(grupos[i].y - y) < 2.5){ g = grupos[i]; break; } }
      if(!g){ g = {y:y, itens:[]}; grupos.push(g); }
      g.itens.push({x:x, s:it.str});
    });
    grupos.sort(function(a,b){ return b.y - a.y; });
    grupos.forEach(function(g){ g.itens.sort(function(a,b){ return a.x - b.x; }); linhas.push(g.itens.map(function(i){ return i.s.trim(); }).join(" ")); });
  }
  return linhas;
}
function numBR(s){ return parseFloat(String(s).replace(/\./g,"").replace(",", ".")); }
function dataBRparaISO(s){ var m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s||""); return m ? m[3]+"-"+m[2]+"-"+m[1] : null; }
/* Extrato Amil (TsCms1005JR). Devolve cabeçalho + uma linha por fatura. */
function parseExtratoAmil(linhas){
  var txt = linhas.join("\n"), cab = {operadora:"Amil"};
  var m;
  if((m = /N[úu]mero extrato:\s*(\d+)/.exec(txt))) cab.extrato = m[1];
  if((m = /Per[íi]odo de apura[çc][ãa]o:\s*(\d{2}\/\d{2}\/\d{4})\s*at[ée]\s*(\d{2}\/\d{2}\/\d{4})/.exec(txt))){ cab.periodo_de = dataBRparaISO(m[1]); cab.periodo_ate = dataBRparaISO(m[2]); }
  if((m = /Data pagamento efetivo:\s*(\d{2}\/\d{2}\/\d{4})/.exec(txt))) cab.pago_em = dataBRparaISO(m[1]);
  if(!cab.pago_em && (m = /Data pagamento previsto:\s*(\d{2}\/\d{2}\/\d{4})/.exec(txt))) cab.pago_em = dataBRparaISO(m[1]);
  if((m = /Total extrato:\s*([\d.]+,\d{2})/.exec(txt))) cab.total = numBR(m[1]);
  if((m = /Valor L[íi]quido a Receber\s*([\d.]+,\d{2})/.exec(txt))) cab.liquido = numBR(m[1]);
  var rows = [], cur = null;
  linhas.forEach(function(l){
    var mc = /Contrato:\s*(\d+)\s*-\s*(.+?)\s+Proposta:\s*(\d+).*?Data in[íi]cio vig[êe]ncia:\s*(\d{2}\/\d{2}\/\d{4})/.exec(l);
    if(mc){ cur = {contrato:mc[1], nome:mc[2].trim(), proposta:mc[3], vigencia:dataBRparaISO(mc[4])}; return; }
    var mf = /^\s*(\d{6,})\s+(\d+)\s+(\d{2})\/(\d{4})\s+([\d.]+,\d{2})\s*(M[ée]dico|Dental|Odonto\w*)\s+(\d+)\s+(\d+)\s+(\d+)\s+.*?Comiss[ãa]o\s+([\d.]+,\d{2})\s*%\s+([\d.]+,\d{2})\s+([\d.]+,\d{2})/.exec(l);
    if(mf && cur){
      rows.push({contrato:cur.contrato, nome:cur.nome, proposta:cur.proposta, vigencia:cur.vigencia,
        fatura:mf[1], parcela:parseInt(mf[2],10), referencia:mf[4]+"-"+mf[3], valor_fatura:numBR(mf[5]), produto:mf[6], vidas:parseInt(mf[9],10),
        percentual:numBR(mf[10]), base:numBR(mf[11]), comissao:numBR(mf[12])});
    }
  });
  cab.soma = Math.round(rows.reduce(function(s,r){ return s + r.comissao; }, 0)*100)/100;
  return {cab:cab, rows:rows};
}

/* ---- casar extrato x clientes ---- */
var EXTRATO_PARSERS = {"Amil": parseExtratoAmil};
var extratoAtual = null;
function nomeChave(s){ return String(s||"").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Z ]/g," ").replace(/\b(LTDA|ME|EPP|EIRELI|S A|SA)\b/g," ").replace(/\s+/g," ").trim(); }
function clientePorContrato(contrato){
  return state.clientes.filter(function(c){ var cfg = comissaoCfg(c); return cfg && Array.isArray(cfg.contratos_operadora) && cfg.contratos_operadora.indexOf(String(contrato))>=0; })[0] || null;
}
function clientePorNome(nome){
  var k = nomeChave(nome); if(k.length < 5) return null;
  var hits = state.clientes.filter(function(c){
    var a = nomeChave(c.razao_social), b = nomeChave(c.titular_nome);
    return (a && (a.indexOf(k)>=0 || k.indexOf(a)>=0)) || (b && b.length>=5 && (b.indexOf(k)>=0 || k.indexOf(b)>=0));
  });
  return hits.length===1 ? hits[0] : null;
}
function tipoLancamentoExtrato(r){ return r.parcela <= nParcelasCheias() ? "Parcela "+r.parcela : "Vitalício"; }
function extratoJaLancado(r){
  return state.comissoes_recebidas.some(function(x){ return (x.observacoes||"").indexOf("fatura "+r.fatura)>=0; });
}
function extratoPossivelDuplicado(r, cli){
  if(!cli) return false;
  var tipo = tipoLancamentoExtrato(r);
  return state.comissoes_recebidas.some(function(x){ return x.cliente_id===cli.id && x.parcela===tipo && Math.abs((x.valor||0) - r.comissao) < 0.01; });
}
function prepararExtrato(parsed){
  parsed.rows.forEach(function(r, i){
    r.idx = i;
    var porContrato = clientePorContrato(r.contrato);
    r.cliente = porContrato || clientePorNome(r.nome);
    r.casamento = porContrato ? "contrato" : (r.cliente ? "nome" : "");
    r.tipo = tipoLancamentoExtrato(r);
    r.jaLancado = extratoJaLancado(r);
    r.duplicado = !r.jaLancado && extratoPossivelDuplicado(r, r.cliente);
    r.avisos = [];
    if(r.cliente){
      var plano = nomeChave(r.cliente.plano_nome), opAtual = nomeChave(parsed.cab.operadora);
      var outra = OPERADORAS.filter(function(o){ var k = nomeChave(o); return o!=="Outros" && k && k!==opAtual && plano.indexOf(k)>=0; })[0];
      if(r.casamento==="nome" && outra) r.avisos.push("no cadastro o plano é "+r.cliente.plano_nome);
      var v = r.cliente.valor_contrato_total||0;
      if(v && r.valor_fatura && Math.abs(v - r.valor_fatura)/r.valor_fatura > 0.05 && r.produto.indexOf("Dental")<0) r.avisos.push("valor no cadastro "+fmtMoney(v)+" × fatura "+fmtMoney(r.valor_fatura));
    }
    r.marcado = !!r.cliente && !r.jaLancado && !r.duplicado && !r.avisos.some(function(a){ return a.indexOf("plano é")>=0; });
  });
  return parsed;
}
function openImportarExtratoModal(){
  var body = '<div class="helpbox">Suba o PDF do extrato de comissão da operadora. O sistema lê todas as faturas, encontra o cliente de cada contrato e mostra tudo para você conferir antes de lançar. Parcelas 1 a 3 dão baixa nas parcelas cheias; da 4ª em diante entram como vitalício.</div>'+
    '<div class="field row2"><div class="field"><label>Operadora</label><select id="ext-op"><option>Amil</option><option disabled>SulAmérica (mande um modelo)</option><option disabled>Porto Seguro (mande um modelo)</option></select></div>'+
    '<div class="field"><label>PDF do extrato</label><input type="file" id="ext-arquivo" accept="application/pdf"></div></div>'+
    '<div class="muted" id="ext-status" style="font-size:12.5px;"></div>';
  openModal("Importar extrato de comissão", body, async function(fechar){
    var f = document.getElementById("ext-arquivo").files[0], st = document.getElementById("ext-status");
    if(!f){ toast("Escolha o PDF do extrato."); return; }
    var op = document.getElementById("ext-op").value;
    try{
      st.textContent = "Lendo o PDF…";
      var pdfjs = await carregarPdfJs();
      var linhas = await pdfParaLinhas(await f.arrayBuffer(), pdfjs);
      var parsed = EXTRATO_PARSERS[op](linhas);
      if(!parsed.rows.length){ st.textContent = "Não encontrei faturas nesse PDF. Confira se é o extrato de comissão da "+op+"."; return; }
      parsed.arquivo = f;
      extratoAtual = prepararExtrato(parsed);
      fechar();
      openPreviewExtrato();
    }catch(e){ console.error(e); st.textContent = "Erro ao ler o PDF: "+(e && e.message || e); }
  }, "Ler extrato");
}
function openPreviewExtrato(){
  var ex = extratoAtual; if(!ex) return;
  var cab = ex.cab, rows = ex.rows;
  var confere = cab.total!=null && Math.abs(cab.total - cab.soma) < 0.01;
  var clientesOrd = state.clientes.slice().sort(function(a,b){ return clienteLabel(a).localeCompare(clienteLabel(b)); });
  var body =
    '<div class="kv-list" style="margin-bottom:10px;">'+
      '<div class="kv-row"><span class="k">Extrato</span><span>'+escapeHtml(cab.operadora)+' nº '+escapeHtml(cab.extrato||"—")+' · apuração '+fmtDateISO(cab.periodo_de)+' a '+fmtDateISO(cab.periodo_ate)+'</span></div>'+
      '<div class="kv-row"><span class="k">Total do extrato</span><span><b>'+fmtMoney(cab.total||0)+'</b> '+(confere? '<span class="pill pill-ok">bate com as '+rows.length+' faturas</span>' : '<span class="pill pill-bad">soma das faturas '+fmtMoney(cab.soma)+'</span>')+(cab.liquido? ' <span class="muted">· líquido recebido '+fmtMoney(cab.liquido)+'</span>' : '')+'</span></div>'+
    '</div>'+
    '<div class="field row2"><div class="field"><label>Data de recebimento</label><input type="date" id="ext-data" value="'+escapeHtml(cab.pago_em||todayISO())+'"></div><div class="field"><label>&nbsp;</label><span class="muted" style="font-size:12px;padding-top:9px;">Lança o valor bruto de cada fatura (o imposto é descontado no resumo, como nos lançamentos manuais).</span></div></div>'+
    '<div class="tablewrap" style="max-height:52vh;overflow:auto;"><table class="grid"><thead><tr><th></th><th>Contrato (operadora)</th><th>Parc.</th><th>Ref.</th><th class="num">%</th><th class="num">Comissão</th><th>Lançar como</th><th style="min-width:220px;">Cliente no sistema</th></tr></thead><tbody>'+
    rows.map(function(r){
      var sel = '<select data-ext-cli="'+r.idx+'" style="max-width:260px;"><option value="">— não lançar —</option>'+clientesOrd.map(function(c){ return '<option value="'+c.id+'"'+(r.cliente && r.cliente.id===c.id?' selected':'')+'>'+escapeHtml(clienteLabel(c).slice(0,45))+'</option>'; }).join("")+'</select>';
      var notas = [];
      if(r.jaLancado) notas.push('<span class="pill pill-muted">já lançado</span>');
      if(r.duplicado) notas.push('<span class="pill pill-warn">parece já lançado à mão</span>');
      if(!r.cliente) notas.push('<span class="pill pill-warn">cliente não encontrado</span>');
      if(r.casamento==="contrato") notas.push('<span class="muted" style="font-size:11.5px;">pelo nº do contrato</span>');
      r.avisos.forEach(function(a){ notas.push('<span class="muted" style="font-size:11.5px;color:var(--danger);">⚠ '+escapeHtml(a)+'</span>'); });
      return '<tr>'+
        '<td><input type="checkbox" data-ext-ok="'+r.idx+'"'+(r.marcado?' checked':'')+(r.jaLancado?' disabled':'')+'></td>'+
        '<td><b>'+escapeHtml(r.nome)+'</b><div class="muted" style="font-size:11.5px;">'+escapeHtml(r.contrato)+' · '+escapeHtml(r.produto)+' · '+r.vidas+' vida(s) · vig. '+fmtDateISO(r.vigencia)+'</div></td>'+
        '<td class="num">'+r.parcela+'ª</td><td style="white-space:nowrap;">'+monthLabel(r.referencia)+'</td>'+
        '<td class="num">'+String(r.percentual).replace(".", ",")+'%</td><td class="num" style="white-space:nowrap;"><b>'+fmtMoney(r.comissao)+'</b></td>'+
        '<td style="white-space:nowrap;">'+escapeHtml(r.tipo)+'</td>'+
        '<td>'+sel+'<div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">'+notas.join(" ")+'</div></td>'+
      '</tr>';
    }).join("")+'</tbody></table></div>'+
    '<div class="muted" id="ext-resumo" style="margin-top:8px;font-size:12.5px;"></div>';
  openModal("Conferir extrato "+escapeHtml(cab.operadora)+" nº "+escapeHtml(cab.extrato||""), body, async function(fechar){
    var data = document.getElementById("ext-data").value || todayISO();
    var escolhidos = rows.filter(function(r){ return r.marcado && r.clienteId && !r.jaLancado; });
    if(!escolhidos.length){ toast("Nenhuma fatura marcada para lançar."); return; }
    var btn = document.getElementById("modal-save"); if(btn){ btn.disabled = true; btn.textContent = "Lançando…"; }
    var ok = await lancarExtrato(ex, escolhidos, data);
    if(ok){ fechar(); extratoAtual = null; render(); }
    else if(btn){ btn.disabled = false; btn.textContent = "Lançar selecionados"; }
  }, "Lançar selecionados");
  var modal = document.querySelector(".modal"); if(modal) modal.style.maxWidth = "min(1180px, 96vw)";
  function atualizarResumo(){
    rows.forEach(function(r){
      var s = document.querySelector('[data-ext-cli="'+r.idx+'"]'), c = document.querySelector('[data-ext-ok="'+r.idx+'"]');
      r.clienteId = s ? s.value : ""; r.marcado = !!(c && c.checked);
      if(c && !r.clienteId){ c.checked = false; r.marcado = false; }
    });
    var esc = rows.filter(function(r){ return r.marcado && r.clienteId && !r.jaLancado; });
    var el = document.getElementById("ext-resumo");
    if(el) el.innerHTML = '<b>'+esc.length+'</b> fatura(s) marcadas · '+fmtMoney(esc.reduce(function(s,r){ return s+r.comissao; },0))+' · '+rows.filter(function(r){ return !r.clienteId && !r.jaLancado; }).length+' sem cliente (não serão lançadas)';
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-ext-cli]"), function(s){ s.onchange = function(){ var r = rows[parseInt(s.getAttribute("data-ext-cli"),10)]; var c = document.querySelector('[data-ext-ok="'+r.idx+'"]'); if(c && s.value && !r.jaLancado) c.checked = true; atualizarResumo(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-ext-ok]"), function(c){ c.onchange = atualizarResumo; });
  atualizarResumo();
}
async function lancarExtrato(ex, escolhidos, data){
  var cab = ex.cab, arquivoPath = null;
  try{
    if(ex.arquivo){
      var path = "extratos/"+cab.operadora.toLowerCase()+"-"+(cab.extrato||"sem-numero")+"-"+Date.now()+".pdf";
      var up = await sb.storage.from("financeiro").upload(path, ex.arquivo, {upsert:true});
      if(!up.error) arquivoPath = path; else console.warn(up.error);
    }
  }catch(e){ console.warn(e); }
  var registros = escolhidos.map(function(r){
    return {
      cliente_id: r.clienteId, valor: r.comissao, parcela: r.tipo, data_recebimento: data, mes_referencia: r.referencia,
      observacoes: "Extrato "+cab.operadora+" nº "+(cab.extrato||"—")+" · contrato "+r.contrato+" · fatura "+r.fatura+" · "+r.parcela+"ª parcela na operadora · "+String(r.percentual).replace(".", ",")+"% sobre "+fmtMoney(r.base),
      arquivo_path: arquivoPath, criado_por: currentUser()
    };
  });
  var ins = await sb.from("comissoes_recebidas").insert(registros);
  if(ins.error){ console.error(ins.error); toast("Erro ao lançar: "+ins.error.message); return false; }
  /* baixa nas parcelas + guarda o nº do contrato e a última parcela no cliente */
  var porCliente = {};
  escolhidos.forEach(function(r){ (porCliente[r.clienteId] = porCliente[r.clienteId] || []).push(r); });
  var ids = Object.keys(porCliente);
  for(var i=0;i<ids.length;i++){
    var cli = state.clientes.filter(function(x){ return x.id===ids[i]; })[0]; if(!cli) continue;
    var cfg = Object.assign({}, comissaoCfg(cli) || {});
    var contratos = Array.isArray(cfg.contratos_operadora) ? cfg.contratos_operadora.slice() : [];
    porCliente[ids[i]].forEach(function(r){
      if(contratos.indexOf(r.contrato)<0) contratos.push(r.contrato);
      if(r.parcela <= nParcelasCheias()) cfg["p"+r.parcela] = {status:"recebida", mes:r.referencia};
      else {
        if(cfg.vitalicio === undefined || cfg.vitalicio === null) cfg.vitalicio = true;
        if(!cfg.vitalicio_inicio) cfg.vitalicio_inicio = r.referencia;
      }
      var u = cfg.ultima_parcela_operadora;
      if(!u || r.referencia > u.ref || (r.referencia===u.ref && r.parcela > u.n)) cfg.ultima_parcela_operadora = {n:r.parcela, ref:r.referencia, operadora:cab.operadora, contrato:r.contrato};
    });
    cfg.contratos_operadora = contratos;
    await salvarComissaoCfg(cli, cfg);
  }
  await reload("comissoes_recebidas");
  toast(registros.length+" lançamento(s) do extrato "+cab.operadora+" nº "+(cab.extrato||"")+" feitos.");
  return true;
}
function ultimaParcelaOperadoraHtml(c){
  var u = (comissaoCfg(c)||{}).ultima_parcela_operadora; if(!u) return "";
  var meses = (function(a, b){ var pa=a.split("-"), pb=b.split("-"); return (parseInt(pb[0])-parseInt(pa[0]))*12 + (parseInt(pb[1])-parseInt(pa[1])); })(u.ref, todayMonthKey());
  return '<div class="muted" style="font-size:11.5px;" title="Última parcela que apareceu no extrato da operadora">'+escapeHtml(u.operadora||"")+': '+u.n+'ª em '+monthLabel(u.ref)+(meses>0? ' · agora ~'+(u.n+meses)+'ª' : '')+'</div>';
}

/* ================= FINANCEIRO 2027: caixa, lançamentos e DRE ================= */
var FIN_CATEGORIAS_DESPESA = ["Pessoal (salários e encargos)","Pró-labore","Estrutura (aluguel, condomínio, luz, internet)","Sistemas e ferramentas","Contabilidade e serviços","Comercial e marketing","Impostos e taxas","Tarifas bancárias e juros","Outras despesas","Empréstimos (parcelas)","Investimentos (consórcio, aplicações)"];
var FIN_ABAIXO_DA_LINHA = ["Pró-labore","Impostos e taxas","Empréstimos (parcelas)","Investimentos (consórcio, aplicações)"];
var FIN_CATEGORIAS_RECEITA = ["Vitalício da carteira (total do mês)","Bônus e campanhas de operadora","Pós-venda (mensalidade dos clientes)","Consultoria","Outras receitas"];
var financeiroSection = "visao"; // visao | lancamentos | dre | comissoes
var finMes = null;               // mês filtrado na aba Lançamentos (AAAA-MM)
var finAno = null;               // ano do DRE

function finLanc(){ return state.lancamentos_financeiros || []; }
function finMesDe(s){ return monthKeyFromISO(s); }
/* Comissões recebidas no mês (valor bruto lançado por cliente, pela data de recebimento). */
function finComissoesBrutasMes(mk){
  return (state.comissoes_recebidas||[]).filter(function(c){ return finMesDe(c.data_recebimento)===mk; })
    .reduce(function(s,c){ return s+(Number(c.valor)||0); },0);
}
function finSomaMes(mk, tipo, categoria){
  return finLanc().filter(function(l){ return l.tipo===tipo && finMesDe(l.data)===mk && (!categoria || l.categoria===categoria); })
    .reduce(function(s,l){ return s+(Number(l.valor)||0); },0);
}
/* Monta as linhas do DRE de um mês. */
function finDreMes(mk){
  var taxa = state.params.taxa_imposto||0;
  var comissoes = finComissoesBrutasMes(mk);
  var outrasReceitas = finSomaMes(mk,"Receita");
  var receitaBruta = comissoes + outrasReceitas;
  var impostoRetido = comissoes*taxa;
  var impostosLanc = finSomaMes(mk,"Despesa","Impostos e taxas");
  var receitaLiquida = receitaBruta - impostoRetido - impostosLanc;
  var despesas = {};
  FIN_CATEGORIAS_DESPESA.forEach(function(cat){ if(FIN_ABAIXO_DA_LINHA.indexOf(cat)<0) despesas[cat]=finSomaMes(mk,"Despesa",cat); });
  var totalDespesas = Object.keys(despesas).reduce(function(s,k){ return s+despesas[k]; },0);
  var resultadoOperacional = receitaLiquida - totalDespesas;
  var prolabore = finSomaMes(mk,"Despesa","Pró-labore");
  var resultadoFinal = resultadoOperacional - prolabore;
  var emprestimos = finSomaMes(mk,"Despesa","Empréstimos (parcelas)");
  var investimentos = finSomaMes(mk,"Despesa","Investimentos (consórcio, aplicações)");
  var sobraCaixa = resultadoFinal - emprestimos - investimentos;
  return {emprestimos:emprestimos, investimentos:investimentos, sobraCaixa:sobraCaixa, comissoes:comissoes, outrasReceitas:outrasReceitas, receitaBruta:receitaBruta, impostoRetido:impostoRetido, impostosLanc:impostosLanc,
    receitaLiquida:receitaLiquida, despesas:despesas, totalDespesas:totalDespesas, resultadoOperacional:resultadoOperacional,
    prolabore:prolabore, resultadoFinal:resultadoFinal, margem: receitaBruta>0? resultadoFinal/receitaBruta : null};
}
/* Último saldo conferido + tudo que entrou e saiu depois dele. */
function finCaixa(){
  var saldos = (state.saldos_caixa||[]).slice().sort(function(a,b){ return a.data<b.data?1:-1; });
  var ultimo = saldos[0];
  if(!ultimo) return null;
  var taxa = state.params.taxa_imposto||0;
  var hoje = todayISO();
  var entradas = (state.comissoes_recebidas||[]).filter(function(c){ return c.data_recebimento && c.data_recebimento>ultimo.data && c.data_recebimento<=hoje; })
    .reduce(function(s,c){ return s+(Number(c.valor)||0)*(1-taxa); },0);
  entradas += finLanc().filter(function(l){ return l.tipo==="Receita" && l.data>ultimo.data && l.data<=hoje; }).reduce(function(s,l){ return s+(Number(l.valor)||0); },0);
  var saidas = finLanc().filter(function(l){ return l.tipo==="Despesa" && l.data>ultimo.data && l.data<=hoje; }).reduce(function(s,l){ return s+(Number(l.valor)||0); },0);
  return {ultimo:ultimo, entradas:entradas, saidas:saidas, atual: Number(ultimo.saldo)+entradas-saidas};
}
/* Despesa fixa mensal = despesas marcadas como recorrentes no mês atual (ou no último mês que tiver). */
function finDespesaFixa(){
  var rec = finLanc().filter(function(l){ return l.tipo==="Despesa" && l.recorrente; });
  if(!rec.length) return {valor:0, mes:null};
  var meses = {}; rec.forEach(function(l){ var mk=finMesDe(l.data); meses[mk]=(meses[mk]||0)+(Number(l.valor)||0); });
  var atual = todayMonthKey();
  var mk = meses[atual]!=null ? atual : Object.keys(meses).sort().pop();
  return {valor:meses[mk], mes:mk};
}

function viewFinanceiro(){
  var header = '<div class="topbar"><div><h1>Financeiro</h1><div class="desc">Acesso restrito (Henrique e Kelly) · caixa, despesas, DRE e comissões</div></div>'+
    (financeiroSection==="lancamentos"||financeiroSection==="visao" ? '<div class="rowflex"><button class="btn btn-ghost" id="fin-btn-saldo">Conferir saldo do banco</button><button class="btn btn-primary" id="fin-btn-novo">+ Novo lançamento</button></div>' : '')+
    '</div>'+
    '<div class="tabs2">'+tabbtn("fin-sec","visao","Visão geral",financeiroSection)+tabbtn("fin-sec","lancamentos","Lançamentos",financeiroSection)+tabbtn("fin-sec","dre","DRE",financeiroSection)+tabbtn("fin-sec","comissoes","Comissões por cliente",financeiroSection)+'</div>';
  if(state.lancamentos_financeiros===null){
    return header + '<div class="card"><div class="card-body"><div class="empty">Falta ativar o módulo no banco de dados: rode o arquivo <b>migracao-financeiro-dre-2026-12.sql</b> no Supabase (SQL Editor) e recarregue a página.</div></div></div>';
  }
  if(financeiroSection==="lancamentos") return header + viewFinLancamentos();
  if(financeiroSection==="dre") return header + viewFinDre();
  if(financeiroSection==="comissoes") return header + viewFinanceiroComissoes();
  return header + viewFinVisao();
}

function viewFinVisao(){
  var mk = todayMonthKey();
  var caixa = finCaixa();
  var fixa = finDespesaFixa();
  var folego = (caixa && fixa.valor>0) ? caixa.atual/fixa.valor : null;
  var dre = finDreMes(mk);
  var previsto = faturamentoDoMes(mk, state.clientes, state.params);
  var meses=[]; for(var i=-5;i<=0;i++) meses.push(monthKeyAdd(mk,i));
  return '<div class="tiles">'+
    tile("Caixa hoje", caixa? fmtMoney(caixa.atual) : "—", caixa? "conferido em "+fmtDateISO(caixa.ultimo.data)+" ("+fmtMoney(caixa.ultimo.saldo)+")"+(caixa.entradas||caixa.saidas? " · +"+fmtMoney(caixa.entradas)+" / −"+fmtMoney(caixa.saidas)+" depois":"") : "Clique em “Conferir saldo do banco”")+
    tile("Despesa fixa mensal", fixa.valor? fmtMoney(fixa.valor) : "—", fixa.valor? "recorrentes de "+monthLabel(fixa.mes) : "Marque as despesas fixas como recorrentes")+
    tile("Fôlego de caixa", folego!=null? folego.toFixed(1).replace(".",",")+" meses" : "—", folego!=null? (folego<3?"Abaixo de 3 meses: atenção":"Meses que o caixa paga sem nenhuma venda") : "Aparece após cadastrar as despesas fixas")+
    tile("Resultado de "+monthLabel(mk), fmtMoney(dre.resultadoFinal), "Sobra de caixa: "+fmtMoney(dre.sobraCaixa)+" (após empréstimo e consórcio)")+
    tile("Comissão prevista no mês", fmtMoney(previsto), "líquida, pela carteira cadastrada")+
  '</div>'+
  '<div class="card"><div class="card-head"><h2>Últimos 6 meses</h2><div class="meta">regime de caixa · comissões pela data de recebimento</div></div>'+
    '<div class="card-body tablewrap"><table class="grid"><thead><tr><th>Mês</th><th class="num">Receita bruta</th><th class="num">Impostos</th><th class="num">Despesas</th><th class="num">Pró-labore</th><th class="num">Lucro</th><th class="num">Empréstimo + consórcio</th><th class="num">Sobra de caixa</th></tr></thead><tbody>'+
    meses.map(function(m){ var d=finDreMes(m);
      return '<tr><td>'+monthLabel(m)+(m===mk?' <span class="tag">atual</span>':'')+'</td><td class="num">'+fmtMoney(d.receitaBruta)+'</td><td class="num">'+fmtMoney(d.impostoRetido+d.impostosLanc)+'</td><td class="num">'+fmtMoney(d.totalDespesas)+'</td><td class="num">'+fmtMoney(d.prolabore)+'</td><td class="num" style="font-weight:700;color:'+(d.resultadoFinal<0?'var(--danger)':'var(--success)')+'">'+fmtMoney(d.resultadoFinal)+'</td><td class="num">'+fmtMoney(d.emprestimos+d.investimentos)+'</td><td class="num" style="font-weight:700;color:'+(d.sobraCaixa<0?'var(--danger)':'var(--success)')+'">'+fmtMoney(d.sobraCaixa)+'</td></tr>';
    }).join("")+
    '</tbody></table></div></div>'+
  finHistoricoSaldos();
}
function finHistoricoSaldos(){
  var saldos = (state.saldos_caixa||[]).slice().sort(function(a,b){ return a.data<b.data?1:-1; });
  return '<div class="card"><div class="card-head"><h2>Saldos conferidos no banco</h2><div class="meta">confira 1x por semana para o sistema não se descolar do banco</div></div><div class="card-body">'+
    (saldos.length? '<div class="tablewrap"><table class="grid"><thead><tr><th>Data</th><th class="num">Saldo</th><th>Observação</th><th></th></tr></thead><tbody>'+
      saldos.map(function(s){ return '<tr><td>'+fmtDateISO(s.data)+'</td><td class="num">'+fmtMoney(s.saldo)+'</td><td>'+escapeHtml(s.observacoes||"")+'</td><td><button class="linklike" data-fin-del-saldo="'+s.id+'">remover</button></td></tr>'; }).join("")+
    '</tbody></table></div>' : '<div class="empty">Nenhum saldo conferido ainda.</div>')+
  '</div></div>';
}

function viewFinLancamentos(){
  if(!finMes) finMes = todayMonthKey();
  var lista = finLanc().filter(function(l){ return finMesDe(l.data)===finMes; }).sort(function(a,b){ return a.data<b.data?-1:1; });
  var rec = lista.filter(function(l){ return l.tipo==="Receita"; }).reduce(function(s,l){ return s+(Number(l.valor)||0); },0);
  var desp = lista.filter(function(l){ return l.tipo==="Despesa"; }).reduce(function(s,l){ return s+(Number(l.valor)||0); },0);
  var anterior = monthKeyAdd(finMes,-1);
  var fixasAnt = finLanc().filter(function(l){ return l.recorrente && finMesDe(l.data)===anterior; });
  return '<div class="rowflex" style="margin:4px 0 14px;gap:8px;">'+
      '<button class="btn btn-ghost btn-sm" data-fin-mes="'+monthKeyAdd(finMes,-1)+'">‹</button><b style="min-width:90px;text-align:center;">'+monthLabel(finMes)+'</b><button class="btn btn-ghost btn-sm" data-fin-mes="'+monthKeyAdd(finMes,1)+'">›</button>'+
      (fixasAnt.length? '<button class="btn btn-ghost btn-sm" id="fin-copiar-fixas">Copiar '+fixasAnt.length+' fixa(s) de '+monthLabel(anterior)+'</button>' : '')+
    '</div>'+
    '<div class="tiles">'+tile("Comissões recebidas", fmtMoney(finComissoesBrutasMes(finMes)), "lançadas em Comissões por cliente")+tile("Outras receitas", fmtMoney(rec), "")+tile("Despesas", fmtMoney(desp), "inclui pró-labore e impostos lançados")+'</div>'+
    '<div class="card"><div class="card-body">'+
    (lista.length? '<div class="tablewrap"><table class="grid"><thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th><th>Fixa</th><th></th></tr></thead><tbody>'+
      lista.map(function(l){ return '<tr><td>'+fmtDateISO(l.data)+'</td><td>'+(l.tipo==="Receita"?'<span class="pill pill-ok">Receita</span>':'<span class="pill pill-bad">Despesa</span>')+'</td><td>'+escapeHtml(l.categoria)+'</td><td>'+escapeHtml(l.descricao||"")+'</td><td class="num">'+fmtMoney(l.valor)+'</td><td>'+(l.recorrente?'sim':'')+'</td><td><button class="linklike" data-fin-edit="'+l.id+'">editar</button></td></tr>'; }).join("")+
    '</tbody></table></div>' : '<div class="empty">Nenhum lançamento em '+monthLabel(finMes)+'. Comece cadastrando as despesas fixas (aluguel, salários, sistemas, contador) e marque “fixa”.</div>')+
    '</div></div>';
}

function viewFinDre(){
  if(!finAno) finAno = todayISO().slice(0,4);
  var meses=[]; for(var m=1;m<=12;m++) meses.push(finAno+"-"+pad2(m));
  var dres = meses.map(finDreMes);
  function soma(fn){ return dres.reduce(function(s,d){ return s+fn(d); },0); }
  function linha(label, fn, opts){
    opts = opts||{};
    var total = soma(fn);
    var style = opts.bold? 'font-weight:700;' : '';
    if(opts.bg) style += 'background:var(--surface-2,rgba(0,0,0,.03));';
    return '<tr style="'+style+'"><td style="white-space:nowrap;'+(opts.indent?'padding-left:24px;':'')+'">'+label+'</td>'+
      dres.map(function(d){ var v=fn(d); return '<td class="num"'+(opts.cor&&v<0?' style="color:var(--danger)"':'')+'>'+(v? fmtMoney(opts.neg?-v:v) : '<span class="muted">—</span>')+'</td>'; }).join("")+
      '<td class="num"'+(opts.cor&&total<0?' style="color:var(--danger)"':'')+'><b>'+fmtMoney(opts.neg?-total:total)+'</b></td></tr>';
  }
  var cats = FIN_CATEGORIAS_DESPESA.filter(function(c){ return FIN_ABAIXO_DA_LINHA.indexOf(c)<0; });
  var recTotal = soma(function(d){return d.receitaBruta;}), resTotal = soma(function(d){return d.resultadoFinal;});
  return '<div class="rowflex" style="margin:4px 0 14px;gap:8px;"><button class="btn btn-ghost btn-sm" data-fin-ano="'+(parseInt(finAno)-1)+'">‹</button><b>DRE '+finAno+'</b><button class="btn btn-ghost btn-sm" data-fin-ano="'+(parseInt(finAno)+1)+'">›</button>'+
    '<span class="muted" style="margin-left:8px;">Margem do ano: <b>'+(recTotal>0? fmtPct(resTotal/recTotal) : '—')+'</b></span></div>'+
    '<div class="card"><div class="card-body tablewrap"><table class="grid" style="font-size:12.5px;"><thead><tr><th>Linha</th>'+meses.map(function(m){ return '<th class="num">'+monthLabel(m).split("/")[0]+'</th>'; }).join("")+'<th class="num">Total</th></tr></thead><tbody>'+
      linha("(+) Comissões recebidas", function(d){return d.comissoes;}, {indent:true})+
      linha("(+) Outras receitas", function(d){return d.outrasReceitas;}, {indent:true})+
      linha("= Receita bruta", function(d){return d.receitaBruta;}, {bold:true, bg:true})+
      linha("(−) Imposto retido nas comissões ("+fmtPct(state.params.taxa_imposto||0)+")", function(d){return d.impostoRetido;}, {indent:true, neg:true})+
      linha("(−) Outros impostos e taxas", function(d){return d.impostosLanc;}, {indent:true, neg:true})+
      linha("= Receita líquida", function(d){return d.receitaLiquida;}, {bold:true, bg:true})+
      cats.map(function(c){ return linha("(−) "+c, function(d){return d.despesas[c];}, {indent:true, neg:true}); }).join("")+
      linha("= Resultado operacional", function(d){return d.resultadoOperacional;}, {bold:true, bg:true, cor:true})+
      linha("(−) Pró-labore", function(d){return d.prolabore;}, {indent:true, neg:true})+
      linha("= Resultado final (lucro)", function(d){return d.resultadoFinal;}, {bold:true, bg:true, cor:true})+
      linha("(−) Parcelas de empréstimo", function(d){return d.emprestimos;}, {indent:true, neg:true})+
      linha("(−) Investimentos (consórcio)", function(d){return d.investimentos;}, {indent:true, neg:true})+
      linha("= Sobra de caixa do mês", function(d){return d.sobraCaixa;}, {bold:true, bg:true, cor:true})+
    '</tbody></table></div></div>'+
    '<div class="muted" style="font-size:12.5px;margin-top:8px;">Regime de caixa: cada valor entra no mês em que foi recebido ou pago. As comissões vêm da aba “Comissões por cliente”; o resto, da aba “Lançamentos”.</div>';
}

function openFinLancamentoModal(l){
  l = l || {tipo:"Despesa", data: (finMes && finMes!==todayMonthKey()? finMes+"-01" : todayISO()), recorrente:false};
  function catOptions(tipo, atual){ return (tipo==="Receita"?FIN_CATEGORIAS_RECEITA:FIN_CATEGORIAS_DESPESA).map(function(c){ return '<option'+(c===atual?' selected':'')+'>'+c+'</option>'; }).join(""); }
  var body =
    '<div class="field row2"><div class="field"><label>Tipo</label><select id="finl-tipo"><option'+(l.tipo==="Despesa"?' selected':'')+'>Despesa</option><option'+(l.tipo==="Receita"?' selected':'')+'>Receita</option></select></div>'+
    '<div class="field"><label>Data (pagamento ou recebimento)</label><input type="date" id="finl-data" value="'+(l.data||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Categoria</label><select id="finl-cat">'+catOptions(l.tipo,l.categoria)+'</select></div>'+moneyFieldHtml("finl-valor", l.valor, "Valor (R$)")+'</div>'+
    '<div class="field"><label>Descrição</label><input id="finl-desc" value="'+escapeHtml(l.descricao||"")+'" placeholder="ex: aluguel da sala, salário Kelly, contador"></div>'+
    '<label class="rowflex" style="font-weight:400;margin-top:8px;"><input type="checkbox" id="finl-rec" '+(l.recorrente?'checked':'')+'> Despesa/receita fixa (se repete todo mês)</label>'+
    (l.id? '<div style="margin-top:14px;"><button type="button" class="linklike" id="finl-del" style="color:var(--danger)">Excluir este lançamento</button></div>' : '');
  openModal(l.id? "Editar lançamento" : "Novo lançamento", body, async function(close){
    var valor = parseMoneyBR(document.getElementById("finl-valor").value);
    var data = document.getElementById("finl-data").value;
    if(!valor || !data){ toast("Informe a data e o valor."); return; }
    var rec = {tipo:document.getElementById("finl-tipo").value, data:data, categoria:document.getElementById("finl-cat").value,
      descricao:document.getElementById("finl-desc").value.trim(), valor:valor, recorrente:document.getElementById("finl-rec").checked};
    var ok = l.id? await dbUpdate("lancamentos_financeiros", l.id, rec) : await dbInsert("lancamentos_financeiros", rec);
    if(l.id && ok) await reload("lancamentos_financeiros");
    if(ok) close();
  });
  var tipoEl = document.getElementById("finl-tipo");
  tipoEl.onchange = function(){ document.getElementById("finl-cat").innerHTML = catOptions(tipoEl.value, null); };
  var del = document.getElementById("finl-del");
  if(del) del.onclick = async function(){
    if(!confirm("Excluir este lançamento? Não dá para desfazer.")) return;
    if(await dbDelete("lancamentos_financeiros", l.id)) document.getElementById("modal-root").innerHTML="";
  };
}
function openFinSaldoModal(){
  var body = '<div class="field row2"><div class="field"><label>Data</label><input type="date" id="fins-data" value="'+todayISO()+'"></div>'+moneyFieldHtml("fins-valor", null, "Saldo no banco (R$)")+'</div>'+
    '<div class="field"><label>Observação</label><input id="fins-obs" placeholder="ex: soma das contas PJ"></div>'+
    '<div class="muted" style="font-size:12.5px;margin-top:6px;">O caixa do sistema parte do último saldo conferido e soma o que entrou e saiu depois dele.</div>';
  openModal("Conferir saldo do banco", body, async function(close){
    var v = parseMoneyBR(document.getElementById("fins-valor").value);
    var d = document.getElementById("fins-data").value;
    if(v===null || isNaN(v) || !d){ toast("Informe a data e o saldo."); return; }
    if(await dbInsert("saldos_caixa", {data:d, saldo:v, observacoes:document.getElementById("fins-obs").value.trim()})) close();
  });
}
function wireFinanceiroCaixa(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-sec-tab]"), function(el){ el.onclick=function(){ financeiroSection=el.getAttribute("data-fin-sec-tab"); render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-mes]"), function(el){ el.onclick=function(){ finMes=el.getAttribute("data-fin-mes"); render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-ano]"), function(el){ el.onclick=function(){ finAno=el.getAttribute("data-fin-ano"); render(); }; });
  var bNovo = document.getElementById("fin-btn-novo"); if(bNovo) bNovo.onclick=function(){ openFinLancamentoModal(null); };
  var bSaldo = document.getElementById("fin-btn-saldo"); if(bSaldo) bSaldo.onclick=openFinSaldoModal;
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-edit]"), function(el){ el.onclick=function(){ var l=finLanc().filter(function(x){return x.id===el.getAttribute("data-fin-edit");})[0]; if(l) openFinLancamentoModal(l); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-fin-del-saldo]"), function(el){ el.onclick=async function(){ if(confirm("Remover este saldo conferido?")) await dbDelete("saldos_caixa", el.getAttribute("data-fin-del-saldo")); }; });
  var bCopiar = document.getElementById("fin-copiar-fixas");
  if(bCopiar) bCopiar.onclick = async function(){
    var anterior = monthKeyAdd(finMes,-1);
    var fixas = finLanc().filter(function(l){ return l.recorrente && finMesDe(l.data)===anterior; });
    var jaExistem = finLanc().filter(function(l){ return l.recorrente && finMesDe(l.data)===finMes; }).map(function(l){ return l.categoria+"|"+(l.descricao||""); });
    var novos = fixas.filter(function(l){ return jaExistem.indexOf(l.categoria+"|"+(l.descricao||""))<0; }).map(function(l){
      var dia = parseInt(String(l.data).slice(8,10)); var p=finMes.split("-"); var ult=new Date(parseInt(p[0]),parseInt(p[1]),0).getDate();
      return {tipo:l.tipo, categoria:l.categoria, descricao:l.descricao, valor:l.valor, recorrente:true, data: finMes+"-"+pad2(Math.min(dia,ult)), criado_por: currentUser()};
    });
    if(!novos.length){ toast("As fixas de "+monthLabel(anterior)+" já estão neste mês."); return; }
    var r = await sb.from("lancamentos_financeiros").insert(novos);
    if(r.error){ toast("Erro ao copiar: "+r.error.message); return; }
    toast(novos.length+" lançamento(s) copiado(s). Confira os valores.");
    await reload("lancamentos_financeiros");
  };
}

/* ================= EVOLUÇÃO 2027: plano, funil reverso, prospecção diária e organograma ================= */
var evoSection = "plano"; // plano | funil | organograma
var evoMes = null;
var STATUS_PLANO = ["A fazer","Em andamento","Feito"];

function planoPeso(t){ return t.status==="Feito"?1 : (t.status==="Em andamento"?0.5:0); }
function planoAtrasada(t){ return t.status!=="Feito" && t.prazo && t.prazo < todayISO(); }
function planoResumo(tarefas){
  var n = tarefas.length, pontos = tarefas.reduce(function(s,t){ return s+planoPeso(t); },0);
  return {n:n, feitas: tarefas.filter(function(t){return t.status==="Feito";}).length, andamento: tarefas.filter(function(t){return t.status==="Em andamento";}).length,
    atrasadas: tarefas.filter(planoAtrasada).length, pct: n? pontos/n : 0};
}
function barraProgresso(pct, cor){
  var w = Math.round(Math.max(0,Math.min(1,pct))*100);
  return '<div style="height:10px;border-radius:999px;background:var(--accent-blue-bg);overflow:hidden;"><div style="height:100%;width:'+w+'%;border-radius:999px;background:'+(cor||'var(--success)')+';transition:width .4s;"></div></div>';
}
function pctTxt(v){ return Math.round((v||0)*100)+"%"; }

function viewEvolucao(){
  var header = '<div class="topbar"><div><h1>Evolução 2027</h1><div class="desc">O plano do ano, o funil em números e quem faz o quê</div></div></div>'+
    '<div class="tabs2">'+tabbtn("evo-sec","plano","Plano 2027",evoSection)+tabbtn("evo-sec","funil","Funil e metas",evoSection)+tabbtn("evo-sec","organograma","Organograma",evoSection)+'</div>';
  if(state.plano_tarefas===null) return header + '<div class="card"><div class="card-body"><div class="empty">Falta ativar este módulo no banco de dados: rode o arquivo <b>migracao-evolucao-2027-12.sql</b> no Supabase (SQL Editor) e recarregue a página.</div></div></div>';
  if(evoSection==="funil") return header + viewEvoFunil();
  if(evoSection==="organograma") return header + viewEvoOrganograma();
  return header + viewEvoPlano();
}

/* ---------- PLANO ---------- */
function viewEvoPlano(){
  var tarefas = state.plano_tarefas||[];
  var geral = planoResumo(tarefas);
  var caminhos = (state.plano_caminhos||[]).slice().sort(function(a,b){ return a.ordem-b.ordem; });
  var proxima = tarefas.filter(function(t){ return t.status!=="Feito" && t.prazo; }).sort(function(a,b){ return a.prazo<b.prazo?-1:1; })[0];
  var html = '<div class="tiles">'+
    tile("Avanço do plano", pctTxt(geral.pct), barraProgresso(geral.pct))+
    tile("Tarefas feitas", geral.feitas+" de "+geral.n, geral.andamento+" em andamento")+
    tile("Atrasadas", '<span style="color:'+(geral.atrasadas?'var(--danger)':'var(--success)')+'">'+geral.atrasadas+'</span>', geral.atrasadas? "Resolva ou ajuste o prazo hoje" : "Tudo em dia")+
    tile("Próxima entrega", proxima? fmtDateISO(proxima.prazo) : "—", proxima? escapeHtml(proxima.titulo) : "")+
  '</div>'+
  '<div class="muted" style="font-size:12.5px;margin:-8px 0 14px;">Clique no status de uma tarefa para avançar: A fazer → Em andamento (conta 50%) → Feito (100%).</div>';
  html += caminhos.map(function(c){
    var ts = tarefas.filter(function(t){ return t.caminho===c.nome; }).sort(function(a,b){ return (a.ordem||0)-(b.ordem||0); });
    var r = planoResumo(ts);
    var cor = r.pct>=1? 'var(--success)' : (r.atrasadas? 'var(--danger)' : 'var(--navy)');
    return '<div class="card"><div class="card-head"><div style="flex:1;min-width:240px;"><h2>'+escapeHtml(c.nome)+' <span class="tag">'+escapeHtml(c.periodo||"")+'</span></h2><div class="meta" style="margin-top:2px;">'+escapeHtml(c.descricao||"")+'</div></div>'+
      '<div style="min-width:220px;flex:0 0 260px;"><div class="rowflex" style="justify-content:space-between;margin-bottom:6px;"><b style="font-size:20px;">'+pctTxt(r.pct)+'</b><span class="muted" style="font-size:12.5px;">'+r.feitas+'/'+r.n+' feitas'+(r.atrasadas? ' · <span style="color:var(--danger)">'+r.atrasadas+' atrasada(s)</span>':'')+'</span></div>'+barraProgresso(r.pct, cor)+'</div></div>'+
      '<div class="card-body tablewrap"><table class="grid"><tbody>'+
      ts.map(function(t){
        var atr = planoAtrasada(t);
        var pill = t.status==="Feito"? 'pill-ok' : (t.status==="Em andamento"? 'pill-warn' : '');
        return '<tr'+(t.status==="Feito"?' style="opacity:.6"':'')+'><td style="width:130px;"><button class="pill '+pill+'" style="border:0;cursor:pointer;" data-plano-status="'+t.id+'">'+(t.status==="Feito"?"✓ ":"")+t.status+'</button></td>'+
          '<td'+(t.status==="Feito"?' style="text-decoration:line-through"':'')+'>'+escapeHtml(t.titulo)+'</td>'+
          '<td class="muted" style="white-space:nowrap;">'+escapeHtml(t.responsavel||"")+'</td>'+
          '<td style="white-space:nowrap;'+(atr?'color:var(--danger);font-weight:700;':'')+'">'+(t.prazo? fmtDateISO(t.prazo):"—")+(atr?' ⚠':'')+'</td>'+
          '<td><button class="linklike" data-plano-edit="'+t.id+'">editar</button></td></tr>';
      }).join("")+
      '</tbody></table>'+
      '<button class="btn btn-ghost btn-sm" style="margin-top:10px;" data-plano-nova="'+escapeHtml(c.nome)+'">+ tarefa neste caminho</button></div></div>';
  }).join("");
  return html;
}
function openPlanoTarefaModal(t, caminho){
  t = t || {caminho:caminho, status:"A fazer", responsavel: currentUserName()||"Henrique"};
  var cams = (state.plano_caminhos||[]).slice().sort(function(a,b){ return a.ordem-b.ordem; });
  var body = '<div class="field"><label>Tarefa</label><input id="pt-titulo" value="'+escapeHtml(t.titulo||"")+'"></div>'+
    '<div class="field row2"><div class="field"><label>Caminho</label><select id="pt-caminho">'+cams.map(function(c){ return '<option'+(c.nome===t.caminho?' selected':'')+'>'+escapeHtml(c.nome)+'</option>'; }).join("")+'</select></div>'+
    '<div class="field"><label>Responsável</label><input id="pt-resp" value="'+escapeHtml(t.responsavel||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Prazo</label><input type="date" id="pt-prazo" value="'+(t.prazo||"")+'"></div>'+
    '<div class="field"><label>Status</label><select id="pt-status">'+STATUS_PLANO.map(function(s){ return '<option'+(s===t.status?' selected':'')+'>'+s+'</option>'; }).join("")+'</select></div></div>'+
    (t.id? '<div style="margin-top:14px;"><button type="button" class="linklike" id="pt-del" style="color:var(--danger)">Excluir esta tarefa</button></div>' : '');
  openModal(t.id? "Editar tarefa" : "Nova tarefa", body, async function(close){
    var titulo = document.getElementById("pt-titulo").value.trim();
    if(!titulo){ toast("Escreva a tarefa."); return; }
    var st = document.getElementById("pt-status").value;
    var rec = {titulo:titulo, caminho:document.getElementById("pt-caminho").value, responsavel:document.getElementById("pt-resp").value.trim(),
      prazo:document.getElementById("pt-prazo").value||null, status:st, concluido_em: st==="Feito"? (t.concluido_em||new Date().toISOString()) : null};
    if(!t.id){ var mesmas = (state.plano_tarefas||[]).filter(function(x){ return x.caminho===rec.caminho; }); rec.ordem = mesmas.reduce(function(m,x){ return Math.max(m,x.ordem||0); },0)+1; }
    var ok = t.id? await dbUpdate("plano_tarefas", t.id, rec) : await dbInsert("plano_tarefas", rec);
    if(ok) close();
  });
  var del = document.getElementById("pt-del");
  if(del) del.onclick = async function(){ if(!confirm("Excluir esta tarefa?")) return; if(await dbDelete("plano_tarefas", t.id)) document.getElementById("modal-root").innerHTML=""; };
}

/* ---------- FUNIL REVERSO + PROSPECÇÃO DIÁRIA ---------- */
function funilPremissas(){
  var p = state.params;
  return {ticket: Number(p.ticket_medio)||3000, ar: Number(p.conv_abordagem_reuniao)||0.10, rp: Number(p.conv_reuniao_proposta)||0.5, pv: Number(p.conv_proposta_venda)||0.3, dias: parseInt(p.dias_uteis_mes)||21};
}
function prospDoMes(mk){ return (state.prospeccao_diaria||[]).filter(function(r){ return monthKeyFromISO(r.data)===mk; }); }
function somaCampo(lista, campo){ return lista.reduce(function(s,r){ return s+(Number(r[campo])||0); },0); }
function viewEvoFunil(){
  if(!evoMes){ evoMes = todayMonthKey(); if(!metaValorDoMes(evoMes) && metaValorDoMes("2027-01")) evoMes = "2027-01"; }
  var mk = evoMes, P = funilPremissas();
  var meta = metaValorDoMes(mk);
  var vendasNec = meta? meta/P.ticket : 0;
  var propNec = vendasNec/P.pv, reuNec = propNec/P.rp, abNec = reuNec/P.ar;
  var reg = prospDoMes(mk);
  var real = {ab: somaCampo(reg,"abordagens")+somaCampo(reg,"ligacoes"), reu: somaCampo(reg,"reunioes"), prop: somaCampo(reg,"propostas"), vendas: vendasQtdDoMesSaude(mk), valor: vendasValorDoMes(mk)};
  var hoje = todayISO();
  var diasComRegistro = {}; reg.forEach(function(r){ diasComRegistro[r.data]=1; });
  function etapa(label, nec, feito, sub){
    var pct = nec? feito/nec : 0;
    return '<div style="padding:14px 0;border-bottom:1px solid var(--line);">'+
      '<div class="rowflex" style="justify-content:space-between;margin-bottom:6px;"><b>'+label+'</b><span><b style="font-size:18px;">'+fmtNum(feito)+'</b> <span class="muted">de '+fmtNum(Math.ceil(nec))+' · '+pctTxt(pct)+'</span></span></div>'+
      barraProgresso(pct, pct>=1?'var(--success)':'var(--navy)')+
      '<div class="muted" style="font-size:12.5px;margin-top:6px;">'+sub+'</div></div>';
  }
  var porDia = function(v){ return (Math.ceil(v/P.dias*10)/10).toString().replace(".",","); };
  var porSemana = function(v){ return Math.ceil(v/(P.dias/5)); };
  var metaCons = metaConsorcioDoMes(mk), cons = consorcioVendidoDoMes(mk);
  return '<div class="rowflex" style="margin:4px 0 14px;gap:8px;"><button class="btn btn-ghost btn-sm" data-evo-mes="'+monthKeyAdd(mk,-1)+'">‹</button><b style="min-width:90px;text-align:center;">'+monthLabel(mk)+'</b><button class="btn btn-ghost btn-sm" data-evo-mes="'+monthKeyAdd(mk,1)+'">›</button></div>'+
  '<div class="tiles">'+
    tile("Meta de venda (saúde/vida)", meta? fmtMoney(meta) : "—", meta? "Vendido: "+fmtMoney(real.valor)+" · "+pctTxt(real.valor/meta) : "Sem meta neste mês")+
    tile("Abordagens por dia útil", porDia(abNec), "para bater a meta · "+porSemana(abNec)+" por semana")+
    tile("Reuniões por semana", porSemana(reuNec), "propostas por semana: "+porSemana(propNec))+
    tile("Consórcio (cartas)", metaCons? fmtMoney(cons)+" de "+fmtMoney(metaCons) : fmtMoney(cons), metaCons? pctTxt(cons/metaCons)+" da meta" : "Sem meta neste mês")+
  '</div>'+
  '<div class="card"><div class="card-head"><h2>Funil reverso de '+monthLabel(mk)+'</h2><div class="meta">o que precisa acontecer × o que já aconteceu</div></div><div class="card-body" style="padding-top:0;">'+
    etapa("1. Abordagens", abNec, real.ab, "LinkedIn/WhatsApp + ligações · "+pctTxt(P.ar)+" viram reunião")+
    etapa("2. Reuniões", reuNec, real.reu, pctTxt(P.rp)+" das reuniões viram proposta")+
    etapa("3. Propostas", propNec, real.prop, pctTxt(P.pv)+" das propostas fecham")+
    etapa("4. Vendas", vendasNec, real.vendas, "ticket médio de "+fmtMoney(P.ticket)+" · vendas = negócios ganhos no Funil Comercial")+
  '</div></div>'+
  '<div class="card"><div class="card-head"><h2>Registro do dia</h2><div class="meta">'+Object.keys(diasComRegistro).length+' dia(s) registrados em '+monthLabel(mk)+'</div></div><div class="card-body">'+
    '<div class="field row3"><div class="field"><label>Data</label><input type="date" id="pd-data" value="'+hoje+'"></div><div class="field"><label>Pessoa</label><select id="pd-pessoa">'+["Henrique","Kelly"].map(function(n){ return '<option'+(n===(currentUserName()||"Henrique")?' selected':'')+'>'+n+'</option>'; }).join("")+'</select></div><div class="field"><label>Abordagens LinkedIn/WhatsApp (10h)</label><input type="number" min="0" id="pd-ab"></div></div>'+
    '<div class="field row3"><div class="field"><label>Ligações feitas</label><input type="number" min="0" id="pd-lig"></div><div class="field"><label>Ligações atendidas (falou com alguém)</label><input type="number" min="0" id="pd-lig-at"></div><div class="field"><label>Horário das ligações</label><select id="pd-lig-hr">'+HORARIOS_LIGACAO.map(function(h){ return '<option'+(h==="14h–15h"?' selected':'')+'>'+h+'</option>'; }).join("")+'</select></div></div>'+
    '<div class="field row3"><div class="field"><label>Conexões aceitas</label><input type="number" min="0" id="pd-con"></div><div class="field"><label>Respostas</label><input type="number" min="0" id="pd-resp"></div><div class="field"><label>Reuniões marcadas</label><input type="number" min="0" id="pd-reu"></div></div>'+
    '<div class="field row2"><div class="field"><label>Propostas enviadas</label><input type="number" min="0" id="pd-prop"></div><div class="field"><label>Observação</label><input id="pd-obs" placeholder="opcional"></div></div>'+
    '<button class="btn btn-primary" id="pd-salvar" style="width:fit-content;margin-top:6px;">Salvar o dia</button>'+
    '<div class="muted" style="font-size:12.5px;margin-top:8px;">Salvar de novo na mesma data e pessoa substitui os números daquele dia.</div>'+
    (reg.length? '<div class="tablewrap" style="margin-top:14px;"><table class="grid"><thead><tr><th>Data</th><th>Pessoa</th><th class="num">Abord.</th><th class="num">Ligações</th><th class="num">Atendidas</th><th>Horário</th><th class="num">Conexões</th><th class="num">Respostas</th><th class="num">Reuniões</th><th class="num">Propostas</th><th></th></tr></thead><tbody>'+
      reg.slice().sort(function(a,b){ return a.data<b.data?1:-1; }).map(function(r){ return '<tr><td>'+fmtDateISO(r.data)+'</td><td>'+escapeHtml(r.pessoa)+'</td><td class="num">'+(r.abordagens||0)+'</td><td class="num">'+(r.ligacoes||0)+'</td><td class="num">'+(r.ligacoes_atendidas||0)+'</td><td>'+escapeHtml(r.horario_ligacoes||"—")+'</td><td class="num">'+(r.conexoes||0)+'</td><td class="num">'+(r.respostas||0)+'</td><td class="num">'+(r.reunioes||0)+'</td><td class="num">'+(r.propostas||0)+'</td><td><button class="linklike" data-pd-del="'+r.id+'">remover</button></td></tr>'; }).join("")+
    '</tbody></table></div>' : '')+
  '</div></div>'+
  viewMelhorHorario()+
  '<div class="card"><div class="card-head"><h2>Premissas do funil</h2><div class="meta">ajuste com os números reais conforme o ano anda</div></div><div class="card-body">'+
    '<div class="field row3">'+moneyFieldHtml("fp-ticket", P.ticket, "Ticket médio (mensalidade por venda)")+'<div class="field"><label>% abordagem → reunião</label><input type="number" step="0.1" id="fp-ar" value="'+(P.ar*100)+'"></div><div class="field"><label>% reunião → proposta</label><input type="number" step="0.1" id="fp-rp" value="'+(P.rp*100)+'"></div></div>'+
    '<div class="field row3"><div class="field"><label>% proposta → venda</label><input type="number" step="0.1" id="fp-pv" value="'+(P.pv*100)+'"></div><div class="field"><label>Dias úteis no mês</label><input type="number" step="1" id="fp-dias" value="'+P.dias+'"></div><div class="field"></div></div>'+
    '<button class="btn btn-ghost" id="fp-salvar" style="width:fit-content;">Salvar premissas</button>'+
  '</div></div>';
}
function fmtNum(v){ return String(Math.round(v||0)); }
var HORARIOS_LIGACAO = ["08h30–09h30","10h–11h","11h–12h","14h–15h","15h–16h","16h–17h"];
/* Compara os horários de ligação com todos os registros: % de ligações atendidas e reuniões por 10 ligações. */
function viewMelhorHorario(){
  var regs = (state.prospeccao_diaria||[]).filter(function(r){ return (r.ligacoes||0)>0 && r.horario_ligacoes; });
  if(!regs.length) return '<div class="card"><div class="card-head"><h2>Melhor horário para ligar</h2><div class="meta">aparece quando houver ligações registradas</div></div><div class="card-body"><div class="muted">Registre as ligações do dia com o horário. Depois de 2 a 3 semanas, este quadro mostra qual horário atende e converte mais.</div></div></div>';
  var g = {};
  regs.forEach(function(r){ var k=r.horario_ligacoes; g[k]=g[k]||{dias:0,lig:0,at:0,reu:0}; g[k].dias++; g[k].lig+=r.ligacoes||0; g[k].at+=r.ligacoes_atendidas||0; g[k].reu+=r.reunioes||0; });
  var linhas = Object.keys(g).map(function(k){ var x=g[k]; return {h:k, dias:x.dias, lig:x.lig, at:x.at, reu:x.reu, taxa: x.lig? x.at/x.lig : 0}; }).sort(function(a,b){ return b.taxa-a.taxa; });
  var melhor = linhas[0];
  return '<div class="card"><div class="card-head"><h2>Melhor horário para ligar</h2><div class="meta">todos os registros · '+regs.length+' dia(s) com ligações</div></div><div class="card-body">'+
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Horário</th><th class="num">Dias</th><th class="num">Ligações</th><th class="num">Atendidas</th><th class="num">% atendidas</th><th class="num">Reuniões nesses dias</th></tr></thead><tbody>'+
    linhas.map(function(l){ return '<tr'+(l===melhor && linhas.length>1?' style="font-weight:700;"':'')+'><td>'+escapeHtml(l.h)+(l===melhor && linhas.length>1?' <span class="pill pill-ok">melhor</span>':'')+'</td><td class="num">'+l.dias+'</td><td class="num">'+l.lig+'</td><td class="num">'+l.at+'</td><td class="num">'+pctTxt(l.taxa)+'</td><td class="num">'+l.reu+'</td></tr>'; }).join("")+
    '</tbody></table></div>'+(regs.length<10? '<div class="muted" style="font-size:12.5px;margin-top:8px;">Ainda são poucos dias: espere umas 3 semanas de registros antes de fixar o horário.</div>' : '')+
  '</div></div>';
}
function vendasQtdDoMesSaude(mk){ return leadsGanhosDoMes(mk).filter(function(l){ return l.produto!=="Consórcio"; }).length; }

/* ---------- ORGANOGRAMA ---------- */
function viewEvoOrganograma(){
  var pessoas = (state.organograma||[]).slice().sort(function(a,b){ return (a.ordem||0)-(b.ordem||0); });
  function lista(txt){ var it = String(txt||"").split("\n").map(function(s){ return s.trim(); }).filter(Boolean); return it.length? '<ul style="margin:6px 0 0 18px;padding:0;">'+it.map(function(s){ return '<li style="margin:3px 0;">'+escapeHtml(s)+'</li>'; }).join("")+'</ul>' : '<div class="muted">—</div>'; }
  function card(p){
    return '<div class="card" style="flex:1;min-width:300px;max-width:520px;margin:0;"><div class="card-head"><div><h2>'+escapeHtml(p.nome)+'</h2><div class="meta">'+escapeHtml(p.cargo||"")+(p.area? ' · '+escapeHtml(p.area):'')+(p.reporta_a? ' · responde a '+escapeHtml(p.reporta_a):'')+'</div></div><button class="linklike" data-org-edit="'+p.id+'">editar</button></div>'+
      '<div class="card-body"><div style="font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-soft);">Responsabilidades</div>'+lista(p.responsabilidades)+
      '<div style="font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-soft);margin-top:14px;">Indicadores (KPIs)</div>'+lista(p.kpis)+
      (p.rotina? '<div style="font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-soft);margin-top:14px;">Rotina</div><div style="margin-top:6px;">'+escapeHtml(p.rotina)+'</div>':'')+
      '</div></div>';
  }
  var topo = pessoas.filter(function(p){ return !p.reporta_a; }), resto = pessoas.filter(function(p){ return p.reporta_a; });
  return '<div class="rowflex" style="justify-content:flex-end;margin-bottom:12px;"><button class="btn btn-primary" id="org-novo">+ Pessoa / função</button></div>'+
    (pessoas.length? '<div style="display:flex;flex-direction:column;align-items:center;gap:0;">'+
      '<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;width:100%;">'+topo.map(card).join("")+'</div>'+
      (resto.length? '<div style="width:2px;height:28px;background:var(--line);"></div><div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;width:100%;">'+resto.map(card).join("")+'</div>' : '')+
    '</div>' : '<div class="card"><div class="card-body"><div class="empty">Ninguém no organograma ainda.</div></div></div>');
}
function openOrgModal(p){
  p = p || {};
  var body = '<div class="field row2"><div class="field"><label>Nome</label><input id="og-nome" value="'+escapeHtml(p.nome||"")+'"></div><div class="field"><label>Cargo</label><input id="og-cargo" value="'+escapeHtml(p.cargo||"")+'"></div></div>'+
    '<div class="field row3"><div class="field"><label>Área</label><input id="og-area" value="'+escapeHtml(p.area||"")+'"></div><div class="field"><label>Responde a</label><input id="og-rep" value="'+escapeHtml(p.reporta_a||"")+'" placeholder="vazio = topo"></div><div class="field"><label>Ordem</label><input type="number" id="og-ordem" value="'+(p.ordem||0)+'"></div></div>'+
    '<div class="field"><label>Responsabilidades (uma por linha)</label><textarea id="og-resp" rows="5">'+escapeHtml(p.responsabilidades||"")+'</textarea></div>'+
    '<div class="field"><label>KPIs (um por linha)</label><textarea id="og-kpis" rows="4">'+escapeHtml(p.kpis||"")+'</textarea></div>'+
    '<div class="field"><label>Rotina</label><textarea id="og-rotina" rows="2">'+escapeHtml(p.rotina||"")+'</textarea></div>'+
    (p.id? '<div style="margin-top:10px;"><button type="button" class="linklike" id="og-del" style="color:var(--danger)">Remover do organograma</button></div>':'');
  openModal(p.id? "Editar "+escapeHtml(p.nome) : "Nova pessoa / função", body, async function(close){
    var rec = {nome:document.getElementById("og-nome").value.trim(), cargo:document.getElementById("og-cargo").value.trim(), area:document.getElementById("og-area").value.trim(),
      reporta_a:document.getElementById("og-rep").value.trim()||null, ordem:parseInt(document.getElementById("og-ordem").value)||0,
      responsabilidades:document.getElementById("og-resp").value, kpis:document.getElementById("og-kpis").value, rotina:document.getElementById("og-rotina").value.trim()};
    if(!rec.nome){ toast("Informe o nome."); return; }
    var ok = p.id? await dbUpdate("organograma", p.id, rec) : await dbInsert("organograma", rec);
    if(ok) close();
  });
  var del = document.getElementById("og-del");
  if(del) del.onclick = async function(){ if(!confirm("Remover do organograma?")) return; if(await dbDelete("organograma", p.id)) document.getElementById("modal-root").innerHTML=""; };
}

function wireEvolucao(){
  var pt = document.getElementById("painel-plano-tile"); if(pt) pt.onclick=function(){ state.tab="evolucao"; evoSection="plano"; render(); window.scrollTo(0,0); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-evo-sec-tab]"), function(el){ el.onclick=function(){ evoSection=el.getAttribute("data-evo-sec-tab"); render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-evo-mes]"), function(el){ el.onclick=function(){ evoMes=el.getAttribute("data-evo-mes"); render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-plano-status]"), function(el){ el.onclick=async function(){
    var t = (state.plano_tarefas||[]).filter(function(x){ return x.id===el.getAttribute("data-plano-status"); })[0]; if(!t) return;
    var prox = STATUS_PLANO[(STATUS_PLANO.indexOf(t.status)+1)%STATUS_PLANO.length];
    el.disabled = true;
    await dbUpdate("plano_tarefas", t.id, {status:prox, concluido_em: prox==="Feito"? new Date().toISOString() : null});
    if(prox==="Feito") toast("Feito! Mais um passo em 2027 💪");
  }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-plano-edit]"), function(el){ el.onclick=function(){ var t=(state.plano_tarefas||[]).filter(function(x){ return x.id===el.getAttribute("data-plano-edit"); })[0]; if(t) openPlanoTarefaModal(t); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-plano-nova]"), function(el){ el.onclick=function(){ openPlanoTarefaModal(null, el.getAttribute("data-plano-nova")); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-org-edit]"), function(el){ el.onclick=function(){ var p=(state.organograma||[]).filter(function(x){ return x.id===el.getAttribute("data-org-edit"); })[0]; if(p) openOrgModal(p); }; });
  var orgNovo = document.getElementById("org-novo"); if(orgNovo) orgNovo.onclick=function(){ openOrgModal(null); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-pd-del]"), function(el){ el.onclick=async function(){ if(confirm("Remover este registro?")) await dbDelete("prospeccao_diaria", el.getAttribute("data-pd-del")); }; });
  var pdSalvar = document.getElementById("pd-salvar");
  if(pdSalvar) pdSalvar.onclick = async function(){
    function n(id){ return parseInt(document.getElementById(id).value)||0; }
    var rec = {data:document.getElementById("pd-data").value, pessoa:document.getElementById("pd-pessoa").value, abordagens:n("pd-ab"), ligacoes:n("pd-lig"), ligacoes_atendidas:n("pd-lig-at"), horario_ligacoes: n("pd-lig")? document.getElementById("pd-lig-hr").value : null, conexoes:n("pd-con"), respostas:n("pd-resp"), reunioes:n("pd-reu"), propostas:n("pd-prop"), observacoes:document.getElementById("pd-obs").value.trim(), criado_por: currentUser()};
    if(!rec.data){ toast("Informe a data."); return; }
    pdSalvar.disabled = true;
    var r = await sb.from("prospeccao_diaria").upsert(rec, {onConflict:"data,pessoa"});
    if(r.error){ toast("Erro ao salvar: "+r.error.message); pdSalvar.disabled=false; return; }
    toast(rec.abordagens>=30? "Dia salvo — meta de 30 abordagens batida! 🔥" : "Dia salvo.");
    await reload("prospeccao_diaria");
  };
  var fpSalvar = document.getElementById("fp-salvar");
  if(fpSalvar) fpSalvar.onclick = function(){
    function pc(id){ return (parseFloat(document.getElementById(id).value)||0)/100; }
    saveParams({ticket_medio: parseMoneyBR(document.getElementById("fp-ticket").value), conv_abordagem_reuniao: pc("fp-ar"), conv_reuniao_proposta: pc("fp-rp"), conv_proposta_venda: pc("fp-pv"), dias_uteis_mes: parseInt(document.getElementById("fp-dias").value)||21});
  };
}

/* ================= PLAYBOOK DE PROSPECÇÃO: cliente ideal, cadência e objeções =================
   Textos guardados na tabela "playbook" (um por canal e dia). Hoje: copiar e colar.
   Depois: o mesmo texto vira envio pelo sistema (Twilio/WhatsApp), sem reescrever nada. */
var pbSection = "cadencia"; // icp | cadencia | objecoes
var pbVars = {nome:"", empresa:""};
var PB_CANAIS = ["LinkedIn","Telefone","WhatsApp","E-mail","Objeção","Perfil","Sinais","Qualificação"];
function pbPreencher(txt){
  return String(txt||"").replace(/\{nome\}/g, pbVars.nome || "{nome}").replace(/\{empresa\}/g, pbVars.empresa || "{empresa}");
}
function pbCanalPill(c){
  var cor = {LinkedIn:"pill-ok", WhatsApp:"pill-ok", Telefone:"pill-warn", "E-mail":"pill-muted"}[c] || "pill-muted";
  return '<span class="pill '+cor+'">'+escapeHtml(c||"")+'</span>';
}
function viewPlaybook(){
  var header = '<div class="topbar"><div><h1>Playbook de prospecção</h1><div class="desc">Cliente ideal, cadência de 14 dias e respostas para objeções</div></div><button class="btn btn-primary" id="pb-novo">+ Mensagem</button></div>'+
    '<div class="tabs2">'+tabbtn("pb-sec","icp","Cliente ideal",pbSection)+tabbtn("pb-sec","cadencia","Cadência de 14 dias",pbSection)+tabbtn("pb-sec","objecoes","Objeções",pbSection)+'</div>';
  if(state.playbook===null) return header + '<div class="card"><div class="card-body"><div class="empty">Falta ativar o playbook no banco de dados: rode o arquivo <b>migracao-playbook-2026-12.sql</b> no Supabase.</div></div></div>';
  var itens = (state.playbook||[]).filter(function(p){ return p.secao===pbSection; }).sort(function(a,b){ return ((a.dia||0)-(b.dia||0)) || ((a.ordem||0)-(b.ordem||0)); });
  var vars = pbSection==="icp" ? '' :
    '<div class="card"><div class="card-body"><div class="field row2"><div class="field"><label>Nome do contato</label><input id="pb-nome" placeholder="ex.: Mariana" value="'+escapeHtml(pbVars.nome)+'"></div><div class="field"><label>Empresa</label><input id="pb-empresa" placeholder="ex.: Grupo Exemplo" value="'+escapeHtml(pbVars.empresa)+'"></div></div>'+
    '<div class="muted" style="font-size:12.5px;">Preencha e as mensagens abaixo já saem personalizadas. Depois é só copiar e colar.</div></div></div>';
  var cards = itens.map(function(p){
    var cab = pbSection==="cadencia" ? '<span class="tag">Dia '+(p.dia||"—")+'</span> '+pbCanalPill(p.canal)+' ' : (pbSection==="objecoes"? '' : pbCanalPill(p.canal)+' ');
    return '<div class="card"><div class="card-head"><h2 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'+cab+escapeHtml(p.titulo)+'</h2>'+
      '<div class="rowflex" style="gap:10px;">'+(pbSection!=="icp"? '<button class="btn btn-ghost btn-sm" data-pb-copiar="'+p.id+'">Copiar</button>' : '')+'<button class="linklike" data-pb-edit="'+p.id+'">editar</button></div></div>'+
      '<div class="card-body"><div data-pb-texto="'+p.id+'" style="white-space:pre-wrap;line-height:1.55;">'+escapeHtml(pbSection==="icp"? p.texto : pbPreencher(p.texto))+'</div></div></div>';
  }).join("");
  var rodape = pbSection==="cadencia" ? '<div class="helpbox" style="margin-top:6px;">Ritmo: dia 1 convite, dia 2 mensagem, dia 4 ligação, dia 6 caso real, dia 9 WhatsApp e dia 14 encerramento. Cada contato que responder vira oportunidade no Funil Comercial. Próximo passo do sistema: enviar o WhatsApp direto daqui, por um número novo (Twilio).</div>' : '';
  return header + vars + (cards || '<div class="card"><div class="card-body"><div class="empty">Nada aqui ainda.</div></div></div>') + rodape;
}
function openPlaybookModal(p){
  p = p || {secao: pbSection, canal: pbSection==="objecoes"? "Objeção" : "LinkedIn", dia: null, ordem: 0};
  var body = '<div class="field row3"><div class="field"><label>Seção</label><select id="pbm-sec">'+[["icp","Cliente ideal"],["cadencia","Cadência"],["objecoes","Objeções"]].map(function(s){ return '<option value="'+s[0]+'"'+(s[0]===p.secao?' selected':'')+'>'+s[1]+'</option>'; }).join("")+'</select></div>'+
    '<div class="field"><label>Canal</label><select id="pbm-canal">'+PB_CANAIS.map(function(c){ return '<option'+(c===p.canal?' selected':'')+'>'+c+'</option>'; }).join("")+'</select></div>'+
    '<div class="field"><label>Dia da cadência</label><input type="number" id="pbm-dia" value="'+(p.dia==null?"":p.dia)+'"></div></div>'+
    '<div class="field"><label>Título</label><input id="pbm-titulo" value="'+escapeHtml(p.titulo||"")+'"></div>'+
    '<div class="field"><label>Texto (use {nome} e {empresa})</label><textarea id="pbm-texto" rows="10">'+escapeHtml(p.texto||"")+'</textarea></div>'+
    (p.id? '<div style="margin-top:10px;"><button type="button" class="linklike" id="pbm-del" style="color:var(--danger)">Excluir esta mensagem</button></div>' : '');
  openModal(p.id? "Editar mensagem" : "Nova mensagem", body, async function(close){
    var rec = {secao:document.getElementById("pbm-sec").value, canal:document.getElementById("pbm-canal").value,
      dia: document.getElementById("pbm-dia").value===""? null : parseInt(document.getElementById("pbm-dia").value),
      titulo:document.getElementById("pbm-titulo").value.trim(), texto:document.getElementById("pbm-texto").value};
    if(!rec.titulo || !rec.texto.trim()){ toast("Preencha título e texto."); return; }
    if(!p.id) rec.ordem = (state.playbook||[]).filter(function(x){ return x.secao===rec.secao; }).length+1;
    var ok = p.id? await dbUpdate("playbook", p.id, rec) : await dbInsert("playbook", rec);
    if(ok){ pbSection = rec.secao; close(); render(); }
  });
  var del = document.getElementById("pbm-del");
  if(del) del.onclick = async function(){ if(!confirm("Excluir esta mensagem?")) return; if(await dbDelete("playbook", p.id)) document.getElementById("modal-root").innerHTML=""; };
}
function wirePlaybook(){
  if(state.tab!=="playbook") return;
  Array.prototype.forEach.call(document.querySelectorAll("[data-pb-sec-tab]"), function(el){ el.onclick=function(){ pbSection=el.getAttribute("data-pb-sec-tab"); render(); }; });
  var novo = document.getElementById("pb-novo"); if(novo) novo.onclick = function(){ openPlaybookModal(null); };
  function item(id){ return (state.playbook||[]).filter(function(x){ return x.id===id; })[0]; }
  function atualizarTextos(){
    Array.prototype.forEach.call(document.querySelectorAll("[data-pb-texto]"), function(el){ var p=item(el.getAttribute("data-pb-texto")); if(p) el.textContent = pbPreencher(p.texto); });
  }
  ["nome","empresa"].forEach(function(k){ var el=document.getElementById("pb-"+k); if(el) el.oninput=function(){ pbVars[k]=el.value.trim(); atualizarTextos(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pb-copiar]"), function(b){ b.onclick=function(){
    var p=item(b.getAttribute("data-pb-copiar")); if(!p) return;
    var t = pbPreencher(p.texto);
    if(/\{nome\}|\{empresa\}/.test(t)) toast("Dica: preencha nome e empresa lá em cima antes de copiar.");
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function(){ toast("Mensagem copiada — é só colar."); }, function(){ window.prompt("Copie o texto:", t); });
    else window.prompt("Copie o texto:", t);
  }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-pb-edit]"), function(b){ b.onclick=function(){ var p=item(b.getAttribute("data-pb-edit")); if(p) openPlaybookModal(p); }; });
}

/* ================= CLIENTES: Excel (importar / exportar) ================= */
var CLIENTE_XLS_COLS = [
  {key:"titular_nome", header:"Nome do titular"},
  {key:"razao_social", header:"Razão social (PJ)"},
  {key:"cnpj_cpf", header:"CNPJ"},
  {key:"cpf", header:"CPF"},
  {key:"data_nascimento", header:"Data de nascimento (AAAA-MM-DD)"},
  {key:"email", header:"E-mail"},
  {key:"telefone", header:"Telefone"},
  {key:"numero_carteirinha", header:"Nº carteirinha"},
  {key:"produto", header:"Produto (Saúde/Vida/Consórcio)"},
  {key:"plano_nome", header:"Nome do plano"},
  {key:"vendedor", header:"Vendedor(a)"},
  {key:"data_inclusao", header:"Data de inclusão (AAAA-MM-DD)"},
  {key:"vigencia_inicio", header:"Vigência início (AAAA-MM-DD)"},
  {key:"duracao_contrato_meses", header:"Duração do contrato (12 ou 24)"},
  {key:"valor_por_beneficiario", header:"Valor por beneficiário"},
  {key:"valor_contrato_total", header:"Valor do contrato total"},
  {key:"status", header:"Status (Ativo/Cancelado)"},
  {key:"cep", header:"CEP"},
  {key:"endereco_numero", header:"Número"},
  {key:"endereco_complemento", header:"Complemento"},
  {key:"observacoes", header:"Observações"}
];
function baixarModeloClientes(){
  var headerRow = CLIENTE_XLS_COLS.map(function(c){return c.header;});
  var exampleRow = ["João da Silva","","000.000.000-00","000.000.000-00","1985-04-12","joao@email.com","(11) 90000-0000","1234567","Saúde","Amil Black","Henrique","2026-01-10","2026-01-10","12","350.00","350.00","Ativo","01310-100","1000","apto 12","Cliente exemplo — apague esta linha"];
  var ws = XLSX.utils.aoa_to_sheet([headerRow, exampleRow]);
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Clientes");
  XLSX.writeFile(wb, "modelo-clientes-oneplus.xlsx");
}
function exportarClientesExcel(list){
  var rows = list.map(function(c){
    var row = {};
    CLIENTE_XLS_COLS.forEach(function(col){ row[col.header] = c[col.key]==null? "" : c[col.key]; });
    return row;
  });
  var ws = XLSX.utils.json_to_sheet(rows, {header: CLIENTE_XLS_COLS.map(function(c){return c.header;})});
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Clientes");
  XLSX.writeFile(wb, "relatorio-clientes-oneplus-"+todayISO()+".xlsx");
}
function norm(s){ return String(s==null?"":s).trim().toLowerCase(); }
async function importarClientesExcel(file){
  var headerByNorm = {};
  CLIENTE_XLS_COLS.forEach(function(c){ headerByNorm[norm(c.header)] = c.key; });
  var data = await file.arrayBuffer();
  var wb = XLSX.read(data, {type:"array"});
  var sheet = wb.Sheets[wb.SheetNames[0]];
  var rows = XLSX.utils.sheet_to_json(sheet, {defval:""});
  if(!rows.length){ toast("A planilha está vazia."); return; }
  var registros = [];
  rows.forEach(function(r){
    var rec = {};
    Object.keys(r).forEach(function(h){
      var key = headerByNorm[norm(h)];
      if(key) rec[key] = r[h];
    });
    if(!rec.titular_nome && !rec.razao_social) return;
    rec.duracao_contrato_meses = parseInt(rec.duracao_contrato_meses,10) || 12;
    rec.valor_por_beneficiario = parseFloat(rec.valor_por_beneficiario)||0;
    rec.valor_contrato_total = parseFloat(rec.valor_contrato_total)||0;
    rec.status = rec.status === "Cancelado" ? "Cancelado" : "Ativo";
    ["titular_nome","razao_social","cnpj_cpf","cpf","email","telefone","numero_carteirinha","produto","plano_nome","vendedor","cep","endereco_numero","endereco_complemento","observacoes"].forEach(function(k){
      if(rec[k]!=null) rec[k] = String(rec[k]).trim();
    });
    ["data_nascimento","data_inclusao","vigencia_inicio"].forEach(function(k){
      if(rec[k]) rec[k] = String(rec[k]).slice(0,10); else rec[k]=null;
    });
    if(rec.vigencia_inicio) rec.vigencia_fim = addMonthsISO(rec.vigencia_inicio, rec.duracao_contrato_meses);
    rec.criado_por = currentUser();
    registros.push(rec);
  });
  if(!registros.length){ toast("Nenhuma linha válida encontrada (preencha ao menos o nome do titular)."); return; }
  var r = await sb.from("clientes").insert(registros);
  if(r.error){ console.error(r.error); toast("Erro ao importar: "+r.error.message); return; }
  toast(registros.length+" cliente(s) importado(s) com sucesso.");
  await reload("clientes");
}

/* ================= CLIENTES: tabela de preços & histórico de reajustes ================= */
  /* Cada cliente/empresa tem sua própria tabela negociada (categoria x faixa
     etária ANS), por ano de vigência — clientes diferentes podem ter
        categorias diferentes mesmo na mesma operadora/plano. O reajuste anual
           aplica um índice percentual sobre os valores vigentes e gera uma nova
              tabela (ano seguinte) + um registro no histórico, preservando as tabelas
                 anteriores intactas. A faixa etária de cada beneficiário nunca é
                    guardada separadamente — é sempre calculada a partir da data de
                       nascimento, o que permite reconstruir todo o histórico (reajustes +
                          mudanças de faixa) a qualquer momento. */
  
  function tabelasDoCliente(clienteId){
      var cli = state.clientes.filter(function(c){ return c.id===clienteId; })[0];
      var leadId = cli && cli.lead_id;
      return state.tabelas_precos_cliente.filter(function(t){ return t.cliente_id===clienteId || (leadId && !t.cliente_id && t.lead_id===leadId); })
        .sort(function(a,b){ return b.ano_vigencia-a.ano_vigencia; });
  }
  function tabelaAtualDoCliente(clienteId){
      var ts = tabelasDoCliente(clienteId);
      return ts.length ? ts[0] : null;
  }
  function reajustesDoCliente(clienteId){
      return state.historico_reajustes.filter(function(r){ return r.cliente_id===clienteId; })
        .sort(function(a,b){ return (b.data_reajuste||"")<(a.data_reajuste||"")?-1:1; });
  }
  function categoriasDaTabela(tabela){
      return tabela && tabela.tabela ? Object.keys(tabela.tabela) : [];
  }
  function valorNaTabela(tabela, categoria, faixaLabel){
      if(!tabela || !tabela.tabela || !categoria || !tabela.tabela[categoria]) return null;
      var v = tabela.tabela[categoria][faixaLabel];
      return (v===undefined||v===null||v==="") ? null : parseFloat(v);
  }
  /* Titular + dependentes de um cliente, no formato usado pela grade de preços. */
  function beneficiariosDoCliente(cliente){
      var list = [{ nome: clienteLabel(cliente), data_nascimento: cliente.data_nascimento, categoria_contratada: cliente.categoria_contratada, tipo:"Titular" }];
      depsOf(cliente.id).forEach(function(d){
            list.push({ nome:d.nome, data_nascimento:d.data_nascimento, categoria_contratada:d.categoria_contratada, tipo:d.tipo||"Dependente", dep:d });
      });
      return list;
  }
  function categoriaOptionsHtml(selId, categorias, selected){
      return '<select id="'+selId+'"><option value="">—</option>'+categorias.map(function(cat){
            return '<option value="'+escapeHtml(cat)+'"'+(selected===cat?' selected':'')+'>'+escapeHtml(cat)+'</option>';
      }).join("")+'</select>';
  }
  /* Grade (tabela) de uma tabelas_precos_cliente: categorias nas colunas, faixas ANS nas linhas. */
  function tabelaGridHtml(tabela){
      var categorias = categoriasDaTabela(tabela);
      if(!categorias.length) return '<div class="empty">Nenhuma categoria cadastrada nesta tabela ainda.</div>';
      return '<div class="tablewrap"><table class="grid"><thead><tr><th>Faixa etária</th>'+
            categorias.map(function(c){ return '<th class="num">'+escapeHtml(c)+'</th>'; }).join("")+
            '</tr></thead><tbody>'+
            ANS_BANDS.map(function(b){
                    return '<tr><td>'+b.label+'</td>'+categorias.map(function(c){
                              var v = valorNaTabela(tabela, c, b.label);
                              return '<td class="num">'+(v==null?'—':fmtMoney(v))+'</td>';
                    }).join("")+'</tr>';
            }).join("")+
            '</tbody></table></div>';
  }
  /* Formulário para adicionar uma nova categoria (coluna) à tabela de um ano
     — ou criar a tabela do ano, se ainda não existir. */
  function novaCategoriaFormHtml(tabelaAtual){
      var ano = tabelaAtual ? tabelaAtual.ano_vigencia : new Date().getFullYear();
      return '<fieldset><legend>Adicionar uma categoria manualmente</legend>'+
            '<div class="field row3">'+
              '<div class="field"><label>Ano de vigência</label><input type="number" id="ntc-ano" value="'+ano+'"></div>'+
              '<div class="field"><label>Operadora</label><select id="ntc-operadora">'+OPERADORAS.map(function(o){return '<option'+(tabelaAtual&&tabelaAtual.operadora===o?' selected':'')+'>'+o+'</option>';}).join("")+'</select></div>'+
              '<div class="field"><label>Nome da categoria</label><input id="ntc-categoria" placeholder="ex: Enfermaria, Quarto, Apartamento…"></div>'+
            '</div>'+
            '<div class="field">'+
              '<label>Valores por faixa etária (R$)</label>'+
              '<div class="tablewrap"><table class="grid"><thead><tr>'+ANS_BANDS.map(function(b){return '<th>'+b.label+'</th>';}).join("")+'</tr></thead><tbody><tr>'+
                ANS_BANDS.map(function(b){ return '<td><input type="number" step="0.01" min="0" class="ntc-faixa" data-faixa="'+escapeHtml(b.label)+'" style="width:90px;"></td>'; }).join("")+
              '</tr></tbody></table></div>'+
            '</div>'+
            '<div class="rowflex"><button type="button" class="btn btn-primary" id="btn-salvar-categoria">Salvar categoria</button></div>'+
          '</fieldset>';
  }
  /* Formulário de registro de reajuste anual — só o índice percentual, que o
     sistema aplica sobre a tabela vigente, gerando a tabela do ano seguinte. */
  function reajusteFormHtml(tabelaAtual){
      var proximoAno = tabelaAtual ? tabelaAtual.ano_vigencia+1 : new Date().getFullYear();
      return '<fieldset><legend>Registrar reajuste anual</legend>'+
            (tabelaAtual ? '' : '<div class="empty">Cadastre ao menos uma categoria antes de registrar um reajuste.</div>')+
            '<div class="field row3">'+
              '<div class="field"><label>Índice de reajuste (%)</label><input type="number" step="0.01" id="rj-indice" placeholder="ex: 12,5"'+(tabelaAtual?'':' disabled')+'></div>'+
              '<div class="field"><label>Data do reajuste</label><input type="date" id="rj-data" value="'+todayISO()+'"'+(tabelaAtual?'':' disabled')+'></div>'+
              '<div class="field"><label>Nova tabela terá vigência</label><input value="'+proximoAno+'" disabled></div>'+
            '</div>'+
            '<div class="field"><label>Observações (opcional)</label><input id="rj-obs" placeholder="ex: reajuste anual conforme cláusula contratual"'+(tabelaAtual?'':' disabled')+'></div>'+
            '<div class="rowflex"><button type="button" class="btn btn-primary" id="btn-aplicar-reajuste-cliente"'+(tabelaAtual?'':' disabled')+'>Aplicar reajuste e gerar tabela '+proximoAno+'</button></div>'+
          '</fieldset>';
  }

  /* ===== Colar a tabela inteira da cotação (todas as categorias de uma vez) ===== */
  var FAIXA_RE = /\b(0|19|24|29|34|39|44|49|54)\s*(?:a|à|-|–|até)\s*(18|23|28|33|38|43|48|53|58)\b(?:\s*anos)?|\b59\s*(?:anos)?\s*(?:ou\s*\+|\+|ou\s*mais|em\s*diante)/gi;
  function faixaLabelPorIdadeInicial(n){
      for(var i=0;i<ANS_BANDS.length;i++){ if(n<=ANS_BANDS[i].max) return ANS_BANDS[i].label; }
      return ANS_BANDS[ANS_BANDS.length-1].label;
  }
  function numeroBR(tok){
      tok = String(tok).replace(/R\$|\s/g,"");
      if(!/\d/.test(tok)) return null;
      if(/,\d{1,2}$/.test(tok)) tok = tok.replace(/\./g,"").replace(",",".");
      else if(/^\d{1,3}(\.\d{3})+$/.test(tok)) tok = tok.replace(/\./g,"");
      var v = parseFloat(tok);
      return isNaN(v) ? null : v;
  }
  function lerTabelaColada(texto){
      texto = String(texto||"").replace(/ /g," ");
      var marcas = [], m;
      FAIXA_RE.lastIndex = 0;
      while((m = FAIXA_RE.exec(texto))){ marcas.push({ini:m.index, fim:m.index+m[0].length, idade: m[1]!==undefined ? parseInt(m[1],10) : 59}); }
      if(!marcas.length) return {erro:"Não encontrei as faixas etárias (0 a 18, 19 a 23… 59 ou +). Copie a tabela inteira, incluindo a coluna das idades."};
      var linhas = {};
      marcas.forEach(function(mk, i){
          var trecho = texto.slice(mk.fim, i+1<marcas.length ? marcas[i+1].ini : texto.length);
          var nums = (trecho.match(/R?\$?\s*\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?/g) || []).map(numeroBR).filter(function(v){ return v!==null; });
          linhas[faixaLabelPorIdadeInicial(mk.idade)] = nums;
      });
      var tamanhos = {}; Object.keys(linhas).forEach(function(k){ var n=linhas[k].length; tamanhos[n]=(tamanhos[n]||0)+1; });
      var n = parseInt(Object.keys(tamanhos).sort(function(a,b){ return tamanhos[b]-tamanhos[a]; })[0],10);
      if(!n) return {erro:"Encontrei as faixas, mas nenhum valor em reais ao lado delas."};
      /* nomes das colunas: tenta ler o cabeçalho (antes da 1ª faixa) */
      var cab = texto.slice(0, marcas[0].ini);
      var linhasCab = cab.split(/\r?\n/).map(function(x){ return x.trim(); }).filter(Boolean);
      var nomes = null;
      var comTab = linhasCab.map(function(l){ return l.split(/\t+/).map(function(x){return x.trim();}).filter(Boolean); }).map(function(a){ return a.length===n+1 ? a.slice(1) : a; }).filter(function(a){ return a.length===n; });
      if(comTab.length){ nomes = comTab[0].map(function(_,i){ return comTab.map(function(r){ return r[i]; }).join(" "); }); }
      else if(linhasCab.length>=n){
          var ult = linhasCab.slice(-n);
          var ult2 = linhasCab.slice(-2*n);
          var acomod = /^(enf|enfermaria|quarto|apto|apartamento)$/i;
          if(linhasCab.length>=2*n && ult2.filter(function(x,i){ return i%2===1 && acomod.test(x); }).length===n){
              nomes = []; for(var i=0;i<2*n;i+=2) nomes.push(ult2[i]+" "+ult2[i+1]);
          } else nomes = ult;
      }
      if(!nomes){ nomes = []; for(var j=0;j<n;j++) nomes.push("Categoria "+(j+1)); }
      var titulo = linhasCab.length && !comTab.length && linhasCab.length<n ? linhasCab.join(" · ") : (linhasCab.length>n*2 ? linhasCab.slice(0, linhasCab.length-(nomes.length*(linhasCab.length>=2*n?2:1))).join(" · ") : "");
      return {colunas:n, nomes:nomes, linhas:linhas, titulo:titulo};
  }
  function colarTabelaFormHtml(tabelaAtual){
      var ano = tabelaAtual ? tabelaAtual.ano_vigencia : new Date().getFullYear();
      return '<fieldset class="op-colar-tabela"><legend>Cadastrar a tabela comercializada (colar)</legend>'+
            '<div class="muted" style="font-size:13px;margin-bottom:10px;">Copie a tabela inteira da cotação (todas as categorias e faixas, como foi vendida) e cole abaixo. O sistema separa as categorias sozinho — você confere os nomes antes de salvar.</div>'+
            '<div class="field row3">'+
              '<div class="field"><label>Ano de vigência</label><input type="number" id="ct-ano" value="'+ano+'"></div>'+
              '<div class="field"><label>Operadora</label><select id="ct-operadora">'+OPERADORAS.map(function(o){return '<option'+(tabelaAtual&&tabelaAtual.operadora===o?' selected':'')+'>'+o+'</option>';}).join("")+'</select></div>'+
              '<div class="field"><label>Descrição da tabela</label><input id="ct-desc" value="'+escapeHtml(tabelaAtual&&tabelaAtual.observacoes||"")+'" placeholder="ex: Linha Amil · 2 a 2 vidas · Coparticipação parcial · MEI"></div>'+
            '</div>'+
            '<div class="field"><label>Cole a tabela aqui</label><textarea id="ct-texto" style="min-height:140px;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;" placeholder="0 a 18   177,10   214,37   237,95 …&#10;19 a 23   240,50   291,11 …&#10;…&#10;59 ou +   1.060,31 …"></textarea></div>'+
            '<div class="rowflex"><button type="button" class="btn" id="btn-ler-tabela">Ler tabela</button></div>'+
            '<div id="ct-preview"></div>'+
          '</fieldset>';
  }
  function previewTabelaColadaHtml(lida){
      if(lida.erro) return '<div class="helpbox" style="margin-top:12px;">'+escapeHtml(lida.erro)+'</div>';
      var faltam = ANS_BANDS.filter(function(b){ return !lida.linhas[b.label]; }).map(function(b){ return b.label; });
      return '<div style="margin-top:14px;">'+
        '<div class="muted" style="font-size:12.5px;margin-bottom:8px;">'+lida.colunas+' categoria(s) encontradas'+(faltam.length? ' · faltando: '+faltam.join(", ") : ' · 10 faixas completas')+'. Ajuste os nomes das categorias se precisar (ex.: “Bronze SP Enf”).</div>'+
        '<div class="tablewrap"><table class="grid"><thead><tr><th>Faixa etária</th>'+
          lida.nomes.map(function(nm,i){ return '<th><input class="ct-nome" data-col="'+i+'" value="'+escapeHtml(nm)+'" style="min-width:120px;height:32px;font-size:12.5px;"></th>'; }).join("")+
        '</tr></thead><tbody>'+
          ANS_BANDS.map(function(b){
            var row = lida.linhas[b.label]||[];
            return '<tr><td>'+b.label+'</td>'+lida.nomes.map(function(_,i){ return '<td class="num">'+(row[i]==null?'—':fmtMoney(row[i]))+'</td>'; }).join("")+'</tr>';
          }).join("")+
        '</tbody></table></div>'+
        '<div class="rowflex" style="margin-top:10px;"><button type="button" class="btn btn-primary btn-seta" id="btn-salvar-tabela-colada">Salvar '+lida.colunas+' categorias na tabela do cliente</button></div>'+
      '</div>';
  }

  /* ===== Simulador de upgrade: quanto ficaria em cada categoria da tabela do contrato ===== */
  function simulacaoUpgrade(cliente, tabela){
      var benefs = beneficiariosDoCliente(cliente).map(function(b){ var f = computeFaixa(b.data_nascimento); return {nome:b.nome, tipo:b.tipo, faixa: f? f.label : null, categoria: b.categoria_contratada}; });
      var comFaixa = benefs.filter(function(b){ return b.faixa; });
      var atual = 0, atualOk = comFaixa.length>0;
      comFaixa.forEach(function(b){ var v = b.categoria? valorNaTabela(tabela, b.categoria, b.faixa) : null; if(v==null) atualOk=false; else atual+=v; });
      var cats = categoriasDaTabela(tabela).map(function(cat){
          var total=0, ok=true;
          comFaixa.forEach(function(b){ var v = valorNaTabela(tabela, cat, b.faixa); if(v==null) ok=false; else total+=v; });
          return {categoria:cat, total:total, completo:ok};
      }).sort(function(a,b){ return a.total-b.total; });
      return {benefs:benefs, semFaixa: benefs.length-comFaixa.length, atual: atualOk? atual : null, categorias:cats, catTitular: cliente.categoria_contratada||null};
  }
  function upgradeHtml(cliente, tabela){
      if(!tabela || !categoriasDaTabela(tabela).length) return '';
      var sim = simulacaoUpgrade(cliente, tabela);
      if(sim.benefs.length===sim.semFaixa) return '<fieldset><legend>Simular upgrade</legend><div class="empty">Cadastre a data de nascimento do titular e dos dependentes para simular os valores em outras categorias.</div></fieldset>';
      return '<fieldset class="op-upgrade"><legend>Simular upgrade — tabela do contrato '+tabela.ano_vigencia+'</legend>'+
        '<div class="muted" style="font-size:13px;margin-bottom:10px;">Valores pela tabela que foi comercializada para este cliente (já com os reajustes registrados), somando titular e dependentes pelas faixas etárias de hoje'+(sim.semFaixa? ' · '+sim.semFaixa+' beneficiário(s) sem data de nascimento ficaram de fora' : '')+'.</div>'+
        '<div class="tablewrap"><table class="grid"><thead><tr><th>Categoria</th><th class="num">Mensalidade total</th><th class="num">Diferença por mês</th><th class="num">Diferença</th></tr></thead><tbody>'+
          sim.categorias.map(function(c){
            var ehAtual = sim.catTitular===c.categoria;
            var dif = (sim.atual!=null) ? c.total - sim.atual : null;
            var pct = (sim.atual) ? (dif/sim.atual*100) : null;
            return '<tr'+(ehAtual?' class="op-linha-atual"':'')+'><td>'+escapeHtml(c.categoria)+(ehAtual?' <span class="pill pill-vital">Atual</span>':'')+(c.completo?'':' <span class="muted" style="font-size:12px;">(faixa sem valor)</span>')+'</td>'+
              '<td class="num"><b>'+fmtMoney(c.total)+'</b></td>'+
              '<td class="num">'+(dif==null||ehAtual? '—' : (dif>0?'+ ':dif<0?'− ':'')+fmtMoney(Math.abs(dif)))+'</td>'+
              '<td class="num">'+(pct==null||ehAtual? '—' : (pct>0?'+':'')+pct.toFixed(1).replace(".",",")+'%')+'</td></tr>';
          }).join("")+
        '</tbody></table></div>'+
        '<div class="rowflex" style="margin-top:10px;"><button type="button" class="btn btn-concierge" id="btn-copiar-upgrade">Copiar simulação para o WhatsApp</button></div>'+
      '</fieldset>';
  }
  function textoUpgrade(cliente, tabela){
      var sim = simulacaoUpgrade(cliente, tabela);
      var nome = (clienteLabel(cliente)||"").split(" ")[0];
      var linhas = ["Olá, "+nome+"! Fiz a simulação de upgrade do seu plano pela tabela do seu contrato ("+(tabela.operadora||"")+" · vigência "+tabela.ano_vigencia+"), já somando todas as vidas:",""];
      if(sim.atual!=null && sim.catTitular) linhas.push("• Hoje — "+sim.catTitular+": "+fmtMoney(sim.atual)+"/mês");
      sim.categorias.forEach(function(c){
        if(c.categoria===sim.catTitular) return;
        if(sim.atual!=null && c.total<=sim.atual) return;
        var dif = sim.atual!=null ? " (+"+fmtMoney(c.total-sim.atual)+")" : "";
        linhas.push("• "+c.categoria+": "+fmtMoney(c.total)+"/mês"+dif);
      });
      linhas.push("","Quer que eu te explique as diferenças de rede e cobertura de cada opção? — One Plus");
      return linhas.join("\n");
  }

  function historicoModalBodyHtml(cliente){
      var tabelas = tabelasDoCliente(cliente.id);
      var atual = tabelas[0] || null;
      var benefs = beneficiariosDoCliente(cliente);
      var categorias = categoriasDaTabela(atual);
      return '<div id="histmodal-wrap">'+
            '<fieldset><legend>Beneficiários — categoria contratada</legend>'+
            '<div class="tablewrap"><table class="grid"><thead><tr><th>Beneficiário</th><th>Faixa etária atual</th><th>Categoria contratada</th><th class="num">Valor atual</th></tr></thead><tbody>'+
            benefs.map(function(b,i){
                    var faixa = computeFaixa(b.data_nascimento);
                    var v = (atual && b.categoria_contratada && faixa) ? valorNaTabela(atual, b.categoria_contratada, faixa.label) : null;
                    return '<tr>'+
                              '<td>'+escapeHtml(b.nome)+' <span class="muted">('+escapeHtml(b.tipo)+')</span></td>'+
                              '<td>'+(faixa? faixa.label : '—')+'</td>'+
                              '<td>'+categoriaOptionsHtml('hb-cat-'+i, categorias, b.categoria_contratada)+'</td>'+
                              '<td class="num">'+(v==null?'—':fmtMoney(v))+'</td>'+
                            '</tr>';
            }).join("")+
            '</tbody></table></div>'+
            '<div class="rowflex" style="margin-top:8px;"><button type="button" class="btn btn-ghost" id="btn-salvar-categorias-benef">Salvar categorias dos beneficiários</button></div>'+
            '</fieldset>'+
            upgradeHtml(cliente, atual)+
            '<fieldset><legend>Tabela comercializada'+(atual? ' — vigência '+atual.ano_vigencia+(atual.operadora?' · '+escapeHtml(atual.operadora):'') : '')+'</legend>'+
            (atual && atual.observacoes? '<div class="muted" style="font-size:13px;margin-bottom:8px;">'+escapeHtml(atual.observacoes)+'</div>' : '')+
            tabelaGridHtml(atual)+
            '</fieldset>'+
            colarTabelaFormHtml(atual)+
            novaCategoriaFormHtml(atual)+
            reajusteFormHtml(atual)+
            '<fieldset><legend>Histórico</legend>'+
            (function(){
                    var reaj = reajustesDoCliente(cliente.id);
                    if(!reaj.length && tabelas.length<=1) return '<div class="empty">Ainda sem histórico de reajustes.</div>';
                    var rows = "";
                    tabelas.slice().reverse().forEach(function(t){
                              rows += '<tr><td>'+t.ano_vigencia+'</td><td>Tabela cadastrada'+(t.operadora?' — '+escapeHtml(t.operadora):'')+'</td><td>'+escapeHtml(t.observacoes||"—")+'</td></tr>';
                    });
                    reaj.slice().reverse().forEach(function(r){
                              rows += '<tr><td>'+fmtDateISO(r.data_reajuste)+'</td><td>Reajuste de '+r.indice_percentual+'%'+((r.valor_total_antes&&r.valor_total_depois)? ' ('+fmtMoney(r.valor_total_antes)+' → '+fmtMoney(r.valor_total_depois)+')':'')+'</td><td>'+escapeHtml(r.observacoes||"—")+'</td></tr>';
                    });
                    return '<div class="tablewrap"><table class="grid"><thead><tr><th>Quando</th><th>Evento</th><th>Observações</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
            })()+
            '</fieldset>'+
          '</div>';
  }
  function openCarenciasModal(cliente){
      var rows = calcularCarencias(cliente.vigencia_inicio, cliente.carencia_modelo_id, cliente.carencia_categoria);
      var modelo = state.carencia_modelos.filter(function(m){ return m.id===cliente.carencia_modelo_id; })[0];
      var info = modelo ?
        ('<div class="muted" style="font-size:12px;margin-bottom:8px;">Modelo: <b>'+escapeHtml(modelo.nome)+'</b> · Faixa: <b>'+escapeHtml(cliente.carencia_categoria||"—")+'</b> · Vigência início: '+fmtDateISO(cliente.vigencia_inicio)+'</div>')
        : '<div class="empty">Este cliente ainda não tem modelo de carência configurado — edite o cadastro para escolher um modelo e uma faixa.</div>';
      openModal("Carências — "+clienteLabel(cliente), info + carenciasTableHtml(rows), function(closeFn){ closeFn(); }, "Fechar");
  }
  function openHistoricoModal(cliente){
      var close = openModal("Tabela do contrato & upgrade — "+clienteLabel(cliente), historicoModalBodyHtml(cliente), function(closeFn){ closeFn(); }, "Fechar");
      var mEl = document.querySelector(".modal"); if(mEl) mEl.style.maxWidth = "min(1180px, 96vw)";
      wireHistoricoModal(cliente, close);
  }
  function refreshHistoricoModalBody(cliente, closeFn){
      var body = document.getElementById("modal-body");
      if(!body) return;
      body.innerHTML = historicoModalBodyHtml(cliente);
      wireMoneyInputs(body);
      wireHistoricoModal(cliente, closeFn);
  }
  function wireHistoricoModal(cliente, closeFn){
      var lida = null;
      var btnLer = document.getElementById("btn-ler-tabela");
      if(btnLer){
            btnLer.onclick = function(){
                    lida = lerTabelaColada(document.getElementById("ct-texto").value);
                    var prev = document.getElementById("ct-preview");
                    prev.innerHTML = previewTabelaColadaHtml(lida);
                    if(lida.titulo && !document.getElementById("ct-desc").value) document.getElementById("ct-desc").value = lida.titulo;
                    var txtLow = document.getElementById("ct-texto").value.toLowerCase();
                    var opSel = document.getElementById("ct-operadora");
                    var achou = OPERADORAS.filter(function(o){ return o!=="Outros" && txtLow.indexOf(o.toLowerCase())>=0; })[0];
                    if(achou && opSel) opSel.value = achou;
                    var bt = document.getElementById("btn-salvar-tabela-colada");
                    if(bt) bt.onclick = async function(){
                              var ano = parseInt(document.getElementById("ct-ano").value,10) || new Date().getFullYear();
                              var operadora = document.getElementById("ct-operadora").value;
                              var desc = document.getElementById("ct-desc").value.trim();
                              var nomes = Array.prototype.map.call(document.querySelectorAll(".ct-nome"), function(i){ return i.value.trim(); });
                              if(nomes.some(function(n){ return !n; })){ toast("Dê um nome para cada categoria."); return; }
                              if(new Set(nomes).size!==nomes.length){ toast("Há categorias com o mesmo nome — ajuste para ficarem diferentes."); return; }
                              var novas = {};
                              nomes.forEach(function(nm, i){
                                    novas[nm] = {};
                                    ANS_BANDS.forEach(function(b){ var row = lida.linhas[b.label]; if(row && row[i]!=null) novas[nm][b.label] = row[i]; });
                              });
                              var existente = tabelasDoCliente(cliente.id).filter(function(t){ return t.ano_vigencia===ano; })[0];
                              var r;
                              if(existente){
                                    var merged = {}; Object.keys(existente.tabela||{}).forEach(function(k){ merged[k]=existente.tabela[k]; });
                                    Object.keys(novas).forEach(function(k){ merged[k]=novas[k]; });
                                    r = await sb.from("tabelas_precos_cliente").update({tabela:merged, operadora:operadora, observacoes: desc||existente.observacoes||null, cliente_id: cliente.id}).eq("id", existente.id);
                              } else {
                                    r = await sb.from("tabelas_precos_cliente").insert({cliente_id:cliente.id, ano_vigencia:ano, operadora:operadora, tabela:novas, observacoes: desc||null, criado_por:currentUser()});
                              }
                              if(r.error){ console.error(r.error); toast("Erro ao salvar a tabela: "+r.error.message); return; }
                              toast("Tabela "+ano+" salva com "+nomes.length+" categorias.");
                              await reload("tabelas_precos_cliente");
                              var fresh = state.clientes.filter(function(c){return c.id===cliente.id;})[0] || cliente;
                              refreshHistoricoModalBody(fresh, closeFn);
                    };
            };
      }
      var btnCopiar = document.getElementById("btn-copiar-upgrade");
      if(btnCopiar){
            btnCopiar.onclick = function(){
                    var t = textoUpgrade(cliente, tabelaAtualDoCliente(cliente.id));
                    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ toast("Simulação copiada — é só colar no WhatsApp."); }, function(){ window.prompt("Copie o texto:", t); });
            };
      }
      var btnSalvarCat = document.getElementById("btn-salvar-categoria");
      if(btnSalvarCat){
            btnSalvarCat.onclick = async function(){
                    var ano = parseInt(document.getElementById("ntc-ano").value,10) || new Date().getFullYear();
                    var operadora = document.getElementById("ntc-operadora").value;
                    var categoria = document.getElementById("ntc-categoria").value.trim();
                    if(!categoria){ toast("Informe o nome da categoria."); return; }
                    var faixaInputs = document.querySelectorAll(".ntc-faixa");
                    var valores = {};
                    var algumPreenchido = false;
                    Array.prototype.forEach.call(faixaInputs, function(inp){
                              var v = parseFloat(inp.value);
                              if(!isNaN(v)){ valores[inp.getAttribute("data-faixa")] = v; algumPreenchido = true; }
                    });
                    if(!algumPreenchido){ toast("Informe ao menos um valor de faixa etária."); return; }
                    var existente = tabelasDoCliente(cliente.id).filter(function(t){ return t.ano_vigencia===ano; })[0];
                    var r;
                    if(existente){
                              var novaTabela = {};
                              Object.keys(existente.tabela||{}).forEach(function(k){ novaTabela[k] = existente.tabela[k]; });
                              novaTabela[categoria] = valores;
                              r = await sb.from("tabelas_precos_cliente").update({tabela:novaTabela, operadora:operadora}).eq("id", existente.id);
                    } else {
                              var obj = {}; obj[categoria] = valores;
                              r = await sb.from("tabelas_precos_cliente").insert({cliente_id:cliente.id, ano_vigencia:ano, operadora:operadora, tabela:obj, criado_por:currentUser()});
                    }
                    if(r.error){ console.error(r.error); toast("Erro ao salvar categoria: "+r.error.message); return; }
                    toast("Categoria \"" + categoria + "\" salva na tabela "+ano+".");
                    await reload("tabelas_precos_cliente");
                    var freshCliente = state.clientes.filter(function(c){return c.id===cliente.id;})[0] || cliente;
                    refreshHistoricoModalBody(freshCliente, closeFn);
            };
      }
      var btnSalvarBenef = document.getElementById("btn-salvar-categorias-benef");
      if(btnSalvarBenef){
            btnSalvarBenef.onclick = async function(){
                    var benefs = beneficiariosDoCliente(cliente);
                    var changedCliente = false;
                    for(var i=0;i<benefs.length;i++){
                              var sel = document.getElementById("hb-cat-"+i);
                              if(!sel) continue;
                              var val = sel.value || null;
                              if(benefs[i].tipo==="Titular"){
                                          if(val !== (cliente.categoria_contratada||null)){ await sb.from("clientes").update({categoria_contratada:val}).eq("id",cliente.id); changedCliente=true; }
                              } else if(benefs[i].dep){
                                          if(val !== (benefs[i].dep.categoria_contratada||null)){ await sb.from("dependentes").update({categoria_contratada:val}).eq("id",benefs[i].dep.id); }
                              }
                    }
                    toast("Categorias dos beneficiários atualizadas.");
                    await reload("dependentes");
                    if(changedCliente) await reload("clientes");
                    var freshCliente = state.clientes.filter(function(c){return c.id===cliente.id;})[0] || cliente;
                    refreshHistoricoModalBody(freshCliente, closeFn);
            };
      }
      var btnReajuste = document.getElementById("btn-aplicar-reajuste-cliente");
      if(btnReajuste){
            btnReajuste.onclick = async function(){
                    var atual = tabelaAtualDoCliente(cliente.id);
                    if(!atual){ toast("Cadastre uma categoria antes de aplicar o reajuste."); return; }
                    var pct = parseFloat(document.getElementById("rj-indice").value);
                    if(!pct){ toast("Informe o índice percentual do reajuste."); return; }
                    var data = document.getElementById("rj-data").value || todayISO();
                    var obs = document.getElementById("rj-obs").value.trim();
                    var novoAno = atual.ano_vigencia+1;
                    var jaExiste = tabelasDoCliente(cliente.id).filter(function(t){ return t.ano_vigencia===novoAno; })[0];
                    if(jaExiste){ toast("Já existe uma tabela cadastrada para "+novoAno+"."); return; }
                    var novaTabela = {};
                    Object.keys(atual.tabela||{}).forEach(function(cat){
                              novaTabela[cat] = {};
                              Object.keys(atual.tabela[cat]).forEach(function(faixa){
                                          var v = parseFloat(atual.tabela[cat][faixa]) || 0;
                                          novaTabela[cat][faixa] = Math.round(v*(1+pct/100)*100)/100;
                              });
                    });
                    var totalAntes = null, totalDepois = null, faixaTitular = computeFaixa(cliente.data_nascimento);
                    if(cliente.categoria_contratada && faixaTitular && atual.tabela[cliente.categoria_contratada]){
                              totalAntes = parseFloat(atual.tabela[cliente.categoria_contratada][faixaTitular.label])||0;
                              totalDepois = (novaTabela[cliente.categoria_contratada]||{})[faixaTitular.label]||0;
                    }
                    var r1 = await sb.from("tabelas_precos_cliente").insert({cliente_id:cliente.id, ano_vigencia:novoAno, operadora:atual.operadora, tabela:novaTabela, observacoes:obs, criado_por:currentUser()}).select();
                    if(r1.error){ console.error(r1.error); toast("Erro ao salvar nova tabela: "+r1.error.message); return; }
                    var novaTabelaRow = r1.data[0];
                    var r2 = await sb.from("historico_reajustes").insert({
                              cliente_id:cliente.id, data_reajuste:data, indice_percentual:pct,
                              tabela_anterior_id:atual.id, tabela_nova_id:novaTabelaRow.id,
                              valor_total_antes: totalAntes, valor_total_depois: totalDepois,
                              observacoes: obs, criado_por: currentUser()
                    });
                    if(r2.error){ console.error(r2.error); toast("Erro ao registrar histórico: "+r2.error.message); return; }
                    toast("Reajuste de "+pct+"% aplicado — tabela "+novoAno+" criada.");
                    await reload("tabelas_precos_cliente");
                    await reload("historico_reajustes");
                    var freshCliente = state.clientes.filter(function(c){return c.id===cliente.id;})[0] || cliente;
                    refreshHistoricoModalBody(freshCliente, closeFn);
            };
      }
  }
  
  /* ================= FUNIL ================= */
function tarefasDoLead(leadId){
  return state.tarefas.filter(function(t){ return t.lead_id===leadId; })
    .sort(function(a,b){ return (a.vencimento_em||"")<(b.vencimento_em||"")?-1:1; });
}
function tarefasAbertasDoLead(leadId){
  return tarefasDoLead(leadId).filter(function(t){ return t.status!=="Concluída"; });
}
function notasDoLead(leadId){
  return state.lead_notas.filter(function(n){ return n.lead_id===leadId; })
    .sort(function(a,b){ return (a.criado_em||"")<(b.criado_em||"")?1:-1; });
}
/* Data da última "coisa que aconteceu" no negócio: mudança de etapa, atividade criada/
   concluída ou nota — usada pro selo de negócio parado (estilo "rotten deal" do Pipedrive). */
function ultimaMovimentacaoLead(l){
  var datas = [l.etapa_atualizada_em, l.criado_em];
  tarefasDoLead(l.id).forEach(function(t){ datas.push(t.concluido_em || t.criado_em); });
  notasDoLead(l.id).forEach(function(n){ datas.push(n.criado_em); });
  datas = datas.filter(Boolean);
  return datas.length ? datas.reduce(function(a,b){ return a>b?a:b; }) : null;
}
function diasParado(l){
  var ult = ultimaMovimentacaoLead(l);
  if(!ult) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(ult).getTime())/86400000));
}
/* ---- meta de vendas mensal (definida manualmente, mês a mês) ---- */
function metaValorDoMes(mk){
  var m = state.metas_mensais.filter(function(x){ return x.mes===mk; })[0];
  return m ? (m.valor_meta||0) : 0;
}
function leadsGanhosDoMes(mk){
  return state.leads.filter(function(l){ return l.etapa==="Ganho" && l.data_ganho && monthKeyFromISO(l.data_ganho)===mk; });
}
/* Meta de venda em R$ é de mensalidade (saúde/vida); consórcio tem funil e meta próprios (cartas de crédito). */
function vendasValorDoMes(mk){ return leadsGanhosDoMes(mk).filter(function(l){ return l.produto!=="Consórcio"; }).reduce(function(s,l){ return s+(l.valor_estimado||0); },0); }
function consorcioVendidoDoMes(mk){ return (state.consorcio_leads||[]).filter(function(l){ return l.etapa==="Ganho" && l.data_ganho && monthKeyFromISO(l.data_ganho)===mk; }).reduce(function(s,l){ return s+(Number(l.valor_credito)||0); },0); }
function metaConsorcioDoMes(mk){ var m = state.metas_mensais.filter(function(x){ return x.mes===mk; })[0]; return m ? (Number(m.meta_consorcio)||0) : 0; }
function vendasQtdDoMes(mk){ return leadsGanhosDoMes(mk).length; }
function operadoraTag(l){
  if(!l.operadora) return "";
  var partes = [escapeHtml(l.operadora)];
  if(l.categoria_plano) partes.push(escapeHtml(l.categoria_plano));
  if(l.quantidade_vidas) partes.push(l.quantidade_vidas+" vida"+(l.quantidade_vidas==1?"":"s"));
  return '<span class="tag">'+partes.join(" · ")+'</span>';
}
/* ================= CELEBRAÇÃO DE VENDA =================
   Toda vez que um negócio vira "Ganho" (arrastando no Kanban, pelo seletor de etapa ou
   salvando o formulário), sobe na tela por 10 segundos um cartão de comemoração com
   confete e balões nas cores da marca. Fecha sozinho, com um clique ou com Esc.
   Não mostra nome do cliente nem valor, para poder ser fotografado e postado.
   Prévia: abrir o sistema com ?celebrar=1 no endereço. */
var CEL_CORES = ["#A9BDD5","#ACA595","#EBEBEB","#E8C77A","#FFFFFF","#5B8DB8"];
var CEL_CSS =
'#cel-root{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,rgba(12,42,68,.80),rgba(6,20,34,.94));animation:celIn .35s ease-out;cursor:pointer;overflow:hidden}'+
'#cel-root.cel-saindo{animation:celOut .4s ease-in forwards}'+
'.cel-confete{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}'+
'.cel-card{position:relative;z-index:1;text-align:center;color:#fff;padding:44px 56px 30px;border-radius:28px;background:linear-gradient(160deg,#0C2A44 0%,#143f63 100%);border:1px solid rgba(169,189,213,.35);box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 8px rgba(169,189,213,.08);width:min(560px,92vw);box-sizing:border-box;animation:celPop .7s cubic-bezier(.2,1.4,.4,1) both;font-family:Manrope,system-ui,sans-serif}'+
'.cel-marca{font-weight:800;letter-spacing:.3em;font-size:12px;color:#A9BDD5;margin-bottom:20px}'+
'.cel-marca span{color:#ACA595}'+
'.cel-pill{display:inline-block;padding:7px 18px;border-radius:999px;background:#A9BDD5;color:#0C2A44;font-weight:800;font-size:13px;letter-spacing:.16em}'+
'.cel-titulo{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:clamp(46px,7vw,74px);line-height:1;margin:20px 0 12px;color:#fff}'+
'.cel-detalhe{color:#ACA595;font-size:15px;margin-bottom:16px;letter-spacing:.02em}'+
'.cel-parabens{font-size:25px;font-weight:700}'+
'.cel-time{font-size:17px;color:#A9BDD5;margin-top:6px}'+
'.cel-rodape{margin-top:26px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:rgba(235,235,235,.62)}'+
'.cel-barra{margin-top:16px;height:3px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}'+
'.cel-barra span{display:block;height:100%;background:#A9BDD5;transform-origin:left;animation:celBarra 10s linear forwards}'+
'.cel-balao{position:absolute;bottom:-170px;z-index:0;width:calc(70px * var(--s));height:calc(88px * var(--s));border-radius:50% 50% 48% 48%/55% 55% 45% 45%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.6),transparent 30%),var(--c);animation:celSobe 8s ease-in var(--d) forwards;opacity:.95}'+
'.cel-balao::after{content:"";position:absolute;left:50%;top:100%;width:1px;height:80px;background:rgba(255,255,255,.35)}'+
'@keyframes celIn{from{opacity:0}to{opacity:1}}'+
'@keyframes celOut{to{opacity:0}}'+
'@keyframes celPop{0%{transform:scale(.6) translateY(40px);opacity:0}100%{transform:none;opacity:1}}'+
'@keyframes celBarra{from{transform:scaleX(1)}to{transform:scaleX(0)}}'+
'@keyframes celSobe{0%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-62vh) rotate(5deg)}100%{transform:translateY(-135vh) rotate(-3deg)}}'+
'.cel-numeros{display:flex;justify-content:center;gap:34px;margin:4px 0 20px}'+
'.cel-num{font-family:"Instrument Serif",Georgia,serif;font-size:42px;line-height:1.05;color:#fff}'+
'.cel-num-lbl{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#A9BDD5;margin-top:4px}'+
'@media (prefers-reduced-motion: reduce){.cel-card,.cel-barra span{animation:none}}';
function celConfete(cv, dur){
  var ctx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
  var ps = [];
  function cor(){ return CEL_CORES[(Math.random()*CEL_CORES.length)|0]; }
  function estouro(n, x){ for(var i=0;i<n;i++) ps.push({x:x, y:H*0.55, vx:(Math.random()-.5)*16, vy:-Math.random()*15-5, r:Math.random()*6, vr:(Math.random()-.5)*.35, w:6+Math.random()*6, h:9+Math.random()*10, c:cor()}); }
  function chuva(n){ for(var i=0;i<n;i++) ps.push({x:Math.random()*W, y:-20, vx:(Math.random()-.5)*2, vy:2+Math.random()*2, r:Math.random()*6, vr:(Math.random()-.5)*.25, w:6+Math.random()*5, h:8+Math.random()*8, c:cor()}); }
  estouro(110, W*0.2); estouro(110, W*0.8);
  var t0 = performance.now(), ult = t0;
  function passo(agora){
    if(!cv.isConnected) return;
    var t = agora - t0;
    if(t < dur-2500 && agora-ult > 320){ chuva(12); ult = agora; }
    ctx.clearRect(0,0,W,H);
    for(var i=ps.length-1;i>=0;i--){
      var p = ps[i];
      p.vy = Math.min(p.vy+0.28, 6); p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if(p.y > H+30){ ps.splice(i,1); continue; }
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w/2, -p.h/2, p.w, Math.max(2, p.h*Math.abs(Math.cos(p.r*1.7))));
      ctx.restore();
    }
    if(t < dur) requestAnimationFrame(passo); else ctx.clearRect(0,0,W,H);
  }
  requestAnimationFrame(passo);
}
function celebrarVenda(leadOuId){
  try{
    var l = (typeof leadOuId==="object" && leadOuId) ? leadOuId : (state.leads.filter(function(x){ return x.id===leadOuId; })[0] || {});
    var mk = todayMonthKey();
    var nVendas = vendasQtdDoMes(mk);
    var meta = metaValorDoMes(mk), vendido = vendasValorDoMes(mk);
    var nome = currentUserName();
    var mesNome = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"][parseInt(mk.split("-")[1],10)-1];
    var detalhes = [l.operadora, l.categoria_plano].filter(Boolean).join(" · ");
    var valorNeg = l.valor_estimado || 0;
    var vidas = l.quantidade_vidas || ((l.idades||[]).length) || 0;
    var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!document.getElementById("cel-css")){ var st = document.createElement("style"); st.id = "cel-css"; st.textContent = CEL_CSS; document.head.appendChild(st); }
    var antigo = document.getElementById("cel-root"); if(antigo) antigo.remove();
    var baloes = "";
    if(!reduz){ for(var i=0;i<9;i++){ baloes += '<span class="cel-balao" style="left:'+(4+i*11)+'%;--d:'+((i*7)%4)*0.45+'s;--c:'+CEL_CORES[i%CEL_CORES.length]+';--s:'+(0.75+((i*37)%6)/10)+'"></span>'; } }
    var rodape = [nVendas>0 ? nVendas+"ª venda de "+mesNome : "", meta>0 ? Math.round(vendido/meta*100)+"% da meta do mês" : ""].filter(Boolean).join(" · ");
    var root = document.createElement("div");
    root.id = "cel-root"; root.setAttribute("role","dialog"); root.setAttribute("aria-label","Venda ganha — parabéns");
    root.innerHTML = baloes + '<canvas class="cel-confete"></canvas>'+
      '<div class="cel-card">'+
        '<div class="cel-marca">ONE PLUS<span>.</span></div>'+
        '<div class="cel-pill">✓ GANHO</div>'+
        '<h2 class="cel-titulo">Mais um contrato!</h2>'+
        (detalhes ? '<div class="cel-detalhe">'+escapeHtml(detalhes)+'</div>' : '<div style="height:12px"></div>')+
        ((valorNeg || vidas) ? '<div class="cel-numeros">'+
          (valorNeg ? '<div><div class="cel-num">'+fmtMoney(valorNeg)+'</div><div class="cel-num-lbl">valor do contrato / mês</div></div>' : '')+
          (vidas ? '<div><div class="cel-num">'+vidas+'</div><div class="cel-num-lbl">'+(vidas==1 ? 'vida' : 'vidas')+'</div></div>' : '')+
        '</div>' : '')+
        '<div class="cel-parabens">Parabéns'+(nome ? ', '+escapeHtml(nome) : '')+'! 🎉</div>'+
        '<div class="cel-time">Parabéns, time One Plus 💙</div>'+
        
        '<div class="cel-barra"><span></span></div>'+
      '</div>';
    document.body.appendChild(root);
    var esc = function(e){ if(e.key==="Escape") fechar(); };
    var fechar = function(){
      if(!root.parentNode || root.classList.contains("cel-saindo")) return;
      root.classList.add("cel-saindo");
      document.removeEventListener("keydown", esc);
      setTimeout(function(){ if(root.parentNode) root.remove(); }, 400);
    };
    root.addEventListener("click", fechar);
    document.addEventListener("keydown", esc);
    setTimeout(fechar, 10000);
    if(!reduz) celConfete(root.querySelector(".cel-confete"), 10000);
  } catch(e){ console.error("celebração", e); }
}
/* ?celebrar=1 mostra um exemplo; ?celebrar=<id do negócio> repete a celebração daquele negócio. */
(function(){
  var m = location.search.match(/[?&]celebrar=([^&]+)/); if(!m) return;
  var alvo = decodeURIComponent(m[1]);
  if(alvo.length < 10){ setTimeout(function(){ celebrarVenda({operadora:"Amil", categoria_plano:"Black", quantidade_vidas:12, valor_estimado:25000}); }, 3500); return; }
  var tent = 0;
  var timer = setInterval(function(){
    tent++;
    var l = (state.leads||[]).filter(function(x){ return x.id===alvo; })[0];
    if(l){ clearInterval(timer); setTimeout(function(){ celebrarVenda(l); }, 800); }
    else if(tent > 60){ clearInterval(timer); }
  }, 500);
})();
async function setLeadEtapa(leadId, novaEtapa, motivoPerda){
  var lead = state.leads.filter(function(l){ return l.id===leadId; })[0];
  var patch = {etapa: novaEtapa, etapa_atualizada_em: new Date().toISOString()};
  if(novaEtapa==="Ganho" && lead && !lead.data_ganho){ patch.data_ganho = todayISO(); }
  if(novaEtapa==="Perdido" && motivoPerda){ patch.motivo_perda = motivoPerda; }
  var etapaAntes = lead ? lead.etapa : null;
  var ok = await dbUpdate("leads", leadId, patch);
  if(ok && etapaAntes!==novaEtapa) await registrarEventoLead(leadId, "etapa", null, {de: etapaAntes, para: novaEtapa, motivo: novaEtapa==="Perdido" ? (motivoPerda||null) : null});
  if(ok && novaEtapa==="Ganho" && etapaAntes!=="Ganho") celebrarVenda(leadId);
if(ok && novaEtapa==="Ganho"){ await ensureImplantacao(leadId); }
  return ok;
}
/* Ponto único usado pelo drag-and-drop, pelo select de etapa e pelo stepper do painel de
   detalhes: se o destino é "Perdido", pede o motivo antes de gravar (estilo Pipedrive).
   onCancel (opcional) é chamado se o usuário desistir — usado pra "desfazer" a troca visual
   do <select>, já que ele muda de valor sozinho antes do JS rodar. onDone (opcional) roda
   depois que a etapa foi salva com sucesso (usado pra atualizar o painel de detalhes). */
function requestEtapaChange(leadId, novaEtapa, onCancel, onDone){
  var lead = state.leads.filter(function(l){ return l.id===leadId; })[0];
  if(!lead) return;
  if(novaEtapa==="Perdido" && lead.etapa!=="Perdido"){
    openMotivoPerdaModal(lead, function(motivo, retorno){
      setLeadEtapa(leadId, novaEtapa, motivo).then(function(ok){
        if(ok && retorno && retorno.data){
          var atual = state.leads.filter(function(l){ return l.id===leadId; })[0] || lead;
          return agendarRetorno(atual, retorno.data, retorno.obs, retorno.canal).then(function(){
            toast("Movido para Contatos futuros · retomar em "+fmtDateISO(retorno.data)+" ("+retorno.canal+").");
          });
        }
      }).then(function(){ if(onDone) onDone(); });
    }, onCancel);
  } else {
    setLeadEtapa(leadId, novaEtapa).then(function(){ if(onDone) onDone(); });
  }
}
function openMotivoPerdaModal(lead, onConfirm, onCancel){
  var body = '<div class="field"><label>Motivo da perda</label><select id="mp-motivo">'+
      MOTIVOS_PERDA.map(function(m){ return '<option>'+m+'</option>'; }).join("")+
    '</select></div>'+
    '<div class="field" id="mp-outro-wrap" style="display:none;"><label>Qual motivo?</label><input id="mp-outro"></div>'+
    retornoCamposHtml("mpr", lead.retomar_em || addMonthsISO(todayISO(), 3), lead.retomar_obs, false, "Ligar");
  body = '<div class="muted" style="margin-bottom:10px;font-size:12.5px;">O negócio sai do funil e vai para <b>Contatos futuros</b>. Escolha quando e como retomar: vira uma tarefa no dia.</div>'+body;
  openModal("Perdido — "+(lead.nome||lead.empresa||"negócio"), body, function(closeFn){
    var sel = document.getElementById("mp-motivo").value;
    var outroEl = document.getElementById("mp-outro");
    var motivo = sel==="Outro" ? (outroEl? outroEl.value.trim() : "") : sel;
    var retorno = lerRetornoCampos("mpr");
    if(!retorno.data){ toast("Escolha quando retomar o contato."); return; }
    closeFn();
    onConfirm(motivo, retorno);
  }, "Mover para Contatos futuros");
  wireRetornoCampos("mpr");
  var sel = document.getElementById("mp-motivo");
  var wrap = document.getElementById("mp-outro-wrap");
  if(sel && wrap){ sel.addEventListener("change", function(){ wrap.style.display = sel.value==="Outro" ? "" : "none"; }); }
  if(onCancel){
    var closeBtn = document.getElementById("modal-close");
    var cancelBtn = document.getElementById("modal-cancel");
    var backdrop = document.getElementById("modal-backdrop");
    if(closeBtn) closeBtn.addEventListener("click", onCancel);
    if(cancelBtn) cancelBtn.addEventListener("click", onCancel);
    if(backdrop) backdrop.addEventListener("click", function(e){ if(e.target.id==="modal-backdrop") onCancel(); });
  }
}
async function ensureImplantacao(leadId){
  var existing = state.implantacoes.filter(function(i){ return i.lead_id===leadId; })[0];
  if(existing) return existing;
  return await dbInsert("implantacoes", {lead_id: leadId, responsavel:"Kelly"});
}
function metaChartHtml(mk){
  var meta = metaValorDoMes(mk);
  var vendido = vendasValorDoMes(mk);
  var pct = meta>0 ? (vendido/meta) : 0;
  var pctClamped = Math.max(0, Math.min(1,pct));
  var falta = Math.max(meta - vendido, 0);
  var pctFalta = meta>0 ? (1-pctClamped) : 0;
  var excedente = vendido>meta ? vendido-meta : 0;
  return '<div class="card"><div class="card-head"><h2>Meta de vendas — '+monthLabel(mk)+'</h2><div class="meta">'+(meta? fmtPct(pctClamped)+" da meta" : "defina a meta abaixo")+'</div></div>'+
    '<div class="card-body">'+
    '<div class="rowflex" style="margin-bottom:14px;align-items:flex-end;">'+
      moneyFieldHtml("meta-valor-input", meta, "Meta de vendas do mês (R$)")+
      '<button class="btn btn-primary" id="btn-salvar-meta">Salvar meta</button>'+
    '</div>'+
    (meta>0 ? (
      '<div class="progress-track"><div class="progress-fill" style="width:'+(pctClamped*100)+'%;"></div></div>'+
      '<div class="rowflex" style="justify-content:space-between;margin-top:8px;font-size:12.5px;">'+
        '<span><b>'+fmtMoney(vendido)+'</b> vendido ('+fmtPct(pctClamped)+') — '+vendasQtdDoMes(mk)+' negócio(s) ganho(s)</span>'+
        '<span class="muted">'+(falta>0? "Faltam "+fmtMoney(falta)+" ("+fmtPct(pctFalta)+") para bater a meta" : "Meta batida! Excedente de "+fmtMoney(excedente))+'</span>'+
      '</div>'
    ) : '<div class="empty">Defina a meta de vendas do mês acima para ver o gráfico de progresso.</div>')+
    '</div></div>';
}
/* Histórico de vendas mês a mês — não some quando o mês vira: lê direto de state.leads
   (negócios "Ganho" nunca são apagados, só saem do Kanban) e de state.metas_mensais,
   então os últimos 12 meses ficam sempre visíveis, mesmo depois que o mês atual mudar.
   Fica recolhido por padrão (só o título + botão) pra não ocupar a tela toda do Funil —
   o botão "ver histórico"/"ocultar" alterna historicoVendasAberto e manda re-renderizar. */
var historicoVendasAberto = false;
function historicoVendasTableHtml(mesAtual){
  var toggleBtn = '<button class="btn btn-ghost" id="btn-toggle-historico-vendas" type="button">'+(historicoVendasAberto? 'Ocultar' : 'Ver histórico')+'</button>';
  var head = '<div class="card-head"><h2>Histórico de vendas por mês</h2>'+
    '<div class="meta">'+(historicoVendasAberto? 'clique num mês para ver os negócios ganhos' : 'últimos 12 meses — vendido, meta e diferença')+'</div>'+
    toggleBtn+
  '</div>';
  if(!historicoVendasAberto){ return '<div class="card">'+head+'</div>'; }
  var meses=[]; for(var i=0;i<12;i++){ meses.push(monthKeyAdd(mesAtual,-i)); }
  return '<div class="card">'+head+
    '<div class="card-body tablewrap"><table class="grid"><thead><tr><th>Mês</th><th class="num">Vendido</th><th class="num">Meta</th><th class="num">Diferença</th><th class="num">Negócios ganhos</th></tr></thead><tbody>'+
    meses.map(function(mk){
      var vendido = vendasValorDoMes(mk);
      var meta = metaValorDoMes(mk);
      var qtd = vendasQtdDoMes(mk);
      var diff = vendido-meta;
      var semDado = vendido===0 && meta===0;
      return '<tr class="rowlink" data-ver-historico-mes="'+mk+'" style="cursor:pointer;'+(semDado?'opacity:.55;':'')+'">'+
        '<td>'+monthLabel(mk)+(mk===mesAtual?' <span class="tag">atual</span>':'')+'</td>'+
        '<td class="num">'+fmtMoney(vendido)+'</td>'+
        '<td class="num">'+(meta? fmtMoney(meta) : '—')+'</td>'+
        '<td class="num" style="color:'+(meta? (diff>=0?'var(--success)':'var(--danger)') : 'inherit')+'">'+(meta? fmtMoney(diff) : '—')+'</td>'+
        '<td class="num">'+qtd+'</td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div></div>';
}
function openHistoricoMesModal(mk){
  var leads = leadsGanhosDoMes(mk).slice().sort(function(a,b){ return (a.data_ganho||"")<(b.data_ganho||"")?1:-1; });
  var vendido = vendasValorDoMes(mk);
  var meta = metaValorDoMes(mk);
  var diff = vendido-meta;
  var resumo = '<div class="rowflex" style="justify-content:space-between;margin-bottom:12px;font-size:13px;">'+
    '<span><b>'+fmtMoney(vendido)+'</b> vendido · '+leads.length+' negócio(s)</span>'+
    (meta? '<span class="muted">Meta: '+fmtMoney(meta)+' — '+(diff>=0? 'superada em '+fmtMoney(diff) : 'faltaram '+fmtMoney(-diff)+' para bater')+'</span>' : '<span class="muted">Meta não definida para este mês</span>')+
  '</div>';
  var body = resumo+(leads.length?
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Nome/Empresa</th><th>Produto</th><th>Vendedor(a)</th><th>Operadora</th><th class="num">Valor</th><th>Ganho em</th></tr></thead><tbody>'+
    leads.map(function(l){
      return '<tr><td>'+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</td>'+
        '<td>'+escapeHtml(l.produto||"—")+'</td>'+
        '<td>'+escapeHtml(l.vendedor||"—")+'</td>'+
        '<td>'+escapeHtml(l.operadora||"—")+'</td>'+
        '<td class="num">'+fmtMoney(l.valor_estimado)+'</td>'+
        '<td>'+fmtDateISO(l.data_ganho)+'</td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div>' :
    '<div class="empty">Nenhum negócio ganho neste mês.</div>');
  openModal("Vendas — "+monthLabel(mk), body, function(closeFn){ closeFn(); }, "Fechar");
}
var funilView = "kanban"; // "kanban" ou "lista"
var funilFiltro = {busca:"", vendedor:"", produto:"", atrasados:false, temperatura:""};
function leadsFiltrados(){
  var agoraISO = new Date().toISOString();
  return state.leads.filter(function(l){
    if(funilFiltro.vendedor && l.vendedor!==funilFiltro.vendedor) return false;
    if(funilFiltro.produto && l.produto!==funilFiltro.produto) return false;
    if(funilFiltro.temperatura && (l.temperatura||"sem")!==funilFiltro.temperatura) return false;
    if(funilFiltro.busca){
      var alvo = ((l.nome||"")+" "+(l.empresa||"")).toLowerCase();
      if(alvo.indexOf(funilFiltro.busca.toLowerCase())===-1) return false;
    }
    if(funilFiltro.atrasados){
      var temAtraso = tarefasAbertasDoLead(l.id).some(function(t){ return t.vencimento_em && t.vencimento_em<agoraISO; });
      if(!temAtraso) return false;
    }
    return true;
  });
}
function funilFilterBarHtml(){
  return '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar</label><input id="ff-busca" placeholder="Nome ou empresa" value="'+escapeHtml(funilFiltro.busca)+'"></div>'+
    '<div class="field"><label>Vendedor(a)</label><select id="ff-vendedor"><option value="">Todos</option>'+VENDEDORES.map(function(v){return '<option'+(funilFiltro.vendedor===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></div>'+
    '<div class="field"><label>Produto</label><select id="ff-produto"><option value="">Todos</option>'+PRODUTOS.map(function(p){return '<option'+(funilFiltro.produto===p?' selected':'')+'>'+p+'</option>';}).join("")+'</select></div>'+
    '<div class="field"><label>Temperatura</label><select id="ff-temperatura"><option value="">Todas</option>'+TEMPERATURAS.map(function(t){ return '<option value="'+t.k+'"'+(funilFiltro.temperatura===t.k?' selected':'')+'>'+t.label+'</option>'; }).join("")+'<option value="sem"'+(funilFiltro.temperatura==="sem"?' selected':'')+'>Sem temperatura</option></select></div>'+
    '<label class="rowflex" style="font-weight:400;font-size:12.5px;padding-bottom:9px;white-space:nowrap;"><input type="checkbox" id="ff-atrasados" '+(funilFiltro.atrasados?'checked':'')+'> só c/ atividade atrasada</label>'+
    '<div class="viewtoggle"><button id="ff-view-kanban" class="'+(funilView==="kanban"?"active":"")+'" type="button">Kanban</button><button id="ff-view-lista" class="'+(funilView==="lista"?"active":"")+'" type="button">Lista</button></div>'+
  '</div>';
}
/* Tarefa no cartão do funil: balão com ícone do canal (telefone, WhatsApp...) e o texto inteiro. */
var CANAL_TAREFA_VISUAL = {
  "Ligar":    {cor:"#2563eb", svg:'<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor"/>'},
  "WhatsApp": {cor:"#16a34a", svg:'<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.6c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.5.6c-.1.1-.2.3 0 .5a6 6 0 0 0 2.9 2.5c.2.1.4 0 .5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .5-.2 1.1-.6 1.4-.5.4-1.2.6-1.9.4a9.3 9.3 0 0 1-5.2-4.3c-.5-.9-.6-1.9-.2-2.5z" fill="currentColor"/>'},
  "E-mail":   {cor:"#7c3aed", svg:'<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'},
  "Reunião":  {cor:"#c2410c", svg:'<circle cx="9" cy="8" r="3.2" fill="currentColor"/><circle cx="17" cy="9" r="2.5" fill="currentColor" opacity=".75"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5z" fill="currentColor"/><path d="M15.5 14.2c2.9-.4 5.5 1.4 5.5 4.8h-4.5" fill="currentColor" opacity=".75"/>'},
  "Outro":    {cor:"#64748b", svg:'<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="m8 12 3 3 5-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'}
};
function canalTarefaVisual(canal){ return CANAL_TAREFA_VISUAL[canal] || CANAL_TAREFA_VISUAL["Outro"]; }
function quandoTarefaCurto(iso){
  if(!iso) return "sem data";
  var d = new Date(iso), hoje = new Date(); hoje.setHours(0,0,0,0);
  var dia = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var diff = Math.round((dia - hoje)/86400000);
  var hora = pad2(d.getHours())+":"+pad2(d.getMinutes());
  if(diff===0) return "hoje, "+hora;
  if(diff===1) return "amanhã, "+hora;
  if(diff===-1) return "ontem, "+hora;
  return pad2(d.getDate())+"/"+pad2(d.getMonth()+1)+(d.getFullYear()!==hoje.getFullYear()? "/"+d.getFullYear() : "")+", "+hora;
}
function garantirEstiloTarefaCard(){
  if(document.getElementById("k-tarefa-css")) return;
  var st = document.createElement("style"); st.id = "k-tarefa-css";
  st.textContent =
    ".k-tarefas{margin-top:8px;display:flex;flex-direction:column;gap:6px;}"+
    ".k-tarefa{position:relative;display:flex;align-items:flex-start;gap:9px;padding:8px 8px 8px 9px;border-radius:12px;"+
      "background:color-mix(in srgb, var(--k-cor) 9%, var(--surface));border:1px solid color-mix(in srgb, var(--k-cor) 22%, var(--line));}"+
    ".k-tarefa:first-child::before{content:'';position:absolute;left:14px;top:-5px;width:9px;height:9px;transform:rotate(45deg);"+
      "background:inherit;border-left:1px solid color-mix(in srgb, var(--k-cor) 22%, var(--line));border-top:1px solid color-mix(in srgb, var(--k-cor) 22%, var(--line));}"+
    ".k-tarefa-ic{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--k-cor);color:#fff;}"+
    ".k-tarefa-ic svg{width:15px;height:15px;}"+
    ".k-tarefa-txt{flex:1 1 auto;min-width:0;}"+
    ".k-tarefa-tit{font-size:13px;font-weight:600;line-height:1.35;color:var(--text);white-space:normal;overflow-wrap:anywhere;}"+
    ".k-tarefa-meta{margin-top:2px;font-size:11.5px;color:var(--text-soft);display:flex;flex-wrap:wrap;gap:4px;align-items:center;}"+
    ".k-tarefa-meta .k-atraso{color:var(--danger);font-weight:700;}"+
    ".k-tarefa.atrasada{border-color:color-mix(in srgb, var(--danger) 45%, var(--line));}"+
    ".k-tarefa-ok{flex:0 0 auto;width:26px;height:26px;border-radius:50%;border:1.5px solid color-mix(in srgb, var(--k-cor) 45%, var(--line));"+
      "background:var(--surface);color:var(--k-cor);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;padding:0;}"+
    ".k-tarefa-ok:hover{background:var(--k-cor);color:#fff;}"+
    ".k-tarefa-btns{flex:0 0 auto;display:flex;flex-direction:column;gap:5px;}"+
    ".k-tarefa-ed{border-color:var(--line);color:var(--text-soft);}";
  document.head.appendChild(st);
}
function kanbanCardAtividadesHtml(l, agoraISO){
  var abertas = tarefasAbertasDoLead(l.id);
  if(!abertas.length) return "";
  garantirEstiloTarefaCard();
  return '<div class="k-tarefas">'+
    abertas.map(function(t){
      var overdue = t.vencimento_em && t.vencimento_em < agoraISO;
      var v = canalTarefaVisual(t.canal);
      return '<div class="k-tarefa'+(overdue?' atrasada':'')+'" style="--k-cor:'+v.cor+';" title="'+escapeHtml((t.canal||"Tarefa")+": "+(t.titulo||"")+" — "+fmtDateTime(t.vencimento_em))+'">'+
        '<span class="k-tarefa-ic" aria-label="'+escapeHtml(t.canal||"Tarefa")+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+v.svg+'</svg></span>'+
        '<div class="k-tarefa-txt"><div class="k-tarefa-tit">'+escapeHtml(t.titulo||t.canal||"Tarefa")+'</div>'+
          '<div class="k-tarefa-meta"><span>'+escapeHtml(t.canal||"Tarefa")+' · '+quandoTarefaCurto(t.vencimento_em)+'</span>'+(overdue? '<span class="k-atraso">· atrasada</span>' : '')+'</div></div>'+
        '<div class="k-tarefa-btns kanban-card-noopen"><button type="button" class="k-tarefa-ok k-tarefa-ed" data-editar-tarefa-lead="'+t.id+'" title="Editar ou excluir tarefa" aria-label="Editar ou excluir tarefa"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg></button>'+
        '<button type="button" class="k-tarefa-ok" data-concluir-tarefa-lead="'+t.id+'" title="Concluir tarefa" aria-label="Concluir tarefa">✓</button></div>'+
      '</div>';
    }).join("")+
  '</div>';
}
function viewFunil(){
  var leadsBase = leadsFiltrados();
  var byEtapa={}; ETAPAS.forEach(function(e){byEtapa[e]=[];});
  leadsBase.forEach(function(l){ (byEtapa[l.etapa]||(byEtapa[l.etapa]=[])).push(l); });

  var agoraISO = new Date().toISOString();
  var tarefasAtrasadas = state.tarefas.filter(function(t){ return t.lead_id && t.status!=="Concluída" && t.vencimento_em && t.vencimento_em < agoraISO; })
    .sort(function(a,b){ return a.vencimento_em<b.vencimento_em?-1:1; });

  var mesAtual = todayMonthKey();
  var vendasQtdMes = vendasQtdDoMes(mesAtual);
  var metaQtd = state.params.meta_vendas_mensal||0;
  var faltamQtd = Math.max(metaQtd - vendasQtdMes, 0);

  var leadsPipe = leadsBase.filter(function(l){ return l.etapa!=="Perdido"; });
  var totalPipe = state.leads.filter(function(l){ return l.etapa!=="Perdido"; }).length;
  var header = '<div class="topbar"><div><h1>Funil Comercial</h1><div class="desc">'+leadsPipe.length+' de '+totalPipe+' oportunidade(s) · perdidos ficam em Contatos futuros · arraste o cartão (ou clique nele) · negócios ganhos seguem na aba Implantação</div><div style="margin-top:6px;">'+tempLegendaHtml()+' <span class="muted" style="font-size:12px;">· clique na bolinha do cartão para trocar</span></div></div><div class="rowflex">'+(podeVerRelatorios()? '<button class="btn btn-ghost" id="btn-relatorios">📊 Relatórios</button>' : '')+'<button class="btn btn-primary" id="btn-novo-lead">+ Nova oportunidade</button></div></div>';

  var abertosFiltrados = leadsBase.filter(function(l){ return l.etapa!=="Ganho" && l.etapa!=="Perdido"; });
  var valorAberto = abertosFiltrados.reduce(function(s,l){ return s+(l.valor_estimado||0); },0);

  var pipeTiles = '<div class="tiles">'+
    tile("Negócios ganhos — "+monthLabel(mesAtual), vendasQtdMes, metaQtd? (faltamQtd>0? "Faltam "+faltamQtd+" para a meta de "+metaQtd : "Meta de "+metaQtd+" atingida! 🎉") : "Defina a meta (quantidade) em Parâmetros")+
    tile("Vendido em "+monthLabel(mesAtual), fmtMoney(vendasValorDoMes(mesAtual)), metaValorDoMes(mesAtual)? "Meta "+fmtMoney(metaValorDoMes(mesAtual))+" · "+fmtPct(vendasValorDoMes(mesAtual)/metaValorDoMes(mesAtual))+" atingido" : "Sem meta para este mês")+
    tile("Valor em aberto no funil", fmtMoney(valorAberto), abertosFiltrados.length+" oportunidade(s)")+
    tile("Tarefas do funil atrasadas", tarefasAtrasadas.length, tarefasAtrasadas.length? "Veja a lista abaixo" : "Tudo em dia")+
  '</div>';

  var metaChart = metaChartHtml(mesAtual);
  var historicoVendas = historicoVendasTableHtml(mesAtual);

  var atrasoBanner = "";
  if(tarefasAtrasadas.length){
    atrasoBanner = '<div class="card"><div class="card-head"><h2>⏰ Tarefas atrasadas no funil</h2><div class="meta">'+tarefasAtrasadas.length+'</div></div><div class="card-body">'+
      '<div class="tablewrap"><table class="grid"><thead><tr><th>Lead</th><th>Tarefa</th><th>Canal</th><th>Vencia em</th><th></th></tr></thead><tbody>'+
      tarefasAtrasadas.map(function(t){
        var lead = state.leads.filter(function(l){return l.id===t.lead_id;})[0];
        return '<tr><td>'+escapeHtml(lead? (lead.nome||lead.empresa||"—") : "—")+'</td><td>'+escapeHtml(t.titulo)+'</td><td>'+escapeHtml(t.canal||"—")+'</td><td><span class="pill pill-bad">'+fmtDateTime(t.vencimento_em)+'</span></td><td><button class="linklike" data-concluir-tarefa-lead="'+t.id+'">concluir</button></td></tr>';
      }).join("")+
      '</tbody></table></div></div></div>';
  }

  var filterBar = funilFilterBarHtml();
  var corpo = funilView==="lista" ? viewFunilLista(leadsPipe, agoraISO) : viewFunilKanban(byEtapa, agoraISO);

  return header + pipeTiles + metaChart + historicoVendas + atrasoBanner + filterBar + corpo;
}
function viewFunilKanban(byEtapa, agoraISO){
  var ETAPAS_PIPELINE = ETAPAS.filter(function(e){ return e!=="Ganho" && e!=="Perdido"; });
  return '<div class="kanban-board">'+ETAPAS_PIPELINE.map(function(etapa){
    var items = (byEtapa[etapa]||[]).map(function(l,i){ return {l:l,i:i}; }).sort(function(a,b){ return (tempRank(a.l)-tempRank(b.l)) || (a.i-b.i); }).map(function(x){ return x.l; });
    var total = items.reduce(function(s,l){return s+(l.valor_estimado||0);},0);
    return '<div class="kanban-col"><div class="kanban-col-head"><h3>'+etapa+'</h3><div class="meta">'+items.length+' · '+fmtMoney(total)+'</div></div>'+
      '<div class="kanban-col-body" data-drop-etapa="'+etapa+'">'+
      (items.length===0? '<div class="empty" style="padding:16px 6px;">Nenhuma oportunidade.</div>' :
      items.map(function(l){
        var parado = diasParado(l);
        return '<div class="kanban-card" draggable="true" data-drag-lead="'+l.id+'" data-open-lead="'+l.id+'">'+
          '<div class="k-title" style="display:flex;align-items:flex-start;">'+tempDotHtml(l)+'<span>'+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</span></div>'+
          '<div class="muted">'+escapeHtml(l.produto||"—")+' · '+escapeHtml(l.vendedor||"—")+'</div>'+
          '<div class="rowflex" style="margin-top:4px;gap:6px;">'+
            (l.cliente_origem_id? '<span class="tag tag-carteira" title="Cliente da carteira One Plus">carteira</span>' : '')+
            (operadoraTag(l)||'')+
            (l.etapa==="Perdido" && l.retomar_em? '<span class="tag" title="Retomar contato">↻ '+fmtDateISO(l.retomar_em)+'</span>' : '')+
            (parado>LIMITE_DIAS_PARADO? '<span class="badge-stale">🔥 parado '+parado+'d</span>' : '')+
          '</div>'+
          '<div style="margin-top:4px;font-weight:600;">'+fmtMoney(l.valor_estimado)+'</div>'+
          (normalizarIdades(l.idades).length? '<div class="muted op-card-idades">'+normalizarIdades(l.idades).length+' vida(s) · '+normalizarIdades(l.idades).join(", ")+' anos</div>' : '')+
          (anexosDoLead(l.id).length? '<div class="muted op-card-idades">'+anexosDoLead(l.id).length+' documento(s)</div>' : '')+
          kanbanCardAtividadesHtml(l, agoraISO)+
          '<select class="lead-etapa kanban-card-noopen" data-lead="'+l.id+'" style="margin-top:8px;">'+ETAPAS.map(function(e2){return '<option'+(l.etapa===e2?' selected':'')+'>'+e2+'</option>';}).join("")+'</select>'+
          '<div class="rowflex k-actions kanban-card-noopen" style="margin-top:6px;">'+
            '<button class="linklike" data-edit-lead="'+l.id+'">editar</button>'+
            '<button class="linklike" data-agendar-tarefa-lead="'+l.id+'">+ tarefa</button>'+
            (podeExcluirNegocio()? '<button class="linklike" data-excluir-lead="'+l.id+'" style="color:var(--danger);">excluir</button>' : '')+
          '</div>'+
        '</div>';
      }).join(""))+
      '</div></div>';
  }).join("")+kanbanColPerdidoHtml()+'</div>';
}
/* Perdido não é mais coluna do pipeline: é uma zona de soltar que manda o negócio para Contatos futuros. */
function kanbanColPerdidoHtml(){
  var mk = todayMonthKey();
  var doMes = state.leads.filter(function(l){ return l.etapa==="Perdido" && monthKeyFromISO(dataPerdaDoLead(l))===mk; });
  var valor = doMes.reduce(function(s,l){ return s+(l.valor_estimado||0); },0);
  return '<div class="kanban-col" style="flex:0 0 200px;width:200px;border-style:dashed;">'+
    '<div class="kanban-col-head"><h3 style="color:var(--danger);">Perdido</h3><div class="meta">vai para Contatos futuros</div></div>'+
    '<div class="kanban-col-body" data-drop-etapa="Perdido" style="display:flex;flex-direction:column;justify-content:center;">'+
      '<div class="empty" style="padding:18px 8px;line-height:1.5;">Arraste o cartão aqui para marcar como perdido.<br>Ele sai do funil, vai para <b>Contatos futuros</b> e você agenda quando retomar.'+
      '<div style="margin-top:12px;font-size:12px;">'+monthLabel(mk)+': <b>'+doMes.length+'</b> perdido(s) · '+fmtMoney(valor)+'</div>'+
      '<button class="btn btn-ghost btn-sm" type="button" data-ir-retornos style="margin-top:10px;">Ver contatos futuros</button></div>'+
    '</div></div>';
}
function viewFunilLista(leads, agoraISO){
  if(!leads.length) return '<div class="card"><div class="card-body"><div class="empty">Nenhuma oportunidade encontrada com esses filtros.</div></div></div>';
  var ordenados = leads.slice().sort(function(a,b){ return (tempRank(a)-tempRank(b)) || ((b.valor_estimado||0)-(a.valor_estimado||0)); });
  return '<div class="card"><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th>Nome / Empresa</th><th>Produto</th><th>Vendedor(a)</th><th>Etapa</th><th>Valor</th><th>Próxima atividade</th><th>Parado</th><th></th>'+
    '</tr></thead><tbody>'+
    ordenados.map(function(l){
      var proximas = tarefasAbertasDoLead(l.id);
      var proxima = proximas[0];
      var parado = diasParado(l);
      return '<tr class="rowlink" data-open-lead="'+l.id+'" style="cursor:pointer;">'+
        '<td>'+tempDotHtml(l, 10)+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</td>'+
        '<td>'+escapeHtml(l.produto||"—")+'</td>'+
        '<td>'+escapeHtml(l.vendedor||"—")+'</td>'+
        '<td><span class="tag">'+escapeHtml(l.etapa||"—")+'</span></td>'+
        '<td>'+fmtMoney(l.valor_estimado)+'</td>'+
        '<td>'+(proxima? escapeHtml(proxima.titulo)+' — '+fmtDateTime(proxima.vencimento_em) : '—')+'</td>'+
        '<td>'+(parado>LIMITE_DIAS_PARADO? '<span class="badge-stale">🔥 '+parado+'d</span>' : parado+'d')+'</td>'+
        '<td>'+(podeExcluirNegocio()? '<button class="linklike" data-excluir-lead="'+l.id+'" style="color:var(--danger);">excluir</button>' : '')+'</td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div></div></div>';
}
function leadTarefaFormHtml(t){
  t = t || {};
  return '<div class="field"><label>O que fazer</label><input id="lt-titulo" placeholder="ex: Ligar para o cliente" value="'+escapeHtml(t.titulo||"")+'"></div>'+
  '<div class="field row2"><div class="field"><label>Canal</label><select id="lt-canal">'+CANAIS_TAREFA.map(function(c){return '<option'+(t.canal===c?' selected':'')+'>'+c+'</option>';}).join("")+'</select></div>'+dateTimeFieldHtml("lt-venc", t.vencimento_em||null, "Data e hora")+'</div>'+
  '<div class="field"><label>Observação (opcional)</label><textarea id="lt-desc">'+escapeHtml(t.descricao||"")+'</textarea></div>'+
  (t.id? '<div class="rowflex" style="justify-content:space-between;align-items:center;margin-top:4px;border-top:1px solid var(--line);padding-top:10px;">'+
    '<span class="muted" style="font-size:12px;">'+(t.status==="Concluída"? 'Concluída'+(t.concluido_em? ' em '+fmtDateTime(t.concluido_em) : '')+' · <button type="button" class="linklike" id="lt-reabrir">reabrir</button>' : 'Agendada'+(t.criado_em? ' em '+fmtDateTime(t.criado_em) : ''))+'</span>'+
    '<button type="button" class="linklike" id="lt-excluir" style="color:var(--danger);">excluir tarefa</button></div>' : '');
}
/* Agendar (tarefa = undefined) ou editar uma tarefa do negócio. */
function openLeadTarefaModal(lead, onSaved, tarefa){
  var editando = !!(tarefa && tarefa.id);
  openModal((editando? "Editar tarefa — " : "Agendar tarefa — ")+escapeHtml(lead.nome||lead.empresa||"lead"), leadTarefaFormHtml(tarefa), async function(closeFn){
    var titulo = document.getElementById("lt-titulo").value.trim();
    var venc = readDateTime("lt-venc");
    if(!titulo){ toast("Descreva a tarefa."); return; }
    if(!venc){ toast("Escolha a data."); return; }
    var canal = document.getElementById("lt-canal").value, desc = document.getElementById("lt-desc").value.trim();
    if(editando){
      var patch = {titulo: titulo, canal: canal, vencimento_em: venc.iso, data_vencimento: venc.dateOnly, descricao: desc};
      var mud = [];
      if((tarefa.titulo||"")!==titulo) mud.push("texto: “"+(tarefa.titulo||"")+"” → “"+titulo+"”");
      if((tarefa.canal||"")!==canal) mud.push("canal "+(tarefa.canal||"—")+" → "+canal);
      if(tarefa.vencimento_em && new Date(tarefa.vencimento_em).getTime()!==new Date(venc.iso).getTime()) mud.push("data "+fmtDateTime(tarefa.vencimento_em)+" → "+fmtDateTime(venc.iso));
      if((tarefa.descricao||"")!==desc) mud.push("observação alterada");
      closeFn();
      var ok = await dbUpdate("tarefas", tarefa.id, patch);
      if(ok && mud.length) await registrarEventoLead(lead.id, "tarefa_editada", "Tarefa alterada: "+titulo, {detalhe: mud.join(" · "), canal: canal});
      if(onSaved) onSaved();
      return;
    }
    var data = {
      tipo: "Tarefa",
      titulo: titulo,
      responsavel: lead.vendedor || currentUser(),
      lead_id: lead.id,
      canal: canal,
      vencimento_em: venc.iso,
      data_vencimento: venc.dateOnly,
      status: "Pendente",
      descricao: desc
    };
    closeFn();
    await dbInsert("tarefas", data);
    if(onSaved) onSaved();
  }, editando? "Salvar alteração" : "Salvar");
  if(!editando) return;
  var ex = document.getElementById("lt-excluir");
  if(ex) ex.onclick = async function(){
    if(!ex.getAttribute("data-confirmar")){ ex.setAttribute("data-confirmar","1"); ex.textContent = "clique de novo para excluir"; ex.style.fontWeight = "700"; return; }
    ex.disabled = true; ex.textContent = "excluindo…";
    var root = document.getElementById("modal-root"); if(root) root.innerHTML = "";
    var ok = await dbDelete("tarefas", tarefa.id);
    if(ok) await registrarEventoLead(lead.id, "tarefa_excluida", "Tarefa excluída: "+(tarefa.titulo||""), {detalhe: (tarefa.canal||"Tarefa")+" que estava para "+fmtDateTime(tarefa.vencimento_em), canal: tarefa.canal});
    if(onSaved) onSaved();
  };
  var re = document.getElementById("lt-reabrir");
  if(re) re.onclick = async function(){
    var root = document.getElementById("modal-root"); if(root) root.innerHTML = "";
    var ok = await dbUpdate("tarefas", tarefa.id, {status:"Pendente", concluido_em:null});
    if(ok) await registrarEventoLead(lead.id, "tarefa_editada", "Tarefa reaberta: "+(tarefa.titulo||""), {canal: tarefa.canal});
    if(onSaved) onSaved();
  };
}
function abrirEditarTarefaLead(tarefaId, depois){
  var t = state.tarefas.filter(function(x){ return x.id===tarefaId; })[0]; if(!t) return;
  var l = state.leads.filter(function(x){ return x.id===t.lead_id; })[0]; if(!l) return;
  openLeadTarefaModal(l, depois, t);
}

/* ===== Linha do tempo do negócio (lead_eventos + o que já existe: tarefas, notas, documentos, ganho) ===== */
function eventosDoLead(leadId){ return (state.lead_eventos||[]).filter(function(e){ return e.lead_id===leadId; }); }
async function registrarEventoLead(leadId, tipo, descricao, dados){
  if(!leadId) return;
  try{
    var r = await sb.from("lead_eventos").insert({lead_id: leadId, tipo: tipo, descricao: descricao||null, dados: dados||null, autor: currentUserName() || currentUser()}).select();
    if(r.error){ console.warn("lead_eventos:", r.error.message); return; }
    if(r.data && r.data[0]) state.lead_eventos = (state.lead_eventos||[]).concat([r.data[0]]);
  }catch(e){ console.warn(e); }
}
function nomeAutorEvento(x){
  if(!x) return "";
  x = String(x); if(x.indexOf("@")<0) return x;
  var e = (state.equipe||[]).filter(function(q){ return (q.email||"").toLowerCase()===x.toLowerCase(); })[0];
  return e ? e.nome : x.split("@")[0];
}
var FEITO_POR_CANAL = {"Ligar":"Ligação feita","WhatsApp":"Mensagem enviada no WhatsApp","E-mail":"E-mail enviado","Reunião":"Reunião feita"};
function diasEntre(a, b){ return Math.max(0, Math.round((new Date(b) - new Date(a))/86400000)); }
function linhaDoTempoLead(lead){
  var itens = [];
  function add(quando, tipo, titulo, detalhe, autor, canal){ if(quando) itens.push({quando: String(quando), tipo: tipo, titulo: titulo, detalhe: detalhe||"", autor: nomeAutorEvento(autor), canal: canal||null}); }
  add(lead.criado_em, "entrada", "Entrou no funil", [lead.origem? "origem: "+lead.origem : "", lead.vendedor? "com "+lead.vendedor : ""].filter(Boolean).join(" · "), lead.criado_por);
  var temGanho = false;
  eventosDoLead(lead.id).forEach(function(e){
    var d = e.dados || {};
    if(e.tipo==="etapa"){
      if(d.para==="Ganho") temGanho = true;
      add(e.criado_em, d.para==="Ganho"? "ganho" : (d.para==="Perdido"? "perdido" : "etapa"),
        d.para==="Ganho"? "Negócio ganho" : (d.para==="Perdido"? "Marcado como perdido" : "Avançou para "+d.para),
        [d.de? "estava em "+d.de : "", d.motivo? "motivo: "+d.motivo : ""].filter(Boolean).join(" · "), e.autor);
    } else add(e.criado_em, e.tipo, e.descricao || e.tipo, d.detalhe || "", e.autor, d.canal);
  });
  if(lead.data_ganho && !temGanho) add(lead.data_ganho+"T12:00:00", "ganho", "Negócio ganho", "", null);
  tarefasDoLead(lead.id).forEach(function(t){
    add(t.criado_em, "tarefa", "Agendou: "+(t.titulo||t.canal||"tarefa"), (t.canal||"Tarefa")+" para "+fmtDateTime(t.vencimento_em), t.criado_por, t.canal);
    if(t.status==="Concluída") add(t.concluido_em || t.vencimento_em, "feito", (FEITO_POR_CANAL[t.canal]||"Tarefa concluída")+": "+(t.titulo||""), t.descricao||"", t.responsavel, t.canal);
  });
  notasDoLead(lead.id).forEach(function(n){ add(n.criado_em, "nota", "Nota", n.texto, n.autor||n.criado_por); });
  anexosDoLead(lead.id).forEach(function(a){ add(a.criado_em, "documento", "Documento anexado", a.nome_arquivo, a.criado_por); });
  historicoPlanoDe(lead.id).forEach(function(h){ add(h.em, "dados", "Plano trocado na implantação", (h.motivo||"")+(h.para? " · agora "+resumoPlanoTexto(h.para) : ""), h.por); });
  if(lead.retomado_em) add(lead.retomado_em, "etapa", "Contato retomado", "", null);
  itens.sort(function(a,b){ return new Date(a.quando) - new Date(b.quando); });
  return itens;
}
var LT_ICONES = {
  entrada:  {cor:"#0C2A44", svg:'<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'},
  etapa:    {cor:"#4f6b8a", svg:'<path d="M5 12h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'},
  ganho:    {cor:"#2e7d4f", svg:'<path d="m5 12.5 4.2 4L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'},
  perdido:  {cor:"#b14a4a", svg:'<path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'},
  nota:     {cor:"#a5691e", svg:'<path d="M6 4h9l3 3v13H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 11h6M9 15h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
  documento:{cor:"#686868", svg:'<path d="M16 8.5 9.8 14.7a2 2 0 0 1-2.8-2.8l6.9-6.9a3.5 3.5 0 0 1 5 5L12 17a5 5 0 0 1-7-7l5.7-5.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
  dados:    {cor:"#4f6b8a", svg:'<path d="M12 4v16M16 7.5c-1-1-2.4-1.5-4-1.5-2.2 0-4 1-4 2.8 0 4 8 2 8 6.2 0 1.8-1.8 3-4 3-1.8 0-3.3-.6-4.3-1.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
  temperatura:{cor:"#c2410c", svg:'<path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="17.5" r="1.8" fill="currentColor"/>'},
  tarefa_excluida:{cor:"#b14a4a", svg:'<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'},
  tarefa_editada:{cor:"#686868", svg:'<path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'}
};
function iconeLinhaTempo(it){
  var v = (it.tipo==="tarefa" || it.tipo==="feito") ? canalTarefaVisual(it.canal) : (LT_ICONES[it.tipo] || LT_ICONES.etapa);
  var vazio = it.tipo==="tarefa"; /* agendada = contorno; feita = cheio */
  return '<span class="lt-ic'+(vazio?' lt-ic-vazio':'')+'" style="--lt-cor:'+v.cor+';"><svg viewBox="0 0 24 24" aria-hidden="true">'+v.svg+'</svg></span>';
}
function cicloVendaLead(lead){
  var hoje = new Date().toISOString();
  var etapas = eventosDoLead(lead.id).filter(function(e){ return e.tipo==="etapa" && e.dados; }).sort(function(a,b){ return new Date(a.criado_em)-new Date(b.criado_em); });
  /* tempo em cada etapa: só dá para medir a partir das mudanças registradas */
  var tempos = [], ini = lead.criado_em, atual = etapas.length && etapas[0].dados.de ? etapas[0].dados.de : null;
  etapas.forEach(function(e){ if(atual && ini) tempos.push({etapa: atual, dias: diasEntre(ini, e.criado_em)}); atual = e.dados.para; ini = e.criado_em; });
  var feitos = tarefasDoLead(lead.id).filter(function(t){ return t.status==="Concluída"; }).length;
  var resumo;
  if(lead.data_ganho) resumo = '<b>Fechou em '+diasEntre(lead.criado_em, lead.data_ganho+"T12:00:00")+' dia(s)</b> · entrou em '+fmtDateISO(lead.criado_em)+', ganho em '+fmtDateISO(lead.data_ganho);
  else if(lead.etapa==="Perdido") resumo = '<b>Perdido</b> depois de '+diasEntre(lead.criado_em, lead.etapa_atualizada_em||hoje)+' dia(s) no funil';
  else resumo = '<b>'+diasEntre(lead.criado_em, hoje)+' dia(s) no funil</b> · em '+escapeHtml(lead.etapa||"—")+(lead.etapa_atualizada_em? ' há '+diasEntre(lead.etapa_atualizada_em, hoje)+' dia(s)' : '');
  return '<div class="lt-ciclo">'+resumo+' · '+feitos+' contato(s) feito(s)'+
    (tempos.length? '<div class="lt-etapas">'+tempos.map(function(t){ return '<span class="lt-chip">'+escapeHtml(t.etapa)+' <b>'+t.dias+'d</b></span>'; }).join("")+'</div>' : '')+
  '</div>';
}
function linhaDoTempoHtml(lead){
  garantirEstiloLinhaTempo();
  var itens = linhaDoTempoLead(lead);
  return '<div class="side-panel-section">'+
    '<h4>Linha do tempo</h4>'+
    cicloVendaLead(lead)+
    '<div class="lt-lista">'+itens.map(function(it){
      return '<div class="lt-item">'+iconeLinhaTempo(it)+
        '<div class="lt-corpo"><div class="lt-tit">'+escapeHtml(it.titulo)+'</div>'+
        (it.detalhe? '<div class="lt-det">'+escapeHtml(it.detalhe)+'</div>' : '')+
        '<div class="lt-meta">'+fmtDateTime(it.quando)+(it.autor? ' · '+escapeHtml(it.autor) : '')+'</div></div></div>';
    }).join("")+'</div>'+
    (eventosDoLead(lead.id).length? '' : '<div class="muted" style="font-size:11.5px;margin-top:6px;">Mudanças de etapa, temperatura e valor passam a ser registradas a partir de 03/11/2026.</div>')+
  '</div>';
}
function garantirEstiloLinhaTempo(){
  if(document.getElementById("lt-css")) return;
  var st = document.createElement("style"); st.id = "lt-css";
  st.textContent =
    ".lt-ciclo{font-size:12.5px;line-height:1.5;padding:9px 11px;border-radius:10px;background:var(--accent-blue-bg);color:var(--text);margin-bottom:12px;}"+
    ".lt-etapas{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;}"+
    ".lt-chip{font-size:11.5px;padding:2px 8px;border-radius:999px;background:var(--surface);border:1px solid var(--line);}"+
    ".lt-lista{position:relative;padding-left:2px;}"+
    ".lt-lista::before{content:'';position:absolute;left:13px;top:6px;bottom:6px;width:2px;background:var(--line);}"+
    ".lt-item{position:relative;display:flex;gap:11px;padding:0 0 14px 0;}"+
    ".lt-item:last-child{padding-bottom:0;}"+
    ".lt-ic{position:relative;z-index:1;flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--lt-cor);color:#fff;box-shadow:0 0 0 3px var(--surface);}"+
    ".lt-ic svg{width:14px;height:14px;}"+
    ".lt-ic-vazio{background:var(--surface);color:var(--lt-cor);border:2px solid var(--lt-cor);}"+
    ".lt-corpo{min-width:0;padding-top:3px;}"+
    ".lt-tit{font-size:13px;font-weight:600;color:var(--text);line-height:1.35;overflow-wrap:anywhere;}"+
    ".lt-det{font-size:12.5px;color:var(--text);opacity:.85;margin-top:1px;white-space:pre-wrap;overflow-wrap:anywhere;}"+
    ".lt-meta{font-size:11.5px;color:var(--text-soft);margin-top:2px;}";
  document.head.appendChild(st);
}

/* ===== Idades das vidas (cotação) — campo de "chips", estilo Pipedrive ===== */
function normalizarIdades(v){
  if(!v) return [];
  if(typeof v==="string"){ try{ v = JSON.parse(v); }catch(e){ v = v.split(/[,;\s]+/); } }
  if(!Array.isArray(v)) return [];
  return v.map(function(x){ return parseInt(x,10); }).filter(function(n){ return !isNaN(n) && n>=0 && n<=120; });
}
function faixaDaIdade(idade){
  for(var i=0;i<ANS_BANDS.length;i++){ if(idade<=ANS_BANDS[i].max) return ANS_BANDS[i].label; }
  return null;
}
function resumoFaixas(idades){
  var cont = {};
  idades.forEach(function(i){ var f = faixaDaIdade(i)||"—"; cont[f]=(cont[f]||0)+1; });
  return ANS_BANDS.map(function(b){ return cont[b.label]? b.label+" ("+cont[b.label]+")" : null; }).filter(Boolean).join(" · ");
}
function idadesChipsHtml(idades, removivel){
  return idades.map(function(idade, i){
    return '<span class="op-idade-chip" title="Faixa ANS: '+escapeHtml(faixaDaIdade(idade)||"—")+'">'+idade+' anos'+
      (removivel? '<button type="button" class="op-idade-x" data-rm-idade="'+i+'" aria-label="Remover idade">&times;</button>' : '')+'</span>';
  }).join("");
}
function idadesFieldHtml(valor){
  var idades = normalizarIdades(valor);
  return '<div class="field op-idades-field"><label>Idades das vidas</label>'+
    '<div class="op-idades-box" id="l-idades-box">'+
      '<div class="op-idades-chips" id="l-idades-chips">'+idadesChipsHtml(idades,true)+'</div>'+
      '<div class="op-idades-add"><input id="l-idade-input" type="text" inputmode="numeric" placeholder="Idade (ex: 34) ou várias: 34, 32, 8">'+
      '<button type="button" class="btn btn-sm" id="l-idade-add">+ adicionar</button></div>'+
    '</div>'+
    '<span class="muted op-idades-resumo" id="l-idades-resumo">'+(idades.length? idades.length+' vida(s) · '+resumoFaixas(idades) : 'Adicione uma idade por vida desta cotação — 3, 4, 20 vidas, o que for.')+'</span>'+
    '<input type="hidden" id="l-idades-json" value="'+escapeHtml(JSON.stringify(idades))+'">'+
  '</div>';
}
function wireIdadesField(){
  var box = document.getElementById("l-idades-box"); if(!box) return;
  var hidden = document.getElementById("l-idades-json");
  var input = document.getElementById("l-idade-input");
  var chips = document.getElementById("l-idades-chips");
  var resumo = document.getElementById("l-idades-resumo");
  var vidas = document.getElementById("l-vidas");
  var hint = document.getElementById("l-vidas-hint");
  var idades = normalizarIdades(hidden.value);
  function pintar(){
    hidden.value = JSON.stringify(idades);
    chips.innerHTML = idadesChipsHtml(idades, true);
    resumo.textContent = idades.length? idades.length+" vida(s) · "+resumoFaixas(idades) : "Adicione uma idade por vida desta cotação — 3, 4, 20 vidas, o que for.";
    if(vidas && idades.length){ vidas.value = idades.length; if(hint) hint.textContent = "calculado pelas idades"; }
    else if(hint){ hint.textContent = ""; }
  }
  function adicionar(){
    var novas = normalizarIdades(input.value);
    if(!novas.length){ input.focus(); return; }
    idades = idades.concat(novas); input.value = ""; pintar(); input.focus();
  }
  document.getElementById("l-idade-add").addEventListener("click", adicionar);
  input.addEventListener("keydown", function(e){
    if(e.key==="Enter"||e.key===","){ e.preventDefault(); adicionar(); }
    else if(e.key==="Backspace" && !input.value && idades.length){ idades.pop(); pintar(); }
  });
  chips.addEventListener("click", function(e){
    var b = e.target.closest("[data-rm-idade]"); if(!b) return;
    idades.splice(parseInt(b.getAttribute("data-rm-idade"),10),1); pintar();
  });
  pintar();
}
/* Salva o negócio; se o banco ainda não tiver as colunas novas, salva o resto e avisa. */
var LEAD_CAMPOS_NOVOS = ["email","telefone","idades","temperatura"];
async function salvarLead(existing, data){
  async function tentar(d){
    if(existing){ return await sb.from("leads").update(d).eq("id", existing.id).select(); }
    d.criado_por = currentUser();
    return await sb.from("leads").insert(d).select();
  }
  var r = await tentar(Object.assign({}, data));
  if(r.error && /column|schema cache/i.test(r.error.message||"") && LEAD_CAMPOS_NOVOS.some(function(c){ return (r.error.message||"").indexOf(c)>=0; })){
    var semNovos = Object.assign({}, data); LEAD_CAMPOS_NOVOS.forEach(function(c){ delete semNovos[c]; });
    r = await tentar(semNovos);
    if(!r.error) toast("Salvo, mas e-mail, telefone e idades precisam da atualização do banco (SQL).");
  } else if(!r.error){ toast(existing? "Atualizado." : "Salvo."); }
  if(r.error){ console.error(r.error); toast("Erro ao salvar: "+r.error.message); return null; }
  await reload("leads");
  return existing ? existing.id : (r.data && r.data[0] && r.data[0].id);
}
function soDigitos(s){ return String(s||"").replace(/\D/g,""); }
function linkWhatsApp(tel){
  var d = soDigitos(tel); if(!d) return null;
  if(d.length<=11) d = "55"+d;
  return "https://wa.me/"+d;
}
/* ===== Documentos do negócio (propostas, cotações) — bucket "leads" ===== */
function anexosDoLead(leadId){ return (state.lead_anexos||[]).filter(function(a){ return a.lead_id===leadId; }); }
function fmtTamanho(b){ if(!b) return ""; if(b<1024) return b+" B"; if(b<1048576) return Math.round(b/1024)+" KB"; return (b/1048576).toFixed(1).replace(".",",")+" MB"; }
async function enviarAnexosLead(leadId, files){
  if(!files || !files.length) return;
  var ok = 0;
  for(var i=0;i<files.length;i++){
    var f = files[i];
    if(f.size > 25*1024*1024){ toast("“"+f.name+"” passa de 25 MB."); continue; }
    var seguro = f.name.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9._-]+/g,"-");
    var path = leadId+"/"+Date.now()+"-"+seguro;
    toast("Enviando "+f.name+"…");
    var up = await sb.storage.from("leads").upload(path, f, {upsert:false, contentType: f.type||undefined});
    if(up.error){ console.error(up.error); toast("Erro ao enviar arquivo: "+up.error.message); continue; }
    var ins = await sb.from("lead_anexos").insert({lead_id: leadId, nome_arquivo: f.name, path: path, tamanho: f.size, tipo: f.type||null, criado_por: currentUser()});
    if(ins.error){ console.error(ins.error); toast("Arquivo enviado, mas não registrado: "+ins.error.message); continue; }
    ok++;
  }
  if(ok){ toast(ok===1? "Documento anexado." : ok+" documentos anexados."); await reload("lead_anexos"); }
}
async function abrirAnexoLead(path){
  var w = window.open("", "_blank");
  var r = await sb.storage.from("leads").createSignedUrl(path, 3600);
  if(r.error || !r.data){ if(w) w.close(); toast("Erro ao gerar link do arquivo."); return; }
  if(w) w.location = r.data.signedUrl; else window.location.href = r.data.signedUrl;
}
async function removerAnexoLead(anexo){
  if(!confirm("Remover o documento “"+anexo.nome_arquivo+"”?")) return false;
  await sb.storage.from("leads").remove([anexo.path]);
  return await dbDelete("lead_anexos", anexo.id);
}

/* ===== Cadastro rápido por texto (no estilo do Kota.ai do Koter) =====
   Cole a mensagem do cliente ("Padaria Sol, 3 vidas, 34, 31 e 2 anos, quer Amil, 11 99999-0000")
   e o sistema preenche o formulário. Tudo por regras locais: nada sai do navegador. */
var OPERADORA_APELIDOS = [
  ["SulAmérica", /sul\s*am[eé]rica/i], ["NotreDame", /notre\s*dame|hapvida/i], ["Prevent Sênior", /prevent/i],
  ["MedSênior", /med\s*s[eê]nior/i], ["Care Plus", /care\s*plus/i], ["Porto Seguro", /\bporto\b/i],
  ["São Cristóvão", /s[aã]o\s*crist[oó]v[aã]o/i], ["Bradesco", /bradesco/i], ["Amil", /\bamil\b/i],
  ["Omint", /\bomint\b/i], ["Alice", /\balice\b/i], ["Ever", /\bever\b/i]
];
var PALAVRAS_EMPRESA = /\b(ltda|me|eireli|epp|s\/?a|padaria|cl[ií]nica|consult[oó]rio|escrit[oó]rio|loja|restaurante|comércio|comercio|consultoria|ind[uú]stria|transportes?|construtora|imobili[aá]ria|engenharia|servi[cç]os|distribuidora|academia|farm[aá]cia|odontologia|advogados|contabilidade|empresa|grupo|instituto)\b/i;
function interpretarPedido(texto){
  var t = " "+String(texto||"").replace(/\s+/g," ").trim()+" ", r = {achados:[]};
  if(!t.trim()) return r;
  var m = t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/); if(m){ r.email = m[0]; t = t.replace(m[0]," "); }
  m = t.match(/(\+?55\s*)?\(?\b\d{2}\)?\s*9?\s?\d{4}[-\s.]?\d{4}\b/); if(m){ r.telefone = m[0].trim(); t = t.replace(m[0]," "); }
  m = t.match(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/); if(m){ r.cnpj = m[0]; t = t.replace(m[0]," "); }
  m = t.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i);
  if(m){ var antesV = t.slice(Math.max(0, t.indexOf(m[0])-25), t.indexOf(m[0]));
    if(/(hoje|atual|pag(a|am|amos)|gast(a|am))/i.test(antesV)) r.valorAtual = parseMoneyBR(m[1]); else r.valor = parseMoneyBR(m[1]);
    t = t.replace(m[0]," "); }
  m = t.match(/\b(\d{1,3})\s*(vidas?|pessoas|funcion[aá]rios|colaboradores|benefici[aá]rios)\b/i); if(m){ r.vidas = parseInt(m[1],10); if(/funcion|colabor/i.test(m[2])) r.tipo = "PME"; t = t.replace(m[0]," "); }
  /* idades: "34 anos", listas "34, 31 e 2", "bebê de 8 meses" */
  var idades = [];
  t = t.replace(/\b(\d{1,2})\s*(meses|m[eê]s)\b/gi, function(){ idades.push(0); return " "; });
  var trecho = t.match(/(?:idades?|anos|de)\s*[:\-]?\s*((?:\d{1,2}\s*(?:anos?)?\s*(?:,|e|\/|;)\s*)*\d{1,2}\s*(?:anos?)?)/gi) || [];
  var lista = t.match(/\b\d{1,2}(?:\s*(?:,|\be\b|\/|;)\s*\d{1,2}){1,}\b/g) || [];
  trecho.concat(lista).forEach(function(seg){ (seg.match(/\b\d{1,2}\b/g)||[]).forEach(function(n){ idades.push(parseInt(n,10)); }); });
  (t.match(/\b(\d{1,2})\s*anos?\b/gi)||[]).forEach(function(s){ idades.push(parseInt(s,10)); });
  /* tira duplicatas causadas por padrões sobrepostos, mantendo a ordem do texto */
  var vistos = {}, ordem = [];
  (t.match(/\b\d{1,2}\b/g)||[]).forEach(function(n){ var v = parseInt(n,10); if(idades.indexOf(v)>=0){ vistos[v] = (vistos[v]||0)+1; ordem.push(v); } });
  if(ordem.length){ idades = ordem.concat(idades.filter(function(v){ return v===0; })); }
  r.idades = idades.filter(function(v){ return v>=0 && v<=99; });
  var achadas = OPERADORA_APELIDOS.map(function(p){ var i = t.search(p[1]); return i>=0 ? {nome:p[0], re:p[1], i:i} : null; }).filter(Boolean).sort(function(a,b){ return a.i-b.i; });
  achadas.forEach(function(op){
    var antes = t.slice(Math.max(0, op.i-30), op.i).split(/[,.;!?]/).pop();
    if(/(hoje|atual|atualmente|pag(a|am|amos)|est(á|a|ão|ao)\s+n[ao]|tem\s+(o\s+)?plano)/i.test(antes)){ if(!r.planoAtual) r.planoAtual = op.nome; return; }
    if(r.operadora){ r.alternativas = (r.alternativas||[]).concat(op.nome); return; }
    r.operadora = op.nome;
    var mm = t.slice(op.i).match(op.re);
    var depois = t.slice(op.i+mm[0].length).match(/^\s*((?:black|platinum|one|ouro|prata|bronze|s\s?\d{3}|\d{3}|cl[aá]ssico|especial|executivo|conforto|exclusivo|top|max|mais|qp|qc|r1|enfermaria|apartamento|\s)+)/i);
    if(depois && depois[1].trim()) r.categoria = (op.nome+" "+depois[1].trim().replace(/\s+/g," ")).replace(/\b\w/g, function(c){ return c.toUpperCase(); });
  });
  if(/cons[oó]rcio/i.test(t)) r.produto = "Consórcio";
  else if(/seguro de vida|\bvida em grupo\b/i.test(t)) r.produto = "Vida";
  else r.produto = "Saúde";
  m = t.match(/\bem\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ú]+)*)/); if(m) r.cidade = m[1];
  if(r.tipo==="PME" || /\b(pme|cnpj|mei|empresa|funcion[aá]rios|colaboradores|s[oó]cios)\b/i.test(t) || r.cnpj) r.tipo = "PME";
  else if(/\b(ades[aã]o|entidade|profiss[aã]o|conselho|sindicato)\b/i.test(t)) r.tipo = "Adesão";
  else if(/\b(fam[ií]lia|individual|pf|pessoa f[ií]sica|esposa|marido|filh[oa]s?)\b/i.test(t)) r.tipo = "Individual/Familiar";
  m = t.match(/\b(?:contato|respons[aá]vel|falar com|com a|com o)\s*:?\s+([A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+(?:\s+[A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+)?)/i); if(m && !/^(a|o)$/i.test(m[1])) r.nome = m[1];
  m = t.match(/fam[ií]lia\s+d[aoe]\s+([A-ZÁÉÍÓÚÂÊÔÇ][\wÀ-ú]+(?:\s+[A-ZÁÉÍÓÚÂÊÔÇ][\wÀ-ú]+)?)/);
  if(m) r.nome = m[1];
  var PROIBIDAS = /\b(oi|ol[aá]|bom|boa|dia|tarde|noite|quer|precisa|cota[çc][aã]o|plano|cons[oó]rcio|im[oó]vel|ve[ií]culo|seguro|vida|vidas|idades?|anos|hoje|contato|cnpj|em|pagam|para|ela|ele|filho|filha|beb[eê])\b/i;
  String(texto||"").replace(/^(oi|ol[aá]|bom dia|boa tarde|boa noite)[!,.\s]*/i,"").split(/[,;:\n!?]| - /).some(function(seg){
    seg = seg.trim(); if(!seg || /@/.test(seg)) return false;
    if(/\d/.test(seg) || seg.length>60){ var so = seg.match(/^([A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+){0,3})\s+(quer|precisa|procura|gostaria|tem)\b/); if(so && !r.nome && !PALAVRAS_EMPRESA.test(so[1])) r.nome = so[1]; return false; }
    if(OPERADORA_APELIDOS.some(function(p){ return p[1].test(seg); }) || /fam[ií]lia/i.test(seg)) return false;
    if(PALAVRAS_EMPRESA.test(seg)){ if(!r.empresa) r.empresa = seg; return false; }
    var nm = seg.match(/^([A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÁÉÍÓÚÂÊÔÇ][a-zà-ú]+){0,3})\b/);
    if(nm && !PROIBIDAS.test(nm[1]) && !r.nome){ r.nome = nm[1]; }
    return !!(r.nome && r.empresa);
  });
  if(r.tipo==="PME" && r.nome && !r.empresa && PALAVRAS_EMPRESA.test(r.nome)){ r.empresa = r.nome; r.nome = undefined; }
  return r;
}
function preencherLeadComPedido(r){
  var feitos = [];
  function pora(id, v, rotulo){ var el = document.getElementById(id); if(!el || v==null || v==="") return; if(el.value && el.value.trim()) return; el.value = v; feitos.push(rotulo); }
  pora("l-nome", r.nome, "contato"); pora("l-empresa", r.empresa, "empresa"); pora("l-telefone", r.telefone, "telefone"); pora("l-email", r.email, "e-mail");
  if(r.valor){ pora("l-valor", moneyDisplay(r.valor), "valor"); }
  var prod = document.getElementById("l-produto"); if(prod && r.produto && r.produto!=="Saúde"){ prod.value = r.produto; feitos.push("produto"); }
  if(r.operadora){
    var sel = document.getElementById("l-operadora");
    if(sel && !sel.value){ sel.value = OPERADORAS.indexOf(r.operadora)>=0 ? r.operadora : "Outros"; sel.dispatchEvent(new Event("change")); feitos.push(r.operadora); }
  }
  pora("l-categoria-plano", r.categoria, "plano");
  if(r.idades && r.idades.length){
    var inp = document.getElementById("l-idade-input"), add = document.getElementById("l-idade-add");
    if(inp && add){ inp.value = r.idades.join(", "); add.click(); feitos.push(r.idades.length+" idade(s)"); }
  } else if(r.vidas){ pora("l-vidas", r.vidas, r.vidas+" vidas"); }
  var extras = [r.tipo? "Tipo: "+r.tipo : "", r.planoAtual? "Plano atual: "+r.planoAtual : "", r.valorAtual? "Paga hoje: "+fmtMoney(r.valorAtual)+"/mês" : "", r.alternativas? "Também citou: "+r.alternativas.join(", ") : "", r.cidade? "Cidade: "+r.cidade : "", r.cnpj? "CNPJ: "+r.cnpj : "", (r.vidas && r.idades && r.idades.length && r.vidas!==r.idades.length)? "Cliente falou em "+r.vidas+" vidas" : ""].filter(Boolean);
  var obs = document.getElementById("l-obs"), txt = document.getElementById("l-rapido-texto");
  if(obs && txt && txt.value.trim()){
    obs.value = [obs.value.trim(), extras.join(" · "), "Pedido do cliente: "+txt.value.trim()].filter(Boolean).join("\n");
    if(extras.length) feitos.push(extras.join(", ").toLowerCase());
  }
  return feitos;
}
function cadastroRapidoHtml(){
  return '<div class="op-rapido">'+
    '<div class="op-rapido-head"><span class="op-rapido-ic" aria-hidden="true">✦</span><b>Cadastro rápido</b><span class="muted">cole a mensagem do cliente e o sistema preenche</span></div>'+
    '<textarea id="l-rapido-texto" rows="2" placeholder="Ex.: Padaria Sol, 3 vidas: 34, 31 e 2 anos, quer Amil Black, em São Paulo, 11 98888-7777"></textarea>'+
    '<div class="op-rapido-foot"><span class="muted" id="l-rapido-res"></span><button type="button" class="btn btn-sm btn-primary" id="l-rapido-btn">Preencher</button></div>'+
  '</div>';
}
function wireCadastroRapido(){
  var b = document.getElementById("l-rapido-btn"), t = document.getElementById("l-rapido-texto"), res = document.getElementById("l-rapido-res");
  if(!b || !t) return;
  b.onclick = function(){
    if(!t.value.trim()){ t.focus(); return; }
    var feitos = preencherLeadComPedido(interpretarPedido(t.value));
    res.textContent = feitos.length ? "Preenchido: "+feitos.join(" · ")+". Confira antes de salvar." : "Não reconheci dados novos. Preencha abaixo.";
  };
  t.addEventListener("keydown", function(e){ if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){ e.preventDefault(); b.click(); } });
}

function leadFormHtml(l){
  l=l||{etapa:"Qualificação",produto:"Saúde",vendedor:"Henrique"};
  var operadoraAtual = l.operadora && OPERADORAS.indexOf(l.operadora)===-1 ? "Outros" : (l.operadora||"");
  var operadoraOutrosValor = (l.operadora && OPERADORAS.indexOf(l.operadora)===-1) ? l.operadora : "";
  return (l.id? '' : cadastroRapidoHtml())+'<div class="field row2"><div class="field"><label>Nome do contato</label><input id="l-nome" value="'+escapeHtml(l.nome||"")+'"></div><div class="field"><label>Empresa</label><input id="l-empresa" value="'+escapeHtml(l.empresa||"")+'"></div></div>'+
  '<div class="field row2"><div class="field"><label>Telefone / WhatsApp</label><input id="l-telefone" type="tel" inputmode="tel" value="'+escapeHtml(l.telefone||"")+'" placeholder="(11) 99999-9999"></div><div class="field"><label>E-mail</label><input id="l-email" type="email" value="'+escapeHtml(l.email||"")+'" placeholder="nome@empresa.com.br"></div></div>'+
  idadesFieldHtml(l.idades)+
  '<div class="field row2"><div class="field"><label>Produto</label><select id="l-produto">'+PRODUTOS.map(function(p){return '<option'+(l.produto===p?' selected':'')+'>'+p+'</option>';}).join("")+'</select></div><div class="field"><label>Vendedor(a)</label><select id="l-vendedor">'+VENDEDORES.map(function(v){return '<option'+(l.vendedor===v?' selected':'')+'>'+v+'</option>';}).join("")+'</select></div></div>'+
  '<div class="field row2">'+moneyFieldHtml("l-valor", l.valor_estimado, "Valor do negócio (R$)")+'<div class="field"><label>Origem</label><input id="l-origem" value="'+escapeHtml(l.origem||"")+'"></div></div>'+iofBoxHtml("l")+
  '<div class="field row2"><div class="field"><label>Quantidade de vidas</label><input type="number" step="1" min="0" id="l-vidas" value="'+(l.quantidade_vidas||"")+'" placeholder="ex: 4"><span class="muted" id="l-vidas-hint" style="font-size:12px;"></span></div>'+
    '<div class="field"><label>Operadora / plano</label><select id="l-operadora">'+
      '<option value="">—</option>'+
      OPERADORAS.map(function(o){ return '<option'+(operadoraAtual===o?' selected':'')+'>'+o+'</option>'; }).join("")+
    '</select></div></div>'+
  '<div class="field" id="l-operadora-outros-wrap" style="'+(operadoraAtual==="Outros"?"":"display:none;")+'"><label>Qual operadora?</label><input id="l-operadora-outros" value="'+escapeHtml(operadoraOutrosValor)+'"></div>'+
  '<div class="field"><label>Categoria do plano</label><input id="l-categoria-plano" value="'+escapeHtml(l.categoria_plano||"")+'" placeholder="ex: Alice Conforto, SulAmérica Clássico Vital, Amil 700..."></div>'+
  tempSelectHtml("l-temperatura", l.temperatura)+
  '<div class="field"><label>Etapa</label><select id="l-etapa">'+ETAPAS.map(function(e){return '<option'+(l.etapa===e?' selected':'')+'>'+e+'</option>';}).join("")+'</select></div>'+
  '<div class="field" id="l-motivo-perda-wrap" style="'+(l.etapa==="Perdido"?"":"display:none;")+'"><label>Motivo da perda</label><input id="l-motivo-perda" value="'+escapeHtml(l.motivo_perda||"")+'"></div>'+
  '<div class="field"><label>Observações</label><textarea id="l-obs">'+escapeHtml(l.observacoes||"")+'</textarea></div>';
}
function wireLeadFormExtra(){
wireIofBox("l-valor", "l", function(){ var v = function(id){ var e = document.getElementById(id); return e ? e.value : ""; }; return v("l-operadora")+" "+v("l-operadora-outros")+" "+v("l-categoria-plano"); });
  wireIdadesField();
  wireCadastroRapido();
  var sel = document.getElementById("l-operadora");
  var wrap = document.getElementById("l-operadora-outros-wrap");
  if(sel && wrap){
    sel.addEventListener("change", function(){ wrap.style.display = sel.value==="Outros" ? "" : "none"; });
  }
  var etapaSel = document.getElementById("l-etapa");
  var motivoWrap = document.getElementById("l-motivo-perda-wrap");
  if(etapaSel && motivoWrap){
    etapaSel.addEventListener("change", function(){ motivoWrap.style.display = etapaSel.value==="Perdido" ? "" : "none"; });
  }
}
function openLeadModal(existing, onSaved, seed){
  openModal(existing?"Editar oportunidade":"Nova oportunidade", leadFormHtml(existing||seed), async function(closeFn){
    var operadoraSel = document.getElementById("l-operadora").value;
    var operadoraOutros = document.getElementById("l-operadora-outros");
    var operadoraFinal = operadoraSel==="Outros" ? (operadoraOutros? operadoraOutros.value.trim() : "") : operadoraSel;
    var novaEtapa = document.getElementById("l-etapa").value;
    var motivoEl = document.getElementById("l-motivo-perda");
    var data = {
      nome: document.getElementById("l-nome").value.trim(),
      empresa: document.getElementById("l-empresa").value.trim(),
      produto: document.getElementById("l-produto").value,
      vendedor: document.getElementById("l-vendedor").value,
      valor_estimado: parseMoneyBR(document.getElementById("l-valor").value),
      quantidade_vidas: parseInt(document.getElementById("l-vidas").value,10)||null,
      telefone: document.getElementById("l-telefone").value.trim() || null,
      email: document.getElementById("l-email").value.trim() || null,
      idades: normalizarIdades(document.getElementById("l-idades-json").value),
      operadora: operadoraFinal,
      categoria_plano: document.getElementById("l-categoria-plano").value.trim(),
      origem: document.getElementById("l-origem").value.trim(),
      etapa: novaEtapa,
      temperatura: (document.getElementById("l-temperatura")||{}).value || null,
      motivo_perda: novaEtapa==="Perdido" ? (motivoEl? motivoEl.value.trim() : "") : null,
      observacoes: document.getElementById("l-obs").value.trim()
    };
    if(!data.nome && !data.empresa){ toast("Informe nome ou empresa."); return; }
    if(!existing && seed && seed.empresa_id) data.empresa_id = seed.empresa_id;
    if(!existing && seed && seed.cliente_origem_id) data.cliente_origem_id = seed.cliente_origem_id;
    if(novaEtapa==="Ganho" && !(existing && existing.data_ganho)){ data.data_ganho = todayISO(); }
    if(!existing || existing.etapa!==novaEtapa){ data.etapa_atualizada_em = new Date().toISOString(); }
    if(data.idades.length) data.quantidade_vidas = data.idades.length;
    var leadId = await salvarLead(existing, data);
    if(!leadId) return;
    if(existing){
      if(existing.etapa!==novaEtapa) await registrarEventoLead(leadId, "etapa", null, {de: existing.etapa, para: novaEtapa, motivo: data.motivo_perda||null});
      var mud = [];
      if((existing.valor_estimado||0)!==(data.valor_estimado||0)) mud.push("valor "+fmtMoney(existing.valor_estimado||0)+" → "+fmtMoney(data.valor_estimado||0));
      if((existing.operadora||"")!==(data.operadora||"")) mud.push("operadora "+(existing.operadora||"—")+" → "+(data.operadora||"—"));
      if((existing.categoria_plano||"")!==(data.categoria_plano||"")) mud.push("plano "+(existing.categoria_plano||"—")+" → "+(data.categoria_plano||"—"));
      if((existing.quantidade_vidas||0)!==(data.quantidade_vidas||0)) mud.push("vidas "+(existing.quantidade_vidas||0)+" → "+(data.quantidade_vidas||0));
      if(mud.length) await registrarEventoLead(leadId, "dados", "Proposta alterada", {detalhe: mud.join(" · ")});
    }
    if(leadId && novaEtapa==="Ganho" && !(existing && existing.etapa==="Ganho")) celebrarVenda(leadId);
if(leadId && novaEtapa==="Ganho"){ await ensureImplantacao(leadId); }
    closeFn();
    if(onSaved) onSaved(leadId);
    if(novaEtapa==="Perdido" && (!existing || existing.etapa!=="Perdido")){
      var lp = state.leads.filter(function(x){ return x.id===leadId; })[0];
      if(lp && !lp.retomar_em) openRetornoModal(lp);
    }
  });
  wireLeadFormExtra();
}
/* ================= PAINEL DE DETALHES DO NEGÓCIO (funil) ================= */

function contatoLeadHtml(lead){
  var tel = lead.telefone, mail = lead.email, wa = linkWhatsApp(tel);
  return '<div class="side-panel-section">'+
    '<h4>Contato</h4>'+
    '<div class="kv-list">'+
      '<div class="kv-row"><span class="k">Telefone</span><span>'+(tel? escapeHtml(tel) : '<span class="muted">—</span>')+'</span></div>'+
      '<div class="kv-row"><span class="k">E-mail</span><span>'+(mail? '<a class="linklike" href="mailto:'+escapeHtml(mail)+'">'+escapeHtml(mail)+'</a>' : '<span class="muted">—</span>')+'</span></div>'+
    '</div>'+
    '<div class="op-contato-acoes">'+
      (wa? '<a class="btn btn-sm btn-concierge" href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>' : '')+
      (tel? '<a class="btn btn-sm" href="tel:'+soDigitos(tel)+'">Ligar</a>' : '')+
      (mail? '<a class="btn btn-sm" href="mailto:'+escapeHtml(mail)+'">Enviar e-mail</a>' : '')+
      (!tel && !mail? '<button class="linklike" id="panel-add-contato">+ adicionar telefone e e-mail</button>' : '')+
    '</div>'+
  '</div>';
}
function documentosLeadHtml(leadId){
  var anexos = anexosDoLead(leadId);
  return '<div class="side-panel-section">'+
    '<h4>Documentos</h4>'+
    '<label class="op-upload" id="panel-upload-label"><input type="file" id="panel-upload" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt">'+
      '<span><b>+ anexar documento</b><span class="muted">Proposta, cotação, tabela — PDF, imagem, Word ou Excel (até 25 MB). Pode arrastar o arquivo aqui.</span></span></label>'+
    (anexos.length? '<div class="op-anexos">'+anexos.map(function(a){
      return '<div class="op-anexo">'+
        '<span class="op-anexo-ic">'+escapeHtml(((a.nome_arquivo||"").split(".").pop()||"doc").slice(0,4).toUpperCase())+'</span>'+
        '<span class="op-anexo-info"><button class="linklike" data-abrir-anexo="'+escapeHtml(a.path)+'">'+escapeHtml(a.nome_arquivo)+'</button>'+
        '<span class="meta">'+fmtTamanho(a.tamanho)+' · '+fmtDateTime(a.criado_em)+(a.criado_por? ' · '+escapeHtml(String(a.criado_por).split("@")[0]) : '')+'</span></span>'+
        '<button class="iconbtn" data-rm-anexo="'+a.id+'" title="Remover">&times;</button>'+
      '</div>';
    }).join("")+'</div>' : '<div class="empty" style="padding:14px 6px;">Nenhum documento ainda.</div>')+
  '</div>';
}
function wireDocumentosLead(root, leadId){
  var inp = root.querySelector("#panel-upload");
  var label = root.querySelector("#panel-upload-label");
  if(inp){ inp.addEventListener("change", function(){ var fs = Array.prototype.slice.call(inp.files); enviarAnexosLead(leadId, fs).then(function(){ openLeadDetailPanel(leadId); }); }); }
  if(label){
    label.addEventListener("dragover", function(e){ e.preventDefault(); label.classList.add("arrastando"); });
    label.addEventListener("dragleave", function(){ label.classList.remove("arrastando"); });
    label.addEventListener("drop", function(e){ e.preventDefault(); label.classList.remove("arrastando");
      var fs = Array.prototype.slice.call(e.dataTransfer.files||[]); enviarAnexosLead(leadId, fs).then(function(){ openLeadDetailPanel(leadId); }); });
  }
  Array.prototype.forEach.call(root.querySelectorAll("[data-abrir-anexo]"), function(b){ b.onclick = function(){ abrirAnexoLead(b.getAttribute("data-abrir-anexo")); }; });
  Array.prototype.forEach.call(root.querySelectorAll("[data-rm-anexo]"), function(b){
    b.onclick = function(){
      var a = (state.lead_anexos||[]).filter(function(x){ return x.id===b.getAttribute("data-rm-anexo"); })[0];
      if(a) removerAnexoLead(a).then(function(ok){ if(ok) openLeadDetailPanel(leadId); });
    };
  });
}

function closeLeadDetailPanel(){
  var root = document.getElementById("panel-root");
  if(root) root.innerHTML = "";
}
function openLeadDetailPanel(leadId){
  var lead = state.leads.filter(function(l){ return l.id===leadId; })[0];
  var root = document.getElementById("panel-root");
  if(!root) return;
  if(!lead){ root.innerHTML=""; return; }
  var parado = diasParado(lead);
  var etapasStepper = ETAPAS.filter(function(e){ return e!=="Perdido"; });
  var curIdx = etapasStepper.indexOf(lead.etapa);
  var stepperHtml = etapasStepper.map(function(e,idx){
    var cls = lead.etapa===e ? "current" : (curIdx>=0 && idx<curIdx ? "done" : "");
    return '<div class="stage-step '+cls+'" data-panel-etapa="'+e+'">'+e+'</div>';
  }).join("") + '<div class="stage-step'+(lead.etapa==="Perdido"?" current":"")+'" data-panel-etapa="Perdido" style="flex:0 0 84px;'+(lead.etapa==="Perdido"?"":"background:var(--danger-bg);color:var(--danger);border-color:transparent;")+'">Perdido</div>';

  var atividades = tarefasDoLead(leadId);
  var notas = notasDoLead(leadId);
  var agoraISO = new Date().toISOString();

  var body =
    '<div class="side-panel-head">'+
      '<div class="rowflex"><div><h2>'+escapeHtml(lead.nome||lead.empresa||"—")+'</h2><div class="muted">'+escapeHtml(lead.produto||"—")+' · '+escapeHtml(lead.vendedor||"—")+'</div>'+
        (clienteOrigemDoLead(lead)? '<div style="margin-top:6px;"><span class="tag tag-carteira">Cliente da carteira</span> <span class="muted" style="font-size:12.5px;">contrato atual: '+escapeHtml(clienteOrigemDoLead(lead).plano_nome||"—")+' · '+fmtMoney(clienteOrigemDoLead(lead).valor_contrato_total||0)+'/mês</span></div>' : '')+
      '</div><button class="panel-close" id="panel-close">&times;</button></div>'+
      '<div class="rowflex" style="gap:8px;margin-top:10px;align-items:center;"><span class="muted" style="font-size:12px;">Temperatura:</span>'+TEMPERATURAS.slice().reverse().map(function(t){ var on = lead.temperatura===t.k; return '<button type="button" class="btn btn-sm '+(on?'':'btn-ghost')+'" data-panel-temp="'+t.k+'" style="'+(on? 'background:'+t.cor+';border-color:'+t.cor+';color:#fff;' : '')+'"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+(on?'#fff':t.cor)+';margin-right:5px;"></span>'+t.label+'</button>'; }).join("")+'</div>'+
      '<div class="stage-stepper" style="margin-top:12px;">'+stepperHtml+'</div>'+
    '</div>'+
    '<div class="side-panel-body">'+
      contatoLeadHtml(lead)+
      retornoSecaoPainelHtml(lead)+
      '<div class="side-panel-section">'+
        '<h4>Negócio</h4>'+
        '<div class="kv-list">'+
          '<div class="kv-row"><span class="k">Valor</span><span><b>'+fmtMoney(lead.valor_estimado)+'</b></span></div>'+
          (lead.operadora? '<div class="kv-row"><span class="k">Operadora</span><span>'+escapeHtml(lead.operadora)+'</span></div>' : '')+
          (lead.quantidade_vidas? '<div class="kv-row"><span class="k">Vidas</span><span>'+lead.quantidade_vidas+'</span></div>' : '')+
          (normalizarIdades(lead.idades).length? '<div class="kv-row op-kv-idades"><span class="k">Idades</span><span><span class="op-idades-chips">'+idadesChipsHtml(normalizarIdades(lead.idades),false)+'</span><span class="muted op-idades-resumo">'+resumoFaixas(normalizarIdades(lead.idades))+'</span></span></div>' : '')+
          (lead.origem? '<div class="kv-row"><span class="k">Origem</span><span>'+escapeHtml(lead.origem)+'</span></div>' : '')+
          '<div class="kv-row"><span class="k">Parado há</span><span>'+(parado>0? parado+" dia(s)" : "atualizado hoje")+'</span></div>'+
          (lead.etapa==="Perdido" && lead.motivo_perda? '<div class="kv-row"><span class="k">Motivo da perda</span><span>'+escapeHtml(lead.motivo_perda)+'</span></div>' : '')+
          (lead.observacoes? '<div class="kv-row"><span class="k">Observações</span><span>'+escapeHtml(lead.observacoes)+'</span></div>' : '')+
        '</div>'+
        '<div class="rowflex" style="gap:14px;margin-top:4px;"><button class="linklike" id="panel-edit-lead">editar negócio</button>'+(podeExcluirNegocio()? '<button class="linklike" id="panel-excluir-lead" style="color:var(--danger);">excluir negócio</button>' : '')+'</div>'+
      '</div>'+
      documentosLeadHtml(leadId)+
      '<div class="side-panel-section">'+
        '<h4>Atividades</h4>'+
        '<button class="linklike" id="panel-add-atividade">+ nova atividade</button>'+
        (atividades.length? atividades.map(function(t){
          var overdue = t.status!=="Concluída" && t.vencimento_em && t.vencimento_em<agoraISO;
          return '<div class="activity-item">'+
            '<div><span class="k-activity-icon">'+(ATIVIDADE_ICON[t.canal]||"•")+'</span> '+escapeHtml(t.titulo)+
            (t.status==="Concluída"? ' <span class="pill pill-ok">concluída</span>' : (overdue? ' <span class="pill pill-bad">atrasada</span>' : ''))+
            '</div>'+
            '<div class="meta">'+escapeHtml(t.canal||"—")+' · '+fmtDateTime(t.vencimento_em)+(t.status!=="Concluída"? ' · <button class="linklike" data-panel-concluir-tarefa="'+t.id+'">concluir</button>' : '')+' · <button class="linklike" data-panel-editar-tarefa="'+t.id+'">editar / excluir</button></div>'+
          '</div>';
        }).join("") : '<div class="empty">Nenhuma atividade ainda.</div>')+
      '</div>'+
      '<div class="side-panel-section">'+
        '<h4>Notas</h4>'+
        '<textarea id="panel-nota-texto" placeholder="Escreva uma nota sobre este negócio..."></textarea>'+
        '<button class="btn btn-primary" id="panel-add-nota" style="justify-self:start;">Adicionar nota</button>'+
        (notas.length? notas.map(function(n){
          return '<div class="note-item">'+escapeHtml(n.texto)+'<div class="meta">'+escapeHtml(n.autor||"—")+' · '+fmtDateTime(n.criado_em)+'</div></div>';
        }).join("") : '<div class="empty">Nenhuma nota ainda.</div>')+
      '</div>'+
      linhaDoTempoHtml(lead)+
    '</div>';

  root.innerHTML = '<div class="panel-backdrop" id="panel-backdrop"><div class="side-panel">'+body+'</div></div>';
  document.getElementById("panel-close").onclick = closeLeadDetailPanel;
  document.getElementById("panel-backdrop").addEventListener("click", function(e){ if(e.target.id==="panel-backdrop") closeLeadDetailPanel(); });
  document.getElementById("panel-edit-lead").onclick = function(){ openLeadModal(lead, function(id){ openLeadDetailPanel(id||leadId); }); };
  wireRetornoPainel(lead);
  var exBtn = document.getElementById("panel-excluir-lead"); if(exBtn) exBtn.onclick = function(){ excluirNegocioFunil(leadId); };
  Array.prototype.forEach.call(root.querySelectorAll("[data-panel-temp]"), function(b){ b.onclick = function(){ var k = b.getAttribute("data-panel-temp"); setTemperatura(leadId, lead.temperatura===k ? null : k).then(function(ok){ if(ok) openLeadDetailPanel(leadId); }); }; });
  document.getElementById("panel-add-atividade").onclick = function(){ openLeadTarefaModal(lead, function(){ openLeadDetailPanel(leadId); }); };
  var addContato = document.getElementById("panel-add-contato");
  if(addContato) addContato.onclick = function(){ openLeadModal(lead, function(id){ openLeadDetailPanel(id||leadId); }); };
  wireDocumentosLead(root, leadId);
  document.getElementById("panel-add-nota").onclick = function(){
    var txt = document.getElementById("panel-nota-texto").value.trim();
    if(!txt){ toast("Escreva algo antes de salvar a nota."); return; }
    dbInsert("lead_notas", {lead_id: leadId, texto: txt}).then(function(){ openLeadDetailPanel(leadId); });
  };
  Array.prototype.forEach.call(root.querySelectorAll("[data-panel-concluir-tarefa]"), function(btn){
    btn.onclick = function(){ setTarefaStatus(btn.getAttribute("data-panel-concluir-tarefa"), "Concluída").then(function(){ openLeadDetailPanel(leadId); }); };
  });
  Array.prototype.forEach.call(root.querySelectorAll("[data-panel-editar-tarefa]"), function(btn){
    btn.onclick = function(){ abrirEditarTarefaLead(btn.getAttribute("data-panel-editar-tarefa"), function(){ openLeadDetailPanel(leadId); }); };
  });
  Array.prototype.forEach.call(root.querySelectorAll("[data-panel-etapa]"), function(step){
    step.onclick = function(){
      var etapa = step.getAttribute("data-panel-etapa");
      if(etapa===lead.etapa) return;
      requestEtapaChange(leadId, etapa, function(){ openLeadDetailPanel(leadId); }, function(){ openLeadDetailPanel(leadId); });
    };
  });
}

/* ================= EMPRESAS (base migrada do Agendor + novas) =================
   Carrega sob demanda (só ao abrir a aba), porque são milhares de registros. */
var EMP_COLS_EMPRESA = "id,agendor_id,nome,razao_social,cnpj,email,telefone,website,instagram,linkedin,responsavel,categoria,origem,setor,ranking,cep,logradouro,numero,complemento,bairro,cidade,uf,plano_atual,valor_plano_atual,novo_plano,valor_novo_plano,socio_1,socio_2,cnpj_adicional,nome_contato,porte,representante_legal,numero_vidas,beneficiarios,vigencia,coparticipacao,produtos,ultima_atividade,ultima_atividade_em,proxima_atividade,proxima_atividade_em,observacoes,agendor_criado_em,criado_em";
var EMP_COLS_CONTATO = "id,agendor_id,empresa_id,nome,cargo,cpf,email,telefone,aniversario,responsavel,categoria,origem,produtos,observacoes,agendor_criado_em,criado_em";
var EMP_COLS_NEGOCIO = "id,agendor_id,empresa_id,contato_id,empresa_nome,contato_nome,titulo,valor,status,etapa,funil,responsavel,data_inicio,data_fim,motivo_perda,n_vidas,plano_contratado,data_vigencia,informacoes,produtos,agendor_criado_em";
var EMP_POR_PAGINA = 50;
var emp = {carregado:false, carregando:false, erro:null, empresas:[], contatos:[], negocios:[], aba:"empresas",
  f:{busca:"", responsavel:"", categoria:"", porte:"", status:""}, pagina:0};

async function empBuscarTudo(tabela, colunas, ordem){
  var out = [], de = 0, passo = 1000;
  while(true){
    var r = await sb.from(tabela).select(colunas).order(ordem).range(de, de+passo-1);
    if(r.error) throw r.error;
    out = out.concat(r.data||[]);
    if(!r.data || r.data.length < passo) break;
    de += passo;
  }
  return out;
}
async function carregarEmpresas(forcar){
  if(emp.carregando || (emp.carregado && !forcar)) return;
  emp.carregando = true; emp.erro = null;
  if(state.tab==="empresas") render();
  try{
    var res = await Promise.all([
      empBuscarTudo("empresas", EMP_COLS_EMPRESA, "nome"),
      empBuscarTudo("empresa_contatos", EMP_COLS_CONTATO, "nome"),
      empBuscarTudo("empresa_negocios_agendor", EMP_COLS_NEGOCIO, "agendor_criado_em")
    ]);
    emp.empresas = res[0]; emp.contatos = res[1]; emp.negocios = res[2].reverse();
    emp.carregado = true;
  }catch(e){ console.error(e); emp.erro = (e && e.message) || "erro"; }
  emp.carregando = false;
  if(state.tab==="empresas") render();
}
function empSemAcento(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""); }
function empPorId(id){ for(var i=0;i<emp.empresas.length;i++){ if(emp.empresas[i].id===id) return emp.empresas[i]; } return null; }
function empContatosDa(id){ return emp.contatos.filter(function(c){ return c.empresa_id===id; }); }
function empNegociosAgendorDa(id){ return emp.negocios.filter(function(n){ return n.empresa_id===id; }); }
function empLeadsDa(id){ return state.leads.filter(function(l){ return l.empresa_id===id; }); }
function empFmtCNPJ(v){ var d = soDigitos(v); return d.length===14 ? maskCNPJ(d) : (v||""); }
function empOpcoes(lista, campo){
  var vistos = {}; lista.forEach(function(x){ var v = x[campo]; if(v) vistos[v] = (vistos[v]||0)+1; });
  return Object.keys(vistos).sort();
}
function empSelect(id, rotulo, valores, atual, todos){
  return '<div class="field"><label>'+rotulo+'</label><select id="'+id+'"><option value="">'+(todos||"Todos")+'</option>'+
    valores.map(function(v){ return '<option'+(atual===v?' selected':'')+'>'+escapeHtml(v)+'</option>'; }).join("")+'</select></div>';
}
function empCombina(e, q, qd){
  if(empSemAcento(e.nome).indexOf(q)>=0) return true;
  if(e.razao_social && empSemAcento(e.razao_social).indexOf(q)>=0) return true;
  if(e.email && e.email.toLowerCase().indexOf(q)>=0) return true;
  if(e.cidade && empSemAcento(e.cidade).indexOf(q)>=0) return true;
  if(e.nome_contato && empSemAcento(e.nome_contato).indexOf(q)>=0) return true;
  if(qd && qd.length>=3 && (soDigitos(e.cnpj).indexOf(qd)>=0 || soDigitos(e.telefone).indexOf(qd)>=0)) return true;
  return false;
}
function empresasFiltradas(){
  var f = emp.f, q = empSemAcento(f.busca.trim()), qd = soDigitos(f.busca);
  return emp.empresas.filter(function(e){
    if(f.responsavel && e.responsavel!==f.responsavel) return false;
    if(f.categoria && e.categoria!==f.categoria) return false;
    if(f.porte && e.porte!==f.porte) return false;
    if(q && !empCombina(e, q, qd)) return false;
    return true;
  });
}
function contatosFiltrados(){
  var f = emp.f, q = empSemAcento(f.busca.trim()), qd = soDigitos(f.busca);
  return emp.contatos.filter(function(c){
    if(f.responsavel && c.responsavel!==f.responsavel) return false;
    if(q){
      var e = c.empresa_id ? empPorId(c.empresa_id) : null;
      var alvo = empSemAcento(c.nome+" "+(c.email||"")+" "+(c.cargo||"")+" "+(e? e.nome : ""));
      if(alvo.indexOf(q)===-1 && !(qd.length>=3 && soDigitos(c.telefone).indexOf(qd)>=0)) return false;
    }
    return true;
  });
}
function negociosAgendorFiltrados(){
  var f = emp.f, q = empSemAcento(f.busca.trim());
  return emp.negocios.filter(function(n){
    if(f.responsavel && n.responsavel!==f.responsavel) return false;
    if(f.status && n.status!==f.status) return false;
    if(q && empSemAcento((n.titulo||"")+" "+(n.empresa_nome||"")+" "+(n.contato_nome||"")).indexOf(q)===-1) return false;
    return true;
  });
}
function empPaginacaoHtml(total){
  var paginas = Math.max(1, Math.ceil(total/EMP_POR_PAGINA));
  if(emp.pagina>=paginas) emp.pagina = paginas-1;
  var ini = total? emp.pagina*EMP_POR_PAGINA+1 : 0, fim = Math.min(total, (emp.pagina+1)*EMP_POR_PAGINA);
  return '<div class="rowflex emp-paginacao" style="justify-content:space-between;margin-top:12px;">'+
    '<span class="muted">Mostrando '+ini.toLocaleString("pt-BR")+'–'+fim.toLocaleString("pt-BR")+' de '+total.toLocaleString("pt-BR")+'</span>'+
    '<span class="rowflex" style="gap:6px;">'+
      '<button class="btn btn-ghost btn-sm" id="emp-pag-ant"'+(emp.pagina<=0?' disabled':'')+'>‹ Anterior</button>'+
      '<span class="muted">página '+(emp.pagina+1)+' de '+paginas+'</span>'+
      '<button class="btn btn-ghost btn-sm" id="emp-pag-prox"'+(emp.pagina>=paginas-1?' disabled':'')+'>Próxima ›</button>'+
    '</span></div>';
}
function empPagina(lista){ return lista.slice(emp.pagina*EMP_POR_PAGINA, (emp.pagina+1)*EMP_POR_PAGINA); }

function viewEmpresas(){
  if(!emp.carregado){
    if(!emp.carregando && !emp.erro) setTimeout(function(){ carregarEmpresas(); }, 0);
    return '<div class="topbar"><div><h1>Empresas</h1><div class="desc">Base de empresas, pessoas e histórico do Agendor</div></div></div>'+
      '<div class="card"><div class="card-body"><div class="empty">'+(emp.erro? 'Não foi possível carregar as empresas ('+escapeHtml(emp.erro)+'). <button class="linklike" id="emp-recarregar">tentar de novo</button>' : 'Carregando empresas…')+'</div></div></div>';
  }
  var noFunil = state.leads.filter(function(l){ return l.empresa_id; }).length;
  var header = '<div class="topbar"><div><h1>Empresas</h1><div class="desc">'+emp.empresas.length.toLocaleString("pt-BR")+' empresas · '+emp.contatos.length.toLocaleString("pt-BR")+' pessoas · '+emp.negocios.length.toLocaleString("pt-BR")+' negócios do Agendor'+(noFunil? ' · '+noFunil+' já no funil' : '')+'</div></div>'+
    '<div class="rowflex"><button class="btn btn-ghost" id="emp-exportar">Exportar Excel</button><button class="btn btn-primary" id="emp-nova">+ Nova empresa</button></div></div>';
  var abas = '<div class="tabs2">'+
    tabbtn("emp-aba","empresas","Empresas ("+emp.empresas.length.toLocaleString("pt-BR")+")",emp.aba)+
    tabbtn("emp-aba","pessoas","Pessoas ("+emp.contatos.length.toLocaleString("pt-BR")+")",emp.aba)+
    tabbtn("emp-aba","negocios","Negócios do Agendor ("+emp.negocios.length.toLocaleString("pt-BR")+")",emp.aba)+
  '</div>';
  var fonte = emp.aba==="pessoas" ? emp.contatos : (emp.aba==="negocios" ? emp.negocios : emp.empresas);
  var placeholder = emp.aba==="pessoas" ? "Nome, e-mail, telefone ou empresa" : (emp.aba==="negocios" ? "Título, empresa ou contato" : "Nome, razão social, CNPJ, telefone, e-mail ou cidade");
  var filtros = '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar</label><input id="emp-busca" placeholder="'+placeholder+'" value="'+escapeHtml(emp.f.busca)+'"></div>'+
    empSelect("emp-f-resp","Responsável", empOpcoes(fonte,"responsavel"), emp.f.responsavel)+
    (emp.aba==="empresas"? empSelect("emp-f-cat","Categoria", empOpcoes(emp.empresas,"categoria"), emp.f.categoria, "Todas") + empSelect("emp-f-porte","Porte", empOpcoes(emp.empresas,"porte"), emp.f.porte) : '')+
    (emp.aba==="negocios"? empSelect("emp-f-status","Situação", empOpcoes(emp.negocios,"status"), emp.f.status, "Todas") : '')+
    ((emp.f.busca||emp.f.responsavel||emp.f.categoria||emp.f.porte||emp.f.status)? '<button class="linklike" id="emp-limpar" style="padding-bottom:9px;">limpar filtros</button>' : '')+
  '</div>';
  var corpo = emp.aba==="pessoas" ? viewEmpPessoas() : (emp.aba==="negocios" ? viewEmpNegocios() : viewEmpLista());
  return header + abas + filtros + corpo;
}
function viewEmpLista(){
  var lista = empresasFiltradas();
  if(!lista.length) return '<div class="card"><div class="card-body"><div class="empty">Nenhuma empresa encontrada com esses filtros.</div></div></div>';
  return '<div class="card"><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th style="min-width:260px;">Empresa</th><th>CNPJ</th><th>Responsável</th><th>Telefone</th><th>Cidade</th><th>Vidas</th><th>Plano atual</th><th></th>'+
    '</tr></thead><tbody>'+
    empPagina(lista).map(function(e){
      var nf = empLeadsDa(e.id).length;
      return '<tr class="rowlink" data-open-empresa="'+e.id+'" style="cursor:pointer;">'+
        '<td><b>'+escapeHtml(e.nome)+'</b>'+(e.razao_social && e.razao_social!==e.nome? '<div class="muted" style="font-size:12px;">'+escapeHtml(e.razao_social)+'</div>' : '')+(nf? ' <span class="tag">'+nf+' no funil</span>' : '')+'</td>'+
        '<td style="white-space:nowrap;">'+escapeHtml(empFmtCNPJ(e.cnpj)||"—")+'</td>'+
        '<td>'+escapeHtml(e.responsavel||"—")+'</td>'+
        '<td style="white-space:nowrap;">'+escapeHtml(e.telefone||"—")+'</td>'+
        '<td>'+escapeHtml(e.cidade? e.cidade+(e.uf? "/"+e.uf : "") : "—")+'</td>'+
        '<td>'+(e.numero_vidas!=null? e.numero_vidas : "—")+'</td>'+
        '<td>'+escapeHtml(e.plano_atual||"—")+'</td>'+
        '<td><button class="linklike" data-emp-criar-negocio="'+e.id+'" style="white-space:nowrap;">+ negócio</button></td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div>'+empPaginacaoHtml(lista.length)+'</div></div>';
}
function viewEmpPessoas(){
  var lista = contatosFiltrados();
  if(!lista.length) return '<div class="card"><div class="card-body"><div class="empty">Nenhuma pessoa encontrada com esses filtros.</div></div></div>';
  return '<div class="card"><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th style="min-width:180px;">Nome</th><th style="min-width:200px;">Empresa</th><th>Cargo</th><th>Telefone</th><th>E-mail</th><th>Responsável</th><th>Origem</th><th></th>'+
    '</tr></thead><tbody>'+
    empPagina(lista).map(function(c){
      var e = c.empresa_id ? empPorId(c.empresa_id) : null;
      return '<tr>'+
        '<td><b>'+escapeHtml(c.nome)+'</b></td>'+
        '<td>'+(e? '<button class="linklike" style="text-align:left;" data-open-empresa="'+e.id+'">'+escapeHtml(e.nome)+'</button>' : '<span class="muted">—</span>')+'</td>'+
        '<td>'+escapeHtml(c.cargo||"—")+'</td>'+
        '<td style="white-space:nowrap;">'+(c.telefone? (linkWhatsApp(c.telefone)? '<a class="linklike" href="'+linkWhatsApp(c.telefone)+'" target="_blank" rel="noopener">'+escapeHtml(c.telefone)+'</a>' : escapeHtml(c.telefone)) : "—")+'</td>'+
        '<td>'+escapeHtml(c.email||"—")+'</td>'+
        '<td>'+escapeHtml(c.responsavel||"—")+'</td>'+
        '<td>'+escapeHtml(c.origem||"—")+'</td>'+
        '<td><button class="linklike" data-emp-negocio-contato="'+c.id+'" style="white-space:nowrap;">+ negócio</button></td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div>'+empPaginacaoHtml(lista.length)+'</div></div>';
}
function empStatusPill(s){
  if(s==="Ganho") return '<span class="pill pill-ok">Ganho</span>';
  if(s==="Perdido") return '<span class="pill pill-bad">Perdido</span>';
  return '<span class="pill pill-warn">'+escapeHtml(s||"—")+'</span>';
}
function viewEmpNegocios(){
  var lista = negociosAgendorFiltrados();
  var soma = function(arr){ return arr.reduce(function(s,n){ return s+(Number(n.valor)||0); },0); };
  var porStatus = function(st){ return lista.filter(function(n){ return n.status===st; }); };
  var tiles = '<div class="tiles">'+
    tile("Em andamento (Agendor)", porStatus("Em andamento").length, fmtMoney(soma(porStatus("Em andamento"))))+
    tile("Ganhos (Agendor)", porStatus("Ganho").length, fmtMoney(soma(porStatus("Ganho"))))+
    tile("Perdidos (Agendor)", porStatus("Perdido").length, fmtMoney(soma(porStatus("Perdido"))))+
  '</div>';
  if(!lista.length) return tiles+'<div class="card"><div class="card-body"><div class="empty">Nenhum negócio encontrado com esses filtros.</div></div></div>';
  return tiles+'<div class="card"><div class="card-head"><h2>Histórico de negócios do Agendor</h2><div class="meta">somente consulta · para trabalhar um deles, use "levar ao funil"</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th>Negócio</th><th>Empresa / contato</th><th>Etapa no Agendor</th><th>Situação</th><th>Valor</th><th>Responsável</th><th>Início</th><th></th>'+
    '</tr></thead><tbody>'+
    empPagina(lista).map(function(n){
      return '<tr>'+
        '<td><b>'+escapeHtml(n.titulo||"—")+'</b>'+(n.plano_contratado? '<div class="muted" style="font-size:12px;">'+escapeHtml(n.plano_contratado)+'</div>' : '')+'</td>'+
        '<td style="min-width:200px;">'+(n.empresa_id? '<button class="linklike" style="text-align:left;" data-open-empresa="'+n.empresa_id+'">'+escapeHtml(n.empresa_nome||"empresa")+'</button>' : escapeHtml(n.empresa_nome||""))+(n.contato_nome? '<div class="muted" style="font-size:12px;">'+escapeHtml(n.contato_nome)+'</div>' : '')+(!n.empresa_nome && !n.contato_nome? '—' : '')+'</td>'+
        '<td>'+escapeHtml(n.etapa||"—")+'</td>'+
        '<td>'+empStatusPill(n.status)+(n.motivo_perda? '<div class="muted" style="font-size:12px;">'+escapeHtml(n.motivo_perda)+'</div>' : '')+'</td>'+
        '<td style="white-space:nowrap;">'+fmtMoney(Number(n.valor)||0)+'</td>'+
        '<td>'+escapeHtml(n.responsavel||"—")+'</td>'+
        '<td style="white-space:nowrap;">'+fmtDateISO(n.data_inicio)+'</td>'+
        '<td>'+(n.status==="Em andamento"? '<button class="linklike" data-emp-levar-funil="'+n.id+'" style="white-space:nowrap;">levar ao funil</button>' : '')+'</td>'+
      '</tr>';
    }).join("")+
    '</tbody></table></div>'+empPaginacaoHtml(lista.length)+'</div></div>';
}

/* ---- ficha da empresa (painel lateral) ---- */
function empKv(k, v){ return (v===null || v===undefined || v==="") ? "" : '<div class="kv-row"><span class="k">'+k+'</span><span style="text-align:right;">'+v+'</span></div>'; }
function openEmpresaPanel(id){
  var e = empPorId(id);
  var root = document.getElementById("panel-root");
  if(!root) return;
  if(!e){ root.innerHTML=""; return; }
  var wa = linkWhatsApp(e.telefone);
  var contatos = empContatosDa(id), negAg = empNegociosAgendorDa(id), leads = empLeadsDa(id);
  var endereco = [e.logradouro, e.numero, e.complemento].filter(Boolean).join(", ");
  var cidade = [e.bairro, e.cidade? e.cidade+(e.uf? "/"+e.uf : "") : ""].filter(Boolean).join(" · ");
  var body =
    '<div class="side-panel-head"><div class="rowflex"><div><h2>'+escapeHtml(e.nome)+'</h2><div class="muted">'+escapeHtml(empFmtCNPJ(e.cnpj)||"sem CNPJ")+(e.responsavel? ' · '+escapeHtml(e.responsavel) : '')+'</div></div><button class="panel-close" id="panel-close">&times;</button></div>'+
      '<div class="rowflex" style="margin-top:12px;gap:8px;">'+
        '<button class="btn btn-primary btn-sm" id="emp-p-negocio">+ Criar negócio no funil</button>'+
        '<button class="btn btn-ghost btn-sm" id="emp-p-editar">Editar empresa</button>'+
      '</div></div>'+
    '<div class="side-panel-body">'+
      '<div class="side-panel-section"><h4>Contato</h4><div class="kv-list">'+
        empKv("Telefone", e.telefone? escapeHtml(e.telefone) : '<span class="muted">—</span>')+
        empKv("E-mail", e.email? '<a class="linklike" href="mailto:'+escapeHtml(e.email)+'">'+escapeHtml(e.email)+'</a>' : '<span class="muted">—</span>')+
        empKv("Falar com", escapeHtml(e.nome_contato||e.representante_legal||""))+
        empKv("Site", e.website? escapeHtml(e.website) : "")+
        empKv("Instagram", escapeHtml(e.instagram||""))+
        empKv("LinkedIn", escapeHtml(e.linkedin||""))+
      '</div><div class="op-contato-acoes">'+
        (wa? '<a class="btn btn-sm btn-concierge" href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>' : '')+
        (e.telefone? '<a class="btn btn-sm" href="tel:'+soDigitos(e.telefone)+'">Ligar</a>' : '')+
        (e.email? '<a class="btn btn-sm" href="mailto:'+escapeHtml(e.email)+'">Enviar e-mail</a>' : '')+
      '</div></div>'+
      '<div class="side-panel-section"><h4>Plano de saúde</h4><div class="kv-list">'+
        empKv("Plano atual", escapeHtml(e.plano_atual||""))+
        empKv("Valor plano atual", escapeHtml(e.valor_plano_atual||""))+
        empKv("Novo plano", escapeHtml(e.novo_plano||""))+
        empKv("Valor novo plano", e.valor_novo_plano!=null? fmtMoney(Number(e.valor_novo_plano)) : "")+
        empKv("Porte", escapeHtml(e.porte||""))+
        empKv("Nº de vidas", e.numero_vidas!=null? String(e.numero_vidas) : "")+
        empKv("Beneficiários", escapeHtml(e.beneficiarios||""))+
        empKv("Vigência", escapeHtml(e.vigencia||""))+
        empKv("Coparticipação", escapeHtml(e.coparticipacao||""))+
      '</div>'+(!(e.plano_atual||e.novo_plano||e.porte||e.numero_vidas!=null||e.beneficiarios||e.vigencia)? '<div class="muted">Sem informações de plano ainda.</div>' : '')+'</div>'+
      '<div class="side-panel-section"><h4>Empresa</h4><div class="kv-list">'+
        empKv("Razão social", escapeHtml(e.razao_social||""))+
        empKv("Sócio I", escapeHtml(e.socio_1||""))+
        empKv("Sócio II", escapeHtml(e.socio_2||""))+
        empKv("Representante legal", escapeHtml(e.representante_legal||""))+
        empKv("+ CNPJ", escapeHtml(e.cnpj_adicional||""))+
        empKv("Endereço", escapeHtml(endereco))+
        empKv("Bairro / cidade", escapeHtml(cidade))+
        empKv("CEP", escapeHtml(e.cep||""))+
        empKv("Categoria", escapeHtml(e.categoria||""))+
        empKv("Origem", escapeHtml(e.origem||""))+
        empKv("Setor", escapeHtml(e.setor||""))+
        empKv("Produtos", escapeHtml(e.produtos||""))+
        empKv("Cadastro", e.agendor_criado_em? fmtDateISO(e.agendor_criado_em)+' <span class="muted">(Agendor)</span>' : fmtDateISO(e.criado_em))+
      '</div>'+(e.observacoes? '<div class="note-item">'+escapeHtml(e.observacoes)+'</div>' : '')+'</div>'+
      (e.ultima_atividade || e.proxima_atividade? '<div class="side-panel-section"><h4>Última atividade no Agendor</h4>'+
        (e.ultima_atividade? '<div class="activity-item"><div>'+escapeHtml(e.ultima_atividade)+'</div><div class="meta">'+fmtDateTime(e.ultima_atividade_em)+'</div></div>' : '')+
        (e.proxima_atividade && e.proxima_atividade!==e.ultima_atividade? '<div class="activity-item"><div>Próxima: '+escapeHtml(e.proxima_atividade)+'</div><div class="meta">'+fmtDateTime(e.proxima_atividade_em)+'</div></div>' : '')+
      '</div>' : '')+
      '<div class="side-panel-section"><h4>Negócios no funil ('+leads.length+')</h4>'+
        (leads.length? leads.map(function(l){
          return '<div class="activity-item"><div><button class="linklike" data-emp-abrir-lead="'+l.id+'">'+escapeHtml(l.nome||l.empresa||"Negócio")+'</button> <span class="tag">'+escapeHtml(l.etapa||"—")+'</span></div><div class="meta">'+escapeHtml(l.produto||"")+' · '+escapeHtml(l.vendedor||"")+' · '+fmtMoney(l.valor_estimado)+'</div></div>';
        }).join("") : '<div class="empty" style="padding:10px 6px;">Nenhum negócio no funil ainda.</div>')+
      '</div>'+
      '<div class="side-panel-section"><h4>Pessoas ('+contatos.length+')</h4>'+
        (contatos.length? contatos.map(function(c){
          var w = linkWhatsApp(c.telefone);
          return '<div class="activity-item"><div><b>'+escapeHtml(c.nome)+'</b>'+(c.cargo? ' <span class="muted">· '+escapeHtml(c.cargo)+'</span>' : '')+'</div><div class="meta">'+
            (c.telefone? (w? '<a class="linklike" href="'+w+'" target="_blank" rel="noopener">'+escapeHtml(c.telefone)+'</a>' : escapeHtml(c.telefone)) : '')+
            (c.email? (c.telefone? ' · ' : '')+escapeHtml(c.email) : '')+
            (!c.telefone && !c.email? 'sem contato' : '')+'</div></div>';
        }).join("") : '<div class="empty" style="padding:10px 6px;">Nenhuma pessoa vinculada.</div>')+
      '</div>'+
      '<div class="side-panel-section"><h4>Histórico do Agendor ('+negAg.length+')</h4>'+
        (negAg.length? negAg.map(function(n){
          return '<div class="activity-item"><div><b>'+escapeHtml(n.titulo||"Negócio")+'</b> '+empStatusPill(n.status)+'</div><div class="meta">'+escapeHtml(n.etapa||"")+' · '+fmtMoney(Number(n.valor)||0)+' · '+escapeHtml(n.responsavel||"")+' · '+fmtDateISO(n.data_inicio)+
            (n.status==="Em andamento"? ' · <button class="linklike" data-emp-levar-funil="'+n.id+'">levar ao funil</button>' : '')+'</div></div>';
        }).join("") : '<div class="empty" style="padding:10px 6px;">Nenhum negócio no Agendor.</div>')+
      '</div>'+
    '</div>';
  root.innerHTML = '<div class="panel-backdrop" id="panel-backdrop"><div class="side-panel">'+body+'</div></div>';
  document.getElementById("panel-close").onclick = closeLeadDetailPanel;
  document.getElementById("panel-backdrop").addEventListener("click", function(ev){ if(ev.target.id==="panel-backdrop") closeLeadDetailPanel(); });
  document.getElementById("emp-p-negocio").onclick = function(){ empCriarNegocio(e); };
  document.getElementById("emp-p-editar").onclick = function(){ openEmpresaModal(e); };
  Array.prototype.forEach.call(root.querySelectorAll("[data-emp-abrir-lead]"), function(b){ b.onclick = function(){ openLeadDetailPanel(b.getAttribute("data-emp-abrir-lead")); }; });
  Array.prototype.forEach.call(root.querySelectorAll("[data-emp-levar-funil]"), function(b){ b.onclick = function(){ empLevarAoFunil(b.getAttribute("data-emp-levar-funil")); }; });
}

/* ---- criar negócio no funil a partir da empresa / pessoa / negócio do Agendor ---- */
function empVendedorPadrao(nome){
  if(nome && VENDEDORES.indexOf(nome)>=0) return nome;
  var eu = currentUserName();
  return (eu && VENDEDORES.indexOf(eu)>=0) ? eu : VENDEDORES[0];
}
function empSeedNegocio(e, extra){
  var c = e ? empContatosDa(e.id)[0] : null;
  var seed = {
    etapa:"Qualificação", produto:"Saúde",
    vendedor: empVendedorPadrao(e && e.responsavel),
    nome: (e && (e.nome_contato || e.representante_legal)) || (c && c.nome) || "",
    empresa: e ? e.nome : "",
    telefone: (e && e.telefone) || (c && c.telefone) || "",
    email: (e && e.email) || (c && c.email) || "",
    quantidade_vidas: e && e.numero_vidas ? e.numero_vidas : null,
    origem: (e && e.origem) || "Base de empresas",
    observacoes: e && e.plano_atual ? "Plano atual: "+e.plano_atual+(e.valor_plano_atual? " ("+e.valor_plano_atual+")" : "") : "",
    empresa_id: e ? e.id : null
  };
  return Object.assign(seed, extra||{});
}
function empAbrirModalNegocio(seed, empresaId){
  openLeadModal(null, function(leadId){
    toast("Negócio criado no Funil Comercial.");
    if(empresaId) openEmpresaPanel(empresaId);
    else if(leadId) openLeadDetailPanel(leadId);
  }, seed);
}
function empCriarNegocio(e){ empAbrirModalNegocio(empSeedNegocio(e), e.id); }
function empCriarNegocioContato(contatoId){
  var c = emp.contatos.filter(function(x){ return x.id===contatoId; })[0]; if(!c) return;
  var e = c.empresa_id ? empPorId(c.empresa_id) : null;
  var seed = empSeedNegocio(e, {nome:c.nome, telefone:c.telefone||(e&&e.telefone)||"", email:c.email||(e&&e.email)||"", vendedor: empVendedorPadrao(c.responsavel || (e&&e.responsavel)), origem: c.origem || (e&&e.origem) || "Base de empresas"});
  if(!e){ seed.empresa = ""; seed.empresa_id = null; }
  empAbrirModalNegocio(seed, e ? e.id : null);
}
function empLevarAoFunil(negocioId){
  var n = emp.negocios.filter(function(x){ return x.id===negocioId; })[0]; if(!n) return;
  var e = n.empresa_id ? empPorId(n.empresa_id) : null;
  var c = n.contato_id ? emp.contatos.filter(function(x){ return x.id===n.contato_id; })[0] : null;
  var obs = ["Trazido do Agendor: "+(n.titulo||""), n.etapa? "Etapa no Agendor: "+n.etapa : "", n.plano_contratado? "Plano: "+n.plano_contratado : "", n.informacoes||""].filter(Boolean).join("\n");
  var seed = empSeedNegocio(e, {
    nome: (c && c.nome) || n.contato_nome || (e && (e.nome_contato||e.representante_legal)) || "",
    empresa: n.empresa_nome || (e && e.nome) || "",
    vendedor: empVendedorPadrao(n.responsavel),
    valor_estimado: Number(n.valor)||null,
    quantidade_vidas: parseInt(n.n_vidas,10) || (e && e.numero_vidas) || null,
    observacoes: obs
  });
  if(c){ seed.telefone = c.telefone || seed.telefone; seed.email = c.email || seed.email; }
  empAbrirModalNegocio(seed, e ? e.id : null);
}

/* ---- cadastrar / editar empresa ---- */
function empresaFormHtml(e){
  e = e || {};
  function inp(id, rot, v, extra){ return '<div class="field"><label>'+rot+'</label><input id="'+id+'" value="'+escapeHtml(v==null?"":v)+'"'+(extra||"")+'></div>'; }
  var resp = TEAM.slice(); if(e.responsavel && resp.indexOf(e.responsavel)<0) resp.push(e.responsavel);
  return '<div class="field row2">'+inp("ef-nome","Nome da empresa *",e.nome)+inp("ef-razao","Razão social",e.razao_social)+'</div>'+
    '<div class="field row2">'+inp("ef-cnpj","CNPJ",empFmtCNPJ(e.cnpj),' inputmode="numeric"')+'<div class="field"><label>Responsável</label><select id="ef-resp"><option value="">—</option>'+resp.map(function(r){ return '<option'+(e.responsavel===r?' selected':'')+'>'+escapeHtml(r)+'</option>'; }).join("")+'</select></div></div>'+
    '<div class="field row2">'+inp("ef-tel","Telefone / WhatsApp",e.telefone,' type="tel"')+inp("ef-email","E-mail",e.email,' type="email"')+'</div>'+
    '<div class="field row2">'+inp("ef-contato","Falar com (nome do contato)",e.nome_contato)+inp("ef-rep","Representante legal",e.representante_legal)+'</div>'+
    '<div class="field row2">'+inp("ef-plano","Plano atual",e.plano_atual)+inp("ef-vplano","Valor plano atual",e.valor_plano_atual)+'</div>'+
    '<div class="field row3">'+inp("ef-vidas","Nº de vidas",e.numero_vidas,' type="number" min="0" step="1"')+
      '<div class="field"><label>Porte</label><select id="ef-porte"><option value="">—</option>'+["02 A 29 VIDAS","30 A 99 VIDAS"].concat(e.porte && ["02 A 29 VIDAS","30 A 99 VIDAS"].indexOf(e.porte)<0? [e.porte] : []).map(function(p){ return '<option'+(e.porte===p?' selected':'')+'>'+escapeHtml(p)+'</option>'; }).join("")+'</select></div>'+
      inp("ef-vig","Vigência",e.vigencia)+'</div>'+
    '<div class="field row3">'+inp("ef-cidade","Cidade",e.cidade)+inp("ef-uf","UF",e.uf,' maxlength="2"')+inp("ef-cat","Categoria",e.categoria||"Cliente em potencial")+'</div>'+
    '<div class="field"><label>Observações</label><textarea id="ef-obs">'+escapeHtml(e.observacoes||"")+'</textarea></div>';
}
function openEmpresaModal(existente){
  openModal(existente? "Editar empresa" : "Nova empresa", empresaFormHtml(existente), async function(fechar){
    function v(id){ var el=document.getElementById(id); return el ? el.value.trim() : ""; }
    var dados = {
      nome: v("ef-nome"), razao_social: v("ef-razao")||null, cnpj: soDigitos(v("ef-cnpj"))||null,
      responsavel: v("ef-resp")||null, telefone: v("ef-tel")||null, email: v("ef-email")||null,
      nome_contato: v("ef-contato")||null, representante_legal: v("ef-rep")||null,
      plano_atual: v("ef-plano")||null, valor_plano_atual: v("ef-vplano")||null,
      numero_vidas: parseInt(v("ef-vidas"),10)||null, porte: v("ef-porte")||null, vigencia: v("ef-vig")||null,
      cidade: v("ef-cidade")||null, uf: (v("ef-uf")||"").toUpperCase()||null, categoria: v("ef-cat")||null,
      observacoes: v("ef-obs")||null
    };
    if(!dados.nome){ toast("Informe o nome da empresa."); return; }
    if(!existente && dados.cnpj){
      var dup = emp.empresas.filter(function(x){ return soDigitos(x.cnpj)===dados.cnpj; })[0];
      if(dup && !confirm("Já existe uma empresa com esse CNPJ (\""+dup.nome+"\"). Cadastrar mesmo assim?")) return;
    }
    var r;
    if(existente){
      dados.atualizado_em = new Date().toISOString();
      r = await sb.from("empresas").update(dados).eq("id", existente.id).select(EMP_COLS_EMPRESA);
    } else {
      dados.criado_por = currentUser();
      r = await sb.from("empresas").insert(dados).select(EMP_COLS_EMPRESA);
    }
    if(r.error){ console.error(r.error); toast("Erro ao salvar: "+r.error.message); return; }
    var salvo = r.data && r.data[0];
    if(salvo){
      if(existente){ emp.empresas = emp.empresas.map(function(x){ return x.id===salvo.id ? salvo : x; }); }
      else { emp.empresas.unshift(salvo); }
    }
    toast(existente? "Empresa atualizada." : "Empresa cadastrada.");
    fechar(); render();
    if(salvo) openEmpresaPanel(salvo.id);
  });
}
function exportarEmpresasExcel(){
  var lista = empresasFiltradas();
  var cab = ["Nome","Razão social","CNPJ","Responsável","Telefone","E-mail","Falar com","Cidade","UF","Categoria","Origem","Porte","Nº vidas","Plano atual","Valor plano atual","Vigência","Coparticipação","Observações"];
  var linhas = lista.map(function(e){ return [e.nome,e.razao_social,empFmtCNPJ(e.cnpj),e.responsavel,e.telefone,e.email,e.nome_contato||e.representante_legal,e.cidade,e.uf,e.categoria,e.origem,e.porte,e.numero_vidas,e.plano_atual,e.valor_plano_atual,e.vigencia,e.coparticipacao,e.observacoes].map(function(x){ return x==null? "" : x; }); });
  var ws = XLSX.utils.aoa_to_sheet([cab].concat(linhas));
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Empresas");
  XLSX.writeFile(wb, "empresas-oneplus-"+todayISO()+".xlsx");
}
function wireEmpresas(){
  if(state.tab!=="empresas") return;
  var rec = document.getElementById("emp-recarregar"); if(rec) rec.onclick = function(){ emp.erro=null; carregarEmpresas(true); };
  var nova = document.getElementById("emp-nova"); if(nova) nova.onclick = function(){ openEmpresaModal(null); };
  var exp = document.getElementById("emp-exportar"); if(exp) exp.onclick = exportarEmpresasExcel;
  Array.prototype.forEach.call(document.querySelectorAll("[data-emp-aba-tab]"), function(t){
    t.onclick = function(){ emp.aba = t.getAttribute("data-emp-aba-tab"); emp.pagina = 0; emp.f.responsavel=""; emp.f.status=""; render(); };
  });
  var busca = document.getElementById("emp-busca");
  if(busca){ busca.oninput = function(){ emp.f.busca = busca.value; emp.pagina = 0; render(); var el=document.getElementById("emp-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }; }
  [["emp-f-resp","responsavel"],["emp-f-cat","categoria"],["emp-f-porte","porte"],["emp-f-status","status"]].forEach(function(p){
    var el = document.getElementById(p[0]); if(el) el.onchange = function(){ emp.f[p[1]] = el.value; emp.pagina = 0; render(); };
  });
  var limpar = document.getElementById("emp-limpar"); if(limpar) limpar.onclick = function(){ emp.f = {busca:"", responsavel:"", categoria:"", porte:"", status:""}; emp.pagina = 0; render(); };
  var ant = document.getElementById("emp-pag-ant"); if(ant) ant.onclick = function(){ if(emp.pagina>0){ emp.pagina--; render(); window.scrollTo(0,0); } };
  var prox = document.getElementById("emp-pag-prox"); if(prox) prox.onclick = function(){ emp.pagina++; render(); window.scrollTo(0,0); };
  Array.prototype.forEach.call(document.querySelectorAll("#main [data-open-empresa]"), function(el){
    el.onclick = function(ev){ if(ev.target.closest("[data-emp-criar-negocio]")) return; openEmpresaPanel(el.getAttribute("data-open-empresa")); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-emp-criar-negocio]"), function(b){
    b.onclick = function(ev){ ev.stopPropagation(); var e = empPorId(b.getAttribute("data-emp-criar-negocio")); if(e) empCriarNegocio(e); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-emp-negocio-contato]"), function(b){ b.onclick = function(){ empCriarNegocioContato(b.getAttribute("data-emp-negocio-contato")); }; });
  Array.prototype.forEach.call(document.querySelectorAll("#main [data-emp-levar-funil]"), function(b){ b.onclick = function(){ empLevarAoFunil(b.getAttribute("data-emp-levar-funil")); }; });
}

/* ================= IMPLANTAÇÃO: troca de plano / valor / vigência =================
   Quando a operadora recusa o contrato (ou o cliente muda de ideia) durante a implantação,
   o negócio continua o mesmo — só muda operadora, plano, valor e vigência. A troca atualiza o
   negócio (e por isso a meta/relatórios), o pré-cadastro e o cliente (se já existir), e fica
   registrada no histórico da implantação (implantacoes.historico_plano). */
var MOTIVOS_TROCA_PLANO = ["Recusa da operadora","Pedido do cliente","Ajuste de valor / tabela","Mudança de vigência","Outro"];
var EDITAM_PLANO_IMPLANTACAO = ["Henrique","Kelly","Alana"];
function podeEditarPlanoImplantacao(){ return EDITAM_PLANO_IMPLANTACAO.indexOf(currentUserName()) >= 0; }
function historicoPlanoDe(leadId){
  var imp = implantacaoDoLead(leadId);
  var h = imp && imp.historico_plano;
  if(typeof h === "string"){ try { h = JSON.parse(h); } catch(e){ h = []; } }
  return Array.isArray(h) ? h : [];
}
function planoNomeDoLead(l){ return [l.operadora, l.categoria_plano].filter(Boolean).join(" — "); }
function resumoPlanoTexto(p){
  return [p.operadora||"sem operadora", p.categoria_plano||"", fmtMoney(p.valor_estimado||0), p.quantidade_vidas? p.quantidade_vidas+" vida(s)" : "", p.vigencia_inicio? "vigência "+fmtDateISO(p.vigencia_inicio) : ""].filter(Boolean).join(" · ");
}
function planoContratadoHtml(lead){
  var hist = historicoPlanoDe(lead.id);
  return '<fieldset style="margin-bottom:12px;"><legend>Plano contratado</legend>'+
    '<div class="kv-list">'+
      '<div class="kv-row"><span class="k">Operadora</span><span>'+escapeHtml(lead.operadora||"—")+'</span></div>'+
      '<div class="kv-row"><span class="k">Plano / categoria</span><span>'+escapeHtml(lead.categoria_plano||"—")+'</span></div>'+
      '<div class="kv-row"><span class="k">Valor mensal do contrato</span><span><b>'+fmtMoney(lead.valor_estimado||0)+'</b></span></div>'+
      '<div class="kv-row"><span class="k">Vidas</span><span>'+(lead.quantidade_vidas||"—")+'</span></div>'+
      '<div class="kv-row"><span class="k">Início de vigência</span><span>'+(lead.vigencia_inicio? fmtDateISO(lead.vigencia_inicio) : "—")+'</span></div>'+
    '</div>'+
    (podeEditarPlanoImplantacao()?
      '<button type="button" class="btn btn-ghost btn-sm" id="im-trocar-plano" style="justify-self:start;">✏️ Alterar operadora, plano, valor ou vigência</button>' :
      '<div class="muted" style="font-size:12px;">Alteração de plano/valor/vigência: só Henrique, Kelly e Alana.</div>')+
    (hist.length? '<div style="margin-top:6px;"><div class="muted" style="font-size:12px;font-weight:700;">Histórico de trocas</div>'+
      hist.slice().reverse().map(function(h){
        return '<div class="activity-item" style="margin-top:4px;"><div><span class="tag">'+escapeHtml(h.motivo||"Troca")+'</span> '+escapeHtml(resumoPlanoTexto(h.de||{}))+' <b>→</b> '+escapeHtml(resumoPlanoTexto(h.para||{}))+'</div>'+
          '<div class="meta">'+fmtDateTime(h.em)+(h.por? ' · '+escapeHtml(String(h.por).split("@")[0]) : '')+(h.obs? ' · '+escapeHtml(h.obs) : '')+'</div></div>';
      }).join("")+'</div>' : '')+
  '</fieldset>';
}
function openTrocaPlanoModal(lead){
  if(!podeEditarPlanoImplantacao()){ toast("Só Henrique, Kelly e Alana podem alterar o plano."); return; }
  var operadoraAtual = lead.operadora && OPERADORAS.indexOf(lead.operadora)===-1 ? "Outros" : (lead.operadora||"");
  var operadoraOutros = (lead.operadora && OPERADORAS.indexOf(lead.operadora)===-1) ? lead.operadora : "";
  var body =
    '<div class="helpbox">Use quando a operadora recusar o contrato ou o cliente mudar de plano. O negócio continua o mesmo: a meta, as vendas do mês e os relatórios passam a usar os valores novos, e a troca fica registrada no histórico.</div>'+
    '<div class="field row2"><div class="field"><label>Nova operadora</label><select id="tp-operadora"><option value="">—</option>'+
      OPERADORAS.map(function(o){ return '<option'+(operadoraAtual===o?' selected':'')+'>'+o+'</option>'; }).join("")+'</select></div>'+
      '<div class="field" id="tp-outros-wrap" style="'+(operadoraAtual==="Outros"?"":"display:none;")+'"><label>Qual operadora?</label><input id="tp-outros" value="'+escapeHtml(operadoraOutros)+'"></div></div>'+
    '<div class="field"><label>Plano / categoria</label><input id="tp-categoria" value="'+escapeHtml(lead.categoria_plano||"")+'" placeholder="ex: Alice Conforto, Amil S750..."></div>'+
    '<div class="field row2">'+moneyFieldHtml("tp-valor", lead.valor_estimado, "Novo valor mensal do contrato (R$)")+
      '<div class="field"><label>Vidas</label><input type="number" min="0" step="1" id="tp-vidas" value="'+(lead.quantidade_vidas||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Início de vigência</label><input type="date" id="tp-vigencia" value="'+escapeHtml((lead.vigencia_inicio||"").slice(0,10))+'"></div>'+
      '<div class="field"><label>Motivo da troca</label><select id="tp-motivo">'+MOTIVOS_TROCA_PLANO.map(function(m){ return '<option>'+m+'</option>'; }).join("")+'</select></div></div>'+
    '<div class="field"><label>Observação (opcional)</label><input id="tp-obs" placeholder="ex: Amil recusou por DLP; fechado Alice com vigência 01/11"></div>';
  openModal("Alterar plano — "+(lead.nome||lead.empresa||"negócio"), body, async function(closeFn){
    var opSel = document.getElementById("tp-operadora").value;
    var operadora = opSel==="Outros" ? document.getElementById("tp-outros").value.trim() : opSel;
    var novo = {
      operadora: operadora || null,
      categoria_plano: document.getElementById("tp-categoria").value.trim() || null,
      valor_estimado: parseMoneyBR(document.getElementById("tp-valor").value),
      quantidade_vidas: parseInt(document.getElementById("tp-vidas").value,10) || null,
      vigencia_inicio: document.getElementById("tp-vigencia").value || null
    };
    var antigo = {operadora: lead.operadora||null, categoria_plano: lead.categoria_plano||null, valor_estimado: lead.valor_estimado||0, quantidade_vidas: lead.quantidade_vidas||null, vigencia_inicio: lead.vigencia_inicio? String(lead.vigencia_inicio).slice(0,10) : null};
    var mudou = Object.keys(novo).some(function(k){ return String(novo[k]==null?"":novo[k]) !== String(antigo[k]==null?"":antigo[k]); });
    if(!mudou){ toast("Nada foi alterado."); return; }
    var btn = document.getElementById("modal-save"); if(btn){ btn.disabled = true; btn.textContent = "Salvando…"; }
    var r = await sb.from("leads").update(novo).eq("id", lead.id);
    if(r.error){
      console.error(r.error);
      if(btn){ btn.disabled = false; btn.textContent = "Salvar alteração"; }
      toast(/vigencia_inicio/.test(r.error.message||"") ? "Falta a atualização do banco (coluna de vigência)." : "Erro ao salvar: "+r.error.message);
      return;
    }
    var entrada = {em: new Date().toISOString(), por: currentUser(), motivo: document.getElementById("tp-motivo").value, obs: document.getElementById("tp-obs").value.trim(), de: antigo, para: novo};
    var imp = implantacaoDoLead(lead.id);
    var hist = historicoPlanoDe(lead.id).concat([entrada]);
    var patchImp = {historico_plano: hist};
    if(imp && imp.pre_cadastro && imp.pre_cadastro.data){
      var pc = JSON.parse(JSON.stringify(imp.pre_cadastro));
      pc.data.plano_nome = planoNomeDoLead(novo) || pc.data.plano_nome;
      pc.data.valor_contrato_total = novo.valor_estimado;
      if(novo.vigencia_inicio) pc.data.vigencia_inicio = novo.vigencia_inicio;
      patchImp.pre_cadastro = pc;
    }
    var ri = imp ? await sb.from("implantacoes").update(patchImp).eq("id", imp.id)
                 : await sb.from("implantacoes").insert(Object.assign({lead_id: lead.id, responsavel: "Kelly", criado_por: currentUser()}, patchImp));
    if(ri.error){ console.error(ri.error); toast("Plano salvo, mas o histórico não gravou: "+ri.error.message); }
    var cli = clienteDoLead(lead.id);
    if(cli){
      var patchCli = {plano_nome: planoNomeDoLead(novo) || cli.plano_nome, valor_contrato_total: novo.valor_estimado};
      if(novo.vigencia_inicio) patchCli.vigencia_inicio = novo.vigencia_inicio;
      var rc = await sb.from("clientes").update(patchCli).eq("id", cli.id);
      if(rc.error) console.error(rc.error);
      await reload("clientes");
    }
    await reload("leads");
    await reload("implantacoes");
    toast("Plano atualizado.");
    closeFn();
    var atualizado = state.leads.filter(function(x){ return x.id===lead.id; })[0];
    if(atualizado) openImplantacaoModal(atualizado);
  }, "Salvar alteração");
  var sel = document.getElementById("tp-operadora"), wrap = document.getElementById("tp-outros-wrap");
  if(sel && wrap) sel.addEventListener("change", function(){ wrap.style.display = sel.value==="Outros" ? "" : "none"; });
}

/* ================= RELATÓRIOS DE VENDAS =================
   Tudo calculado a partir dos negócios do funil que já foram "Ganho" (têm data_ganho).
   Situação de cada venda:
     Ativa          → implantação concluída ou já virou cliente
     Em implantação → ganho, ainda na aba Implantação
     Recusada       → voltou para "Perdido" com motivo de recusa da operadora
     Desistência    → voltou para "Perdido" por outro motivo (ex: "cliente desistiu")
   Comissão (só Henrique e Kelly veem): mesma regra do Financeiro — parcelas cheias
   (params.parcelas_cheias) + vitalício mensal (params.percentual_vitalicio), líquido de imposto. */
var relFiltro = {de:"", ate:"", vendedor:"", produto:"", operadora:"", situacao:""};
var REL_SITUACOES = ["Ativa","Em implantação","Recusada","Desistência"];
function relSituacao(l){
  if(l.etapa==="Perdido") return /recus/i.test(l.motivo_perda||"") ? "Recusada" : "Desistência";
  var imp = implantacaoDoLead(l.id);
  if((imp && imp.concluida) || clienteDoLead(l.id)) return "Ativa";
  return "Em implantação";
}
function relSituacaoPill(s){
  var cls = s==="Ativa" ? "pill-ok" : (s==="Em implantação" ? "pill-warn" : "pill-bad");
  return '<span class="pill '+cls+'">'+s+'</span>';
}
function relVendasTodas(){ return state.leads.filter(function(l){ return !!l.data_ganho; }); }
function relPrimeiroMes(){
  var ds = state.leads.map(function(l){ return l.data_ganho || l.criado_em; }).filter(Boolean).sort();
  return ds.length ? monthKeyFromISO(ds[0]) : todayMonthKey();
}
function relMeses(de, ate){
  var out = [], mk = de, n = 0;
  while(mk <= ate && n < 60){ out.push(mk); mk = monthKeyAdd(mk,1); n++; }
  return out;
}
function relValorContrato(l){
  var cli = clienteDoLead(l.id);
  return (cli && cli.valor_contrato_total) || l.valor_estimado || 0;
}
function relComissao(l){
  var p = state.params || {}, v = relValorContrato(l), liq = 1 - (p.taxa_imposto||0);
  var cli = clienteDoLead(l.id);
  return {
    parcelas: v * (p.parcelas_cheias||3) * liq,
    bonus: ((cli && cli.bonus_parcela4)||0) * liq,
    vitalicio: v * (p.percentual_vitalicio||0) * liq
  };
}
function relVendasFiltradas(){
  var f = relFiltro;
  return relVendasTodas().filter(function(l){
    var mk = monthKeyFromISO(l.data_ganho);
    if(f.de && mk < f.de) return false;
    if(f.ate && mk > f.ate) return false;
    if(f.vendedor && l.vendedor!==f.vendedor) return false;
    if(f.produto && l.produto!==f.produto) return false;
    if(f.operadora && (l.operadora||"—")!==f.operadora) return false;
    if(f.situacao && relSituacao(l)!==f.situacao) return false;
    return true;
  }).sort(function(a,b){ return (b.data_ganho||"") < (a.data_ganho||"") ? -1 : 1; });
}
function relSoma(arr, fn){ return arr.reduce(function(s,x){ return s + (fn(x)||0); }, 0); }
function relAgrupar(arr, chaveFn){
  var m = {}; arr.forEach(function(x){ var k = chaveFn(x) || "—"; (m[k] = m[k] || []).push(x); }); return m;
}
/* Previsão de comissão para um mês: carteira (clientes cadastrados) + vendas ainda em implantação. */
function relPrevisaoMes(mk){
  var carteira = faturamentoDoMes(mk, state.clientes, state.params);
  var novas = 0;
  state.leads.forEach(function(l){
    if(!l.data_ganho || l.etapa!=="Ganho" || clienteDoLead(l.id)) return;
    novas += faturamentoDoMes(mk, [{data_fechamento: l.vigencia_inicio || l.data_ganho, valor_contrato_total: l.valor_estimado||0, status:"Ativo"}], state.params);
  });
  return {carteira: carteira, novas: novas, total: carteira + novas};
}
function relTrocasDePlano(vendas){
  var n = 0, revertidas = 0;
  vendas.forEach(function(l){
    var h = historicoPlanoDe(l.id);
    if(h.length) n++;
    if(h.some(function(x){ return /recus/i.test(x.motivo||""); }) && l.etapa!=="Perdido") revertidas++;
  });
  return {comTroca: n, recusasRevertidas: revertidas};
}
function relSelect(id, rotulo, valores, atual, todos){
  return '<div class="field"><label>'+rotulo+'</label><select id="'+id+'"><option value="">'+(todos||"Todos")+'</option>'+
    valores.map(function(v){ var val = (typeof v==="object")? v[0] : v, lab = (typeof v==="object")? v[1] : v; return '<option value="'+escapeHtml(val)+'"'+(atual===val?' selected':'')+'>'+escapeHtml(lab)+'</option>'; }).join("")+'</select></div>';
}

function viewRelatorios(){
  var hoje = todayMonthKey(), inicio = relPrimeiroMes();
  if(!relFiltro.de) relFiltro.de = inicio;
  if(!relFiltro.ate) relFiltro.ate = hoje;
  var mesesOpc = relMeses(inicio < monthKeyAdd(hoje,-24) ? monthKeyAdd(hoje,-24) : inicio, hoje).map(function(mk){ return [mk, monthLabel(mk)]; });
  var verComissao = podeVerFinanceiro();
  var vendas = relVendasFiltradas();
  var sit = relAgrupar(vendas, relSituacao);
  var ativas = sit["Ativa"]||[], emImpl = sit["Em implantação"]||[], recusadas = sit["Recusada"]||[], desist = sit["Desistência"]||[];
  var validas = ativas.concat(emImpl);
  var valorValidas = relSoma(validas, relValorContrato);
  var vidasValidas = relSoma(validas, function(l){ return l.quantidade_vidas; });
  var trocas = relTrocasDePlano(vendas);
  var perdidasNegociacao = state.leads.filter(function(l){
    if(l.etapa!=="Perdido" || l.data_ganho) return false;
    var mk = monthKeyFromISO(l.etapa_atualizada_em || l.criado_em);
    return (!relFiltro.de || mk>=relFiltro.de) && (!relFiltro.ate || mk<=relFiltro.ate) && (!relFiltro.vendedor || l.vendedor===relFiltro.vendedor) && (!relFiltro.produto || l.produto===relFiltro.produto);
  });
  var conversao = (vendas.length + perdidasNegociacao.length) ? vendas.length/(vendas.length+perdidasNegociacao.length) : 0;
  var comParcelas = relSoma(validas, function(l){ var c = relComissao(l); return c.parcelas + c.bonus; });
  var comVitalicio = relSoma(validas, function(l){ return relComissao(l).vitalicio; });
  var meses = relMeses(relFiltro.de, relFiltro.ate);
  var metaPeriodo = relSoma(meses, metaValorDoMes);

  var header = '<div class="topbar"><div><h1>Relatórios de vendas</h1><div class="desc">Vendas fechadas no funil desde '+monthLabel(inicio)+' · situação, valores'+(verComissao? ' e previsão de comissão' : '')+'</div></div>'+
    '<div class="rowflex"><button class="btn btn-ghost" id="rel-voltar-funil">← Funil</button><button class="btn btn-primary" id="rel-exportar">Exportar Excel</button></div></div>';
  var filtros = '<div class="funil-filterbar">'+
    relSelect("rel-de","De", mesesOpc, relFiltro.de, "Início")+
    relSelect("rel-ate","Até", mesesOpc, relFiltro.ate, "Hoje")+
    relSelect("rel-vendedor","Vendedor(a)", VENDEDORES.concat(Object.keys(relAgrupar(relVendasTodas(), function(l){ return l.vendedor; })).filter(function(v){ return v!=="—" && VENDEDORES.indexOf(v)<0; })), relFiltro.vendedor)+
    relSelect("rel-produto","Produto", PRODUTOS, relFiltro.produto)+
    relSelect("rel-operadora","Operadora", Object.keys(relAgrupar(relVendasTodas(), function(l){ return l.operadora; })).sort(), relFiltro.operadora, "Todas")+
    relSelect("rel-situacao","Situação", REL_SITUACOES, relFiltro.situacao, "Todas")+
    ((relFiltro.vendedor||relFiltro.produto||relFiltro.operadora||relFiltro.situacao||relFiltro.de!==inicio||relFiltro.ate!==hoje)? '<button class="linklike" id="rel-limpar" style="padding-bottom:9px;">limpar</button>' : '')+
  '</div>';

  var tiles = '<div class="tiles">'+
    tile("Vendas fechadas", vendas.length, fmtMoney(relSoma(vendas, relValorContrato))+" em contratos mensais")+
    tile("Ativas", ativas.length, fmtMoney(relSoma(ativas, relValorContrato))+"/mês")+
    tile("Em implantação", emImpl.length, fmtMoney(relSoma(emImpl, relValorContrato))+"/mês")+
    tile("Recusadas pela operadora", recusadas.length, fmtMoney(relSoma(recusadas, relValorContrato))+(trocas.recusasRevertidas? " · "+trocas.recusasRevertidas+" revertida(s) com troca de plano" : ""))+
    tile("Desistências após fechar", desist.length, fmtMoney(relSoma(desist, relValorContrato)))+
    tile("Vendido (ativas + implantação)", fmtMoney(valorValidas), (metaPeriodo? fmtPct(valorValidas/metaPeriodo)+" da meta de "+fmtMoney(metaPeriodo) : "sem meta no período")+(vidasValidas? " · "+vidasValidas+" vidas" : ""))+
    tile("Ticket médio", fmtMoney(validas.length? valorValidas/validas.length : 0), "por contrato")+
    tile("Conversão", fmtPct(conversao), vendas.length+" ganhos × "+perdidasNegociacao.length+" perdidos na negociação")+
    (function(){ var ds = vendas.filter(function(l){ return l.criado_em && l.data_ganho; }).map(function(l){ return diasEntre(l.criado_em, l.data_ganho+"T12:00:00"); }).sort(function(a,b){ return a-b; });
      if(!ds.length) return "";
      var med = ds.length%2? ds[(ds.length-1)/2] : Math.round((ds[ds.length/2-1]+ds[ds.length/2])/2);
      return tile("Ciclo de venda", Math.round(ds.reduce(function(s,x){ return s+x; },0)/ds.length)+" dias", "média da entrada no funil até o ganho · mediana "+med+" · de "+ds[0]+" a "+ds[ds.length-1]+" dias"); })()+
    (verComissao?
      tile("Comissão das vendas (parcelas)", fmtMoney(comParcelas), "líquido · "+(state.params.parcelas_cheias||3)+" parcelas por contrato")+
      tile("Vitalício gerado", fmtMoney(comVitalicio)+"/mês", "recorrente, líquido") : '')+
  '</div>';

  /* resumo por mês */
  var linhasMes = meses.map(function(mk){
    var vm = vendas.filter(function(l){ return monthKeyFromISO(l.data_ganho)===mk; });
    var g = relAgrupar(vm, relSituacao);
    var val = relSoma((g["Ativa"]||[]).concat(g["Em implantação"]||[]), relValorContrato);
    var meta = metaValorDoMes(mk);
    var com = relSoma((g["Ativa"]||[]).concat(g["Em implantação"]||[]), function(l){ var c = relComissao(l); return c.parcelas + c.bonus; });
    return {mk:mk, n:vm.length, ativas:(g["Ativa"]||[]).length, impl:(g["Em implantação"]||[]).length, rec:(g["Recusada"]||[]).length, des:(g["Desistência"]||[]).length,
      valor:val, perdido: relSoma((g["Recusada"]||[]).concat(g["Desistência"]||[]), relValorContrato), meta:meta, com:com};
  });
  var tabelaMes = '<div class="card"><div class="card-head"><h2>Resumo por mês</h2><div class="meta">pelo mês em que o negócio foi ganho</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
    '<th>Mês</th><th class="num">Fechadas</th><th class="num">Ativas</th><th class="num">Em implantação</th><th class="num">Recusadas</th><th class="num">Desistências</th><th class="num">Valor vendido</th><th class="num">Meta</th><th>Meta atingida</th><th class="num">Valor perdido</th>'+(verComissao? '<th class="num">Comissão (parcelas)</th>' : '')+
    '</tr></thead><tbody>'+
    linhasMes.map(function(r){
      var pct = r.meta ? r.valor/r.meta : 0;
      return '<tr><td>'+monthLabel(r.mk)+(r.mk===hoje?' <span class="tag">atual</span>':'')+'</td><td class="num">'+r.n+'</td><td class="num">'+r.ativas+'</td><td class="num">'+r.impl+'</td><td class="num">'+r.rec+'</td><td class="num">'+r.des+'</td>'+
        '<td class="num" style="white-space:nowrap;"><b>'+fmtMoney(r.valor)+'</b></td><td class="num" style="white-space:nowrap;">'+(r.meta? fmtMoney(r.meta) : '—')+'</td>'+
        '<td style="min-width:120px;">'+(r.meta? '<div style="display:flex;align-items:center;gap:6px;"><div style="flex:1;height:6px;border-radius:4px;background:var(--line);overflow:hidden;"><div style="height:100%;width:'+Math.min(100,Math.round(pct*100))+'%;background:'+(pct>=1?'var(--success)':'var(--navy)')+';"></div></div><span style="font-size:12px;">'+fmtPct(pct)+'</span></div>' : '<span class="muted">—</span>')+'</td>'+
        '<td class="num">'+(r.perdido? fmtMoney(r.perdido) : '—')+'</td>'+(verComissao? '<td class="num">'+fmtMoney(r.com)+'</td>' : '')+'</tr>';
    }).join("")+
    '</tbody></table></div></div></div>';

  /* por vendedor e por operadora */
  function tabelaGrupo(titulo, grupos){
    var chaves = Object.keys(grupos).sort(function(a,b){ return relSoma(grupos[b], relValorContrato) - relSoma(grupos[a], relValorContrato); });
    return '<div class="card"><div class="card-head"><h2>'+titulo+'</h2></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr><th>'+(titulo.indexOf("vendedor")>=0?"Vendedor(a)":"Operadora")+'</th><th class="num">Fechadas</th><th class="num">Ativas</th><th class="num">Em implantação</th><th class="num">Recusadas / desist.</th><th class="num">Valor vendido</th>'+(verComissao? '<th class="num">Comissão (parcelas)</th><th class="num">Vitalício/mês</th>' : '')+'</tr></thead><tbody>'+
      chaves.map(function(k){
        var arr = grupos[k], g = relAgrupar(arr, relSituacao), val = (g["Ativa"]||[]).concat(g["Em implantação"]||[]);
        return '<tr><td>'+escapeHtml(k)+'</td><td class="num">'+arr.length+'</td><td class="num">'+(g["Ativa"]||[]).length+'</td><td class="num">'+(g["Em implantação"]||[]).length+'</td><td class="num">'+((g["Recusada"]||[]).length+(g["Desistência"]||[]).length)+'</td><td class="num"><b>'+fmtMoney(relSoma(val, relValorContrato))+'</b></td>'+
          (verComissao? '<td class="num">'+fmtMoney(relSoma(val, function(l){ var c=relComissao(l); return c.parcelas+c.bonus; }))+'</td><td class="num">'+fmtMoney(relSoma(val, function(l){ return relComissao(l).vitalicio; }))+'</td>' : '')+'</tr>';
      }).join("")+
      '</tbody></table></div></div></div>';
  }
  var grupos = vendas.length ? '<div>'+tabelaGrupo("Por vendedor(a)", relAgrupar(vendas, function(l){ return l.vendedor; }))+tabelaGrupo("Por operadora", relAgrupar(vendas, function(l){ return l.operadora; }))+'</div>' : '';

  /* contratos */
  var tabelaContratos = '<div class="card"><div class="card-head"><h2>Contratos ('+vendas.length+')</h2><div class="meta">clique para abrir o negócio</div></div><div class="card-body">'+
    (vendas.length? '<div class="tablewrap"><table class="grid"><thead><tr>'+
      '<th>Cliente / empresa</th><th>Situação</th><th>Vendedor(a)</th><th>Operadora / plano</th><th class="num">Vidas</th><th class="num">Valor mensal</th><th>Ganho em</th><th>Vigência</th>'+(verComissao? '<th class="num">Comissão (parcelas)</th><th class="num">Vitalício/mês</th>' : '')+'<th>Obs.</th>'+
      '</tr></thead><tbody>'+
      vendas.map(function(l){
        var s = relSituacao(l), h = historicoPlanoDe(l.id), c = relComissao(l);
        var obs = [];
        if(h.length){ var ult = h[h.length-1]; obs.push('troca de plano ('+escapeHtml(ult.motivo||"")+'): '+escapeHtml((ult.de&&ult.de.operadora)||"—")+' → '+escapeHtml((ult.para&&ult.para.operadora)||"—")); }
        if(l.etapa==="Perdido" && l.motivo_perda) obs.push(escapeHtml(l.motivo_perda));
        return '<tr class="rowlink" data-rel-open-lead="'+l.id+'" style="cursor:pointer;">'+
          '<td><b>'+escapeHtml(l.empresa||l.nome||"—")+'</b>'+(l.empresa && l.nome? '<div class="muted" style="font-size:12px;">'+escapeHtml(l.nome)+'</div>' : '')+'</td>'+
          '<td>'+relSituacaoPill(s)+'</td><td>'+escapeHtml(l.vendedor||"—")+'</td>'+
          '<td>'+escapeHtml(l.operadora||"—")+(l.categoria_plano? '<div class="muted" style="font-size:12px;">'+escapeHtml(l.categoria_plano)+'</div>' : '')+'</td>'+
          '<td class="num">'+(l.quantidade_vidas||"—")+'</td><td class="num"><b>'+fmtMoney(relValorContrato(l))+'</b></td>'+
          '<td style="white-space:nowrap;">'+fmtDateISO(l.data_ganho)+'</td><td style="white-space:nowrap;">'+(l.vigencia_inicio? fmtDateISO(l.vigencia_inicio) : '—')+'</td>'+
          (verComissao? (s==="Ativa"||s==="Em implantação"? '<td class="num">'+fmtMoney(c.parcelas+c.bonus)+'</td><td class="num">'+fmtMoney(c.vitalicio)+'</td>' : '<td class="num muted">—</td><td class="num muted">—</td>') : '')+
          '<td style="font-size:12px;max-width:260px;">'+(obs.join(" · ")||'<span class="muted">—</span>')+'</td></tr>';
      }).join("")+
      '</tbody></table></div>' : '<div class="empty">Nenhuma venda com esses filtros.</div>')+
  '</div></div>';

  /* previsibilidade de comissão */
  var previsao = '';
  if(verComissao){
    var metaFat = state.params.meta_mensal_padrao||0;
    var prox = []; for(var i=0;i<12;i++){ prox.push(monthKeyAdd(hoje,i)); }
    var linhas = prox.map(function(mk){ return {mk:mk, p:relPrevisaoMes(mk)}; });
    previsao = '<div class="card"><div class="card-head"><h2>Previsibilidade de comissionamento — próximos 12 meses</h2><div class="meta">líquido de '+fmtPct(state.params.taxa_imposto||0)+' de imposto · carteira + vendas em implantação</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr>'+
      '<th>Mês</th><th class="num">Carteira (clientes)</th><th class="num">Vendas em implantação</th><th class="num">Total previsto</th>'+(metaFat? '<th class="num">Meta de faturamento</th><th class="num">Diferença</th>' : '')+
      '</tr></thead><tbody>'+
      linhas.map(function(r){
        var diff = r.p.total - metaFat;
        return '<tr><td>'+monthLabel(r.mk)+(r.mk===hoje?' <span class="tag">atual</span>':'')+'</td><td class="num">'+fmtMoney(r.p.carteira)+'</td><td class="num">'+fmtMoney(r.p.novas)+'</td><td class="num"><b>'+fmtMoney(r.p.total)+'</b></td>'+
          (metaFat? '<td class="num">'+fmtMoney(metaFat)+'</td><td class="num" style="color:'+(diff<0?'var(--danger)':'var(--success)')+'">'+fmtMoney(diff)+'</td>' : '')+'</tr>';
      }).join("")+
      '<tr><td><b>Total 12 meses</b></td><td class="num">'+fmtMoney(relSoma(linhas,function(r){return r.p.carteira;}))+'</td><td class="num">'+fmtMoney(relSoma(linhas,function(r){return r.p.novas;}))+'</td><td class="num"><b>'+fmtMoney(relSoma(linhas,function(r){return r.p.total;}))+'</b></td>'+(metaFat? '<td class="num">'+fmtMoney(metaFat*12)+'</td><td></td>' : '')+'</tr>'+
      '</tbody></table></div><div class="muted" style="font-size:12px;margin-top:8px;">Vendas em implantação entram com '+(state.params.parcelas_cheias||3)+' parcelas cheias a partir do mês de início da vigência (ou do mês do ganho, se a vigência ainda não foi preenchida) e depois o vitalício de '+fmtPct(state.params.percentual_vitalicio||0)+'. Recusadas e desistências não entram. Ao virar cliente, o cálculo passa a usar o cadastro do cliente.</div></div></div>';
  }
  return header + filtros + tiles + tabelaMes + previsao + grupos + tabelaContratos;
}
function exportarRelatoriosExcel(){
  if(!podeVerRelatorios()) return;
  var vendas = relVendasFiltradas(), verComissao = podeVerFinanceiro();
  var wb = XLSX.utils.book_new();
  var cabC = ["Cliente / empresa","Contato","Situação","Vendedor(a)","Produto","Operadora","Plano","Vidas","Valor mensal (R$)","Ganho em","Início vigência","Motivo (recusa/desistência)","Trocas de plano"];
  if(verComissao) cabC = cabC.concat(["Comissão parcelas (R$, líquido)","Vitalício/mês (R$, líquido)"]);
  var linhasC = vendas.map(function(l){
    var s = relSituacao(l), c = relComissao(l), h = historicoPlanoDe(l.id);
    var row = [l.empresa||l.nome||"", l.empresa? (l.nome||"") : "", s, l.vendedor||"", l.produto||"", l.operadora||"", l.categoria_plano||"", l.quantidade_vidas||"", Math.round(relValorContrato(l)*100)/100,
      l.data_ganho? fmtDateISO(l.data_ganho) : "", l.vigencia_inicio? fmtDateISO(l.vigencia_inicio) : "", l.etapa==="Perdido"? (l.motivo_perda||"") : "",
      h.map(function(x){ return (x.motivo||"")+": "+((x.de&&x.de.operadora)||"—")+" → "+((x.para&&x.para.operadora)||"—"); }).join(" | ")];
    if(verComissao){ var ok = s==="Ativa"||s==="Em implantação"; row.push(ok? Math.round((c.parcelas+c.bonus)*100)/100 : 0, ok? Math.round(c.vitalicio*100)/100 : 0); }
    return row;
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cabC].concat(linhasC)), "Contratos");
  var meses = relMeses(relFiltro.de || relPrimeiroMes(), relFiltro.ate || todayMonthKey());
  var cabM = ["Mês","Fechadas","Ativas","Em implantação","Recusadas","Desistências","Valor vendido (R$)","Meta (R$)","% meta","Valor perdido (R$)"];
  if(verComissao) cabM.push("Comissão parcelas (R$)");
  var linhasM = meses.map(function(mk){
    var vm = vendas.filter(function(l){ return monthKeyFromISO(l.data_ganho)===mk; }), g = relAgrupar(vm, relSituacao);
    var val = (g["Ativa"]||[]).concat(g["Em implantação"]||[]), v = relSoma(val, relValorContrato), meta = metaValorDoMes(mk);
    var row = [monthLabel(mk), vm.length, (g["Ativa"]||[]).length, (g["Em implantação"]||[]).length, (g["Recusada"]||[]).length, (g["Desistência"]||[]).length, Math.round(v*100)/100, meta, meta? Math.round(v/meta*1000)/10+"%" : "", Math.round(relSoma((g["Recusada"]||[]).concat(g["Desistência"]||[]), relValorContrato)*100)/100];
    if(verComissao) row.push(Math.round(relSoma(val, function(l){ var c=relComissao(l); return c.parcelas+c.bonus; })*100)/100);
    return row;
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cabM].concat(linhasM)), "Resumo por mês");
  if(verComissao){
    var hoje = todayMonthKey(), linhasP = [];
    for(var i=0;i<12;i++){ var mk = monthKeyAdd(hoje,i), p = relPrevisaoMes(mk); linhasP.push([monthLabel(mk), Math.round(p.carteira*100)/100, Math.round(p.novas*100)/100, Math.round(p.total*100)/100, state.params.meta_mensal_padrao||0]); }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Mês","Carteira (R$)","Vendas em implantação (R$)","Total previsto (R$)","Meta de faturamento (R$)"]].concat(linhasP)), "Previsão de comissão");
  }
  XLSX.writeFile(wb, "relatorio-vendas-oneplus-"+todayISO()+".xlsx");
}
function wireRelatorios(){
  if(state.tab!=="relatorios" || !podeVerRelatorios()) return;
  [["rel-de","de"],["rel-ate","ate"],["rel-vendedor","vendedor"],["rel-produto","produto"],["rel-operadora","operadora"],["rel-situacao","situacao"]].forEach(function(p){
    var el = document.getElementById(p[0]); if(el) el.onchange = function(){ relFiltro[p[1]] = el.value; render(); };
  });
  var limpar = document.getElementById("rel-limpar"); if(limpar) limpar.onclick = function(){ relFiltro = {de:"", ate:"", vendedor:"", produto:"", operadora:"", situacao:""}; render(); };
  var exp = document.getElementById("rel-exportar"); if(exp) exp.onclick = exportarRelatoriosExcel;
  var voltar = document.getElementById("rel-voltar-funil"); if(voltar) voltar.onclick = function(){ state.tab = "funil"; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-rel-open-lead]"), function(tr){
    tr.onclick = function(){ openLeadDetailPanel(tr.getAttribute("data-rel-open-lead")); };
  });
}

/* ================= CONTATOS FUTUROS (retomar leads perdidos) =================
   Um lead "Perdido" pode ganhar uma data para retomar o contato (leads.retomar_em +
   leads.retomar_obs). Ao agendar, cria uma tarefa "Retomar contato" para o vendedor no dia
   (aparece no sino e nas tarefas do funil). A aba "Contatos futuros" lista esses leads por
   data. "Nova oportunidade" cria um negócio NOVO no funil a partir do contato (o perdido
   antigo continua perdido, para não bagunçar conversão e relatórios) e marca o antigo como
   retomado (leads.retomado_em). */
var RETORNO_ATALHOS = [[2,"2 meses"],[3,"3 meses"],[4,"4 meses"],[6,"6 meses"],[12,"1 ano"]];
var RETORNO_TITULO = "Retomar contato";
var retornoFiltro = {busca:"", vendedor:""};
function retornoCamposHtml(prefixo, dataISO, obs, opcional, canal){
  return '<fieldset style="margin-top:10px;"><legend>Retomar contato no futuro'+(opcional? ' (opcional)' : '')+'</legend>'+
    '<div class="rowflex" style="gap:6px;flex-wrap:wrap;">'+
      RETORNO_ATALHOS.map(function(a){ return '<button type="button" class="btn btn-ghost btn-sm" data-'+prefixo+'-meses="'+a[0]+'">'+a[1]+'</button>'; }).join("")+
    '</div>'+
    '<div class="field row2"><div class="field"><label>Data para retomar</label><input type="date" id="'+prefixo+'-data" value="'+escapeHtml((dataISO||"").slice(0,10))+'"><span class="muted" id="'+prefixo+'-quando" style="font-size:12px;"></span></div>'+
      '<div class="field"><label>Como retomar</label><select id="'+prefixo+'-canal">'+CANAIS_RETORNO.map(function(c){ return '<option'+((canal||"Ligar")===c?' selected':'')+'>'+c+'</option>'; }).join("")+'</select></div></div>'+
    '<div class="field"><label>O que combinou / o que falar</label><input id="'+prefixo+'-obs" value="'+escapeHtml(obs||"")+'" placeholder="ex: Dr. pediu para ligar em março; avisar quando tiver campanha Amil"></div>'+
    (opcional? '<div class="muted" style="font-size:11.5px;">Deixe a data em branco se não for retomar. Com data, o lead aparece em "Contatos futuros" e vira uma tarefa no dia.</div>' : '')+
  '</fieldset>';
}
function retornoDiasTexto(dataISO){
  if(!dataISO) return "";
  var d = daysBetween(todayISO(), String(dataISO).slice(0,10));
  if(d===0) return "hoje";
  if(d<0) return "há "+(-d)+" dia"+(d===-1?"":"s")+" (atrasado)";
  if(d<60) return "em "+d+" dia"+(d===1?"":"s");
  return "em ~"+Math.round(d/30)+" meses";
}
function wireRetornoCampos(prefixo){
  var data = document.getElementById(prefixo+"-data"), quando = document.getElementById(prefixo+"-quando");
  function atualiza(){ if(quando) quando.textContent = data && data.value ? retornoDiasTexto(data.value) : ""; }
  Array.prototype.forEach.call(document.querySelectorAll("[data-"+prefixo+"-meses]"), function(b){
    b.onclick = function(){ data.value = addMonthsISO(todayISO(), parseInt(b.getAttribute("data-"+prefixo+"-meses"),10)); atualiza(); };
  });
  if(data) data.addEventListener("change", atualiza);
  atualiza();
}
var CANAIS_RETORNO = ["Ligar","WhatsApp","E-mail","Reunião","Campanha"];
function lerRetornoCampos(prefixo){
  var d = document.getElementById(prefixo+"-data"), o = document.getElementById(prefixo+"-obs"), c = document.getElementById(prefixo+"-canal");
  return {data: d && d.value ? d.value : null, obs: o ? o.value.trim() : "", canal: c ? c.value : "Ligar"};
}
function canalRetornoAtual(lead){ var t = tarefasRetornoAbertas(lead.id)[0]; if(!t) return "Ligar"; return /^\[Campanha\]/.test(t.descricao||"") ? "Campanha" : (t.canal||"Ligar"); }
function tarefasRetornoAbertas(leadId){
  return state.tarefas.filter(function(t){ return t.lead_id===leadId && t.status!=="Concluída" && String(t.titulo||"").indexOf(RETORNO_TITULO)===0; });
}
async function agendarRetorno(lead, dataISO, obs, canal){
  canal = canal || "Ligar";
  var r = await sb.from("leads").update({retomar_em: dataISO, retomar_obs: obs || null}).eq("id", lead.id);
  if(r.error){
    console.error(r.error);
    toast(/retomar_/.test(r.error.message||"") ? "Falta a atualização do banco (contatos futuros)." : "Erro ao agendar: "+r.error.message);
    return false;
  }
  var antigas = tarefasRetornoAbertas(lead.id);
  for(var i=0;i<antigas.length;i++){ await sb.from("tarefas").delete().eq("id", antigas[i].id); }
  if(dataISO){
    var venc = new Date(dataISO+"T09:00:00");
    await sb.from("tarefas").insert({
      tipo:"Tarefa", titulo: RETORNO_TITULO+" — "+(lead.nome||lead.empresa||"lead"),
      responsavel: lead.vendedor || currentUserName() || "Henrique", lead_id: lead.id, canal: canal==="Campanha" ? "Outro" : canal,
      vencimento_em: venc.toISOString(), data_vencimento: dataISO, status: "Pendente",
      descricao: (canal==="Campanha" ? "[Campanha] " : "")+(obs || ("Lead perdido por: "+(lead.motivo_perda||"—"))), criado_por: currentUser()
    });
  }
  await reload("tarefas");
  await reload("leads");
  toast(dataISO ? "Retorno agendado para "+fmtDateISO(dataISO)+"." : "Retorno removido.");
  return true;
}
function openRetornoModal(lead, onDone){
  openModal((lead.retomar_em? "Adiar retorno — " : "Agendar retorno — ")+(lead.nome||lead.empresa||"lead"),
    (lead.motivo_perda? '<div class="muted" style="margin-bottom:6px;">Perdido por: <b>'+escapeHtml(lead.motivo_perda)+'</b></div>' : '')+
    retornoCamposHtml("rt", lead.retomar_em || addMonthsISO(todayISO(), 3), lead.retomar_obs, false, canalRetornoAtual(lead)),
    async function(fechar){
      var r = lerRetornoCampos("rt");
      if(!r.data){ toast("Escolha a data para retomar."); return; }
      var ok = await agendarRetorno(lead, r.data, r.obs, r.canal);
      if(ok){ fechar(); if(onDone) onDone(); else render(); }
    }, "Salvar retorno");
  wireRetornoCampos("rt");
}
async function descartarRetorno(lead){
  if(!confirm('Tirar "'+(lead.nome||lead.empresa||"este lead")+'" dos contatos futuros? Ele continua como perdido no funil.')) return;
  await agendarRetorno(lead, null, lead.retomar_obs);
}
/* ===== Nova oportunidade a partir de um cliente da carteira (revenda / novo produto / novo sócio) =====
   Cria um negócio NOVO no Funil Comercial ligado ao cliente (leads.cliente_origem_id).
   O contrato atual do cliente não é alterado nem excluído. Se a oportunidade for ganha, a implantação
   gera um cadastro de cliente novo (ex.: Senhor Sin Porto continua + Senhor Sin Amil Black). */
function clienteOrigemDoLead(lead){ return lead && lead.cliente_origem_id ? state.clientes.filter(function(c){ return c.id===lead.cliente_origem_id; })[0] : null; }
function oportunidadesDoCliente(clienteId){ return state.leads.filter(function(l){ return l.cliente_origem_id===clienteId; }); }
function oportunidadesDoClienteHtml(c){
  var abertas = oportunidadesDoCliente(c.id).filter(function(l){ return l.etapa!=="Perdido" && !(l.etapa==="Ganho" && clienteDoLead(l.id)); });
  if(!abertas.length) return "";
  return '<div class="op-carteira-oport">'+abertas.map(function(l){
    return '<button type="button" data-abrir-oport="'+l.id+'" title="Abrir a oportunidade">↗ Oportunidade: '+escapeHtml(l.produto||"Saúde")+(l.operadora? ' · '+escapeHtml(l.operadora) : '')+' · '+escapeHtml(l.etapa)+'</button>';
  }).join("")+'</div>';
}
function novaOportunidadeDoCliente(c){
  var linhas = ["Cliente da carteira One Plus. Contrato atual: "+(c.plano_nome||c.produto||"—")+" · "+fmtMoney(c.valor_contrato_total||0)+"/mês"+(c.vigencia_inicio? " · vigência desde "+fmtDateISO(c.vigencia_inicio) : "")+".",
    "Nova oportunidade — o contrato atual continua ativo na carteira."];
  var seed = {
    etapa: "Qualificação", produto: "Saúde", vendedor: VENDEDORES.indexOf(currentUserName())>=0 ? currentUserName() : (c.vendedor || "Henrique"),
    nome: c.titular_nome || c.responsavel_financeiro || "", empresa: c.razao_social || "", telefone: c.telefone || "", email: c.email || "",
    origem: "Carteira One Plus", observacoes: linhas.join("\n"), cliente_origem_id: c.id
  };
  openLeadModal(null, function(novoId){
    toast("Oportunidade criada no Funil Comercial. O contrato atual continua na carteira.");
    if(novoId){ registrarEventoLead(novoId, "dados", "Criada a partir da carteira: "+clienteLabel(c), {detalhe: "contrato atual: "+(c.plano_nome||"—")}); openLeadDetailPanel(novoId); }
  }, seed);
}
function novaOportunidadeDoRetorno(lead){
  var seed = {
    etapa:"Qualificação", produto: lead.produto || "Saúde", vendedor: lead.vendedor || "Henrique",
    nome: lead.nome || "", empresa: lead.empresa || "", telefone: lead.telefone || "", email: lead.email || "",
    idades: lead.idades || [], quantidade_vidas: lead.quantidade_vidas || null, operadora: lead.operadora || "",
    categoria_plano: lead.categoria_plano || "", valor_estimado: lead.valor_estimado || null,
    origem: "Contato futuro" + (lead.origem? " ("+lead.origem+")" : ""),
    observacoes: ["Retomado de um lead perdido em "+fmtDateISO(lead.etapa_atualizada_em || lead.criado_em)+(lead.motivo_perda? " — motivo: "+lead.motivo_perda : ""), lead.retomar_obs||"", lead.observacoes||""].filter(Boolean).join("\n"),
    empresa_id: lead.empresa_id || null
  };
  openLeadModal(null, async function(novoId){
    await sb.from("leads").update({retomar_em: null, retomado_em: new Date().toISOString()}).eq("id", lead.id);
    var abertas = tarefasRetornoAbertas(lead.id);
    for(var i=0;i<abertas.length;i++){ await sb.from("tarefas").update({status:"Concluída"}).eq("id", abertas[i].id); }
    await reload("tarefas"); await reload("leads");
    toast("Nova oportunidade criada no Funil Comercial.");
    if(novoId) openLeadDetailPanel(novoId);
  }, seed);
}
function retornoSecaoPainelHtml(lead){
  if(lead.etapa!=="Perdido") return "";
  return '<div class="side-panel-section"><h4>Contato futuro</h4>'+
    (lead.retomar_em?
      '<div class="kv-list"><div class="kv-row"><span class="k">Retomar em</span><span><b>'+fmtDateISO(lead.retomar_em)+'</b> <span class="muted">'+retornoDiasTexto(lead.retomar_em)+'</span></span></div>'+
        (lead.retomar_obs? '<div class="kv-row"><span class="k">Combinado</span><span>'+escapeHtml(lead.retomar_obs)+'</span></div>' : '')+'</div>'+
      '<div class="rowflex" style="gap:10px;"><button class="linklike" id="panel-retorno-editar">adiar / alterar</button><button class="linklike" id="panel-retorno-nova">criar nova oportunidade</button></div>'
    : '<div class="muted">Sem data para retomar.</div><button class="linklike" id="panel-retorno-editar" style="justify-self:start;">+ agendar retorno</button>')+
  '</div>';
}
function wireRetornoPainel(lead){
  var ed = document.getElementById("panel-retorno-editar");
  if(ed) ed.onclick = function(){ openRetornoModal(lead, function(){ openLeadDetailPanel(lead.id); }); };
  var nv = document.getElementById("panel-retorno-nova");
  if(nv) nv.onclick = function(){ closeLeadDetailPanel(); novaOportunidadeDoRetorno(lead); };
}
function retornosFiltrados(lista){
  var q = (retornoFiltro.busca||"").toLowerCase(), v = retornoFiltro.vendedor;
  return lista.filter(function(l){
    if(v && l.vendedor!==v) return false;
    if(q && ((l.nome||"")+" "+(l.empresa||"")+" "+(l.telefone||"")+" "+(l.retomar_obs||"")).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });
}
function retornoLinhaHtml(l){
  var wa = linkWhatsApp(l.telefone);
  var atrasado = l.retomar_em && String(l.retomar_em).slice(0,10) < todayISO();
  return '<tr>'+
    '<td style="white-space:nowrap;"><b>'+(l.retomar_em? fmtDateISO(l.retomar_em) : '—')+'</b><div class="muted" style="font-size:12px;'+(atrasado?'color:var(--danger);':'')+'">'+retornoDiasTexto(l.retomar_em)+'</div></td>'+
    '<td><button class="linklike" style="text-align:left;" data-retorno-abrir="'+l.id+'"><b>'+escapeHtml(l.nome||l.empresa||"—")+'</b></button>'+(l.empresa && l.nome? '<div class="muted" style="font-size:12px;">'+escapeHtml(l.empresa)+'</div>' : '')+'</td>'+
    '<td style="white-space:nowrap;">'+(l.telefone? (wa? '<a class="linklike" href="'+wa+'" target="_blank" rel="noopener">'+escapeHtml(l.telefone)+'</a>' : escapeHtml(l.telefone)) : '<span class="muted">—</span>')+'</td>'+
    '<td>'+escapeHtml(l.vendedor||"—")+'</td>'+
    '<td>'+escapeHtml(l.motivo_perda||"—")+'</td>'+
    '<td style="max-width:280px;font-size:12.5px;">'+(l.retomar_obs? escapeHtml(l.retomar_obs) : '<span class="muted">—</span>')+'</td>'+
    '<td style="white-space:nowrap;">'+
      (l.retomar_em?
        '<button class="linklike" data-retorno-nova="'+l.id+'">nova oportunidade</button> · <button class="linklike" data-retorno-adiar="'+l.id+'">adiar</button> · <button class="linklike" data-retorno-descartar="'+l.id+'" style="color:var(--danger);">tirar</button>'
        : '<button class="linklike" data-retorno-adiar="'+l.id+'">+ agendar retorno</button>')+
    '</td></tr>';
}
function retornoTabelaHtml(lista){
  return '<div class="tablewrap"><table class="grid"><thead><tr><th>Retomar em</th><th>Lead</th><th>Telefone</th><th>Vendedor(a)</th><th>Perdido por</th><th>Combinado</th><th></th></tr></thead><tbody>'+
    lista.map(retornoLinhaHtml).join("")+'</tbody></table></div>';
}
/* ===== Relatório mensal de perdidos (só quem vê Relatórios) ===== */
var relPerdidosAberto = false, relPerdidosMes = null;
function dataPerdaDoLead(l){
  var evs = eventosDoLead(l.id).filter(function(e){ return e.tipo==="etapa" && e.dados && e.dados.para==="Perdido"; });
  if(evs.length) return evs[evs.length-1].criado_em;
  return l.etapa_atualizada_em || l.criado_em;
}
function perdidosDoMes(mk){ return state.leads.filter(function(l){ return l.etapa==="Perdido" && monthKeyFromISO(dataPerdaDoLead(l))===mk; }); }
function statusRetornoTexto(l){ return l.retomado_em ? "retomado em "+fmtDateISO(l.retomado_em) : (l.retomar_em ? "retomar em "+fmtDateISO(l.retomar_em) : "sem data"); }
function relatorioPerdidosHtml(){
  if(!podeVerRelatorios()) return "";
  var mesAtual = todayMonthKey();
  var atual = perdidosDoMes(mesAtual), vAtual = atual.reduce(function(s,l){ return s+(l.valor_estimado||0); },0);
  var head = '<div class="card-head"><h2>📉 Relatório mensal de perdidos</h2><div class="meta">'+monthLabel(mesAtual)+': '+atual.length+' perdido(s) · '+fmtMoney(vAtual)+'/mês</div>'+
    '<button class="btn btn-ghost" type="button" id="btn-rel-perdidos">'+(relPerdidosAberto? 'Ocultar' : 'Ver relatório')+'</button></div>';
  if(!relPerdidosAberto) return '<div class="card">'+head+'</div>';
  var meses = []; for(var i=0;i<12;i++) meses.push(monthKeyAdd(mesAtual,-i));
  var sel = relPerdidosMes || mesAtual;
  var linhas = meses.map(function(mk){
    var L = perdidosDoMes(mk), v = L.reduce(function(s,l){ return s+(l.valor_estimado||0); },0), vidas = L.reduce(function(s,l){ return s+(l.quantidade_vidas||0); },0);
    var mot = {}; L.forEach(function(l){ var m = l.motivo_perda||"Sem motivo"; mot[m]=(mot[m]||0)+1; });
    var top = Object.keys(mot).sort(function(a,b){ return mot[b]-mot[a]; })[0];
    return '<tr class="rowlink" data-rel-perdidos-mes="'+mk+'" style="cursor:pointer;'+(L.length?'':'opacity:.5;')+(mk===sel?'background:var(--accent-blue-bg);':'')+'">'+
      '<td>'+monthLabel(mk)+(mk===mesAtual?' <span class="tag">atual</span>':'')+'</td><td class="num">'+L.length+'</td><td class="num">'+fmtMoney(v)+'</td><td class="num">'+(vidas||"—")+'</td>'+
      '<td>'+(top? escapeHtml(top)+(mot[top]>1? ' ('+mot[top]+')' : '') : '—')+'</td>'+
      '<td class="num">'+L.filter(function(l){ return l.retomar_em && !l.retomado_em; }).length+'</td><td class="num">'+L.filter(function(l){ return l.retomado_em; }).length+'</td></tr>';
  }).join("");
  var D = perdidosDoMes(sel).sort(function(a,b){ return (b.valor_estimado||0)-(a.valor_estimado||0); });
  var porVend = {}; D.forEach(function(l){ var k=l.vendedor||"—"; porVend[k]=porVend[k]||{n:0,v:0}; porVend[k].n++; porVend[k].v+=(l.valor_estimado||0); });
  var detalhe = '<h3 style="margin:16px 0 6px;">'+monthLabel(sel)+' · '+D.length+' perdido(s) · '+fmtMoney(D.reduce(function(s,l){ return s+(l.valor_estimado||0); },0))+'/mês'+
      (Object.keys(porVend).length? ' <span class="muted" style="font-weight:400;font-size:12.5px;">· '+Object.keys(porVend).map(function(k){ return escapeHtml(k)+': '+porVend[k].n+' ('+fmtMoney(porVend[k].v)+')'; }).join(" · ")+'</span>' : '')+'</h3>'+
    (D.length? '<div class="tablewrap"><table class="grid"><thead><tr><th>Perdido em</th><th>Negócio</th><th>Vendedor(a)</th><th>Produto · operadora</th><th class="num">Vidas</th><th class="num">Valor/mês</th><th>Motivo</th><th>Contato futuro</th></tr></thead><tbody>'+
      D.map(function(l){ return '<tr class="rowlink" data-retorno-abrir="'+l.id+'" style="cursor:pointer;"><td>'+fmtDateISO(String(dataPerdaDoLead(l)).slice(0,10))+'</td><td>'+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</td><td>'+escapeHtml(l.vendedor||"—")+'</td><td>'+escapeHtml((l.produto||"—")+(l.operadora?' · '+l.operadora:''))+'</td><td class="num">'+(l.quantidade_vidas||"—")+'</td><td class="num">'+fmtMoney(l.valor_estimado)+'</td><td>'+escapeHtml(l.motivo_perda||"—")+'</td><td>'+statusRetornoTexto(l)+'</td></tr>'; }).join("")+
    '</tbody></table></div>' : '<div class="empty">Nenhum negócio perdido em '+monthLabel(sel)+'.</div>');
  return '<div class="card">'+head+'<div class="card-body">'+
    '<div class="rowflex" style="justify-content:space-between;margin-bottom:8px;"><span class="muted" style="font-size:12.5px;">Mês em que o negócio foi marcado como perdido · valor = mensalidade estimada da proposta · clique num mês para ver os negócios</span><button class="btn btn-ghost btn-sm" type="button" id="btn-rel-perdidos-xls">Exportar Excel (12 meses)</button></div>'+
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Mês</th><th class="num">Perdidos</th><th class="num">Valor/mês perdido</th><th class="num">Vidas</th><th>Motivo mais comum</th><th class="num">Com retorno</th><th class="num">Retomados</th></tr></thead><tbody>'+linhas+'</tbody></table></div>'+
    detalhe+'</div></div>';
}
function exportarPerdidosExcel(){
  var mesAtual = todayMonthKey(), rows = [];
  for(var i=0;i<12;i++){ var mk = monthKeyAdd(mesAtual,-i);
    perdidosDoMes(mk).forEach(function(l){ rows.push({"Mês": monthLabel(mk), "Perdido em": String(dataPerdaDoLead(l)).slice(0,10), "Negócio": l.nome||"", "Empresa": l.empresa||"", "Vendedor(a)": l.vendedor||"", "Produto": l.produto||"", "Operadora": l.operadora||"", "Vidas": l.quantidade_vidas||"", "Valor/mês": l.valor_estimado||0, "Motivo": l.motivo_perda||"", "Retomar em": l.retomar_em||"", "Retomado em": l.retomado_em? String(l.retomado_em).slice(0,10) : "", "O que falar": l.retomar_obs||"", "Telefone": l.telefone||""}); }); }
  if(!rows.length){ toast("Nenhum perdido nos últimos 12 meses."); return; }
  var ws = XLSX.utils.json_to_sheet(rows), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Perdidos");
  XLSX.writeFile(wb, "perdidos-oneplus-"+mesAtual+".xlsx");
}
function viewRetornos(){
  var hoje = todayISO(), mesAtual = todayMonthKey();
  var agendados = state.leads.filter(function(l){ return l.etapa==="Perdido" && l.retomar_em; })
    .sort(function(a,b){ return String(a.retomar_em) < String(b.retomar_em) ? -1 : 1; });
  var semData = state.leads.filter(function(l){ return l.etapa==="Perdido" && !l.retomar_em && !l.retomado_em; });
  var lista = retornosFiltrados(agendados);
  var atrasados = lista.filter(function(l){ return String(l.retomar_em).slice(0,10) < hoje; });
  var futuros = lista.filter(function(l){ return String(l.retomar_em).slice(0,10) >= hoje; });
  var esteMes = futuros.filter(function(l){ return monthKeyFromISO(l.retomar_em)===mesAtual; });
  var em90 = futuros.filter(function(l){ return daysBetween(hoje, String(l.retomar_em).slice(0,10)) <= 90; });
  var header = '<div class="topbar"><div><h1>Contatos futuros</h1><div class="desc">Todo negócio marcado como perdido vem para cá · cada um tem uma data para retomar, que vira tarefa no dia</div></div></div>';
  var tiles = '<div class="tiles">'+
    tile("Atrasados", atrasados.length, atrasados.length? "já passou da data — ligar" : "nenhum atrasado")+
    tile("Este mês", esteMes.length, monthLabel(mesAtual))+
    tile("Próximos 90 dias", em90.length, "")+
    tile("Total agendado", lista.length, semData.length? semData.length+" perdido(s) sem data" : "")+
  '</div>';
  var filtros = '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar</label><input id="rt-busca" placeholder="Nome, empresa, telefone ou observação" value="'+escapeHtml(retornoFiltro.busca)+'"></div>'+
    '<div class="field"><label>Vendedor(a)</label><select id="rt-vendedor"><option value="">Todos</option>'+VENDEDORES.map(function(v){ return '<option'+(retornoFiltro.vendedor===v?' selected':'')+'>'+v+'</option>'; }).join("")+'</select></div>'+
  '</div>';
  var blocos = "";
  if(atrasados.length) blocos += '<div class="card"><div class="card-head"><h2>⏰ Atrasados</h2><div class="meta">'+atrasados.length+'</div></div><div class="card-body">'+retornoTabelaHtml(atrasados)+'</div></div>';
  var porMes = {}; futuros.forEach(function(l){ var mk = monthKeyFromISO(l.retomar_em); (porMes[mk] = porMes[mk] || []).push(l); });
  Object.keys(porMes).sort().forEach(function(mk){
    blocos += '<div class="card"><div class="card-head"><h2>'+monthLabel(mk)+(mk===mesAtual? ' <span class="tag">este mês</span>' : '')+'</h2><div class="meta">'+porMes[mk].length+'</div></div><div class="card-body">'+retornoTabelaHtml(porMes[mk])+'</div></div>';
  });
  if(!lista.length) blocos += '<div class="card"><div class="card-body"><div class="empty">Nenhum contato futuro agendado'+(retornoFiltro.busca||retornoFiltro.vendedor? ' com esses filtros' : '')+'. Ao marcar um negócio como "Perdido" no funil, preencha "Retomar contato em" — ou use "+ agendar retorno" nos perdidos abaixo.</div></div></div>';
  var semDataF = retornosFiltrados(semData);
  if(semDataF.length) blocos += '<div class="card"><div class="card-head"><h2>Perdidos sem data de retorno</h2><div class="meta">'+semDataF.length+' · agende os que valem uma nova tentativa</div></div><div class="card-body">'+retornoTabelaHtml(semDataF)+'</div></div>';
  return header + tiles + relatorioPerdidosHtml() + filtros + blocos;
}
function wireRetornos(){
  if(state.tab!=="retornos") return;
  var brp = document.getElementById("btn-rel-perdidos"); if(brp) brp.onclick = function(){ relPerdidosAberto = !relPerdidosAberto; render(); };
  var bxl = document.getElementById("btn-rel-perdidos-xls"); if(bxl) bxl.onclick = exportarPerdidosExcel;
  Array.prototype.forEach.call(document.querySelectorAll("[data-rel-perdidos-mes]"), function(r){ r.onclick = function(){ relPerdidosMes = r.getAttribute("data-rel-perdidos-mes"); render(); }; });
  var busca = document.getElementById("rt-busca");
  if(busca) busca.oninput = function(){ retornoFiltro.busca = busca.value; render(); var el = document.getElementById("rt-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  var vend = document.getElementById("rt-vendedor"); if(vend) vend.onchange = function(){ retornoFiltro.vendedor = vend.value; render(); };
  function leadDe(el, attr){ var id = el.getAttribute(attr); return state.leads.filter(function(x){ return x.id===id; })[0]; }
  Array.prototype.forEach.call(document.querySelectorAll("[data-retorno-abrir]"), function(b){ b.onclick = function(){ openLeadDetailPanel(b.getAttribute("data-retorno-abrir")); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-retorno-adiar]"), function(b){ b.onclick = function(){ var l = leadDe(b, "data-retorno-adiar"); if(l) openRetornoModal(l); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-retorno-nova]"), function(b){ b.onclick = function(){ var l = leadDe(b, "data-retorno-nova"); if(l) novaOportunidadeDoRetorno(l); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-retorno-descartar]"), function(b){ b.onclick = function(){ var l = leadDe(b, "data-retorno-descartar"); if(l) descartarRetorno(l); }; });
}

/* ================= FUNIL CONSÓRCIO =================
   Funil próprio do consórcio (tabelas consorcio_leads / consorcio_tarefas / consorcio_notas).
   Perfil 'consorcio' (ex.: Gabriela) só enxerga esta tela; a carteira fica bloqueada no banco
   (políticas restritivas, ver migracao-consorcio-acesso-2026-11.sql). Perfil 'total' vê tudo. */
var CONS_ETAPAS = ["Qualificação","Primeiro Contato","Proposta Enviada","Negociação","Ganho","Perdido"];
var CONS_VENDEDORES = ["Gabriela","Henrique"];
var CONS_TIPOS_BEM = ["Imóvel","Veículo","Pesados","Serviços","Outro"];
var CONS_ADMINISTRADORAS = ["Porto Seguro","Outra"];
var CONS_MOTIVOS_PERDA = ["Parcela alta / preço","Sem retorno do cliente","Fechou com outro","Sem crédito / restrição","Desistiu","Outro"];
var consFiltro = {busca:"", vendedor:"", temperatura:""};
var consPerdidosAberto = false;

function ehPerfilConsorcio(){ return state.perfil === "consorcio"; }
function consLeadPorId(id){ return state.consorcio_leads.filter(function(l){ return l.id===id; })[0]; }
function consTarefasDoLead(id){ return state.consorcio_tarefas.filter(function(t){ return t.lead_id===id; }).sort(function(a,b){ return (a.vencimento_em||"")<(b.vencimento_em||"")?-1:1; }); }
function consTarefasAbertas(id){ return consTarefasDoLead(id).filter(function(t){ return t.status!=="Concluída"; }); }
function consNotasDoLead(id){ return state.consorcio_notas.filter(function(n){ return n.lead_id===id; }).sort(function(a,b){ return (a.criado_em||"")<(b.criado_em||"")?1:-1; }); }
function consNomeLead(l){ return (l && (l.nome||l.empresa)) || "lead"; }
function consVendedorPadrao(){ var n = currentUserName(); return consVendedoresLista().indexOf(n)>=0 ? n : "Henrique"; }
function consResumoBem(l){ return [l.tipo_bem, l.administradora].filter(Boolean).join(" · ") || "Consórcio"; }

async function loadConsorcio(){
  var r = await Promise.all([
    sb.from("consorcio_leads").select("*").order("criado_em",{ascending:false}),
    sb.from("consorcio_tarefas").select("*").order("vencimento_em"),
    sb.from("consorcio_notas").select("*").order("criado_em",{ascending:false})
  ]);
  if(r.some(function(x){ return x.error; })) console.warn("consórcio:", r.map(function(x){ return x.error && x.error.message; }));
  state.consorcio_leads = r[0].data || [];
  state.consorcio_tarefas = r[1].data || [];
  state.consorcio_notas = r[2].data || [];
}

function consFiltrados(){
  return state.consorcio_leads.filter(function(l){
    if(consFiltro.vendedor && l.vendedor!==consFiltro.vendedor) return false;
    if(consFiltro.temperatura && (l.temperatura||"sem")!==consFiltro.temperatura) return false;
    if(consFiltro.busca){
      var alvo = [l.nome,l.empresa,l.telefone,l.email,l.tipo_bem].join(" ").toLowerCase();
      if(alvo.indexOf(consFiltro.busca.toLowerCase())===-1) return false;
    }
    return true;
  });
}
function consTempDot(l){
  var t = tempInfo(l.temperatura);
  var estilo = 'display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:middle;flex:0 0 auto;margin-right:7px;margin-top:3px;cursor:pointer;'+
    (t ? 'background:'+t.cor+';' : 'border:1.5px dashed var(--muted);');
  return '<span class="kanban-card-noopen" role="button" tabindex="0" data-cons-temp="'+l.id+'" title="'+(t? t.label : 'Sem temperatura')+' · clique para trocar" style="'+estilo+'"></span>';
}
function consTarefasCardHtml(l, agoraISO){
  var abertas = consTarefasAbertas(l.id);
  if(!abertas.length) return "";
  garantirEstiloTarefaCard();
  return '<div class="k-tarefas">'+abertas.map(function(t){
    var overdue = t.vencimento_em && t.vencimento_em < agoraISO, v = canalTarefaVisual(t.canal);
    return '<div class="k-tarefa'+(overdue?' atrasada':'')+'" style="--k-cor:'+v.cor+';">'+
      '<span class="k-tarefa-ic"><svg viewBox="0 0 24 24" aria-hidden="true">'+v.svg+'</svg></span>'+
      '<div class="k-tarefa-txt"><div class="k-tarefa-tit">'+escapeHtml(t.titulo||t.canal||"Tarefa")+'</div>'+
      '<div class="k-tarefa-meta"><span>'+escapeHtml(t.canal||"Tarefa")+' · '+quandoTarefaCurto(t.vencimento_em)+'</span>'+(overdue? '<span class="k-atraso">· atrasada</span>' : '')+'</div></div>'+
      '<div class="k-tarefa-btns kanban-card-noopen"><button type="button" class="k-tarefa-ok k-tarefa-ed" data-cons-editar-tarefa="'+t.id+'" title="Editar ou excluir tarefa" aria-label="Editar ou excluir tarefa"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg></button>'+
      '<button type="button" class="k-tarefa-ok" data-cons-concluir="'+t.id+'" title="Concluir tarefa" aria-label="Concluir tarefa">✓</button></div>'+
    '</div>';
  }).join("")+'</div>';
}
function consCardHtml(l, agoraISO){
  return '<div class="kanban-card" draggable="true" data-cons-drag="'+l.id+'" data-cons-open="'+l.id+'">'+
    '<div class="k-title" style="display:flex;align-items:flex-start;">'+consTempDot(l)+'<span>'+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</span></div>'+
    '<div class="muted">'+escapeHtml(consResumoBem(l))+' · '+escapeHtml(l.vendedor||"—")+'</div>'+
    '<div style="margin-top:4px;font-weight:600;">'+(l.valor_credito? 'Crédito '+fmtMoney(l.valor_credito) : 'Crédito a definir')+'</div>'+
    (l.parcela_estimada? '<div class="muted op-card-idades">Parcela ~'+fmtMoney(l.parcela_estimada)+(l.prazo_meses? ' · '+l.prazo_meses+' meses' : '')+'</div>' : '')+
    (l.etapa==="Ganho"? '<div class="kanban-card-noopen" style="margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--surface-2);font-size:12.5px;">Comissão <b>'+fmtMoney(consComissaoDe(l))+'</b> <span class="muted">('+consPctTxt(consPctDe(l))+')</span> <button type="button" class="linklike" data-cons-pct="'+l.id+'" title="Ajustar o % de comissão desta cota">✎ ajustar %</button>'+
      '<button type="button" class="btn btn-primary btn-sm" data-cons-assinar="'+l.id+'" style="display:block;width:100%;margin-top:7px;">Contrato assinado ✓</button></div>' : '')+
    consTarefasCardHtml(l, agoraISO)+
    '<select class="kanban-card-noopen" data-cons-etapa="'+l.id+'" style="margin-top:8px;">'+CONS_ETAPAS.map(function(e){ return '<option'+(l.etapa===e?' selected':'')+'>'+e+'</option>'; }).join("")+'</select>'+
    '<div class="rowflex k-actions kanban-card-noopen" style="margin-top:6px;">'+
      '<button class="linklike" data-cons-editar="'+l.id+'">editar</button>'+
      '<button class="linklike" data-cons-nova-tarefa="'+l.id+'">+ tarefa</button>'+
      '<button class="linklike" data-cons-excluir="'+l.id+'" style="color:var(--danger);">excluir</button>'+
    '</div></div>';
}
function viewConsorcio(){
  var base = consFiltrados(), agoraISO = new Date().toISOString(), mk = todayMonthKey();
  var abertos = base.filter(function(l){ return l.etapa!=="Ganho" && l.etapa!=="Perdido"; });
  var ganhosMes = base.filter(function(l){ return l.etapa==="Ganho" && monthKeyFromISO(l.data_ganho)===mk; });
  var aguardando = base.filter(consAguardandoAssinatura);
  var perdidos = base.filter(function(l){ return l.etapa==="Perdido"; });
  var soma = function(L){ return L.reduce(function(s,l){ return s+(l.valor_credito||0); },0); };
  var idsVisiveis = {}; base.forEach(function(l){ idsVisiveis[l.id]=1; });
  var atrasadas = state.consorcio_tarefas.filter(function(t){ return idsVisiveis[t.lead_id] && t.status!=="Concluída" && t.vencimento_em && t.vencimento_em<agoraISO; });
  var header = '<div class="topbar"><div><h1>Funil Consórcio</h1><div class="desc">'+abertos.length+' oportunidade(s) em aberto · arraste o cartão entre as etapas ou clique para ver os detalhes</div></div>'+
    '<div class="rowflex">'+consPctPadraoBtn()+'<button class="btn btn-primary" id="cons-novo">+ Nova oportunidade</button></div></div>';
  var tiles = '<div class="tiles">'+
    tile("Crédito em aberto", fmtMoney(soma(abertos)), abertos.length+" oportunidade(s)")+
    tile("Vendido em "+monthLabel(mk), fmtMoney(soma(ganhosMes)), ganhosMes.length+" venda(s)")+
    tile("Comissão de "+monthLabel(mk), fmtMoney(ganhosMes.reduce(function(s,l){ return s+consComissaoDe(l); },0)), aguardando.length? aguardando.length+" aguardando assinatura" : "tudo assinado")+
    tile("Tarefas atrasadas", atrasadas.length, atrasadas.length? "veja os cartões em vermelho" : "tudo em dia")+
  '</div>';
  var filtros = '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar</label><input id="cf-busca" placeholder="Nome, empresa, telefone" value="'+escapeHtml(consFiltro.busca)+'"></div>'+
    '<div class="field"><label>Vendedor(a)</label><select id="cf-vendedor"><option value="">Todos</option>'+consVendedoresLista().map(function(v){ return '<option'+(consFiltro.vendedor===v?' selected':'')+'>'+v+'</option>'; }).join("")+'</select></div>'+
    '<div class="field"><label>Temperatura</label><select id="cf-temp"><option value="">Todas</option>'+TEMPERATURAS.map(function(t){ return '<option value="'+t.k+'"'+(consFiltro.temperatura===t.k?' selected':'')+'>'+t.label+'</option>'; }).join("")+'<option value="sem"'+(consFiltro.temperatura==="sem"?' selected':'')+'>Sem temperatura</option></select></div>'+
  '</div>';
  var colunas = CONS_ETAPAS.filter(function(e){ return e!=="Perdido"; }).map(function(etapa){
    var itens = etapa==="Ganho" ? aguardando : base.filter(function(l){ return l.etapa===etapa; });
    itens = itens.slice().sort(function(a,b){ return tempRank(a)-tempRank(b); });
    return '<div class="kanban-col"><div class="kanban-col-head"><h3>'+(etapa==="Ganho"? 'Ganho · aguardando assinatura' : etapa)+'</h3><div class="meta">'+itens.length+' · '+fmtMoney(soma(itens))+'</div></div>'+
      '<div class="kanban-col-body" data-cons-drop="'+etapa+'">'+
      (itens.length? itens.map(function(l){ return consCardHtml(l, agoraISO); }).join("") : '<div class="empty" style="padding:16px 6px;">'+(etapa==="Ganho"? 'Arraste aqui quando fechar. Com o contrato assinado, o cliente vai para Clientes consórcio.' : 'Nenhuma oportunidade.')+'</div>')+
      '</div></div>';
  }).join("");
  var zonaPerdido = '<div class="kanban-col" style="flex:0 0 200px;width:200px;border-style:dashed;"><div class="kanban-col-head"><h3 style="color:var(--danger);">Perdido</h3><div class="meta">'+perdidos.length+' no total</div></div>'+
    '<div class="kanban-col-body" data-cons-drop="Perdido" style="display:flex;flex-direction:column;justify-content:center;"><div class="empty" style="padding:18px 8px;line-height:1.5;">Arraste o cartão aqui para marcar como perdido. Ele sai do funil e fica na lista de perdidos, abaixo.</div></div></div>';
  var board = '<div class="kanban-board">'+colunas+zonaPerdido+'</div>';
  var listaPerdidos = '<div class="card"><div class="card-head"><h2>Perdidos</h2><div class="meta">'+perdidos.length+' · '+fmtMoney(soma(perdidos))+' em crédito</div><button class="btn btn-ghost" type="button" id="cons-toggle-perdidos">'+(consPerdidosAberto? 'Ocultar' : 'Ver lista')+'</button></div>'+
    (consPerdidosAberto? '<div class="card-body">'+(perdidos.length? '<div class="tablewrap"><table class="grid"><thead><tr><th>Negócio</th><th>Vendedor(a)</th><th class="num">Crédito</th><th>Motivo</th><th>Retomar em</th><th></th></tr></thead><tbody>'+
      perdidos.map(function(l){ return '<tr class="rowlink" data-cons-open="'+l.id+'" style="cursor:pointer;"><td>'+escapeHtml(l.nome||"—")+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+'</td><td>'+escapeHtml(l.vendedor||"—")+'</td><td class="num">'+fmtMoney(l.valor_credito)+'</td><td>'+escapeHtml(l.motivo_perda||"—")+'</td><td>'+(l.retomar_em? fmtDateISO(l.retomar_em) : '—')+'</td>'+
        '<td class="kanban-card-noopen"><button class="linklike" data-cons-reabrir="'+l.id+'">voltar ao funil</button> · <button class="linklike" data-cons-excluir="'+l.id+'" style="color:var(--danger);">excluir</button></td></tr>'; }).join("")+
      '</tbody></table></div>' : '<div class="empty">Nenhum perdido.</div>')+'</div>' : '')+'</div>';
  return header + tiles + filtros + board + listaPerdidos;
}

function consLeadFormHtml(l){
  l = l || {};
  var opt = function(arr, v){ return arr.map(function(x){ return '<option'+(v===x?' selected':'')+'>'+x+'</option>'; }).join(""); };
  return '<div class="field row2"><div class="field"><label>Nome do contato</label><input id="cl-nome" value="'+escapeHtml(l.nome||"")+'"></div><div class="field"><label>Empresa (opcional)</label><input id="cl-empresa" value="'+escapeHtml(l.empresa||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Telefone / WhatsApp</label><input id="cl-telefone" value="'+escapeHtml(l.telefone||"")+'"></div><div class="field"><label>E-mail</label><input id="cl-email" type="email" value="'+escapeHtml(l.email||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>CPF / CNPJ (opcional)</label><input id="cl-doc" value="'+escapeHtml(l.cpf_cnpj||"")+'"></div><div class="field"><label>Origem</label><input id="cl-origem" placeholder="ex: indicação, tráfego pago, carteira" value="'+escapeHtml(l.origem||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Tipo de bem</label><select id="cl-bem"><option value="">—</option>'+opt(CONS_TIPOS_BEM, l.tipo_bem)+'</select></div><div class="field"><label>Administradora</label><select id="cl-adm">'+opt(CONS_ADMINISTRADORAS, l.administradora||"Porto Seguro")+'</select></div></div>'+
    '<div class="field row2">'+moneyFieldHtml("cl-credito", l.valor_credito, "Crédito pretendido (R$)")+moneyFieldHtml("cl-parcela", l.parcela_estimada, "Parcela estimada (R$)")+'</div>'+
    '<div class="field row2"><div class="field"><label>Prazo (meses)</label><input id="cl-prazo" type="number" min="1" step="1" value="'+(l.prazo_meses||"")+'"></div><div class="field"><label>Vendedor(a)</label><select id="cl-vendedor">'+opt(consVendedoresLista(), l.vendedor||consVendedorPadrao())+'</select></div></div>'+
    '<div class="field row2"><div class="field"><label>Etapa</label><select id="cl-etapa">'+opt(CONS_ETAPAS.filter(function(e){ return e!=="Perdido" || l.etapa==="Perdido"; }), l.etapa||"Qualificação")+'</select></div><div class="field"><label>Temperatura</label><select id="cl-temp"><option value="">Sem temperatura</option>'+TEMPERATURAS.map(function(t){ return '<option value="'+t.k+'"'+(l.temperatura===t.k?' selected':'')+'>'+t.label+'</option>'; }).join("")+'</select></div></div>'+
    '<div class="field"><label>Observações</label><textarea id="cl-obs">'+escapeHtml(l.observacoes||"")+'</textarea></div>';
}
function openConsLeadModal(existing, depois){
  openModal(existing? "Editar oportunidade — "+escapeHtml(consNomeLead(existing)) : "Nova oportunidade — Consórcio", consLeadFormHtml(existing), async function(fechar){
    var v = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; };
    var etapa = v("cl-etapa") || "Qualificação";
    var data = {
      nome: v("cl-nome") || null, empresa: v("cl-empresa") || null, telefone: v("cl-telefone") || null, email: v("cl-email") || null,
      cpf_cnpj: v("cl-doc") || null, origem: v("cl-origem") || null, tipo_bem: v("cl-bem") || null, administradora: v("cl-adm") || null,
      valor_credito: parseMoneyBR(v("cl-credito")) || null, parcela_estimada: parseMoneyBR(v("cl-parcela")) || null,
      prazo_meses: parseInt(v("cl-prazo"),10) || null, vendedor: v("cl-vendedor") || null, etapa: etapa,
      temperatura: v("cl-temp") || null, observacoes: v("cl-obs") || null
    };
    if(!data.nome && !data.empresa){ toast("Informe o nome ou a empresa."); return; }
    if(!existing || existing.etapa!==etapa){ data.etapa_atualizada_em = new Date().toISOString(); }
    var abrirVenda = etapa==="Ganho" && !(existing && existing.etapa==="Ganho");
    if(abrirVenda){ data.etapa = existing ? existing.etapa : "Negociação"; delete data.etapa_atualizada_em; }
    if(etapa!=="Ganho" && etapa!=="Perdido" && existing && existing.etapa==="Ganho"){ data.data_ganho = null; data.contrato_assinado = false; data.data_assinatura = null; }
    fechar();
    var id = existing ? existing.id : null;
    if(existing){ await dbUpdate("consorcio_leads", existing.id, data); }
    else { var novo = await dbInsert("consorcio_leads", data); id = novo && novo.id; }
    if(abrirVenda && id){ var lv = consLeadPorId(id); if(lv){ openConsGanhoModal(lv, depois ? function(){ depois(id); } : null); return; } }
    if(depois) depois(id);
  }, existing? "Salvar" : "Criar oportunidade");
}
async function consMudarEtapa(id, etapa, depois){
  var l = consLeadPorId(id); if(!l || l.etapa===etapa) { render(); return; }
  if(etapa==="Perdido"){ openConsPerdidoModal(l); return; }
  if(etapa==="Ganho"){ openConsGanhoModal(l, depois); return; }
  var patch = {etapa: etapa, etapa_atualizada_em: new Date().toISOString()};
  if(etapa==="Ganho" && !l.data_ganho) patch.data_ganho = todayISO();
  if(etapa!=="Ganho"){ patch.data_ganho = null; patch.contrato_assinado = false; patch.data_assinatura = null; }
  if(l.etapa==="Perdido"){ patch.motivo_perda = null; patch.retomar_em = null; }
  await dbUpdate("consorcio_leads", id, patch);
  if(depois) depois();
}
function openConsPerdidoModal(l){
  var body = '<div class="field"><label>Motivo da perda</label><select id="cp-motivo">'+CONS_MOTIVOS_PERDA.map(function(m){ return '<option>'+m+'</option>'; }).join("")+'</select></div>'+
    '<div class="field" id="cp-outro-wrap" style="display:none;"><label>Qual motivo?</label><input id="cp-outro"></div>'+
    retornoCamposHtml("cpr", l.retomar_em || addMonthsISO(todayISO(), 3), "", false, "Ligar")+'<div class="muted" style="font-size:11.5px;">Com data, vira uma tarefa no dia para retomar o contato. Deixe em branco se não for retomar.</div>';
  openModal("Perdido — "+escapeHtml(consNomeLead(l)), body, async function(fechar){
    var sel = document.getElementById("cp-motivo").value, outro = document.getElementById("cp-outro");
    var motivo = sel==="Outro" ? ((outro && outro.value.trim()) || "Outro") : sel;
    var r = lerRetornoCampos("cpr");
    fechar();
    var ok = await dbUpdate("consorcio_leads", l.id, {etapa:"Perdido", etapa_atualizada_em: new Date().toISOString(), motivo_perda: motivo, retomar_em: r.data || null, data_ganho: null, contrato_assinado: false, data_assinatura: null});
    if(ok && r.data){
      await dbInsert("consorcio_tarefas", {lead_id: l.id, titulo: "Retomar contato — "+consNomeLead(l), canal: r.canal==="Campanha" ? "Outro" : r.canal,
        vencimento_em: new Date(r.data+"T09:00:00").toISOString(), status: "Pendente", responsavel: l.vendedor || consVendedorPadrao(),
        descricao: (r.canal==="Campanha" ? "[Campanha] " : "")+(r.obs || ("Perdido por: "+motivo))});
      toast("Marcado como perdido · retomar em "+fmtDateISO(r.data)+".");
    }
  }, "Marcar como perdido");
  wireRetornoCampos("cpr");
  var sel = document.getElementById("cp-motivo"), wrap = document.getElementById("cp-outro-wrap");
  sel.addEventListener("change", function(){ wrap.style.display = sel.value==="Outro" ? "" : "none"; });
  var cancelar = function(){ render(); };
  ["modal-close","modal-cancel"].forEach(function(id){ var b = document.getElementById(id); if(b) b.addEventListener("click", cancelar); });
}
function openConsExcluirModal(l){
  var n = consTarefasDoLead(l.id).length, m = consNotasDoLead(l.id).length;
  openModal("Excluir oportunidade", '<p>Excluir <b>'+escapeHtml(consNomeLead(l))+'</b> do Funil Consórcio?</p><p class="muted">Apaga também '+n+' tarefa(s) e '+m+' nota(s). Não dá para desfazer. Se o cliente pode voltar no futuro, prefira marcar como "Perdido".</p>', async function(fechar){
    fechar();
    closeLeadDetailPanel();
    await dbDelete("consorcio_leads", l.id, ["consorcio_tarefas","consorcio_notas"]);
  }, "Excluir de vez");
  var b = document.getElementById("modal-save"); if(b){ b.style.background = "var(--danger)"; b.style.borderColor = "var(--danger)"; }
}
function openConsTarefaModal(l, tarefa, depois){
  var ed = !!(tarefa && tarefa.id);
  openModal((ed? "Editar tarefa — " : "Agendar tarefa — ")+escapeHtml(consNomeLead(l)), leadTarefaFormHtml(tarefa), async function(fechar){
    var titulo = document.getElementById("lt-titulo").value.trim(), venc = readDateTime("lt-venc");
    if(!titulo){ toast("Descreva a tarefa."); return; }
    if(!venc){ toast("Escolha a data."); return; }
    var data = {titulo: titulo, canal: document.getElementById("lt-canal").value, vencimento_em: venc.iso, descricao: document.getElementById("lt-desc").value.trim() || null};
    fechar();
    if(ed) await dbUpdate("consorcio_tarefas", tarefa.id, data);
    else { data.lead_id = l.id; data.status = "Pendente"; data.responsavel = l.vendedor || consVendedorPadrao(); await dbInsert("consorcio_tarefas", data); }
    if(depois) depois();
  }, ed? "Salvar alteração" : "Salvar");
  if(!ed) return;
  var ex = document.getElementById("lt-excluir");
  if(ex) ex.onclick = async function(){
    if(!ex.getAttribute("data-confirmar")){ ex.setAttribute("data-confirmar","1"); ex.textContent = "clique de novo para excluir"; ex.style.fontWeight = "700"; return; }
    document.getElementById("modal-root").innerHTML = "";
    await dbDelete("consorcio_tarefas", tarefa.id);
    if(depois) depois();
  };
  var re = document.getElementById("lt-reabrir");
  if(re) re.onclick = async function(){
    document.getElementById("modal-root").innerHTML = "";
    await dbUpdate("consorcio_tarefas", tarefa.id, {status:"Pendente", concluido_em:null});
    if(depois) depois();
  };
}
async function consConcluirTarefa(id, depois){
  await dbUpdate("consorcio_tarefas", id, {status:"Concluída", concluido_em: new Date().toISOString()});
  if(depois) depois();
}
async function consTrocarTemperatura(id, temp){
  var l = consLeadPorId(id); if(!l) return;
  var nova = temp!==undefined ? temp : TEMP_CICLO[l.temperatura||""];
  var r = await sb.from("consorcio_leads").update({temperatura: nova || null}).eq("id", id);
  if(r.error){ toast("Erro ao salvar: "+r.error.message); return; }
  state.consorcio_leads = state.consorcio_leads.map(function(x){ return x.id===id ? Object.assign({}, x, {temperatura: nova||null}) : x; });
  render();
}
function openConsPanel(id){
  var l = consLeadPorId(id), root = document.getElementById("panel-root");
  if(!root) return;
  if(!l){ root.innerHTML = ""; return; }
  var etapas = CONS_ETAPAS.filter(function(e){ return e!=="Perdido"; }), cur = etapas.indexOf(l.etapa);
  var stepper = etapas.map(function(e,i){ return '<div class="stage-step '+(l.etapa===e?'current':(cur>=0 && i<cur?'done':''))+'" data-consp-etapa="'+e+'">'+e+'</div>'; }).join("")+
    '<div class="stage-step'+(l.etapa==="Perdido"?' current':'')+'" data-consp-etapa="Perdido" style="flex:0 0 84px;'+(l.etapa==="Perdido"?'':'background:var(--danger-bg);color:var(--danger);border-color:transparent;')+'">Perdido</div>';
  var wa = linkWhatsApp(l.telefone), agoraISO = new Date().toISOString();
  var tarefas = consTarefasDoLead(l.id), notas = consNotasDoLead(l.id);
  var kv = function(k, v){ return v ? '<div class="kv-row"><span class="k">'+k+'</span><span>'+v+'</span></div>' : ''; };
  var body = '<div class="side-panel-head">'+
      '<div class="rowflex"><div><h2>'+escapeHtml(consNomeLead(l))+'</h2><div class="muted">Consórcio · '+escapeHtml(consResumoBem(l))+' · '+escapeHtml(l.vendedor||"—")+'</div></div><button class="panel-close" id="panel-close">&times;</button></div>'+
      '<div class="rowflex" style="gap:8px;margin-top:10px;align-items:center;"><span class="muted" style="font-size:12px;">Temperatura:</span>'+TEMPERATURAS.slice().reverse().map(function(t){ var on = l.temperatura===t.k; return '<button type="button" class="btn btn-sm '+(on?'':'btn-ghost')+'" data-consp-temp="'+t.k+'" style="'+(on? 'background:'+t.cor+';border-color:'+t.cor+';color:#fff;' : '')+'">'+t.label+'</button>'; }).join("")+'</div>'+
      '<div class="stage-stepper" style="margin-top:12px;">'+stepper+'</div>'+
    '</div><div class="side-panel-body">'+
      '<div class="side-panel-section"><h4>Dados</h4><div class="kv-list">'+
        kv("Contato", escapeHtml(l.nome||"—"))+kv("Empresa", escapeHtml(l.empresa||""))+
        kv("Telefone", l.telefone? escapeHtml(l.telefone)+(wa? ' · <a href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>' : '') : '')+
        kv("E-mail", escapeHtml(l.email||""))+kv("CPF / CNPJ", escapeHtml(l.cpf_cnpj||""))+kv("Origem", escapeHtml(l.origem||""))+
        kv("Crédito pretendido", l.valor_credito? fmtMoney(l.valor_credito) : '')+kv("Parcela estimada", l.parcela_estimada? fmtMoney(l.parcela_estimada) : '')+kv("Prazo", l.prazo_meses? l.prazo_meses+' meses' : '')+
        kv("Etapa", escapeHtml(l.etapa)+(l.data_ganho? ' · ganho em '+fmtDateISO(l.data_ganho) : ''))+
        (l.etapa==="Perdido"? kv("Motivo da perda", escapeHtml(l.motivo_perda||"—"))+kv("Retomar em", l.retomar_em? fmtDateISO(l.retomar_em) : '') : '')+
        kv("Criado em", fmtDateTime(l.criado_em))+'</div>'+
        (l.observacoes? '<div class="muted" style="white-space:pre-wrap;margin-top:6px;">'+escapeHtml(l.observacoes)+'</div>' : '')+
        '<div class="rowflex" style="margin-top:10px;gap:10px;"><button class="btn btn-ghost btn-sm" id="consp-editar">Editar dados</button>'+(l.etapa==="Perdido"? '<button class="btn btn-ghost btn-sm" id="consp-reabrir">Voltar ao funil</button>' : '')+'<button class="btn btn-ghost btn-sm" id="consp-excluir" style="color:var(--danger);">Excluir oportunidade</button></div>'+
      '</div>'+
      consVendaPainelHtml(l)+
      '<div class="side-panel-section"><div class="rowflex" style="justify-content:space-between;"><h4>Tarefas</h4><button class="btn btn-ghost btn-sm" id="consp-tarefa">+ Agendar tarefa</button></div>'+
        (tarefas.length? tarefas.map(function(t){ var atr = t.status!=="Concluída" && t.vencimento_em && t.vencimento_em<agoraISO;
          return '<div class="activity-item"><div style="font-weight:600;'+(t.status==="Concluída"?'text-decoration:line-through;opacity:.6;':'')+'">'+escapeHtml(t.titulo)+'</div><div class="meta">'+escapeHtml(t.canal||"—")+' · '+fmtDateTime(t.vencimento_em)+(atr? ' · <span style="color:var(--danger);font-weight:700;">atrasada</span>' : '')+
            (t.status!=="Concluída"? ' · <button class="linklike" data-consp-concluir="'+t.id+'">concluir</button>' : ' · concluída')+' · <button class="linklike" data-consp-editar-tarefa="'+t.id+'">editar / excluir</button></div>'+(t.descricao? '<div class="muted" style="font-size:12px;">'+escapeHtml(t.descricao)+'</div>' : '')+'</div>'; }).join("")
          : '<div class="empty">Nenhuma tarefa. Agende o próximo contato.</div>')+
      '</div>'+
      '<div class="side-panel-section"><h4>Notas</h4>'+
        '<textarea id="consp-nota" placeholder="O que foi conversado, próximos passos…" style="width:100%;min-height:70px;"></textarea>'+
        '<div class="rowflex" style="justify-content:flex-end;margin-top:6px;"><button class="btn btn-primary btn-sm" id="consp-add-nota">Adicionar nota</button></div>'+
        (notas.length? notas.map(function(n){ return '<div class="activity-item"><div style="white-space:pre-wrap;">'+escapeHtml(n.texto)+'</div><div class="meta">'+escapeHtml(n.autor||"")+' · '+fmtDateTime(n.criado_em)+'</div></div>'; }).join("") : '<div class="empty">Nenhuma nota ainda.</div>')+
      '</div>'+
    '</div>';
  root.innerHTML = '<div class="panel-backdrop" id="panel-backdrop"><div class="side-panel">'+body+'</div></div>';
  var reabrirPainel = function(){ openConsPanel(id); };
  document.getElementById("panel-close").onclick = closeLeadDetailPanel;
  document.getElementById("panel-backdrop").addEventListener("click", function(e){ if(e.target.id==="panel-backdrop") closeLeadDetailPanel(); });
  Array.prototype.forEach.call(root.querySelectorAll("[data-consp-etapa]"), function(b){ b.onclick = function(){ var e = b.getAttribute("data-consp-etapa"); if(e==="Perdido"){ closeLeadDetailPanel(); } if(e==="Ganho"){ consMudarEtapa(id, e, reabrirPainel); return; } consMudarEtapa(id, e).then(function(){ if(e!=="Perdido") reabrirPainel(); }); }; });
  Array.prototype.forEach.call(root.querySelectorAll("[data-consp-temp]"), function(b){ b.onclick = function(){ var t = b.getAttribute("data-consp-temp"); consTrocarTemperatura(id, l.temperatura===t ? null : t).then(reabrirPainel); }; });
  Array.prototype.forEach.call(root.querySelectorAll("[data-consp-concluir]"), function(b){ b.onclick = function(){ consConcluirTarefa(b.getAttribute("data-consp-concluir"), reabrirPainel); }; });
  Array.prototype.forEach.call(root.querySelectorAll("[data-consp-editar-tarefa]"), function(b){ b.onclick = function(){ var t = state.consorcio_tarefas.filter(function(x){ return x.id===b.getAttribute("data-consp-editar-tarefa"); })[0]; if(t) openConsTarefaModal(l, t, reabrirPainel); }; });
  document.getElementById("consp-tarefa").onclick = function(){ openConsTarefaModal(l, null, reabrirPainel); };
  wireConsVendaPainel(l, reabrirPainel);
  document.getElementById("consp-editar").onclick = function(){ openConsLeadModal(l, reabrirPainel); };
  document.getElementById("consp-excluir").onclick = function(){ openConsExcluirModal(l); };
  var rb = document.getElementById("consp-reabrir"); if(rb) rb.onclick = function(){ consMudarEtapa(id, "Qualificação").then(reabrirPainel); };
  document.getElementById("consp-add-nota").onclick = async function(){
    var t = document.getElementById("consp-nota").value.trim();
    if(!t){ toast("Escreva a nota."); return; }
    await dbInsert("consorcio_notas", {lead_id: id, texto: t, autor: currentUserName() || currentUser()});
    reabrirPainel();
  };
}
function wireConsorcio(){
  if(state.tab!=="consorcio") return;
  var main = document.getElementById("main");
  var novo = document.getElementById("cons-novo"); if(novo) novo.onclick = function(){ openConsLeadModal(null); };
  var busca = document.getElementById("cf-busca");
  if(busca) busca.oninput = function(){ consFiltro.busca = busca.value; render(); var el = document.getElementById("cf-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  var vend = document.getElementById("cf-vendedor"); if(vend) vend.onchange = function(){ consFiltro.vendedor = vend.value; render(); };
  var temp = document.getElementById("cf-temp"); if(temp) temp.onchange = function(){ consFiltro.temperatura = temp.value; render(); };
  var tp = document.getElementById("cons-toggle-perdidos"); if(tp) tp.onclick = function(){ consPerdidosAberto = !consPerdidosAberto; render(); };
  function cada(sel, fn){ Array.prototype.forEach.call(main.querySelectorAll(sel), fn); }
  cada("[data-cons-open]", function(el){ el.addEventListener("click", function(e){ if(e.target.closest("select,button,a,.kanban-card-noopen")) return; openConsPanel(el.getAttribute("data-cons-open")); }); });
  cada("[data-cons-etapa]", function(s){ s.onchange = function(){ consMudarEtapa(s.getAttribute("data-cons-etapa"), s.value); }; });
  cada("[data-cons-pct]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-cons-pct")); if(l) openConsPctModal(l); }; });
  var pp = document.getElementById("cons-pct-padrao"); if(pp) pp.onclick = openConsPctPadraoModal;
  cada("[data-cons-assinar]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-cons-assinar")); if(l) openConsAssinarModal(l); }; });
  cada("[data-cons-editar]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-cons-editar")); if(l) openConsLeadModal(l); }; });
  cada("[data-cons-nova-tarefa]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-cons-nova-tarefa")); if(l) openConsTarefaModal(l, null); }; });
  cada("[data-cons-excluir]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-cons-excluir")); if(l) openConsExcluirModal(l); }; });
  cada("[data-cons-reabrir]", function(b){ b.onclick = function(){ consMudarEtapa(b.getAttribute("data-cons-reabrir"), "Qualificação"); }; });
  cada("[data-cons-concluir]", function(b){ b.onclick = function(){ consConcluirTarefa(b.getAttribute("data-cons-concluir")); }; });
  cada("[data-cons-editar-tarefa]", function(b){ b.onclick = function(){ var t = state.consorcio_tarefas.filter(function(x){ return x.id===b.getAttribute("data-cons-editar-tarefa"); })[0]; var l = t && consLeadPorId(t.lead_id); if(l) openConsTarefaModal(l, t); }; });
  cada("[data-cons-temp]", function(d){ d.onclick = function(e){ e.stopPropagation(); consTrocarTemperatura(d.getAttribute("data-cons-temp")); }; });
  cada("[data-cons-drag]", function(card){
    card.addEventListener("dragstart", function(e){ e.dataTransfer.setData("text/plain", card.getAttribute("data-cons-drag")); card.classList.add("dragging"); });
    card.addEventListener("dragend", function(){ card.classList.remove("dragging"); });
  });
  cada("[data-cons-drop]", function(col){
    col.addEventListener("dragover", function(e){ e.preventDefault(); col.classList.add("drag-over"); });
    col.addEventListener("dragleave", function(){ col.classList.remove("drag-over"); });
    col.addEventListener("drop", function(e){ e.preventDefault(); col.classList.remove("drag-over"); var id = e.dataTransfer.getData("text/plain"); if(id && consLeadPorId(id)) consMudarEtapa(id, col.getAttribute("data-cons-drop")); });
  });
}
/* ================= CONSÓRCIO: venda fechada, comissão e Clientes consórcio =================
   Ao mover para "Ganho" abre a ficha da venda (crédito contratado, grupo/cota, % de comissão)
   e o sistema calcula a comissão da One Plus e o repasse ao vendedor(a).
   Enquanto o contrato não é assinado, o negócio fica na coluna "Ganho · aguardando assinatura".
   Marcou "contrato assinado": sai do pipeline e passa a aparecer em Clientes consórcio.
   Colunas novas em consorcio_leads: ver migracao-consorcio-clientes-comissao-2026-11.sql. */
var CONS_COMISSAO_PADRAO = 3.3;   /* % que a Porto paga à One Plus (reserva, se o padrão não estiver salvo) */
function consPctPadrao(){ var v = state.params && state.params.consorcio_comissao_padrao; return (v!=null && v!=="" && !isNaN(v)) ? Number(v) : CONS_COMISSAO_PADRAO; }
function consPctDe(l){ return l.comissao_pct!=null ? Number(l.comissao_pct) : consPctPadrao(); }
var CONS_SITUACOES = ["Ativo","Contemplado","Cancelado"];
var consCliFiltro = {busca:"", situacao:"", comissao:""};

function consEhCliente(l){ return l && l.etapa==="Ganho" && !!l.contrato_assinado; }
function consAguardandoAssinatura(l){ return l && l.etapa==="Ganho" && !l.contrato_assinado; }
function consCreditoVenda(l){ return Number(l.valor_credito)||0; }
function consCalcComissao(credito, pct, repassePct, parcelas){
  credito = Number(credito)||0; pct = Number(pct)||0; repassePct = Number(repassePct)||0; parcelas = parseInt(parcelas,10)||1;
  var com = Math.round(credito*pct)/100, rep = Math.round(credito*repassePct)/100;
  return {comissao: com, repasse: rep, liquido: Math.round((com-rep)*100)/100, parcelas: parcelas, porParcela: Math.round(com/parcelas*100)/100};
}
function consComissaoDe(l){
  if(l.comissao_valor!=null) return Number(l.comissao_valor)||0;
  return consCalcComissao(consCreditoVenda(l), consPctDe(l), 0, 1).comissao;
}
function consRecebido(l){ return Number(l.comissao_recebida_valor)||0; }
function consAReceber(l){ return Math.max(0, Math.round((consComissaoDe(l)-consRecebido(l))*100)/100); }
function consStatusComissao(l){
  var c = consComissaoDe(l), r = consRecebido(l);
  if(!c) return {k:"sem", label:"Sem comissão", cor:"var(--muted)"};
  if(r >= c-0.005) return {k:"recebida", label:"Recebida", cor:"#2E9E5B"};
  if(r > 0) return {k:"parcial", label:"Parcial", cor:"#E0A526"};
  return {k:"prevista", label:"A receber", cor:"#3B82C4"};
}
function consPctTxt(v){ return (v==null || v==="") ? "—" : String(Math.round(Number(v)*1000)/1000).replace(".",",")+"%"; }
function consNumBR(v){ return (v==null || v==="") ? "" : String(v).replace(".",","); }
function consVendedoresLista(){
  var base = ["Henrique","Alana","Kelly","Agatha"], vistos = {};
  base.forEach(function(v){ vistos[v]=1; });
  (state.consorcio_leads||[]).forEach(function(l){ if(l.vendedor && !vistos[l.vendedor]){ vistos[l.vendedor]=1; base.push(l.vendedor); } });
  return base;
}
function consPilula(txt, cor){ return '<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:'+cor+';background:color-mix(in srgb, '+cor+' 13%, transparent);white-space:nowrap;">'+txt+'</span>'; }

/* Ficha da venda (abre ao marcar Ganho; também serve para editar depois) */
function openConsGanhoModal(l, depois){
  var ja = l.etapa==="Ganho";
  var pct = consPctDe(l);
  var rep = l.repasse_pct!=null ? l.repasse_pct : 0;
  var body = '<div class="muted" style="margin-bottom:10px;">Preencha os dados do contrato. A comissão é calculada sozinha sobre o crédito contratado.</div>'+
    '<div class="field row2"><div class="field"><label>Data da venda</label><input id="cg-data" type="date" value="'+escapeHtml(l.data_ganho || todayISO())+'"></div>'+
      moneyFieldHtml("cg-credito", l.valor_credito, "Crédito contratado (R$)")+'</div>'+
    '<div class="field row2"><div class="field"><label>Grupo</label><input id="cg-grupo" value="'+escapeHtml(l.grupo||"")+'"></div><div class="field"><label>Cota</label><input id="cg-cota" value="'+escapeHtml(l.cota||"")+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Prazo (meses)</label><input id="cg-prazo" type="number" min="1" step="1" value="'+(l.prazo_meses||"")+'"></div>'+moneyFieldHtml("cg-parcela", l.parcela_estimada, "Parcela do cliente (R$)")+'</div>'+
    '<div class="field row2"><div class="field"><label>Comissão One Plus (% do crédito)</label><input id="cg-pct" inputmode="decimal" value="'+consNumBR(pct)+'"></div>'+
      '<div class="field"><label>Comissão paga em (parcelas)</label><input id="cg-parc" type="number" min="1" step="1" value="'+(l.comissao_parcelas||1)+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Repasse ao vendedor(a) (% do crédito)</label><input id="cg-rep" inputmode="decimal" value="'+consNumBR(rep)+'"></div>'+
      '<div class="field"><label>Vendedor(a)</label><select id="cg-vend">'+consVendedoresLista().map(function(v){ return '<option'+((l.vendedor||consVendedorPadrao())===v?' selected':'')+'>'+escapeHtml(v)+'</option>'; }).join("")+'</select></div></div>'+
    '<div id="cg-calc" style="background:var(--surface-2);border-radius:12px;padding:12px 14px;margin:6px 0 12px;"></div>'+
    '<label style="display:flex;gap:9px;align-items:center;font-weight:600;cursor:pointer;"><input type="checkbox" id="cg-assinado"'+(l.contrato_assinado?' checked':'')+' style="width:18px;height:18px;"> Contrato assinado</label>'+
    '<div class="field" id="cg-ass-wrap" style="margin-top:8px;'+(l.contrato_assinado?'':'display:none;')+'"><label>Data da assinatura</label><input id="cg-ass-data" type="date" value="'+escapeHtml(l.data_assinatura || todayISO())+'"></div>'+
    '<div class="muted" style="font-size:11.5px;margin-top:6px;">Com o contrato assinado, o negócio sai do funil e passa para <b>Clientes consórcio</b>. Sem assinatura, fica na coluna "Ganho · aguardando assinatura".</div>';
  openModal((ja? "Venda e comissão — " : "Venda fechada 🎉 — ")+escapeHtml(consNomeLead(l)), body, async function(fechar){
    var g = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; };
    var credito = parseMoneyBR(g("cg-credito"));
    if(!credito){ toast("Informe o crédito contratado."); return; }
    var c = consCalcComissao(credito, parseMoneyBR(g("cg-pct")), parseMoneyBR(g("cg-rep")), g("cg-parc"));
    var assinado = document.getElementById("cg-assinado").checked;
    var patch = {
      etapa: "Ganho", data_ganho: g("cg-data") || todayISO(), valor_credito: credito,
      grupo: g("cg-grupo") || null, cota: g("cg-cota") || null,
      prazo_meses: parseInt(g("cg-prazo"),10) || null, parcela_estimada: parseMoneyBR(g("cg-parcela")) || null,
      vendedor: g("cg-vend") || l.vendedor || null,
      comissao_pct: parseMoneyBR(g("cg-pct")), comissao_valor: c.comissao, comissao_parcelas: c.parcelas,
      repasse_pct: parseMoneyBR(g("cg-rep")), repasse_valor: c.repasse,
      contrato_assinado: assinado, data_assinatura: assinado ? (g("cg-ass-data") || todayISO()) : null,
      motivo_perda: null, retomar_em: null
    };
    if(!l.situacao) patch.situacao = "Ativo";
    if(l.etapa!=="Ganho") patch.etapa_atualizada_em = new Date().toISOString();
    fechar();
    var ok = await dbUpdate("consorcio_leads", l.id, patch);
    if(ok){
      if(assinado && !l.contrato_assinado) toast("Contrato assinado · "+consNomeLead(l)+" agora está em Clientes consórcio.");
      else if(!ja) toast("Venda registrada · comissão de "+fmtMoney(c.comissao)+".");
    }
    if(depois) depois();
  }, ja? "Salvar" : "Registrar venda");
  var calc = function(){
    var g = function(id){ var el = document.getElementById(id); return el ? el.value : ""; };
    var credito = parseMoneyBR(g("cg-credito")), pc = parseMoneyBR(g("cg-pct")), rp = parseMoneyBR(g("cg-rep"));
    var c = consCalcComissao(credito, pc, rp, g("cg-parc"));
    var box = document.getElementById("cg-calc"); if(!box) return;
    box.innerHTML = credito ?
      '<div style="display:flex;justify-content:space-between;gap:10px;"><span>Comissão One Plus <span class="muted">('+consPctTxt(pc)+' de '+fmtMoney(credito)+')</span></span><b>'+fmtMoney(c.comissao)+'</b></div>'+
      (c.parcelas>1? '<div class="muted" style="font-size:12px;text-align:right;">'+c.parcelas+' parcelas de '+fmtMoney(c.porParcela)+'</div>' : '')+
      (rp? '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:4px;"><span>Repasse ao vendedor(a) <span class="muted">('+consPctTxt(rp)+')</span></span><span>− '+fmtMoney(c.repasse)+'</span></div>' : '')+
      '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:6px;padding-top:6px;border-top:1px solid var(--border);font-size:15px;"><span>Fica para a One Plus</span><b style="color:#2E9E5B;">'+fmtMoney(c.liquido)+'</b></div>'
      : '<span class="muted">Informe o crédito contratado para calcular a comissão.</span>';
  };
  ["cg-credito","cg-pct","cg-rep","cg-parc"].forEach(function(id){ var el = document.getElementById(id); if(el){ el.addEventListener("input", calc); el.addEventListener("blur", calc); } });
  var ck = document.getElementById("cg-assinado"), wrap = document.getElementById("cg-ass-wrap");
  ck.addEventListener("change", function(){ wrap.style.display = ck.checked ? "" : "none"; });
  calc();
  var cancelar = function(){ render(); };
  ["modal-close","modal-cancel"].forEach(function(id){ var b = document.getElementById(id); if(b) b.addEventListener("click", cancelar); });
}
function openConsAssinarModal(l, depois){
  var body = '<p><b>'+escapeHtml(consNomeLead(l))+'</b> assinou o contrato?</p>'+
    '<div class="field"><label>Data da assinatura</label><input id="ca-data" type="date" value="'+todayISO()+'"></div>'+
    '<div class="muted" style="font-size:12px;">O negócio sai do funil e passa para Clientes consórcio. Comissão: <b>'+fmtMoney(consComissaoDe(l))+'</b>.</div>';
  openModal("Contrato assinado", body, async function(fechar){
    var d = document.getElementById("ca-data").value || todayISO();
    fechar();
    var ok = await dbUpdate("consorcio_leads", l.id, {contrato_assinado: true, data_assinatura: d, situacao: l.situacao || "Ativo"});
    if(ok) toast(consNomeLead(l)+" agora está em Clientes consórcio.");
    if(depois) depois();
  }, "Confirmar assinatura");
}
function openConsRecebimentoModal(l, depois){
  var falta = consAReceber(l);
  var body = '<div class="muted" style="margin-bottom:8px;">Comissão total '+fmtMoney(consComissaoDe(l))+' · já recebido '+fmtMoney(consRecebido(l))+' · falta '+fmtMoney(falta)+'</div>'+
    '<div class="field row2">'+moneyFieldHtml("cr-valor", falta, "Valor recebido agora (R$)")+'<div class="field"><label>Data</label><input id="cr-data" type="date" value="'+todayISO()+'"></div></div>'+
    (consRecebido(l)? '<button type="button" class="linklike" id="cr-zerar" style="color:var(--danger);font-size:12px;">zerar recebimentos deste cliente</button>' : '');
  openModal("Comissão recebida — "+escapeHtml(consNomeLead(l)), body, async function(fechar){
    var v = parseMoneyBR(document.getElementById("cr-valor").value);
    if(!v){ toast("Informe o valor recebido."); return; }
    fechar();
    await dbUpdate("consorcio_leads", l.id, {comissao_recebida_valor: Math.round((consRecebido(l)+v)*100)/100, comissao_recebida_em: document.getElementById("cr-data") ? document.getElementById("cr-data").value : todayISO()});
    if(depois) depois();
  }, "Registrar recebimento");
  var z = document.getElementById("cr-zerar");
  if(z) z.onclick = async function(){
    if(!z.getAttribute("data-c")){ z.setAttribute("data-c","1"); z.textContent = "clique de novo para zerar"; z.style.fontWeight = "700"; return; }
    document.getElementById("modal-root").innerHTML = "";
    await dbUpdate("consorcio_leads", l.id, {comissao_recebida_valor: 0, comissao_recebida_em: null});
    if(depois) depois();
  };
}

/* Ajuste rápido do % de comissão de uma cota: digita o %, recalcula comissão e repasse */
function openConsPctModal(l, depois){
  var cred = consCreditoVenda(l), rp = Number(l.repasse_pct)||0;
  var body = '<div class="muted" style="margin-bottom:10px;">Crédito contratado: <b>'+fmtMoney(cred)+'</b>. Digite o % desta cota; a comissão é recalculada na hora.</div>'+
    '<div class="field row2"><div class="field"><label>Comissão One Plus (%)</label><input id="cpx-pct" inputmode="decimal" value="'+consNumBR(consPctDe(l))+'"></div>'+
    '<div class="field"><label>Repasse ao vendedor(a) (%)</label><input id="cpx-rep" inputmode="decimal" value="'+consNumBR(rp)+'"></div></div>'+
    '<div id="cpx-calc" style="background:var(--surface-2);border-radius:12px;padding:12px 14px;margin-top:4px;"></div>';
  openModal("Ajustar comissão — "+escapeHtml(consNomeLead(l)), body, async function(fechar){
    var pc = parseMoneyBR(document.getElementById("cpx-pct").value), r = parseMoneyBR(document.getElementById("cpx-rep").value);
    if(!pc && pc!==0){ toast("Informe o %."); return; }
    var c = consCalcComissao(cred, pc, r, l.comissao_parcelas||1);
    fechar();
    var ok = await dbUpdate("consorcio_leads", l.id, {comissao_pct: pc, comissao_valor: c.comissao, repasse_pct: r, repasse_valor: c.repasse});
    if(ok) toast("Comissão atualizada: "+consPctTxt(pc)+" = "+fmtMoney(c.comissao)+".");
    if(depois) depois();
  }, "Salvar comissão");
  var calc = function(){
    var pc = parseMoneyBR(document.getElementById("cpx-pct").value), r = parseMoneyBR(document.getElementById("cpx-rep").value);
    var c = consCalcComissao(cred, pc, r, 1), box = document.getElementById("cpx-calc"); if(!box) return;
    box.innerHTML = '<div style="display:flex;justify-content:space-between;"><span>Comissão One Plus ('+consPctTxt(pc)+')</span><b>'+fmtMoney(c.comissao)+'</b></div>'+
      (r? '<div style="display:flex;justify-content:space-between;margin-top:4px;"><span>Repasse ('+consPctTxt(r)+')</span><span>− '+fmtMoney(c.repasse)+'</span></div>' : '')+
      '<div style="display:flex;justify-content:space-between;margin-top:6px;padding-top:6px;border-top:1px solid var(--border);"><span>Fica para a One Plus</span><b style="color:#2E9E5B;">'+fmtMoney(c.liquido)+'</b></div>';
  };
  ["cpx-pct","cpx-rep"].forEach(function(id){ document.getElementById(id).addEventListener("input", calc); });
  calc();
  var el = document.getElementById("cpx-pct"); if(el){ el.focus(); el.select(); }
}
/* % padrão das próximas vendas (fica salvo nos Parâmetros; só quem tem acesso total altera) */
function consPctPadraoBtn(){
  if(state.perfil!=="total") return '';
  return '<button class="btn btn-ghost" id="cons-pct-padrao" title="% usado nas próximas vendas; cada cota pode ser ajustada">Comissão padrão: '+consPctTxt(consPctPadrao())+' ✎</button>';
}
function openConsPctPadraoModal(){
  var body = '<div class="field"><label>Comissão padrão do consórcio (%)</label><input id="cpp-pct" inputmode="decimal" value="'+consNumBR(consPctPadrao())+'"></div>'+
    '<div class="muted" style="font-size:12px;">Vale para as próximas vendas marcadas como ganho (ex.: mês de campanha com 4%). Vendas já registradas não mudam — para elas use "✎ ajustar %" em cada cota.</div>';
  openModal("Comissão padrão", body, async function(fechar){
    var v = parseMoneyBR(document.getElementById("cpp-pct").value);
    if(!v){ toast("Informe o %."); return; }
    fechar();
    var r = await sb.from("params").update({consorcio_comissao_padrao: v}).eq("id",1);
    if(r.error){ toast("Erro ao salvar: "+r.error.message); return; }
    state.params = Object.assign({}, state.params, {consorcio_comissao_padrao: v});
    toast("Comissão padrão agora é "+consPctTxt(v)+".");
    render();
  }, "Salvar");
}

/* Bloco do painel lateral com contrato e comissão */
function consVendaPainelHtml(l){
  if(l.etapa!=="Ganho") return "";
  var st = consStatusComissao(l);
  var kv = function(k, v){ return v ? '<div class="kv-row"><span class="k">'+k+'</span><span>'+v+'</span></div>' : ''; };
  return '<div class="side-panel-section"><div class="rowflex" style="justify-content:space-between;"><h4>Contrato e comissão</h4>'+consPilula(l.contrato_assinado? "Contrato assinado" : "Aguardando assinatura", l.contrato_assinado? "#2E9E5B" : "#E0A526")+'</div><div class="kv-list">'+
    kv("Venda em", l.data_ganho? fmtDateISO(l.data_ganho) : "")+kv("Assinado em", l.data_assinatura? fmtDateISO(l.data_assinatura) : "")+
    kv("Grupo / cota", [l.grupo, l.cota].filter(Boolean).map(escapeHtml).join(" / "))+
    kv("Crédito contratado", fmtMoney(consCreditoVenda(l)))+
    kv("Comissão One Plus", '<b>'+fmtMoney(consComissaoDe(l))+'</b> <span class="muted">('+consPctTxt(consPctDe(l))+(l.comissao_parcelas>1? ' · '+l.comissao_parcelas+'x' : '')+')</span> <button type="button" class="linklike" id="consp-pct">✎ ajustar %</button>')+
    (Number(l.repasse_valor)? kv("Repasse vendedor(a)", fmtMoney(l.repasse_valor)+' <span class="muted">('+consPctTxt(l.repasse_pct)+')</span>') : '')+
    kv("Recebido", fmtMoney(consRecebido(l))+' · '+consPilula(st.label, st.cor))+
    (l.contrato_assinado? kv("Situação", escapeHtml(l.situacao||"Ativo")) : '')+
    '</div><div class="rowflex" style="margin-top:10px;gap:8px;flex-wrap:wrap;">'+
      '<button class="btn btn-ghost btn-sm" id="consp-venda">Editar venda / comissão</button>'+
      (l.contrato_assinado? '<button class="btn btn-ghost btn-sm" id="consp-receber">Registrar recebimento</button>' : '<button class="btn btn-primary btn-sm" id="consp-assinar">Contrato assinado ✓</button>')+
    '</div></div>';
}
function wireConsVendaPainel(l, reabrir){
  var b = document.getElementById("consp-venda"); if(b) b.onclick = function(){ openConsGanhoModal(l, reabrir); };
  var pc = document.getElementById("consp-pct"); if(pc) pc.onclick = function(){ openConsPctModal(l, reabrir); };
  var a = document.getElementById("consp-assinar"); if(a) a.onclick = function(){ openConsAssinarModal(l, reabrir); };
  var r = document.getElementById("consp-receber"); if(r) r.onclick = function(){ openConsRecebimentoModal(l, reabrir); };
}

/* Tela Clientes consórcio */
function consClientesFiltrados(){
  return state.consorcio_leads.filter(consEhCliente).filter(function(l){
    if(consCliFiltro.situacao && (l.situacao||"Ativo")!==consCliFiltro.situacao) return false;
    if(consCliFiltro.comissao){ var k = consStatusComissao(l).k; if(consCliFiltro.comissao==="pendente" ? (k==="recebida"||k==="sem") : k!==consCliFiltro.comissao) return false; }
    if(consCliFiltro.busca){
      var alvo = [l.nome,l.empresa,l.telefone,l.email,l.grupo,l.cota,l.cpf_cnpj].join(" ").toLowerCase();
      if(alvo.indexOf(consCliFiltro.busca.toLowerCase())===-1) return false;
    }
    return true;
  }).sort(function(a,b){ return String(a.data_assinatura||"") < String(b.data_assinatura||"") ? 1 : -1; });
}
function viewConsorcioClientes(){
  var todos = state.consorcio_leads.filter(consEhCliente);
  var lista = consClientesFiltrados();
  var ativos = todos.filter(function(l){ return (l.situacao||"Ativo")!=="Cancelado"; });
  var soma = function(L, f){ return L.reduce(function(s,l){ return s+f(l); },0); };
  var mk = todayMonthKey();
  var doMes = todos.filter(function(l){ return monthKeyFromISO(l.data_assinatura)===mk; });
  var header = '<div class="topbar"><div><h1>Clientes consórcio</h1><div class="desc">Vendas com contrato assinado · saem do funil e ficam aqui com a comissão</div></div>'+
    '<div class="rowflex">'+consPctPadraoBtn()+'<button class="btn btn-ghost" id="ccl-excel">Exportar Excel</button></div></div>';
  var tiles = '<div class="tiles">'+
    tile("Clientes ativos", ativos.length, fmtMoney(soma(ativos, consCreditoVenda))+" em crédito")+
    tile("Assinados em "+monthLabel(mk), doMes.length, "comissão "+fmtMoney(soma(doMes, consComissaoDe)))+
    tile("Comissão total", fmtMoney(soma(todos, consComissaoDe)), "recebido "+fmtMoney(soma(todos, consRecebido)))+
    tile("A receber", fmtMoney(soma(todos, consAReceber)), todos.filter(function(l){ return consAReceber(l)>0; }).length+" cliente(s)")+
  '</div>';
  var filtros = '<div class="funil-filterbar">'+
    '<div class="field grow"><label>Buscar</label><input id="ccl-busca" placeholder="Nome, empresa, grupo, cota" value="'+escapeHtml(consCliFiltro.busca)+'"></div>'+
    '<div class="field"><label>Situação</label><select id="ccl-sit"><option value="">Todas</option>'+CONS_SITUACOES.map(function(s){ return '<option'+(consCliFiltro.situacao===s?' selected':'')+'>'+s+'</option>'; }).join("")+'</select></div>'+
    '<div class="field"><label>Comissão</label><select id="ccl-com"><option value="">Todas</option>'+[["pendente","Falta receber"],["prevista","A receber"],["parcial","Parcial"],["recebida","Recebida"]].map(function(o){ return '<option value="'+o[0]+'"'+(consCliFiltro.comissao===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join("")+'</select></div>'+
  '</div>';
  var tabela = '<div class="card"><div class="card-head"><h2>Clientes</h2><div class="meta">'+lista.length+' · '+fmtMoney(soma(lista, consCreditoVenda))+' em crédito · comissão '+fmtMoney(soma(lista, consComissaoDe))+'</div></div><div class="card-body">'+
    (lista.length? '<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Bem</th><th>Grupo / cota</th><th class="num">Crédito</th><th>Assinado em</th><th>Vendedor(a)</th><th class="num">Comissão</th><th class="num">Recebido</th><th>Situação</th><th></th></tr></thead><tbody>'+
      lista.map(function(l){
        var st = consStatusComissao(l), wa = linkWhatsApp(l.telefone);
        return '<tr class="rowlink" data-cons-open="'+l.id+'" style="cursor:pointer;">'+
          '<td><b>'+escapeHtml(l.nome||"—")+'</b>'+(l.empresa?' <span class="muted">('+escapeHtml(l.empresa)+')</span>':'')+(l.telefone? '<div class="muted" style="font-size:12px;">'+escapeHtml(l.telefone)+(wa? ' · <a class="kanban-card-noopen" href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>' : '')+'</div>' : '')+'</td>'+
          '<td>'+escapeHtml(consResumoBem(l))+'</td>'+
          '<td>'+([l.grupo, l.cota].filter(Boolean).map(escapeHtml).join(" / ") || '<span class="muted">—</span>')+'</td>'+
          '<td class="num">'+fmtMoney(consCreditoVenda(l))+'</td>'+
          '<td>'+(l.data_assinatura? fmtDateISO(l.data_assinatura) : '—')+'</td>'+
          '<td>'+escapeHtml(l.vendedor||"—")+'</td>'+
          '<td class="num"><b>'+fmtMoney(consComissaoDe(l))+'</b><div class="muted" style="font-size:11.5px;"><button type="button" class="linklike kanban-card-noopen" data-ccl-pct="'+l.id+'" title="Ajustar o % de comissão desta cota">'+consPctTxt(consPctDe(l))+' ✎</button>'+(Number(l.repasse_valor)? ' · repasse '+fmtMoney(l.repasse_valor) : '')+'</div></td>'+
          '<td class="num">'+fmtMoney(consRecebido(l))+'<div>'+consPilula(st.label, st.cor)+'</div></td>'+
          '<td class="kanban-card-noopen"><select data-ccl-sit="'+l.id+'" style="min-width:118px;">'+CONS_SITUACOES.map(function(s){ return '<option'+((l.situacao||"Ativo")===s?' selected':'')+'>'+s+'</option>'; }).join("")+'</select></td>'+
          '<td class="kanban-card-noopen" style="white-space:nowrap;">'+(consAReceber(l)>0? '<button class="linklike" data-ccl-receber="'+l.id+'">recebi</button> · ' : '')+'<button class="linklike" data-ccl-venda="'+l.id+'">editar</button></td>'+
        '</tr>';
      }).join("")+'</tbody></table></div>'
      : '<div class="empty">'+(todos.length? 'Nenhum cliente com esse filtro.' : 'Nenhum cliente ainda. Quando um negócio do Funil Consórcio for marcado como ganho e o contrato assinado, ele aparece aqui.')+'</div>')+
  '</div></div>';
  /* Comissão por mês da assinatura (últimos 6 meses) */
  var meses = []; for(var i=5;i>=0;i--) meses.push(monthKeyAdd(mk,-i));
  var porMes = '<div class="card"><div class="card-head"><h2>Comissão por mês</h2><div class="meta">pela data da assinatura</div></div><div class="card-body"><div class="tablewrap"><table class="grid"><thead><tr><th>Mês</th><th class="num">Contratos</th><th class="num">Crédito</th><th class="num">Comissão One Plus</th><th class="num">Repasse</th><th class="num">Líquido</th><th class="num">Recebido</th></tr></thead><tbody>'+
    meses.map(function(m){
      var L = todos.filter(function(l){ return monthKeyFromISO(l.data_assinatura)===m; });
      var com = soma(L, consComissaoDe), rep = soma(L, function(l){ return Number(l.repasse_valor)||0; });
      return '<tr'+(m===mk?' style="font-weight:700;"':'')+'><td>'+monthLabel(m)+'</td><td class="num">'+L.length+'</td><td class="num">'+fmtMoney(soma(L, consCreditoVenda))+'</td><td class="num">'+fmtMoney(com)+'</td><td class="num">'+fmtMoney(rep)+'</td><td class="num">'+fmtMoney(com-rep)+'</td><td class="num">'+fmtMoney(soma(L, consRecebido))+'</td></tr>';
    }).join("")+'</tbody></table></div></div></div>';
  return header + tiles + filtros + tabela + porMes;
}
function exportarConsClientesExcel(){
  var L = state.consorcio_leads.filter(consEhCliente);
  if(!L.length){ toast("Nenhum cliente consórcio ainda."); return; }
  var rows = L.map(function(l){ return {"Cliente": l.nome||"", "Empresa": l.empresa||"", "Telefone": l.telefone||"", "E-mail": l.email||"", "CPF/CNPJ": l.cpf_cnpj||"",
    "Bem": l.tipo_bem||"", "Administradora": l.administradora||"", "Grupo": l.grupo||"", "Cota": l.cota||"", "Crédito": consCreditoVenda(l), "Prazo (meses)": l.prazo_meses||"", "Parcela": Number(l.parcela_estimada)||"",
    "Venda em": l.data_ganho||"", "Assinado em": l.data_assinatura||"", "Vendedor(a)": l.vendedor||"", "% comissão": Number(l.comissao_pct)||"", "Comissão": consComissaoDe(l), "% repasse": Number(l.repasse_pct)||"", "Repasse": Number(l.repasse_valor)||0,
    "Líquido One Plus": consComissaoDe(l)-(Number(l.repasse_valor)||0), "Recebido": consRecebido(l), "A receber": consAReceber(l), "Situação": l.situacao||"Ativo"}; });
  var ws = XLSX.utils.json_to_sheet(rows), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Clientes consórcio");
  XLSX.writeFile(wb, "clientes-consorcio-oneplus-"+todayISO()+".xlsx");
}
function wireConsorcioClientes(){
  if(state.tab!=="consorcio_clientes") return;
  var main = document.getElementById("main");
  function cada(sel, fn){ Array.prototype.forEach.call(main.querySelectorAll(sel), fn); }
  var busca = document.getElementById("ccl-busca");
  if(busca) busca.oninput = function(){ consCliFiltro.busca = busca.value; render(); var el = document.getElementById("ccl-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
  var sit = document.getElementById("ccl-sit"); if(sit) sit.onchange = function(){ consCliFiltro.situacao = sit.value; render(); };
  var com = document.getElementById("ccl-com"); if(com) com.onchange = function(){ consCliFiltro.comissao = com.value; render(); };
  var ex = document.getElementById("ccl-excel"); if(ex) ex.onclick = exportarConsClientesExcel;
  cada("[data-cons-open]", function(el){ el.addEventListener("click", function(e){ if(e.target.closest("select,button,a,.kanban-card-noopen")) return; openConsPanel(el.getAttribute("data-cons-open")); }); });
  cada("[data-ccl-sit]", function(s){ s.onchange = function(){ dbUpdate("consorcio_leads", s.getAttribute("data-ccl-sit"), {situacao: s.value}); }; });
  cada("[data-ccl-receber]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-ccl-receber")); if(l) openConsRecebimentoModal(l); }; });
  cada("[data-ccl-pct]", function(b){ b.onclick = function(e){ e.stopPropagation(); var l = consLeadPorId(b.getAttribute("data-ccl-pct")); if(l) openConsPctModal(l); }; });
  var pp = document.getElementById("cons-pct-padrao"); if(pp) pp.onclick = openConsPctPadraoModal;
  cada("[data-ccl-venda]", function(b){ b.onclick = function(){ var l = consLeadPorId(b.getAttribute("data-ccl-venda")); if(l) openConsGanhoModal(l); }; });
}

function viewSemAcesso(){
  return '<div class="card" style="max-width:560px;margin:40px auto;"><div class="card-body"><h2 style="margin-top:0;">Acesso ainda não liberado</h2>'+
    '<p>O seu usuário (<b>'+escapeHtml(currentUser())+'</b>) ainda não tem acesso ao sistema. Fale com o Henrique para liberar.</p></div></div>';
}


/* ================= FUNIL: temperatura do negócio + excluir negócio =================
   Temperatura (leads.temperatura): bolinha no cartão — 🔵 frio, 🟡 morno, 🟢 quente.
   Um clique na bolinha troca (sem → frio → morno → quente → frio). Nas colunas do Kanban os
   quentes aparecem primeiro. Excluir: apaga o negócio de vez (com tarefas, notas, documentos
   e implantação ligados); bloqueado se o negócio já virou cliente. */
var TEMPERATURAS = [
  {k:"quente", label:"Quente", cor:"#2E9E5B", dica:"vale colocar energia"},
  {k:"morno",  label:"Morno",  cor:"#E0A526", dica:"acompanhar"},
  {k:"frio",   label:"Frio",   cor:"#3B82C4", dica:"pouca chance agora"}
];
var TEMP_CICLO = {"":"frio", "frio":"morno", "morno":"quente", "quente":"frio"};
function tempInfo(k){ for(var i=0;i<TEMPERATURAS.length;i++){ if(TEMPERATURAS[i].k===k) return TEMPERATURAS[i]; } return null; }
function tempRank(l){ return {quente:0, morno:1, frio:2}[l.temperatura] !== undefined ? {quente:0, morno:1, frio:2}[l.temperatura] : 3; }
function tempDotHtml(l, tamanho){
  var t = tempInfo(l.temperatura), s = tamanho || 12;
  var estilo = 'display:inline-block;width:'+s+'px;height:'+s+'px;border-radius:50%;vertical-align:middle;flex:0 0 auto;'+
    (t? 'background:'+t.cor+';box-shadow:0 0 0 2px '+t.cor+'33;' : 'background:transparent;border:1.5px dashed var(--text-soft);');
  var titulo = t? t.label+' — '+t.dica+' (clique para trocar)' : 'Sem temperatura — clique para marcar';
  return '<button type="button" class="kanban-card-noopen" data-temp-lead="'+l.id+'" title="'+titulo+'" aria-label="'+titulo+'" style="all:unset;cursor:pointer;display:inline-flex;align-items:center;margin-right:6px;padding:2px;"><span style="'+estilo+'"></span></button>';
}
function tempLegendaHtml(){
  return '<span class="muted" style="font-size:12px;display:inline-flex;gap:10px;align-items:center;">'+
    TEMPERATURAS.slice().reverse().map(function(t){ return '<span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:'+t.cor+';display:inline-block;"></span>'+t.label+'</span>'; }).join("")+
  '</span>';
}
function tempSelectHtml(id, atual){
  return '<div class="field"><label>Temperatura</label><select id="'+id+'"><option value="">—</option>'+
    TEMPERATURAS.map(function(t){ return '<option value="'+t.k+'"'+(atual===t.k?' selected':'')+'>'+t.label+' — '+t.dica+'</option>'; }).join("")+'</select></div>';
}
async function setTemperatura(leadId, temp){
  var antes = (state.leads.filter(function(l){ return l.id===leadId; })[0]||{}).temperatura || null;
  var r = await sb.from("leads").update({temperatura: temp || null}).eq("id", leadId);
  if(r.error){ console.error(r.error); toast(/temperatura/.test(r.error.message||"") ? "Falta a atualização do banco (temperatura)." : "Erro: "+r.error.message); return false; }
  state.leads = state.leads.map(function(l){ return l.id===leadId ? Object.assign({}, l, {temperatura: temp || null}) : l; });
  if(antes !== (temp||null)){ var tt = TEMPERATURAS.filter(function(t){ return t.k===temp; })[0]; registrarEventoLead(leadId, "temperatura", "Temperatura: "+(tt? tt.label : "sem temperatura"), null); }
  render();
  return true;
}
function podeExcluirNegocio(){ return VENDEDORES.indexOf(currentUserName()) >= 0; }
function excluirNegocioFunil(leadId, depois){
  var l = state.leads.filter(function(x){ return x.id===leadId; })[0];
  if(!l) return;
  if(!podeExcluirNegocio()){ toast("Só Henrique e Alana podem excluir negócios."); return; }
  if(clienteDoLead(leadId)){ toast("Esse negócio já virou cliente — para remover, exclua o cliente pela aba Clientes."); return; }
  var nT = tarefasDoLead(leadId).length, nN = notasDoLead(leadId).length, nA = anexosDoLead(leadId).length;
  var extras = [nT? nT+" tarefa(s)" : "", nN? nN+" nota(s)" : "", nA? nA+" documento(s)" : "", implantacaoDoLead(leadId)? "a implantação" : ""].filter(Boolean);
  openModal("Excluir negócio — "+(l.nome||l.empresa||"negócio"),
    '<p>Excluir <b>'+escapeHtml(l.nome||l.empresa||"este negócio")+'</b>'+(l.empresa && l.nome? ' ('+escapeHtml(l.empresa)+')' : '')+' do funil?</p>'+
    (extras.length? '<p class="muted">Junto saem: '+escapeHtml(extras.join(", "))+'.</p>' : '')+
    '<p class="muted">Não dá para desfazer.'+(l.etapa==="Perdido"? '' : ' Se o lead pode voltar no futuro, prefira marcar como "Perdido" com uma data em "Contatos futuros".')+'</p>'+
    (l.data_ganho? '<p style="color:var(--danger);">Atenção: esse negócio foi ganho em '+fmtDateISO(l.data_ganho)+' — ao excluir, ele sai também do histórico de vendas e dos relatórios.</p>' : ''),
    async function(fechar){
      var btn = document.getElementById("modal-save"); if(btn){ btn.disabled = true; btn.textContent = "Excluindo…"; }
      fechar();
      closeLeadDetailPanel();
      var ok = await dbDelete("leads", leadId, ["tarefas","implantacoes","lead_notas","lead_anexos"]);
      if(ok){ toast("Negócio excluído."); if(depois) depois(); }
    }, "Excluir de vez");
  var sv = document.getElementById("modal-save"); if(sv){ sv.style.background = "var(--danger)"; sv.style.borderColor = "var(--danger)"; }
}

/* ================= IMPLANTAÇÃO ================= */
function clienteDoLead(leadId){ return state.clientes.filter(function(c){ return c.lead_id===leadId; })[0]; }
function implantacaoDoLead(leadId){ return state.implantacoes.filter(function(i){ return i.lead_id===leadId; })[0]; }
/* A implantação só vira "Cliente" de verdade depois do onboarding (boas-vindas) — antes disso
   ela pode ser negada pela operadora, então não cadastramos como cliente ainda. */
var IMPLANTACAO_ETAPAS = ["A fazer","Documentos solicitados","Enviado à operadora","Confirmado pela operadora","Boas-vindas / Onboard"];
var ESTAGIO_ONBOARD = IMPLANTACAO_ETAPAS.length - 1;
function estagioImplantacao(imp){
  imp = imp || {};
  if(imp.boas_vindas_enviada) return ESTAGIO_ONBOARD;
  if(imp.implantacao_confirmada) return 3;
  if(imp.subiu_operadora) return 2;
  if(imp.documentos_solicitados) return 1;
  return 0;
}
async function setEstagioImplantacao(leadId, estagio){
  var imp = implantacaoDoLead(leadId);
  var patch = {documentos_solicitados: estagio>=1, subiu_operadora: estagio>=2, implantacao_confirmada: estagio>=3, boas_vindas_enviada: estagio>=ESTAGIO_ONBOARD};
  if(imp){ await dbUpdate("implantacoes", imp.id, patch); }
  else { patch.lead_id=leadId; patch.responsavel="Kelly"; await dbInsert("implantacoes", patch); }
}
function viewImplantacao(){
  var ganhos = state.leads.filter(function(l){
    if(l.etapa!=="Ganho") return false;
    var imp = implantacaoDoLead(l.id);
    return !(imp && imp.concluida);
  }).sort(function(a,b){ return (b.data_ganho||"")<(a.data_ganho||"")?-1:1; });
  var header = '<div class="topbar"><div><h1>Implantação</h1><div class="desc">Negócios ganhos — arraste o cartão (ou clique nele) · implantações concluídas somem daqui e continuam em Clientes</div></div></div>';
  if(ganhos.length===0) return header + '<div class="card"><div class="card-body"><div class="empty">Nenhum negócio ganho ainda — assim que marcar um negócio como "Ganho" no funil, ele aparece aqui.</div></div></div>';
  var byEstagio = IMPLANTACAO_ETAPAS.map(function(){ return []; });
  ganhos.forEach(function(l){ byEstagio[estagioImplantacao(implantacaoDoLead(l.id))].push(l); });
  var board = '<div class="kanban-board">'+IMPLANTACAO_ETAPAS.map(function(label, idx){
    var items = byEstagio[idx];
    return '<div class="kanban-col"><div class="kanban-col-head"><h3>'+label+'</h3><div class="meta">'+items.length+'</div></div>'+
      '<div class="kanban-col-body" data-drop-estagio-impl="'+idx+'">'+
      (items.length===0? '<div class="empty" style="padding:16px 6px;">Nenhuma.</div>' :
      items.map(function(l){
        var imp = implantacaoDoLead(l.id) || {};
        var cli = clienteDoLead(l.id);
        return '<div class="kanban-card" draggable="true" data-drag-impl-lead="'+l.id+'" data-open-impl="'+l.id+'">'+
          '<div class="k-title">'+escapeHtml(l.empresa||l.nome||"—")+'</div>'+
(l.empresa && l.nome ? '<div style="font-size:12.5px;margin-top:2px;">👤 '+escapeHtml(l.nome)+'</div>' : '')+
          '<div class="muted" style="margin-top:2px;">'+fmtMoney(l.valor_estimado)+' · implantação: '+escapeHtml(imp.responsavel||"—")+'</div>'+
          (operadoraTag(l)? '<div style="margin-top:4px;">'+operadoraTag(l)+'</div>' : '')+
          (l.vigencia_inicio || historicoPlanoDe(l.id).length? '<div class="muted" style="margin-top:4px;font-size:12px;">'+(l.vigencia_inicio? 'vigência '+fmtDateISO(l.vigencia_inicio) : '')+(historicoPlanoDe(l.id).length? (l.vigencia_inicio?' · ':'')+'<span class="tag">plano trocado</span>' : '')+'</div>' : '')+
          (idx>=ESTAGIO_ONBOARD? '<div style="margin-top:4px;">'+(cli? '<span class="pill pill-ok">cadastro ok</span>' : '<span class="pill pill-warn">falta cadastro</span>')+'</div>' : '')+
          '<div class="rowflex k-actions kanban-card-noopen" style="margin-top:6px;">'+
            (idx===ESTAGIO_ONBOARD? '<button class="linklike" data-finalizar-implantacao="'+l.id+'">concluir</button>' : '')+
            '<button class="linklike" data-agendar-tarefa-lead="'+l.id+'">+ tarefa</button>'+
            '<button class="linklike" data-perdido-implantacao="'+l.id+'" style="color:var(--danger);">cliente desistiu</button>'+
            '<button class="linklike" data-excluir-implantacao="'+l.id+'" style="color:var(--danger);">excluir</button>'+
          '</div>'+
        '</div>';
      }).join(""))+
      '</div></div>';
  }).join("")+'</div>';
  return header + board;
}
/* Pré-cadastro: RG, CPF, dependentes, plano etc. já ficam registrados durante a implantação
   (documentos chegam aos poucos), mas guardados só em implantacoes.pre_cadastro (JSON) — não
   cria linha em "clientes" ainda. Reaproveita o mesmo formulário/leitura do cadastro real. */
function openPreCadastroModal(lead){
  var imp = implantacaoDoLead(lead.id) || {};
  var draft = imp.pre_cadastro || null;
  var seed = (draft && draft.data) || {produto: lead.produto, titular_nome: lead.nome, razao_social: lead.empresa, vendedor: lead.vendedor, valor_contrato_total: lead.valor_estimado, plano_nome: (planoNomeDoLead(lead)||""), vigencia_inicio: lead.vigencia_inicio||null, status:"Ativo", data_inclusao: todayISO()};
  var seedDeps = (draft && draft.deps) || [];
  openModal("Pré-cadastro (documentos) — "+(lead.nome||lead.empresa||"—"), clienteFormHtml(seed, seedDeps, {preCadastro:true}), function(closeFn){
    var parsed = readClienteForm();
    var patch = {pre_cadastro: parsed};
    var imp2 = implantacaoDoLead(lead.id);
    if(imp2){ dbUpdate("implantacoes", imp2.id, patch).then(function(){ openImplantacaoModal(lead); }); }
    else { patch.lead_id = lead.id; patch.responsavel = "Kelly"; dbInsert("implantacoes", patch).then(function(){ openImplantacaoModal(lead); }); }
    closeFn();
  }, "Salvar pré-cadastro");
  wireClienteFormExtra();
  wireClienteFormDeps();
  wireValoresPorFaixa(Object.assign({}, seed, {lead_id: lead.id}));
}

/* ===== Tabela comercializada já na IMPLANTAÇÃO (antes de virar cliente) ===== */
function tabelasDoLead(leadId){
  return state.tabelas_precos_cliente.filter(function(t){ return t.lead_id===leadId; })
    .sort(function(a,b){ return b.ano_vigencia-a.ano_vigencia; });
}
function simulacaoPorIdadesHtml(tabela, idades){
  var faixas = idades.map(function(i){ return faixaDaIdade(i); }).filter(Boolean);
  if(!tabela || !categoriasDaTabela(tabela).length) return '';
  if(!faixas.length) return '<fieldset><legend>Simular categorias</legend><div class="empty">Adicione as idades das vidas no negócio (Funil) para simular o valor total em cada categoria.</div></fieldset>';
  var linhas = categoriasDaTabela(tabela).map(function(cat){
    var total=0, ok=true; faixas.forEach(function(f){ var v = valorNaTabela(tabela, cat, f); if(v==null) ok=false; else total+=v; });
    return {cat:cat, total:total, ok:ok};
  }).sort(function(a,b){ return a.total-b.total; });
  var base = linhas[0].total;
  return '<fieldset class="op-upgrade"><legend>Simular categorias — '+faixas.length+' vida(s) da cotação</legend>'+
    '<div class="muted" style="font-size:13px;margin-bottom:10px;">Idades: '+idades.join(", ")+' anos. Total mensal em cada categoria desta tabela.</div>'+
    '<div class="tablewrap"><table class="grid"><thead><tr><th>Categoria</th><th class="num">Mensalidade total</th><th class="num">A mais que a de entrada</th></tr></thead><tbody>'+
    linhas.map(function(l,i){ return '<tr'+(i===0?' class="op-linha-atual"':'')+'><td>'+escapeHtml(l.cat)+(l.ok?'':' <span class="muted" style="font-size:12px;">(faixa sem valor)</span>')+'</td><td class="num"><b>'+fmtMoney(l.total)+'</b></td><td class="num">'+(i===0?'—':'+ '+fmtMoney(l.total-base))+'</td></tr>'; }).join("")+
    '</tbody></table></div></fieldset>';
}
function tabelaLeadBodyHtml(lead){
  var atual = tabelasDoLead(lead.id)[0] || null;
  return '<div id="histmodal-wrap">'+
    '<div class="helpbox" style="margin-bottom:12px;">Cadastre aqui a tabela que foi vendida (todas as categorias). Quando o negócio virar cliente, ela vai junto automaticamente — e fica disponível em <b>Clientes → tabela & upgrade</b>.</div>'+
    simulacaoPorIdadesHtml(atual, normalizarIdades(lead.idades))+
    (atual? '<fieldset><legend>Tabela comercializada — vigência '+atual.ano_vigencia+(atual.operadora?' · '+escapeHtml(atual.operadora):'')+'</legend>'+
      (atual.observacoes? '<div class="muted" style="font-size:13px;margin-bottom:8px;">'+escapeHtml(atual.observacoes)+'</div>' : '')+
      tabelaGridHtml(atual)+'</fieldset>' : '')+
    colarTabelaFormHtml(atual || {operadora: lead.operadora, ano_vigencia: new Date().getFullYear()})+
  '</div>';
}
function openTabelaLeadModal(lead){
  var close = openModal("Tabela comercializada — "+(lead.nome||lead.empresa||"—"), tabelaLeadBodyHtml(lead), function(closeFn){ closeFn(); }, "Fechar");
  var mEl = document.querySelector(".modal"); if(mEl) mEl.style.maxWidth = "min(1180px, 96vw)";
  openTabelaLeadModal.__wire(lead);
}
openTabelaLeadModal.__wire = function(lead){
  wireColarTabela({
    existentePorAno: function(ano){ return tabelasDoLead(lead.id).filter(function(t){ return t.ano_vigencia===ano; })[0]; },
    base: {lead_id: lead.id},
    onSaved: function(){
      var fresh = state.leads.filter(function(l){ return l.id===lead.id; })[0] || lead;
      var body = document.getElementById("modal-body");
      if(body){ body.innerHTML = tabelaLeadBodyHtml(fresh); openTabelaLeadModal.__wire(fresh); }
    }
  });
};
/* Liga o "colar tabela" (ler + salvar) para cliente ou para negócio em implantação. */
function wireColarTabela(ctx){
  var btnLer = document.getElementById("btn-ler-tabela");
  if(!btnLer) return;
  btnLer.onclick = function(){
    var lida = lerTabelaColada(document.getElementById("ct-texto").value);
    document.getElementById("ct-preview").innerHTML = previewTabelaColadaHtml(lida);
    if(lida.titulo && !document.getElementById("ct-desc").value) document.getElementById("ct-desc").value = lida.titulo;
    var txtLow = document.getElementById("ct-texto").value.toLowerCase();
    var opSel = document.getElementById("ct-operadora");
    var achou = OPERADORAS.filter(function(o){ return o!=="Outros" && txtLow.indexOf(o.toLowerCase())>=0; })[0];
    if(achou && opSel) opSel.value = achou;
    var bt = document.getElementById("btn-salvar-tabela-colada");
    if(!bt) return;
    bt.onclick = async function(){
      var ano = parseInt(document.getElementById("ct-ano").value,10) || new Date().getFullYear();
      var operadora = document.getElementById("ct-operadora").value;
      var desc = document.getElementById("ct-desc").value.trim();
      var nomes = Array.prototype.map.call(document.querySelectorAll(".ct-nome"), function(i){ return i.value.trim(); });
      if(nomes.some(function(n){ return !n; })){ toast("Dê um nome para cada categoria."); return; }
      if(new Set(nomes).size!==nomes.length){ toast("Há categorias com o mesmo nome — ajuste para ficarem diferentes."); return; }
      var novas = {};
      nomes.forEach(function(nm, i){ novas[nm] = {}; ANS_BANDS.forEach(function(b){ var row = lida.linhas[b.label]; if(row && row[i]!=null) novas[nm][b.label] = row[i]; }); });
      var existente = ctx.existentePorAno(ano);
      var r;
      if(existente){
        var merged = {}; Object.keys(existente.tabela||{}).forEach(function(k){ merged[k]=existente.tabela[k]; });
        Object.keys(novas).forEach(function(k){ merged[k]=novas[k]; });
        r = await sb.from("tabelas_precos_cliente").update(Object.assign({tabela:merged, operadora:operadora, observacoes: desc||existente.observacoes||null}, ctx.base)).eq("id", existente.id);
      } else {
        r = await sb.from("tabelas_precos_cliente").insert(Object.assign({ano_vigencia:ano, operadora:operadora, tabela:novas, observacoes: desc||null, criado_por:currentUser()}, ctx.base));
      }
      if(r.error){
        console.error(r.error);
        toast(/lead_id/.test(r.error.message||"") ? "Falta rodar a atualização do banco (SQL da tabela na implantação)." : "Erro ao salvar a tabela: "+r.error.message);
        return;
      }
      toast("Tabela "+ano+" salva com "+nomes.length+" categorias.");
      await reload("tabelas_precos_cliente");
      ctx.onSaved();
    };
  };
}

function openImplantacaoModal(lead){
  var imp = implantacaoDoLead(lead.id) || {};
  var cli = clienteDoLead(lead.id);
  var estagio = estagioImplantacao(imp);
  var mesAtual = todayMonthKey();
  var boletoEmDia = imp.boleto_mes_referencia === mesAtual;
  var tarefas = tarefasDoLead(lead.id);
  var preCadastroPreenchido = !!(imp.pre_cadastro && imp.pre_cadastro.data && (imp.pre_cadastro.data.titular_nome || imp.pre_cadastro.data.razao_social));
  var tabelaImp = cli ? tabelaAtualDoCliente(cli.id) : (tabelasDoLead(lead.id)[0]||null);
  var body =
    planoContratadoHtml(lead)+
    '<div class="helpbox op-tabela-imp">'+(tabelaImp?
      '📑 Tabela comercializada salva — '+categoriasDaTabela(tabelaImp).length+' categoria(s), vigência '+tabelaImp.ano_vigencia+'. <button class="linklike" id="im-tabela">ver tabela & simular upgrade</button>' :
      '📑 Tabela comercializada ainda não cadastrada. <button class="linklike" id="im-tabela">cadastrar a tabela vendida</button>')+'</div>'+
    '<div class="helpbox">'+(
      cli? '✅ Cadastro do cliente concluído — <b>'+escapeHtml(clienteLabel(cli))+'</b>.' :
      '📋 '+(preCadastroPreenchido? 'Pré-cadastro preenchido (RG, CPF, dependentes, plano...).' : 'Pré-cadastro ainda vazio — preencha assim que os documentos chegarem.')+
      ' <button class="linklike" id="im-pre-cadastro">'+(preCadastroPreenchido?'editar':'preencher')+' pré-cadastro</button>'+
      (estagio>=ESTAGIO_ONBOARD? ' · <button class="linklike" id="im-tornar-cliente">✅ tornar cliente</button>' : ' · <span class="muted">"tornar cliente" libera depois do onboard</span>')
    )+'</div>'+
    '<div class="field"><label>Etapa</label><select id="im-estagio">'+IMPLANTACAO_ETAPAS.map(function(e,i){ return '<option value="'+i+'"'+(estagio===i?' selected':'')+'>'+e+'</option>'; }).join("")+'</select></div>'+
    '<div class="field row2"><div class="field"><label>Responsável</label><select id="im-resp">'+TEAM.map(function(t){return '<option'+((imp.responsavel||"Kelly")===t?' selected':'')+'>'+t+'</option>';}).join("")+'</select></div><div class="field"></div></div>'+
    '<div class="field"><label>Observações do acompanhamento</label><textarea id="im-obs">'+escapeHtml(imp.observacoes||"")+'</textarea></div>'+
    (estagio>=3? (
      '<div class="rowflex"><span>Boleto de '+monthLabel(mesAtual)+': '+(boletoEmDia?'<span class="pill pill-ok">enviado</span>':'<span class="pill pill-warn">pendente</span>')+'</span>'+(boletoEmDia?'':' <button class="linklike" id="im-boleto-enviado">marcar como enviado</button>')+'</div>'
    ) : '<div class="muted" style="font-size:12px;">Avance até "Confirmado pela operadora" pra liberar o controle de boleto.</div>')+
    '<fieldset style="margin-top:12px;"><legend>Tarefas deste negócio</legend>'+
      '<button type="button" class="linklike" id="im-add-tarefa">+ nova tarefa</button>'+
      (tarefas.length? tarefas.map(function(t){
        return '<div class="activity-item" style="margin-top:6px;">'+
          '<div><span class="k-activity-icon">'+(ATIVIDADE_ICON[t.canal]||"•")+'</span> '+escapeHtml(t.titulo)+(t.status==="Concluída"?' <span class="pill pill-ok">concluída</span>':'')+'</div>'+
          '<div class="meta">'+escapeHtml(t.canal||"—")+' · '+fmtDateTime(t.vencimento_em)+(t.status!=="Concluída"?' · <button class="linklike" data-concluir-tarefa-lead="'+t.id+'">concluir</button>':'')+'</div>'+
        '</div>';
      }).join("") : '<div class="empty">Nenhuma tarefa ainda.</div>')+
    '</fieldset>';

  openModal("Implantação — "+(lead.nome||lead.empresa||"—"), body, function(closeFn){
    var novoEstagio = parseInt(document.getElementById("im-estagio").value,10);
    var resp = document.getElementById("im-resp").value;
    var obs = document.getElementById("im-obs").value.trim();
    var imp2 = implantacaoDoLead(lead.id);
    var patch = {
      documentos_solicitados: novoEstagio>=1, subiu_operadora: novoEstagio>=2, implantacao_confirmada: novoEstagio>=3, boas_vindas_enviada: novoEstagio>=ESTAGIO_ONBOARD,
      responsavel: resp, observacoes: obs
    };
    if(imp2){ dbUpdate("implantacoes", imp2.id, patch); }
    else { patch.lead_id = lead.id; dbInsert("implantacoes", patch); }
    closeFn();
  }, "Salvar");

  var tabelaBtn = document.getElementById("im-tabela");
  if(tabelaBtn) tabelaBtn.onclick = function(){ if(cli) openHistoricoModal(cli); else openTabelaLeadModal(lead); };
  var trocarPlanoBtn = document.getElementById("im-trocar-plano");
  if(trocarPlanoBtn) trocarPlanoBtn.onclick = function(){ openTrocaPlanoModal(lead); };
  var preCadastroBtn = document.getElementById("im-pre-cadastro");
  if(preCadastroBtn) preCadastroBtn.onclick = function(){ openPreCadastroModal(lead); };
  var tornarClienteBtn = document.getElementById("im-tornar-cliente");
  if(tornarClienteBtn) tornarClienteBtn.onclick = function(){
    var draft = imp.pre_cadastro;
    var seed = (draft && draft.data) || {titular_nome:lead.nome, razao_social:lead.empresa, produto:lead.produto, plano_nome:(planoNomeDoLead(lead)||""), vigencia_inicio: lead.vigencia_inicio||null, vendedor:lead.vendedor, valor_contrato_total:lead.valor_estimado, status:"Ativo"};
    seed.lead_id = lead.id;
    if(!seed.data_fechamento) seed.data_fechamento = lead.data_ganho||todayISO();
    if(!seed.data_inclusao) seed.data_inclusao = todayISO();
    var seedDeps = (draft && draft.deps) || [];
    openClienteModal(seed, function(){ openImplantacaoModal(lead); }, seedDeps);
  };
  var boletoBtn = document.getElementById("im-boleto-enviado");
  if(boletoBtn) boletoBtn.onclick = function(){
    var imp2 = implantacaoDoLead(lead.id);
    if(imp2) dbUpdate("implantacoes", imp2.id, {boleto_mes_referencia: todayMonthKey()}).then(function(){ openImplantacaoModal(lead); });
  };
  var addTarefaBtn = document.getElementById("im-add-tarefa");
  if(addTarefaBtn) addTarefaBtn.onclick = function(){ openLeadTarefaModal(lead, function(){ openImplantacaoModal(lead); }); };
  Array.prototype.forEach.call(document.querySelectorAll("#modal-body [data-concluir-tarefa-lead]"), function(btn){
    btn.onclick = function(){ setTarefaStatus(btn.getAttribute("data-concluir-tarefa-lead"), "Concluída").then(function(){ openImplantacaoModal(lead); }); };
  });
}
/* Conclui a implantação de um negócio (some da aba Implantação a partir daí). Se o
   cadastro do cliente ainda não foi completado, abre o formulário primeiro — a implantação
   só é marcada como concluída depois que o cliente é salvo. */
function finalizarImplantacao(leadId){
  var l = state.leads.filter(function(x){ return x.id===leadId; })[0];
  var cli = clienteDoLead(leadId);
  function marcarConcluida(){
    var imp = implantacaoDoLead(leadId);
    var patch = {concluida:true, concluida_em:new Date().toISOString()};
    if(imp) dbUpdate("implantacoes", imp.id, patch);
    else { patch.lead_id=leadId; patch.responsavel="Kelly"; dbInsert("implantacoes", patch); }
  }
  if(!cli){
    if(!l) return;
    var imp0 = implantacaoDoLead(leadId);
    var draft = imp0 && imp0.pre_cadastro;
    var seed = (draft && draft.data) || {titular_nome:l.nome, razao_social:l.empresa, produto:l.produto, plano_nome:(planoNomeDoLead(l)||""), vigencia_inicio: l.vigencia_inicio||null, vendedor:l.vendedor, valor_contrato_total:l.valor_estimado, status:"Ativo"};
    seed.lead_id = leadId;
    if(!seed.data_fechamento) seed.data_fechamento = l.data_ganho||todayISO();
    if(!seed.data_inclusao) seed.data_inclusao = todayISO();
    openClienteModal(seed, marcarConcluida, (draft && draft.deps) || []);
    return;
  }
  if(!confirm('Concluir a implantação de "'+clienteLabel(cli)+'"? Ela vai sumir da aba Implantação (o cadastro continua em Clientes).')) return;
  marcarConcluida();
}
/* Botão "cliente desistiu" (ao lado de "excluir"): usado quando o negócio já foi marcado
   "Ganho" e está na Implantação, mas o cliente desiste antes de virar cliente de verdade
   (ex: no momento do boleto/contrato). Em vez de apagar o negócio, volta a etapa pra
   "Perdido" (reaproveitando o fluxo de motivo de perda já existente no Funil) — isso tira
   o valor automaticamente da meta e do histórico de vendas do mês (que só contam "Ganho"),
   mas mantém o registro do negócio pra histórico/relatório de motivos de perda. Veja também
   excluirImplantacao() logo abaixo, que apaga de vez (pra registros de teste/engano). */
/* Exclui de vez um negócio que não vai mais seguir (cliente desistiu etc.) — apaga o negócio,
   o pré-cadastro/implantação e as tarefas ligadas a ele. Se ele já tinha virado cliente de
   verdade, o cadastro em "Clientes" continua intacto (não é apagado por engano). Para manter
   o histórico (recomendado), use o botão "cliente desistiu" em vez deste. */
function excluirImplantacao(leadId){
  var l = state.leads.filter(function(x){ return x.id===leadId; })[0];
  if(!l) return;
  var cli = clienteDoLead(leadId);
  if(cli){ toast("Esse negócio já virou cliente — para remover, exclua o cliente pela aba Clientes."); return; }
  if(!confirm('Excluir "'+(l.nome||l.empresa||"esse negócio")+'" da implantação? Isso apaga o negócio, o pré-cadastro e as tarefas ligadas a ele — não pode ser desfeito.')) return;
  dbDelete("leads", leadId, ["implantacoes","tarefas"]);
}

/* ================= TAREFAS ================= */
var tarefasFilterTipo = "";
var tarefasViewMode = "lista"; // "lista" ou "kanban"
  var TAREFAS_DIAS_SOMEM_CONCLUIDA = 10; // dias após concluída até sumir da lista/kanban
  /* Uma tarefa concluída some da lista/kanban depois de N dias — mas nunca é apagada do banco,
     só deixa de aparecer aqui. Tarefas concluídas antes desta atualização (sem concluido_em
        registrado) continuam aparecendo, pra não sumir nada sem querer. */
  function tarefaVisivel(t){
    if(t.status!=="Concluída" || !t.concluido_em) return true;
    var dias = (Date.now() - new Date(t.concluido_em).getTime()) / 86400000;
    return dias < TAREFAS_DIAS_SOMEM_CONCLUIDA;
  }
  /* Cada pessoa só vê, na aba Tarefas, o que é dela: tarefas atribuídas a ela (responsavel)
     ou que ela mesma criou (criado_por) — assim quem agenda algo pra si mesmo é o único que
     vê, e quem agenda pra outra pessoa continua acompanhando junto com quem recebeu. */
  function tarefaMinha(t){
    var nome = currentUserName();
    var email = currentUser();
    return (!!nome && t.responsavel===nome) || (!!email && t.criado_por===email);
  }
  /* Centraliza a troca de status: registra quando a tarefa foi concluída (pra saber quando
     escondê-la depois) e limpa essa data se ela for reaberta. */
  function setTarefaStatus(id, status){
    var t = state.tarefas.filter(function(x){ return x.id===id; })[0];
    var patch = {status:status};
    patch.concluido_em = status==="Concluída" ? ((t && t.status==="Concluída" && t.concluido_em) ? t.concluido_em : new Date().toISOString()) : null;
    return dbUpdate("tarefas", id, patch);
  }
  function viewTarefas(){
    var hoje = todayISO();
    var list = state.tarefas.filter(function(t){ return (!tarefasFilterTipo || t.tipo===tarefasFilterTipo) && tarefaVisivel(t) && tarefaMinha(t); })
    .sort(function(a,b){ return (a.data_vencimento||"9999")<(b.data_vencimento||"9999")?-1:1; });
    return '<div class="topbar"><div><h1>Tarefas</h1><div class="desc">Mostrando só as suas — atribuídas a você ou criadas por você · concluídas somem daqui '+TAREFAS_DIAS_SOMEM_CONCLUIDA+' dias depois</div></div><button class="btn btn-primary" id="btn-nova-tarefa">+ Nova tarefa</button></div>'+
      '<div class="tabs2">'+ ['',...TIPOS_TAREFA].map(function(t){ return tabbtn("tarefa-tipo", t, t||"Todas", tarefasFilterTipo); }).join("") +'</div>'+
      '<div class="tabs2">'+tabbtn("tarefa-view","lista","☰ Lista",tarefasViewMode)+tabbtn("tarefa-view","kanban","▦ Kanban",tarefasViewMode)+'</div>'+
      (tarefasViewMode==="kanban" ? viewTarefasKanban(list, hoje) : viewTarefasLista(list, hoje));
  }
  function viewTarefasLista(list, hoje){
    return '<div class="card"><div class="tablewrap"><table class="grid"><thead><tr><th>Tipo</th><th>Título</th><th>Cliente / Negócio</th><th>Responsável</th><th>Vencimento</th><th>Status</th><th></th></tr></thead><tbody>'+
      (list.length===0? '<tr><td colspan="7"><div class="empty">Nenhuma tarefa por aqui.</div></td></tr>' :
       list.map(function(t){
         var cli = state.clientes.filter(function(c){return c.id===t.cliente_id;})[0];
         var lead = !cli && t.lead_id ? state.leads.filter(function(l){return l.id===t.lead_id;})[0] : null;
         var quem = cli ? escapeHtml(clienteLabel(cli)) : (lead ? escapeHtml(lead.nome||lead.empresa||"—")+' <span class="tag">Funil</span>' : '—');
         var atrasada = t.status!=="Concluída" && t.data_vencimento && t.data_vencimento<hoje;
         var quando = t.vencimento_em ? fmtDateTime(t.vencimento_em) : fmtDateISO(t.data_vencimento);
         return '<tr><td><span class="tag">'+t.tipo+'</span></td><td>'+escapeHtml(t.titulo)+(t.beneficiario_nome?' <span class="muted">('+escapeHtml(t.beneficiario_nome)+')</span>':'')+'</td>'+
           '<td>'+quem+'</td><td>'+escapeHtml(t.responsavel||"—")+'</td>'+
           '<td>'+(atrasada?'<span class="pill pill-bad">'+quando+'</span>':quando)+'</td>'+
           '<td><select class="tarefa-status" data-tarefa="'+t.id+'">'+STATUS_TAREFA.map(function(s){return '<option'+(t.status===s?' selected':'')+'>'+s+'</option>';}).join("")+'</select></td>'+
           '<td><button class="linklike" data-edit-tarefa="'+t.id+'">editar</button></td></tr>';
       }).join(""))+
      '</tbody></table></div></div>';
  }
  function viewTarefasKanban(list, hoje){
    var byStatus={}; STATUS_TAREFA.forEach(function(s){byStatus[s]=[];});
    list.forEach(function(t){ (byStatus[t.status]||(byStatus[t.status]=[])).push(t); });
    return '<div class="kanban-board">'+STATUS_TAREFA.map(function(status){
      var items = byStatus[status]||[];
      return '<div class="kanban-col"><div class="kanban-col-head"><h3>'+status+'</h3><div class="meta">'+items.length+'</div></div>'+
        '<div class="kanban-col-body">'+
        (items.length===0? '<div class="empty" style="padding:16px 6px;">Nada por aqui.</div>' :
         items.map(function(t){
           var cli = state.clientes.filter(function(c){return c.id===t.cliente_id;})[0];
           var lead = !cli && t.lead_id ? state.leads.filter(function(l){return l.id===t.lead_id;})[0] : null;
           var quem = cli ? clienteLabel(cli) : (lead ? (lead.nome||lead.empresa||"—") : "");
           var atrasada = t.status!=="Concluída" && t.data_vencimento && t.data_vencimento<hoje;
           var quando = t.vencimento_em ? fmtDateTime(t.vencimento_em) : fmtDateISO(t.data_vencimento);
           return '<div class="kanban-card">'+
             '<div class="k-title">'+escapeHtml(t.titulo)+'</div>'+
             '<div class="muted"><span class="tag">'+t.tipo+'</span> · '+escapeHtml(t.responsavel||"—")+'</div>'+
             (quem? '<div class="muted">'+escapeHtml(quem)+'</div>' : '')+
             '<div style="margin-top:4px;">'+(atrasada?'<span class="pill pill-bad">'+quando+'</span>':'<span class="muted">'+quando+'</span>')+'</div>'+
             '<select class="tarefa-status" data-tarefa="'+t.id+'">'+STATUS_TAREFA.map(function(s2){return '<option'+(t.status===s2?' selected':'')+'>'+s2+'</option>';}).join("")+'</select>'+
             '<div class="rowflex" style="margin-top:6px;"><button class="linklike" data-edit-tarefa="'+t.id+'">editar</button></div>'+
             '</div>';
         }).join(""))+
        '</div></div>';
    }).join("")+'</div>';
  }
function tarefaFormHtml(t){
  t=t||{tipo:"Tarefa",status:"Pendente",data_vencimento:todayISO()};
  return '<div class="field row2"><div class="field"><label>Tipo</label><select id="t-tipo">'+TIPOS_TAREFA.map(function(x){return '<option'+(t.tipo===x?' selected':'')+'>'+x+'</option>';}).join("")+'</select></div><div class="field"><label>Responsável</label><select id="t-resp">'+TEAM.map(function(x){return '<option'+(t.responsavel===x?' selected':'')+'>'+x+'</option>';}).join("")+'</select></div></div>'+
  '<div class="field"><label>Título</label><input id="t-titulo" value="'+escapeHtml(t.titulo||"")+'"></div>'+
  '<div class="field row2"><div class="field"><label>Cliente (opcional)</label><select id="t-cliente"><option value="">—</option>'+state.clientes.map(function(c){return '<option value="'+c.id+'"'+(t.cliente_id===c.id?' selected':'')+'>'+escapeHtml(clienteLabel(c))+'</option>';}).join("")+'</select></div><div class="field"><label>Beneficiário (opcional)</label><input id="t-benef" value="'+escapeHtml(t.beneficiario_nome||"")+'"></div></div>'+
  '<div class="field row3">'+dateTimeFieldHtml("t-venc", t.vencimento_em || (t.data_vencimento? t.data_vencimento+"T09:00:00" : null), "Vencimento")+'<div class="field"><label>Status</label><select id="t-status">'+STATUS_TAREFA.map(function(x){return '<option'+(t.status===x?' selected':'')+'>'+x+'</option>';}).join("")+'</select></div></div>'+
  '<div class="field"><label>Descrição</label><textarea id="t-desc">'+escapeHtml(t.descricao||"")+'</textarea></div>';
}
function openTarefaModal(existing){
  openModal(existing?"Editar tarefa":"Nova tarefa", tarefaFormHtml(existing), function(closeFn){
    var venc = readDateTime("t-venc");
    var data = {
      tipo: document.getElementById("t-tipo").value,
      responsavel: document.getElementById("t-resp").value,
      titulo: document.getElementById("t-titulo").value.trim(),
      cliente_id: document.getElementById("t-cliente").value || null,
      beneficiario_nome: document.getElementById("t-benef").value.trim(),
      data_vencimento: venc ? venc.dateOnly : null,
      vencimento_em: venc ? venc.iso : null,
      status: document.getElementById("t-status").value,
      descricao: document.getElementById("t-desc").value.trim()
    };
        data.concluido_em = data.status==="Concluída" ? ((existing && existing.status==="Concluída" && existing.concluido_em) ? existing.concluido_em : new Date().toISOString()) : null;
    if(!data.titulo){ toast("Informe um título."); return; }
    if(existing) dbUpdate("tarefas", existing.id, data); else dbInsert("tarefas", data);
    closeFn();
  });
}

/* ================= AGENDA (visão unificada por data) ================= */
function viewAgenda(){
  var hoje = todayISO();
  var items = [];
  state.tarefas.filter(function(t){return t.status!=="Concluída" && t.data_vencimento;}).forEach(function(t){
    items.push({data:t.data_vencimento, tipo:"Tarefa: "+t.tipo, titulo:t.titulo, resp:t.responsavel, ref:t});
  });
  state.agendamentos.filter(function(a){return a.status==="Agendado" && a.data_hora;}).forEach(function(a){
    var cli = state.clientes.filter(function(c){return c.id===a.cliente_id;})[0];
    items.push({data:a.data_hora.slice(0,10), tipo:a.tipo, titulo:(a.beneficiario_nome||clienteLabel(cli))+" — "+(a.especialidade||""), resp:"", ref:a, hora:a.data_hora});
  });
  items.sort(function(a,b){ return a.data<b.data?-1:(a.data>b.data?1:0); });
  var futuros = items.filter(function(i){ return i.data>=hoje; });
  var atrasados = items.filter(function(i){ return i.data<hoje; });

  function table(rows){
    if(rows.length===0) return '<div class="empty">Nada por aqui.</div>';
    return '<div class="tablewrap"><table class="grid"><thead><tr><th>Data</th><th>Tipo</th><th>O quê</th><th>Responsável</th></tr></thead><tbody>'+
      rows.map(function(i){ return '<tr><td>'+(i.hora?fmtDateTime(i.hora):fmtDateISO(i.data))+'</td><td><span class="tag">'+escapeHtml(i.tipo)+'</span></td><td>'+escapeHtml(i.titulo)+'</td><td>'+escapeHtml(i.resp||"—")+'</td></tr>'; }).join("")+
      '</tbody></table></div>';
  }
  return '<div class="topbar"><div><h1>Agenda</h1><div class="desc">Tarefas e agendamentos combinados por data</div></div></div>'+
  (atrasados.length? '<div class="card"><div class="card-head"><h2>Atrasados</h2><div class="meta">'+atrasados.length+'</div></div><div class="card-body">'+table(atrasados)+'</div></div>' : '')+
  '<div class="card"><div class="card-head"><h2>Próximos</h2><div class="meta">'+futuros.length+'</div></div><div class="card-body">'+table(futuros.slice(0,60))+'</div></div>';
}

/* ================= ATENDIMENTOS (agendamentos + reembolsos) ================= */
var atendimentosTab = "agendamentos";
function viewAtendimentos(){
  return '<div class="topbar"><div><h1>Atendimentos</h1><div class="desc">Consultas, exames e reembolsos</div></div>'+
    '<button class="btn btn-primary" id="btn-novo-atendimento">+ '+(atendimentosTab==="agendamentos"?"Novo agendamento":"Novo reembolso")+'</button></div>'+
  '<div class="tabs2">'+tabbtn("atend","agendamentos","Agendamentos",atendimentosTab)+tabbtn("atend","reembolsos","Reembolsos",atendimentosTab)+'</div>'+
  (atendimentosTab==="agendamentos"? viewAgendamentosList() : viewReembolsosList());
}
function viewAgendamentosList(){
  var list = state.agendamentos.slice().sort(function(a,b){ return (a.data_hora||"")<(b.data_hora||"")?-1:1; });
  return '<div class="card"><div class="tablewrap"><table class="grid"><thead><tr><th>Data/Hora</th><th>Cliente</th><th>Beneficiário</th><th>Tipo</th><th>Especialidade</th><th>Local</th><th>Status</th><th></th></tr></thead><tbody>'+
  (list.length===0? '<tr><td colspan="8"><div class="empty">Nenhum agendamento.</div></td></tr>' :
  list.map(function(a){
    var cli = state.clientes.filter(function(c){return c.id===a.cliente_id;})[0];
    return '<tr><td>'+fmtDateTime(a.data_hora)+'</td><td>'+(cli?escapeHtml(clienteLabel(cli)):'—')+'</td><td>'+escapeHtml(a.beneficiario_nome||"—")+'</td><td>'+escapeHtml(a.tipo)+'</td><td>'+escapeHtml(a.especialidade||"—")+'</td><td>'+escapeHtml(a.local||"—")+(a.local? ' <a class="linklike" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a.local)+'">📍 mapa</a>' : '')+'</td>'+
    '<td><select class="agend-status" data-agend="'+a.id+'">'+STATUS_AGENDAMENTO.map(function(s){return '<option'+(a.status===s?' selected':'')+'>'+s+'</option>';}).join("")+'</select></td>'+
    '<td><button class="linklike" data-edit-agend="'+a.id+'">editar</button> <button class="linklike" data-del-agend="'+a.id+'" style="color:var(--danger);">excluir</button></td></tr>';
  }).join(""))+
  '</tbody></table></div></div>';
}
function viewReembolsosList(){
  var list = state.reembolsos.slice();
  return '<div class="card"><div class="tablewrap"><table class="grid"><thead><tr><th>Solicitado em</th><th>Cliente</th><th>Beneficiário</th><th class="num">Valor</th><th>Status</th><th></th></tr></thead><tbody>'+
  (list.length===0? '<tr><td colspan="6"><div class="empty">Nenhum reembolso.</div></td></tr>' :
  list.map(function(r){
    var cli = state.clientes.filter(function(c){return c.id===r.cliente_id;})[0];
    return '<tr><td>'+fmtDateISO(r.data_solicitacao)+'</td><td>'+(cli?escapeHtml(clienteLabel(cli)):'—')+'</td><td>'+escapeHtml(r.beneficiario_nome||"—")+'</td><td class="num">'+fmtMoney(r.valor_solicitado)+'</td>'+
    '<td><select class="reemb-status" data-reemb="'+r.id+'">'+STATUS_REEMBOLSO.map(function(s){return '<option'+(r.status===s?' selected':'')+'>'+s+'</option>';}).join("")+'</select></td>'+
    '<td><button class="linklike" data-edit-reemb="'+r.id+'">editar</button> <button class="linklike" data-del-reemb="'+r.id+'" style="color:var(--danger);">excluir</button></td></tr>';
  }).join(""))+
  '</tbody></table></div></div>';
}
function agendFormHtml(a){
  a=a||{tipo:"Consulta",status:"Agendado"};
  return '<div class="field row2"><div class="field"><label>Cliente</label><select id="a-cliente">'+state.clientes.map(function(c){return '<option value="'+c.id+'"'+(a.cliente_id===c.id?' selected':'')+'>'+escapeHtml(clienteLabel(c))+'</option>';}).join("")+'</select></div><div class="field"><label>Beneficiário</label><input id="a-benef" value="'+escapeHtml(a.beneficiario_nome||"")+'"></div></div>'+
  '<div class="field row2"><div class="field"><label>Tipo</label><select id="a-tipo">'+TIPOS_AGENDAMENTO.map(function(t){return '<option'+(a.tipo===t?' selected':'')+'>'+t+'</option>';}).join("")+'</select></div><div class="field"><label>Especialidade</label><input id="a-esp" value="'+escapeHtml(a.especialidade||"")+'"></div></div>'+
  '<div class="field row2">'+dateTimeFieldHtml("a-venc", a.data_hora, "Data e hora")+'<div class="field"><label>Local (hospital, laboratório, médico)</label><input id="a-local" value="'+escapeHtml(a.local||"")+'"><div class="muted" style="font-size:11.5px;">Salve e depois use o link "📍 mapa" na lista para abrir o local no Google Maps.</div></div></div>'+
  '<div class="field"><label>Status</label><select id="a-status">'+STATUS_AGENDAMENTO.map(function(s){return '<option'+(a.status===s?' selected':'')+'>'+s+'</option>';}).join("")+'</select></div>'+
  '<div class="field"><label>Observações</label><textarea id="a-obs">'+escapeHtml(a.observacoes||"")+'</textarea></div>';
}
function openAgendModal(existing){
  openModal(existing?"Editar agendamento":"Novo agendamento", agendFormHtml(existing), function(closeFn){
    var venc = readDateTime("a-venc");
    var data = {
      cliente_id: document.getElementById("a-cliente").value || null,
      beneficiario_nome: document.getElementById("a-benef").value.trim(),
      tipo: document.getElementById("a-tipo").value,
      especialidade: document.getElementById("a-esp").value.trim(),
      data_hora: venc ? venc.iso : null,
      local: document.getElementById("a-local").value.trim(),
      status: document.getElementById("a-status").value,
      observacoes: document.getElementById("a-obs").value.trim()
    };
    if(!data.cliente_id){ toast("Selecione um cliente."); return; }
    if(existing) dbUpdate("agendamentos", existing.id, data); else dbInsert("agendamentos", data);
    closeFn();
  });
}
function reembFormHtml(r){
  r=r||{status:"Solicitado",data_solicitacao:todayISO()};
  return '<div class="field row2"><div class="field"><label>Cliente</label><select id="r-cliente">'+state.clientes.map(function(c){return '<option value="'+c.id+'"'+(r.cliente_id===c.id?' selected':'')+'>'+escapeHtml(clienteLabel(c))+'</option>';}).join("")+'</select></div><div class="field"><label>Beneficiário</label><input id="r-benef" value="'+escapeHtml(r.beneficiario_nome||"")+'"></div></div>'+
  '<div class="field row2"><div class="field"><label>Data da solicitação</label><input type="date" id="r-data" value="'+(r.data_solicitacao||"")+'"></div>'+moneyFieldHtml("r-valor", r.valor_solicitado, "Valor solicitado (R$)")+'</div>'+
  '<div class="field"><label>Descrição</label><input id="r-desc" value="'+escapeHtml(r.descricao||"")+'"></div>'+
  '<div class="field"><label>Status</label><select id="r-status">'+STATUS_REEMBOLSO.map(function(s){return '<option'+(r.status===s?' selected':'')+'>'+s+'</option>';}).join("")+'</select></div>'+
  '<div class="field"><label>Observações</label><textarea id="r-obs">'+escapeHtml(r.observacoes||"")+'</textarea></div>';
}
function openReembModal(existing){
  openModal(existing?"Editar reembolso":"Novo reembolso", reembFormHtml(existing), function(closeFn){
    var data = {
      cliente_id: document.getElementById("r-cliente").value || null,
      beneficiario_nome: document.getElementById("r-benef").value.trim(),
      data_solicitacao: document.getElementById("r-data").value || null,
      valor_solicitado: parseMoneyBR(document.getElementById("r-valor").value),
      descricao: document.getElementById("r-desc").value.trim(),
      status: document.getElementById("r-status").value,
      observacoes: document.getElementById("r-obs").value.trim()
    };
    if(!data.cliente_id){ toast("Selecione um cliente."); return; }
    if(existing) dbUpdate("reembolsos", existing.id, data); else dbInsert("reembolsos", data);
    closeFn();
  });
}

/* ================= PÓS-VENDA (setor: relacionamento + atendimentos + boletos) ================= */
var posvendaSection = "relacionamento"; // "relacionamento" | "atendimentos" | "boletos"
var posvendaTab = "atencao";
/* Pós-venda agrupa os 3 serviços do setor num só lugar — cada um continua com sua própria
   tela (agendamentos/reembolsos, boletos, relacionamento), só a navegação principal some do
   menu lateral e vira sub-aba aqui dentro. */
function viewPosvenda(){
  var secNav = '<div class="topbar"><div><h1>Pós-venda</h1><div class="desc">Atendimentos, boletos e relacionamento com o cliente — tudo no mesmo setor</div></div></div>'+
    '<div class="tabs2">'+tabbtn("posvenda-sec","relacionamento","Relacionamento",posvendaSection)+tabbtn("posvenda-sec","atendimentos","Atendimentos",posvendaSection)+tabbtn("posvenda-sec","boletos","Boletos",posvendaSection)+'</div>';
  if(posvendaSection==="atendimentos") return secNav + viewAtendimentos();
  if(posvendaSection==="boletos") return secNav + viewBoletos();
  return secNav + viewRelacionamento();
}
function viewRelacionamento(){
  var hoje = todayISO();
  var ativos = state.clientes.filter(function(c){return c.status!=="Cancelado";});
  var revisoes = ativos.map(function(c){return {c:c,r:nextRevisao(c)};}).filter(function(x){return x.r && daysBetween(hoje,x.r.date)<=60;});
  var mesNum = parseInt(hoje.split("-")[1],10);
  var aniversariantes = ativos.filter(function(c){return c.data_nascimento && parseInt(String(c.data_nascimento).split("-")[1],10)===mesNum;});
  var semContato = ativos.filter(function(c){
    var logs = state.interacoes.filter(function(i){return i.cliente_id===c.id;}).sort(function(a,b){return a.data<b.data?1:-1;});
    if(logs.length===0) return true;
    return daysBetween(logs[0].data, hoje) > 21;
  });
  var log = state.interacoes.slice(0,40);

  return '<div class="topbar" style="margin-top:14px;"><div><h2 style="margin:0;">Relacionamento</h2><div class="desc">Cadência de conteúdo e histórico</div></div><button class="btn btn-primary" id="btn-nova-interacao">+ Registrar interação</button></div>'+
  '<div class="tabs2">'+tabbtn("posvenda","atencao","Precisa de atenção",posvendaTab)+tabbtn("posvenda","sugestao","Modelos de mensagem",posvendaTab)+tabbtn("posvenda","historico","Histórico",posvendaTab)+'</div>'+
  (posvendaTab==="atencao"? (
    '<div class="card"><div class="card-head"><h2>Sem contato há mais de 21 dias</h2><div class="meta">'+semContato.length+'</div></div><div class="card-body">'+
    (semContato.length===0?'<div class="empty">Todo mundo em dia.</div>':'<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Plano</th></tr></thead><tbody>'+semContato.map(function(c){return '<tr><td>'+escapeHtml(clienteLabel(c))+'</td><td>'+escapeHtml(c.plano_nome||c.produto||"—")+'</td></tr>';}).join("")+'</tbody></table></div>')+
    '</div></div>'+
    '<div class="card"><div class="card-head"><h2>Revisão de plano (60 dias)</h2><div class="meta">'+revisoes.length+'</div></div><div class="card-body">'+
    (revisoes.length===0?'<div class="empty">Nenhuma no período.</div>':'<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Data</th></tr></thead><tbody>'+revisoes.map(function(x){return '<tr><td>'+escapeHtml(clienteLabel(x.c))+'</td><td>'+(x.r.overdue?'<span class="pill pill-bad">atrasada — '+fmtDateISO(x.r.date)+'</span>':fmtDateISO(x.r.date))+'</td></tr>';}).join("")+'</tbody></table></div>')+
    '</div></div>'+
    '<div class="card"><div class="card-head"><h2>Aniversariantes do mês</h2><div class="meta">'+aniversariantes.length+'</div></div><div class="card-body">'+
    (aniversariantes.length===0?'<div class="empty">Ninguém este mês.</div>':'<div class="tablewrap"><table class="grid"><thead><tr><th>Cliente</th><th>Data</th><th>WhatsApp</th><th>E-mail</th></tr></thead><tbody>'+aniversariantes.map(function(c){return '<tr><td>'+escapeHtml(clienteLabel(c))+'</td><td>'+fmtDateISO(c.data_nascimento)+'</td><td>'+escapeHtml(c.telefone||"—")+'</td><td>'+escapeHtml(c.email||"—")+'</td></tr>';}).join("")+'</tbody></table></div>')+
    '</div></div>'
  ) : posvendaTab==="sugestao"? viewSugestao() : viewHistorico(log));
}
function viewSugestao(){
  var opts = state.clientes.filter(function(c){return c.status!=="Cancelado";});
  return '<div class="card"><div class="card-body">'+
    '<div class="helpbox">Modelos prontos para copiar e personalizar — edite o texto conforme o caso antes de enviar.</div>'+
    '<div class="field row2"><div class="field"><label>Cliente</label><select id="sg-cliente">'+opts.map(function(c){return '<option value="'+c.id+'">'+escapeHtml(clienteLabel(c))+'</option>';}).join("")+'</select></div><div class="field"><label>Tema</label><select id="sg-tema">'+Object.keys(CONTENT_TEMPLATES).map(function(t){return '<option>'+t+'</option>';}).join("")+'</select></div></div>'+
    '<button class="btn btn-primary" id="btn-gerar-sugestao" style="margin-top:6px;">Gerar mensagem</button>'+
    '<div class="suggest-box" id="sugestao-out">A mensagem sugerida aparece aqui.</div>'+
  '</div></div>';
}
function viewHistorico(log){
  return '<div class="card"><div class="tablewrap"><table class="grid"><thead><tr><th>Data</th><th>Cliente</th><th>Canal</th><th>Tipo</th><th>Nota</th><th>Por</th></tr></thead><tbody>'+
  (log.length===0?'<tr><td colspan="6"><div class="empty">Nenhuma interação registrada.</div></td></tr>':
  log.map(function(i){return '<tr><td>'+fmtDateISO(i.data)+'</td><td>'+escapeHtml(i.cliente_nome||"—")+'</td><td>'+escapeHtml(i.canal||"—")+'</td><td>'+escapeHtml(i.tipo||"—")+'</td><td>'+escapeHtml(i.nota||"")+'</td><td class="muted">'+escapeHtml(i.autor||"—")+'</td></tr>';}).join(""))+
  '</tbody></table></div></div>';
}
function interacaoFormHtml(){
  return '<div class="field"><label>Cliente</label><select id="i-cliente">'+state.clientes.map(function(c){return '<option value="'+c.id+'">'+escapeHtml(clienteLabel(c))+'</option>';}).join("")+'</select></div>'+
  '<div class="field row2"><div class="field"><label>Data</label><input type="date" id="i-data" value="'+todayISO()+'"></div><div class="field"><label>Canal</label><select id="i-canal">'+CANAIS.map(function(c){return '<option>'+c+'</option>';}).join("")+'</select></div></div>'+
  '<div class="field"><label>Tipo</label><select id="i-tipo">'+TIPOS_INTERACAO.map(function(t){return '<option>'+t+'</option>';}).join("")+'</select></div>'+
  '<div class="field"><label>Nota</label><textarea id="i-nota"></textarea></div>';
}

/* ================= PARÂMETROS ================= */
/* ================= MODELOS DE CARÊNCIA (editor tipo planilha) ================= */
var modeloEdit = null; // {id?, nome, operadora, categorias:[...], itens:[{nome,unidade,valores:[...]}]}
function openModeloCarenciaModal(existing){
  modeloEdit = existing ? JSON.parse(JSON.stringify(existing)) : {nome:"", operadora:"", categorias:["Categoria 1"], itens:[]};
  if(!modeloEdit.categorias || !modeloEdit.categorias.length) modeloEdit.categorias = ["Categoria 1"];
  if(!modeloEdit.itens) modeloEdit.itens = [];
  openModal(existing?"Editar modelo de carência":"Novo modelo de carência", modeloEditorHtml(), async function(closeFn){
    readModeloEditorIntoState();
    var nome = document.getElementById("mc-nome").value.trim();
    var operadora = document.getElementById("mc-operadora").value.trim();
    if(!nome){ toast("Dê um nome ao modelo (ex: Porto Seguro — Linha P)."); return; }
    var data = {nome:nome, operadora:operadora, categorias:modeloEdit.categorias, itens:modeloEdit.itens};
    if(existing && existing.id){ await dbUpdate("carencia_modelos", existing.id, data); }
    else{ await dbInsert("carencia_modelos", data); }
    closeFn();
  }, "Salvar modelo");
  wireModeloEditor();
}
function modeloEditorHtml(){
  return '<div class="field row2"><div class="field"><label>Nome do modelo</label><input id="mc-nome" value="'+escapeHtml(modeloEdit.nome||"")+'" placeholder="ex: Porto Seguro — Linha P"></div><div class="field"><label>Operadora</label><input id="mc-operadora" value="'+escapeHtml(modeloEdit.operadora||"")+'" placeholder="ex: Porto Seguro"></div></div>'+
  '<div class="helpbox">Cada coluna é uma faixa/categoria (ex: "10 a 29 vidas"). Cada linha é um procedimento, com a carência (em dias ou meses) para cada faixa — deixe em branco quando não se aplica, ou 0 para "Isento".</div>'+
  '<div id="modelo-editor-body">'+modeloEditorBodyHtml()+'</div>';
}
function modeloEditorBodyHtml(){
  return '<div class="tablewrap"><table class="grid" id="mc-table"><thead><tr><th style="min-width:190px;">Procedimento</th><th style="min-width:90px;">Unidade</th>'+
    modeloEdit.categorias.map(function(cat,ci){
      return '<th style="min-width:150px;"><input class="mc-cat-input" data-cat-idx="'+ci+'" value="'+escapeHtml(cat)+'" style="width:100%;font-weight:600;"><button type="button" class="iconbtn" data-remove-cat="'+ci+'" title="Remover coluna" style="margin-top:4px;">✕</button></th>';
    }).join("")+
    '<th></th></tr></thead><tbody>'+
    (modeloEdit.itens.length===0? '<tr><td colspan="'+(modeloEdit.categorias.length+3)+'"><div class="empty">Nenhum procedimento ainda — clique em "+ linha" abaixo.</div></td></tr>' :
    modeloEdit.itens.map(function(item,ii){
      return '<tr>'+
        '<td><input class="mc-item-nome" data-item-idx="'+ii+'" value="'+escapeHtml(item.nome||"")+'" style="width:100%;"></td>'+
        '<td><select class="mc-item-unidade" data-item-idx="'+ii+'"><option value="dias"'+(item.unidade!=="meses"?' selected':'')+'>dias</option><option value="meses"'+(item.unidade==="meses"?' selected':'')+'>meses</option></select></td>'+
        modeloEdit.categorias.map(function(cat,ci){
          var v = (item.valores && item.valores[ci]!=null) ? item.valores[ci] : "";
          return '<td><input type="number" min="0" class="mc-item-valor" data-item-idx="'+ii+'" data-cat-idx="'+ci+'" value="'+v+'" style="width:80px;" placeholder="—"></td>';
        }).join("")+
        '<td><button type="button" class="iconbtn" data-remove-item="'+ii+'">✕</button></td>'+
      '</tr>';
    }).join(""))+
    '</tbody></table></div>'+
    '<div class="rowflex" style="margin-top:8px;gap:14px;"><button type="button" class="linklike" id="mc-add-cat">+ coluna (faixa/categoria)</button><button type="button" class="linklike" id="mc-add-item">+ linha (procedimento)</button></div>';
}
function readModeloEditorIntoState(){
  Array.prototype.forEach.call(document.querySelectorAll(".mc-cat-input"), function(inp){
    modeloEdit.categorias[parseInt(inp.getAttribute("data-cat-idx"),10)] = inp.value;
  });
  Array.prototype.forEach.call(document.querySelectorAll(".mc-item-nome"), function(inp){
    var idx = parseInt(inp.getAttribute("data-item-idx"),10);
    if(modeloEdit.itens[idx]) modeloEdit.itens[idx].nome = inp.value;
  });
  Array.prototype.forEach.call(document.querySelectorAll(".mc-item-unidade"), function(sel){
    var idx = parseInt(sel.getAttribute("data-item-idx"),10);
    if(modeloEdit.itens[idx]) modeloEdit.itens[idx].unidade = sel.value;
  });
  Array.prototype.forEach.call(document.querySelectorAll(".mc-item-valor"), function(inp){
    var ii = parseInt(inp.getAttribute("data-item-idx"),10), ci = parseInt(inp.getAttribute("data-cat-idx"),10);
    if(!modeloEdit.itens[ii]) return;
    if(!modeloEdit.itens[ii].valores) modeloEdit.itens[ii].valores = [];
    modeloEdit.itens[ii].valores[ci] = inp.value===""? null : parseFloat(inp.value);
  });
}
function rerenderModeloEditor(){
  var body = document.getElementById("modelo-editor-body");
  if(!body) return;
  body.innerHTML = modeloEditorBodyHtml();
  wireModeloEditor();
}
function wireModeloEditor(){
  var addCat = document.getElementById("mc-add-cat");
  if(addCat) addCat.onclick = function(){ readModeloEditorIntoState(); modeloEdit.categorias.push("Nova categoria"); rerenderModeloEditor(); };
  var addItem = document.getElementById("mc-add-item");
  if(addItem) addItem.onclick = function(){ readModeloEditorIntoState(); modeloEdit.itens.push({nome:"Novo procedimento", unidade:"dias", valores:[]}); rerenderModeloEditor(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-cat]"), function(btn){
    btn.onclick = function(){
      readModeloEditorIntoState();
      var idx = parseInt(btn.getAttribute("data-remove-cat"),10);
      if(modeloEdit.categorias.length<=1){ toast("O modelo precisa de pelo menos uma coluna."); return; }
      modeloEdit.categorias.splice(idx,1);
      modeloEdit.itens.forEach(function(it){ if(it.valores) it.valores.splice(idx,1); });
      rerenderModeloEditor();
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-remove-item]"), function(btn){
    btn.onclick = function(){ readModeloEditorIntoState(); modeloEdit.itens.splice(parseInt(btn.getAttribute("data-remove-item"),10),1); rerenderModeloEditor(); };
  });
}
function viewParametros(){
  var p = state.params;
  return '<div class="topbar"><div><h1>Parâmetros</h1><div class="desc">Premissas usadas nos cálculos</div></div></div>'+
  '<div class="card"><div class="card-body">'+
    '<div class="field row2"><div class="field"><label>Alíquota de imposto (%)</label><input type="number" step="0.1" id="p-imposto" value="'+(p.taxa_imposto*100)+'"></div><div class="field"><label>% vitalício mensal</label><input type="number" step="0.1" id="p-vitalicio" value="'+(p.percentual_vitalicio*100)+'"></div></div>'+
    '<div class="field row2">'+moneyFieldHtml("p-meta", p.meta_mensal_padrao||0, "Meta mensal padrão (R$)")+'<div class="field"><label>Nº parcelas cheias</label><input type="number" step="1" id="p-parcelas" value="'+(p.parcelas_cheias||3)+'"></div></div>'+
    '<div class="field row2"><div class="field"><label>Meta de vendas mensal (quantidade)</label><input type="number" step="1" id="p-meta-vendas" value="'+(p.meta_vendas_mensal||0)+'"></div><div class="field"></div></div>'+
    '<button class="btn btn-primary" id="btn-salvar-params" style="width:fit-content;">Salvar</button>'+
  '</div></div>'+
  (podeVerFinanceiro()? '<div class="card"><div class="card-head"><h2>Comissão por cliente</h2><div class="meta">300% recebido · vitalício sim/não</div></div><div class="card-body"><div class="helpbox">Os percentuais acima são o padrão. O que cada cliente já pagou (as 3 parcelas cheias) e se ele tem vitalício fica em <b>Financeiro → Comissão por cliente</b>, junto com o fluxo de caixa.</div><button class="btn btn-primary" id="btn-ir-comissao-cliente" style="width:fit-content;">Abrir comissão por cliente →</button></div></div>' : '')+
  '<div class="card"><div class="card-head"><h2>Modelos de carência</h2><div class="meta">quadros de operadoras/planos</div></div><div class="card-body">'+
  '<div class="helpbox">Cadastre aqui o quadro de carências de cada operadora/plano (como o da Porto Seguro — Linha P). Depois, no cadastro do cliente (fieldset "Plano anterior e carências"), escolha o modelo e a faixa certa e o sistema calcula sozinho a data em que cada carência termina, a partir da vigência (início).</div>'+
  (state.carencia_modelos.length===0? '<div class="empty">Nenhum modelo cadastrado ainda.</div>' :
  '<div class="tablewrap"><table class="grid"><thead><tr><th>Nome</th><th>Operadora</th><th>Procedimentos</th><th>Faixas</th><th></th></tr></thead><tbody>'+
  state.carencia_modelos.map(function(m){
    return '<tr><td>'+escapeHtml(m.nome)+'</td><td>'+escapeHtml(m.operadora||"—")+'</td><td>'+(m.itens||[]).length+'</td><td>'+(m.categorias||[]).length+'</td>'+
      '<td><button class="linklike" data-edit-modelo-carencia="'+m.id+'">editar</button> <button class="linklike" data-del-modelo-carencia="'+m.id+'" style="color:var(--danger);">excluir</button></td></tr>';
  }).join("")+
  '</tbody></table></div>')+
  '<button class="btn btn-ghost" id="btn-novo-modelo-carencia" style="margin-top:10px;">+ novo modelo de carência</button>'+
  '</div></div>'+
  '<div class="card"><div class="card-head"><h2>Equipe com acesso</h2></div><div class="card-body"><div class="helpbox">Para adicionar ou remover o acesso de alguém da equipe, use o painel do Supabase: Authentication &gt; Users. O e-mail cadastrado aqui é usado para saber "quem está logado" (para filtrar minhas tarefas e o sino de notificação) e para onde mandar o e-mail de tarefa vencendo.</div>'+
  '<div class="tablewrap"><table class="grid"><thead><tr><th>Nome</th><th>E-mail (notificações)</th><th></th></tr></thead><tbody>'+
  TEAM.map(function(t){
    var e = state.equipe.filter(function(x){return x.nome===t;})[0];
    return '<tr><td>'+t+'</td><td><input type="email" class="equipe-email" data-nome="'+t+'" value="'+escapeHtml(e?e.email:"")+'" placeholder="nome@oneplusseguros.com.br" style="max-width:280px;"></td><td><button class="linklike" data-salvar-equipe="'+t+'">salvar</button></td></tr>';
  }).join("")+
  '</tbody></table></div></div></div>';
}

/* ================= CENTRAL DAS OPERADORAS + LINK DE PÓS-VENDA =================
   Inspirado nas "Tabelas" do Koter: tudo de cada operadora num lugar (atendimento, dúvidas
   comerciais, materiais) e um link público de pós-venda para mandar ao cliente.
   Tabela operadoras_central (só equipe 'total'); o link público lê só pela função
   posvenda_operadora(slug), e só o que estiver marcado para publicar. */
var opCentralSel = null;
var OPC_ATENDIMENTO = [
  ["central_telefone","Central de atendimento (telefone)","ex: 0800 000 0000"],
  ["whatsapp","WhatsApp da operadora","número com DDD"],
  ["site","Site / área do cliente","https://..."],
  ["app_android","App — Android (link da Play Store)","https://play.google.com/..."],
  ["app_ios","App — iPhone (link da App Store)","https://apps.apple.com/..."],
  ["teleconsulta","Teleconsulta / pronto atendimento digital","link ou telefone"],
  ["reembolso","Pedido de reembolso","link ou instrução"],
  ["segunda_via","2ª via de boleto","link"],
  ["rede_link","Consulta de rede credenciada","https://..."],
  ["carteirinha_info","Carteirinha digital (onde encontrar)","ex: no app, menu Carteirinha"]
];
var OPC_COMERCIAL = [
  ["comercializacao","Comercialização","PME a partir de quantas vidas, MEI, adesão por entidade, regiões…"],
  ["rede_credenciada","Rede credenciada (destaques)","hospitais e laboratórios fortes"],
  ["carencia","Carência","prazos, redução, compra de carência"],
  ["documentacao","Documentação","o que pedir ao cliente"],
  ["diferenciais","Diferenciais","o que falar para vender"],
  ["limite_idade","Limite de idade (titular e dependentes)","ex: filhos até 24 anos se universitários"],
  ["observacoes","Observações importantes","pegadinhas, recusas comuns"]
];
function opSlug(nome){ return String(nome||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
function opCentralDe(nome){ return (state.operadoras_central||[]).filter(function(o){ return o.operadora===nome; })[0] || null; }
function opListaNomes(){
  var nomes = OPERADORAS.filter(function(o){ return o!=="Outros"; });
  (state.operadoras_central||[]).forEach(function(o){ if(nomes.indexOf(o.operadora)<0) nomes.push(o.operadora); });
  return nomes;
}
function opLinkPosvenda(nome){ return location.origin + location.pathname.replace(/[^\/]*$/, "") + "posvenda.html?op=" + opSlug(nome); }
function opOperadoraDoCliente(c){
  var txt = (c.plano_nome||"")+" "+(c.categoria_contratada||"");
  var achou = OPERADORA_APELIDOS.filter(function(p){ return p[1].test(txt); })[0];
  return achou ? achou[0] : null;
}
function opPreenchimento(o){
  if(!o) return 0;
  var campos = OPC_ATENDIMENTO.concat(OPC_COMERCIAL).map(function(c){ return c[0]; });
  return Math.round(campos.filter(function(k){ return o[k] && String(o[k]).trim(); }).length / campos.length * 100);
}
function viewOperadoras(){
  var nomes = opListaNomes();
  if(!opCentralSel || nomes.indexOf(opCentralSel)<0) opCentralSel = nomes[0];
  var header = '<div class="topbar"><div><h1>Operadoras</h1><div class="desc">Tudo de cada operadora num lugar: atendimento, dúvidas comerciais e materiais. O link de pós-venda vai para o cliente com os contatos da operadora.</div></div></div>';
  var lista = '<div class="opc-lista">'+nomes.map(function(n){
    var o = opCentralDe(n), pct = opPreenchimento(o);
    return '<button type="button" class="opc-item'+(n===opCentralSel?' active':'')+'" data-opc="'+escapeHtml(n)+'">'+
      '<span class="opc-nome">'+escapeHtml(n)+'</span>'+
      '<span class="opc-meta">'+(o && o.publicar_posvenda? '<span class="opc-pub">link ativo</span>' : '')+'<span class="opc-pct">'+(pct? pct+'%' : 'vazia')+'</span></span></button>';
  }).join("")+'</div>';
  var o = opCentralDe(opCentralSel) || {operadora: opCentralSel};
  var campo = function(c){
    var v = o[c[0]]||"", longo = /comercializacao|rede_credenciada|carencia|documentacao|diferenciais|observacoes|limite_idade/.test(c[0]);
    return '<div class="field"><label for="opc-'+c[0]+'">'+c[1]+'</label>'+(longo? '<textarea id="opc-'+c[0]+'" rows="3" placeholder="'+escapeHtml(c[2])+'">'+escapeHtml(v)+'</textarea>' : '<input id="opc-'+c[0]+'" value="'+escapeHtml(v)+'" placeholder="'+escapeHtml(c[2])+'">')+'</div>';
  };
  var link = opLinkPosvenda(o.operadora);
  var materiais = Array.isArray(o.materiais) ? o.materiais : [];
  var detalhe = '<div class="opc-detalhe">'+
    '<div class="opc-topo"><h2>'+escapeHtml(o.operadora)+'</h2><span class="muted">'+(o.atualizado_em? 'atualizado em '+fmtDateTime(o.atualizado_em)+(o.atualizado_por? ' por '+escapeHtml(nomeAutorEvento(o.atualizado_por)) : '') : 'ainda não preenchida')+'</span></div>'+
    '<div class="opc-posvenda">'+
      '<div><b>Link de pós-venda</b><div class="muted" style="font-size:12.5px;">Página com os contatos e links de atendimento desta operadora, com a marca One Plus. Mande ao cliente depois da venda.</div></div>'+
      '<label class="opc-toggle"><input type="checkbox" id="opc-publicar"'+(o.publicar_posvenda?' checked':'')+'> publicar</label>'+
      '<div class="opc-link"><code>'+escapeHtml(link)+'</code><button type="button" class="btn btn-sm" id="opc-copiar">Copiar link</button><a class="btn btn-sm" href="'+escapeHtml(link)+'" target="_blank" rel="noopener">Ver página</a></div>'+
      (o.id && o.publicar_posvenda? '' : '<div class="muted" style="font-size:12px;">O link só mostra informações depois que você marcar "publicar" e salvar.</div>')+
    '</div>'+
    '<section class="opc-sec"><h3>Atendimento ao cliente <span class="muted">vai para o link de pós-venda</span></h3><div class="opc-grid">'+OPC_ATENDIMENTO.map(campo).join("")+'</div></section>'+
    '<section class="opc-sec"><h3>Dúvidas comerciais <span class="muted">uso interno da equipe</span></h3><div class="opc-grid">'+OPC_COMERCIAL.map(campo).join("")+'</div></section>'+
    '<section class="opc-sec"><h3>Materiais <span class="muted">tabelas, manuais, apresentações</span></h3>'+
      (materiais.length? '<div class="opc-mats">'+materiais.map(function(m,i){ return '<div class="opc-mat"><span>📄 '+escapeHtml(m.nome)+'</span><span><button type="button" class="linklike" data-opc-abrir="'+i+'">abrir</button> · <button type="button" class="linklike" data-opc-rm="'+i+'" style="color:var(--danger);">remover</button></span></div>'; }).join("")+'</div>' : '<div class="muted" style="font-size:13px;">Nenhum material ainda.</div>')+
      (o.id? '<label class="btn btn-sm" style="margin-top:8px;cursor:pointer;">+ Anexar PDF<input type="file" id="opc-arquivo" accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg" multiple hidden></label>' : '<div class="muted" style="font-size:12px;margin-top:6px;">Salve a operadora para poder anexar materiais.</div>')+
    '</section>'+
    '<div class="opc-acoes"><button type="button" class="btn btn-primary" id="opc-salvar">Salvar '+escapeHtml(o.operadora)+'</button></div>'+
  '</div>';
  return header + '<div class="opc-layout">'+lista+detalhe+'</div>';
}
async function opSalvar(){
  var nome = opCentralSel, atual = opCentralDe(nome);
  var data = {operadora: nome, slug: opSlug(nome), publicar_posvenda: document.getElementById("opc-publicar").checked, atualizado_em: new Date().toISOString(), atualizado_por: currentUser()};
  OPC_ATENDIMENTO.concat(OPC_COMERCIAL).forEach(function(c){ var el = document.getElementById("opc-"+c[0]); data[c[0]] = el && el.value.trim() ? el.value.trim() : null; });
  var r = atual ? await sb.from("operadoras_central").update(data).eq("id", atual.id).select() : await sb.from("operadoras_central").insert(data).select();
  if(r.error){ toast("Erro ao salvar: "+r.error.message); return; }
  toast(nome+" salva."+(data.publicar_posvenda? " Link de pós-venda ativo." : ""));
  await reload("operadoras_central");
}
async function opAnexar(files){
  var o = opCentralDe(opCentralSel); if(!o || !files.length) return;
  var mats = Array.isArray(o.materiais) ? o.materiais.slice() : [];
  for(var i=0;i<files.length;i++){
    var f = files[i], path = o.slug+"/"+Date.now()+"-"+opSlug(f.name.replace(/\.[^.]+$/,""))+(f.name.match(/\.[^.]+$/)||[""])[0].toLowerCase();
    var up = await sb.storage.from("operadoras").upload(path, f, {upsert:false});
    if(up.error){ toast("Erro ao enviar "+f.name+": "+up.error.message); continue; }
    mats.push({nome: f.name, path: path, tamanho: f.size, em: new Date().toISOString()});
  }
  var r = await sb.from("operadoras_central").update({materiais: mats}).eq("id", o.id);
  if(r.error){ toast("Erro ao salvar materiais: "+r.error.message); return; }
  toast("Material anexado."); await reload("operadoras_central");
}
function wireOperadoras(){
  if(state.tab!=="operadoras") return;
  Array.prototype.forEach.call(document.querySelectorAll("[data-opc]"), function(b){ b.onclick = function(){ opCentralSel = b.getAttribute("data-opc"); render(); }; });
  var s = document.getElementById("opc-salvar"); if(s) s.onclick = opSalvar;
  var c = document.getElementById("opc-copiar");
  if(c) c.onclick = function(){ var link = opLinkPosvenda(opCentralSel); try{ navigator.clipboard.writeText(link).then(function(){ toast("Link copiado."); }, function(){ prompt("Copie o link:", link); }); }catch(e){ prompt("Copie o link:", link); } };
  var f = document.getElementById("opc-arquivo"); if(f) f.onchange = function(){ opAnexar(Array.prototype.slice.call(f.files)); };
  var o = opCentralDe(opCentralSel), mats = o && Array.isArray(o.materiais) ? o.materiais : [];
  Array.prototype.forEach.call(document.querySelectorAll("[data-opc-abrir]"), function(b){ b.onclick = async function(){
    var m = mats[parseInt(b.getAttribute("data-opc-abrir"),10)]; if(!m) return;
    var r = await sb.storage.from("operadoras").createSignedUrl(m.path, 3600);
    if(r.error){ toast("Não consegui abrir: "+r.error.message); return; } window.open(r.data.signedUrl, "_blank");
  }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-opc-rm]"), function(b){ b.onclick = async function(){
    if(!b.getAttribute("data-confirmar")){ b.setAttribute("data-confirmar","1"); b.textContent = "clique de novo para remover"; return; }
    var i = parseInt(b.getAttribute("data-opc-rm"),10), m = mats[i]; if(!m) return;
    await sb.storage.from("operadoras").remove([m.path]);
    var novos = mats.slice(0,i).concat(mats.slice(i+1));
    var r = await sb.from("operadoras_central").update({materiais: novos}).eq("id", o.id);
    if(r.error){ toast("Erro: "+r.error.message); return; } toast("Material removido."); await reload("operadoras_central");
  }; });
}
/* Botão no cartão do cliente: manda o link de pós-venda da operadora dele pelo WhatsApp */
function posvendaClienteBtnHtml(c){
  var op = opOperadoraDoCliente(c), o = op && opCentralDe(op);
  if(!o || !o.publicar_posvenda) return "";
  return ' <button class="linklike" data-posvenda-cliente="'+c.id+'" title="Enviar ao cliente o link com os contatos da '+escapeHtml(op)+'">📲 pós-venda '+escapeHtml(op)+'</button>';
}
function enviarPosvendaCliente(c){
  var op = opOperadoraDoCliente(c); if(!op) return;
  var link = opLinkPosvenda(op), wa = linkWhatsApp(c.telefone);
  var nome = (c.titular_nome||c.responsavel_financeiro||"").split(" ")[0];
  var msg = "Olá"+(nome? " "+nome : "")+"! Aqui é da One Plus. Deixei neste link tudo o que você precisa do seu plano "+op+": central de atendimento, app, carteirinha, reembolso e rede credenciada. Qualquer dúvida, é só chamar a gente. "+link;
  if(wa){ window.open(wa+"?text="+encodeURIComponent(msg), "_blank"); }
  else { try{ navigator.clipboard.writeText(msg); toast("Cliente sem telefone. Mensagem copiada."); }catch(e){ prompt("Copie a mensagem:", msg); } }
}

/* ================= WIRE ================= */
function wireActions(){
  wireMoneyInputs(document);
  wireEmpresas();
  wireOperadoras();
  wireFinanceiro();
  wireFinanceiroCaixa();
  wireEvolucao();
  wirePlaybook();
  var irCom = document.getElementById("btn-ir-comissao-cliente"); if(irCom) irCom.onclick = function(){ state.tab = "financeiro"; render(); window.scrollTo(0,0); };
  wireRetornos();
  wireRelatorios();
  var btnRel = document.getElementById("btn-relatorios"); if(btnRel) btnRel.onclick = function(){ state.tab = "relatorios"; render(); window.scrollTo(0,0); };
  var btnNovoCliente = document.getElementById("btn-novo-cliente"); if(btnNovoCliente) btnNovoCliente.onclick=function(){openClienteModal(null);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-edit-cliente");})[0]; openClienteModal(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-hist-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-hist-cliente");})[0]; if(c) openHistoricoModal(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-posvenda-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-posvenda-cliente");})[0]; if(c) enviarPosvendaCliente(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-oport-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-oport-cliente");})[0]; if(c) novaOportunidadeDoCliente(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-abrir-oport]"), function(btn){ btn.onclick=function(){ openLeadDetailPanel(btn.getAttribute("data-abrir-oport")); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-fin-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-fin-cliente");})[0]; if(c && podeVerFinanceiro()) openFinanceiroModal(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-acesso-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-acesso-cliente");})[0]; if(c) acessoPortalModal(c); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-carencias-cliente]"), function(btn){ btn.onclick=function(){ var c=state.clientes.filter(function(x){return x.id===btn.getAttribute("data-carencias-cliente");})[0]; if(c) openCarenciasModal(c); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del-cliente]"), function(btn){
    btn.onclick=function(){
      var id = btn.getAttribute("data-del-cliente");
      var c = state.clientes.filter(function(x){return x.id===id;})[0];
      if(!confirm("Excluir o cliente \""+clienteLabel(c)+"\"? Isso também apaga os dependentes, agendamentos, reembolsos e interações ligados a ele. Essa ação não pode ser desfeita.")) return;
      dbDelete("clientes", id, ["dependentes","agendamentos","reembolsos","interacoes","tarefas"]);
    };
  });
  var searchInput = document.getElementById("cli-search");
  if(searchInput){ searchInput.oninput=function(){ clientesFilter=searchInput.value; render(); var el=document.getElementById("cli-search"); if(el){el.focus(); el.setSelectionRange(el.value.length,el.value.length);} }; }
  var btnModelo = document.getElementById("btn-modelo-excel"); if(btnModelo) btnModelo.onclick=function(){ baixarModeloClientes(); };
  var btnExportar = document.getElementById("btn-exportar-excel"); if(btnExportar) btnExportar.onclick=function(){ exportarClientesExcel(state.clientes); };
  var btnImportar = document.getElementById("btn-importar-excel"); var inputImportar = document.getElementById("input-importar-excel");
  if(btnImportar && inputImportar){
    btnImportar.onclick = function(){ inputImportar.click(); };
    inputImportar.onchange = async function(){
      if(!inputImportar.files || !inputImportar.files[0]) return;
      btnImportar.disabled = true; btnImportar.textContent = "Importando…";
      try{ await importarClientesExcel(inputImportar.files[0]); }
      finally{ btnImportar.disabled = false; btnImportar.textContent = "Importar Excel"; inputImportar.value = ""; }
    };
  }

  var btnNovoLead = document.getElementById("btn-novo-lead"); if(btnNovoLead) btnNovoLead.onclick=function(){openLeadModal(null);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-lead]"), function(btn){ btn.onclick=function(){ var l=state.leads.filter(function(x){return x.id===btn.getAttribute("data-edit-lead");})[0]; openLeadModal(l); }; });
  Array.prototype.forEach.call(document.querySelectorAll(".lead-etapa"), function(sel){ sel.onchange=function(){ requestEtapaChange(sel.getAttribute("data-lead"), sel.value, function(){ render(); }); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-drag-lead]"), function(card){
    card.addEventListener("dragstart", function(e){
      e.dataTransfer.setData("text/plain", card.getAttribute("data-drag-lead"));
      e.dataTransfer.effectAllowed = "move";
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", function(){ card.classList.remove("dragging"); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-ir-retornos]"), function(b){ b.onclick = function(){ state.tab = "retornos"; render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-drop-etapa]"), function(col){
    col.addEventListener("dragover", function(e){ e.preventDefault(); col.classList.add("drag-over"); });
    col.addEventListener("dragleave", function(){ col.classList.remove("drag-over"); });
    col.addEventListener("drop", function(e){
      e.preventDefault();
      col.classList.remove("drag-over");
      var leadId = e.dataTransfer.getData("text/plain");
      var novaEtapa = col.getAttribute("data-drop-etapa");
      if(leadId) requestEtapaChange(leadId, novaEtapa);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-open-lead]"), function(el){
    el.addEventListener("click", function(e){
      if(e.target.closest("select,button,.kanban-card-noopen")) return;
      openLeadDetailPanel(el.getAttribute("data-open-lead"));
    });
  });
  var ffBusca = document.getElementById("ff-busca");
  if(ffBusca){ ffBusca.oninput = function(){ funilFiltro.busca = ffBusca.value; render(); var el=document.getElementById("ff-busca"); if(el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }; }
  var ffVendedor = document.getElementById("ff-vendedor"); if(ffVendedor) ffVendedor.onchange = function(){ funilFiltro.vendedor = ffVendedor.value; render(); };
  var ffProduto = document.getElementById("ff-produto"); if(ffProduto) ffProduto.onchange = function(){ funilFiltro.produto = ffProduto.value; render(); };
  var ffTemp = document.getElementById("ff-temperatura"); if(ffTemp) ffTemp.onchange = function(){ funilFiltro.temperatura = ffTemp.value; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-temp-lead]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var id = b.getAttribute("data-temp-lead"); var l = state.leads.filter(function(x){ return x.id===id; })[0]; if(l) setTemperatura(id, TEMP_CICLO[l.temperatura||""]); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-excluir-lead]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); excluirNegocioFunil(b.getAttribute("data-excluir-lead")); }; });
  var ffAtrasados = document.getElementById("ff-atrasados"); if(ffAtrasados) ffAtrasados.onchange = function(){ funilFiltro.atrasados = ffAtrasados.checked; render(); };
  var ffViewKanban = document.getElementById("ff-view-kanban"); if(ffViewKanban) ffViewKanban.onclick = function(){ funilView = "kanban"; render(); };
  var ffViewLista = document.getElementById("ff-view-lista"); if(ffViewLista) ffViewLista.onclick = function(){ funilView = "lista"; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-finalizar-implantacao]"), function(btn){
    btn.onclick = function(){ finalizarImplantacao(btn.getAttribute("data-finalizar-implantacao")); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-excluir-implantacao]"), function(btn){
    btn.onclick = function(){ excluirImplantacao(btn.getAttribute("data-excluir-implantacao")); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-perdido-implantacao]"), function(btn){
    btn.onclick = function(){ requestEtapaChange(btn.getAttribute("data-perdido-implantacao"), "Perdido", undefined, function(){ render(); }); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-drag-impl-lead]"), function(card){
    card.addEventListener("dragstart", function(e){
      e.dataTransfer.setData("text/plain", card.getAttribute("data-drag-impl-lead"));
      e.dataTransfer.effectAllowed = "move";
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", function(){ card.classList.remove("dragging"); });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-drop-estagio-impl]"), function(col){
    col.addEventListener("dragover", function(e){ e.preventDefault(); col.classList.add("drag-over"); });
    col.addEventListener("dragleave", function(){ col.classList.remove("drag-over"); });
    col.addEventListener("drop", function(e){
      e.preventDefault();
      col.classList.remove("drag-over");
      var leadId = e.dataTransfer.getData("text/plain");
      var estagio = parseInt(col.getAttribute("data-drop-estagio-impl"),10);
      if(leadId) setEstagioImplantacao(leadId, estagio).then(function(){ render(); });
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-open-impl]"), function(el){
    el.addEventListener("click", function(e){
      if(e.target.closest("select,button,.kanban-card-noopen")) return;
      var l = state.leads.filter(function(x){return x.id===el.getAttribute("data-open-impl");})[0];
      if(l) openImplantacaoModal(l);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-boleto-historico],[data-boleto-cliente]"), function(btn){
    btn.onclick = function(){
      var id = btn.getAttribute("data-boleto-historico") || btn.getAttribute("data-boleto-cliente");
      var c = state.clientes.filter(function(x){return x.id===id;})[0];
      if(c) openBoletoHistoricoModal(c);
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-abrir-boleto-linha]"), function(tr){
    tr.addEventListener("click", function(e){
      if(e.target.closest("button")) return;
      var c = state.clientes.filter(function(x){return x.id===tr.getAttribute("data-abrir-boleto-linha");})[0];
      if(c) openBoletoModal(c, tr.getAttribute("data-mk")||todayMonthKey());
    });
  });
  function boletoDoClick(el){
    var id = el.getAttribute("data-boleto-whats") || el.getAttribute("data-boleto-enviado") || el.getAttribute("data-boleto-desfazer");
    var c = state.clientes.filter(function(x){ return x.id===id; })[0];
    if(!c) return null;
    var mk = el.getAttribute("data-mk");
    return boletosJanela().filter(function(x){ return x.c.id===c.id && x.mk===mk; })[0] ||
      {c:c, mk:mk, b:boletoDoMes(c.id, mk), venc:vencimentoDoMes(mk, c.boleto_dia_vencimento)};
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-boleto-whats]"), function(btn){
    btn.onclick = function(e){
      e.stopPropagation();
      var x = boletoDoClick(btn); if(!x) return;
      var link = linkWhatsApp(x.c.telefone);
      if(!link){ toast("Cliente sem telefone no cadastro."); return; }
      window.open(link+"?text="+encodeURIComponent(mensagemBoletoWhats(x)), "_blank");
      toast("Anexe o PDF no WhatsApp e, depois de enviar, clique em ✓ enviado.");
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-boleto-enviado]"), function(btn){
    btn.onclick = function(e){ e.stopPropagation(); var x = boletoDoClick(btn); if(x) salvarBoletoRapido(x.c, x.mk, patchEnviado(true)); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-boleto-desfazer]"), function(btn){
    btn.onclick = function(e){ e.stopPropagation(); var x = boletoDoClick(btn); if(x) salvarBoletoRapido(x.c, x.mk, patchEnviado(false)); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-boleto-enviar-todos]"), function(btn){
    btn.onclick = function(e){
      e.stopPropagation();
      var lista = boletosParaEnviarAgora();
      openModal("Marcar "+lista.length+" boletos como enviados",
        '<p>Confirme só se você <b>já enviou</b> estes boletos aos clientes:</p><ul>'+
        lista.map(function(x){ return '<li>'+escapeHtml(clienteLabel(x.c))+' — vence '+fmtDateISO(x.venc)+'</li>'; }).join("")+'</ul>',
        async function(closeFn){ closeFn(); await marcarBoletosEnviados(lista); }, "Sim, já enviei todos");
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-abrir-financeiro-cliente]"), function(btn){
    btn.onclick = function(){
      var c = state.clientes.filter(function(x){return x.id===btn.getAttribute("data-abrir-financeiro-cliente");})[0];
      if(c) openFinanceiroModal(c);
    };
  });
  var btnSalvarMeta = document.getElementById("btn-salvar-meta");
  if(btnSalvarMeta) btnSalvarMeta.onclick = async function(){
    var mk = todayMonthKey();
    var valor = parseMoneyBR(document.getElementById("meta-valor-input").value);
    var existing = state.metas_mensais.filter(function(m){ return m.mes===mk; })[0];
    if(existing){ await dbUpdate("metas_mensais", existing.id, {valor_meta:valor}); }
    else { await dbInsert("metas_mensais", {mes:mk, valor_meta:valor}); }
  };
  Array.prototype.forEach.call(document.querySelectorAll("[data-ver-historico-mes]"), function(tr){
    tr.addEventListener("click", function(){ openHistoricoMesModal(tr.getAttribute("data-ver-historico-mes")); });
  });
  var btnToggleHistoricoVendas = document.getElementById("btn-toggle-historico-vendas");
  if(btnToggleHistoricoVendas) btnToggleHistoricoVendas.onclick = function(){ historicoVendasAberto = !historicoVendasAberto; render(); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-agendar-tarefa-lead]"), function(btn){
    btn.onclick=function(){ var l=state.leads.filter(function(x){return x.id===btn.getAttribute("data-agendar-tarefa-lead");})[0]; if(l) openLeadTarefaModal(l); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-concluir-tarefa-lead]"), function(btn){
        btn.onclick=function(){ setTarefaStatus(btn.getAttribute("data-concluir-tarefa-lead"), "Concluída"); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-editar-tarefa-lead]"), function(btn){
        btn.onclick=function(){ abrirEditarTarefaLead(btn.getAttribute("data-editar-tarefa-lead")); };
  });

    Array.prototype.forEach.call(document.querySelectorAll("[data-tarefa-tipo-tab]"), function(el){ el.onclick=function(){ tarefasFilterTipo=el.getAttribute("data-tarefa-tipo-tab"); render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-tarefa-view-tab]"), function(el){ el.onclick=function(){ tarefasViewMode=el.getAttribute("data-tarefa-view-tab"); render(); }; });
  var btnNovaTarefa = document.getElementById("btn-nova-tarefa"); if(btnNovaTarefa) btnNovaTarefa.onclick=function(){openTarefaModal(null);};
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-tarefa]"), function(btn){ btn.onclick=function(){ var t=state.tarefas.filter(function(x){return x.id===btn.getAttribute("data-edit-tarefa");})[0]; openTarefaModal(t); }; });
    Array.prototype.forEach.call(document.querySelectorAll(".tarefa-status"), function(sel){ sel.onchange=function(){ setTarefaStatus(sel.getAttribute("data-tarefa"), sel.value); }; });

  Array.prototype.forEach.call(document.querySelectorAll("[data-atend-tab]"), function(el){ el.onclick=function(){ atendimentosTab=el.getAttribute("data-atend-tab"); render(); }; });
  var btnNovoAtend = document.getElementById("btn-novo-atendimento");
  if(btnNovoAtend) btnNovoAtend.onclick=function(){ if(atendimentosTab==="agendamentos") openAgendModal(null); else openReembModal(null); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-agend]"), function(btn){ btn.onclick=function(){ var a=state.agendamentos.filter(function(x){return x.id===btn.getAttribute("data-edit-agend");})[0]; openAgendModal(a); }; });
  Array.prototype.forEach.call(document.querySelectorAll(".agend-status"), function(sel){ sel.onchange=function(){ dbUpdate("agendamentos", sel.getAttribute("data-agend"), {status:sel.value}); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del-agend]"), function(btn){
    btn.onclick=function(){
      if(!confirm("Excluir este agendamento? Essa ação não pode ser desfeita.")) return;
      dbDelete("agendamentos", btn.getAttribute("data-del-agend"));
    };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-reemb]"), function(btn){ btn.onclick=function(){ var r=state.reembolsos.filter(function(x){return x.id===btn.getAttribute("data-edit-reemb");})[0]; openReembModal(r); }; });
  Array.prototype.forEach.call(document.querySelectorAll(".reemb-status"), function(sel){ sel.onchange=function(){ dbUpdate("reembolsos", sel.getAttribute("data-reemb"), {status:sel.value}); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del-reemb]"), function(btn){
    btn.onclick=function(){
      if(!confirm("Excluir este reembolso? Essa ação não pode ser desfeita.")) return;
      dbDelete("reembolsos", btn.getAttribute("data-del-reemb"));
    };
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-posvenda-sec-tab]"), function(el){ el.onclick=function(){ posvendaSection=el.getAttribute("data-posvenda-sec-tab"); render(); }; });
  Array.prototype.forEach.call(document.querySelectorAll("[data-posvenda-tab]"), function(el){ el.onclick=function(){ posvendaTab=el.getAttribute("data-posvenda-tab"); render(); }; });
  var btnNovaInteracao = document.getElementById("btn-nova-interacao");
  if(btnNovaInteracao) btnNovaInteracao.onclick=function(){
    openModal("Registrar interação", interacaoFormHtml(), function(closeFn){
      var clienteId = document.getElementById("i-cliente").value;
      var cliente = state.clientes.filter(function(c){return c.id===clienteId;})[0];
      var data = { cliente_id:clienteId, cliente_nome: cliente?clienteLabel(cliente):"—", data: document.getElementById("i-data").value||todayISO(), canal: document.getElementById("i-canal").value, tipo: document.getElementById("i-tipo").value, nota: document.getElementById("i-nota").value.trim(), autor: currentUser() };
      dbInsert("interacoes", data);
      closeFn();
    });
  };
  var btnGerar = document.getElementById("btn-gerar-sugestao");
  if(btnGerar) btnGerar.onclick=function(){
    var out = document.getElementById("sugestao-out");
    var clienteId = document.getElementById("sg-cliente").value;
    var tema = document.getElementById("sg-tema").value;
    var cliente = state.clientes.filter(function(c){return c.id===clienteId;})[0];
    if(!cliente){ toast("Cadastre um cliente primeiro."); return; }
    var nome = (clienteLabel(cliente)||"cliente").split(" ")[0];
    var tpl = CONTENT_TEMPLATES[tema] || "";
    out.textContent = tpl.replace(/\{nome\}/g, nome);
  };

  Array.prototype.forEach.call(document.querySelectorAll("[data-salvar-equipe]"), function(btn){
    btn.onclick = function(){
      var nome = btn.getAttribute("data-salvar-equipe");
      var input = document.querySelector('.equipe-email[data-nome="'+nome+'"]');
      var email = input.value.trim();
      if(!email){ toast("Informe um e-mail."); return; }
      var existing = state.equipe.filter(function(x){ return x.nome===nome; })[0];
      if(existing) dbUpdate("equipe", existing.id, {email:email});
      else dbInsert("equipe", {nome:nome, email:email});
    };
  });
  var btnSalvarParams = document.getElementById("btn-salvar-params");
  if(btnSalvarParams) btnSalvarParams.onclick=function(){
    saveParams({
      taxa_imposto: parseFloat(document.getElementById("p-imposto").value)/100, percentual_vitalicio: parseFloat(document.getElementById("p-vitalicio").value)/100, meta_mensal_padrao: parseMoneyBR(document.getElementById("p-meta").value), parcelas_cheias: parseInt(document.getElementById("p-parcelas").value,10)||3, meta_vendas_mensal: parseInt(document.getElementById("p-meta-vendas").value,10)||0 });
  };
  var btnNovoModeloCarencia = document.getElementById("btn-novo-modelo-carencia");
  if(btnNovoModeloCarencia) btnNovoModeloCarencia.onclick=function(){ openModeloCarenciaModal(null); };
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit-modelo-carencia]"), function(btn){
    btn.onclick=function(){ var m=state.carencia_modelos.filter(function(x){return x.id===btn.getAttribute("data-edit-modelo-carencia");})[0]; openModeloCarenciaModal(m); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del-modelo-carencia]"), function(btn){
    btn.onclick=function(){
      var id = btn.getAttribute("data-del-modelo-carencia");
      if(!confirm("Excluir este modelo de carência? Clientes que usam esse modelo deixam de calcular as datas automaticamente.")) return;
      dbDelete("carencia_modelos", id);
    };
  });
}

/* ================= boot: link de recuperação/convite por e-mail (token_hash) ================= */
/* Corrige o bug do link de recuperação/convite expirando antes do clique (otp_expired):
   scanners de segurança de e-mail (ex: Google Workspace) "pré-visitam" o link do Supabase
   e consomem o token de uso único antes da pessoa clicar de verdade. Por isso o template
   de e-mail no Supabase (Authentication > Emails > Templates) deve apontar para o próprio
   site com token_hash e type na URL, em vez do endpoint /auth/v1/verify do Supabase:
     {{ .SiteURL }}/?type=recovery&token_hash={{ .TokenHash }}   (Reset password / Invite user)
   Aqui o token só é de fato consumido quando o app carrega e chama verifyOtp — depois disso
   o evento PASSWORD_RECOVERY do onAuthStateChange dispara normalmente. */
(function(){
  try{
    var qp = new URLSearchParams(window.location.search);
    var tokenHash = qp.get("token_hash");
    var type = qp.get("type");
    if(tokenHash && type){
      sb.auth.verifyOtp({token_hash: tokenHash, type: type}).then(function(res){
        if(res.error) console.error(res.error);
        history.replaceState(null, "", window.location.pathname);
      });
    }
  }catch(e){ console.error(e); }
})();

render();

})();
