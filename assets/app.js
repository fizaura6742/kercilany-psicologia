// Site Dra. Kercilany Manoela dos Santos — JS vanilla, sem backend, sem armazenamento de dados.
// ⚠️ RISCO / BLOQUEANTE PRÉ-PUBLICAÇÃO: o número abaixo é público em Doctoralia e AcheClínicas,
// mas NÃO foi confirmado como WhatsApp atual da profissional nem autorizado para divulgação.
// Confirmar com a Dra. Kercilany antes de publicar. Trocar aqui troca o site inteiro.
const WHATSAPP_NUMBER = '5575999263456';

document.documentElement.classList.add('js');

const GENERIC_MESSAGE = 'Olá, Dra. Kercilany! Vim pelo seu site e gostaria de saber mais sobre o atendimento.';

function waUrl(message) {
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
}

// Todos os links de WhatsApp leem da constante única.
document.querySelectorAll('[data-wa]').forEach(function (el) {
  el.setAttribute('href', waUrl(GENERIC_MESSAGE));
});

// --- Reveal suave (respeita prefers-reduced-motion) ---
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('visivel'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  // Stagger leve entre seções vizinhas (máx. 160ms) — uma vez por elemento.
  items.forEach(function (el, i) { el.style.transitionDelay = ((i % 3) * 80) + 'ms'; io.observe(el); });
  // Rede de segurança: conteúdo nunca fica escondido esperando o observer.
  setTimeout(function () { items.forEach(function (el) { el.classList.add('visivel'); }); }, 3000);
})();

// --- Header: sombra discreta ao rolar (aprimoramento; sem JS o header segue normal) ---
(function () {
  var header = document.querySelector('header');
  if (!header) return;
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// --- CTA flutuante mobile: aparece após o hero, some na seção de contato ---
(function () {
  var floatBtn = document.querySelector('.float-cta');
  var hero = document.getElementById('inicio');
  var contato = document.getElementById('contato');
  if (!floatBtn || !hero || !('IntersectionObserver' in window)) return;
  var heroVisible = true, contatoVisible = false;
  function update() { floatBtn.classList.toggle('show', !heroVisible && !contatoVisible); }
  new IntersectionObserver(function (es) { heroVisible = es[0].isIntersecting; update(); }).observe(hero);
  if (contato) new IntersectionObserver(function (es) { contatoVisible = es[0].isIntersecting; update(); }).observe(contato);
})();

// --- Menu mobile (details): Esc fecha e devolve o foco ao botao; link fecha o menu ---
(function () {
  var menu = document.querySelector('details.menu');
  if (!menu) return;
  var summary = menu.querySelector('summary');
  menu.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && menu.open) { menu.open = false; summary.focus(); }
  });
  menu.querySelectorAll('.menu-list a').forEach(function (a) {
    a.addEventListener('click', function () { menu.open = false; });
  });
})();

// ===== Agenda de agendamento (v3) — funções puras + interface =====
// COMO TROCAR OS HORÁRIOS: edite só o objeto AGENDA_CONFIG abaixo.
// dias: 0=domingo, 1=segunda, ..., 6=sábado. Cada dia lista as horas de início
// dos atendimentos (9 = 09:00). Sessões de 50 min, horários de hora em hora.
// Padrão lido do calendário público do Doctoralia em 07/12/2026:
// atendimento somente online (teleconsulta);
// sábado e domingo nunca têm horários. "confirmarDias" marca dias cuja grade
// existe mas costuma lotar (sexta) — o horário só se confirma na conversa.
const AGENDA_CONFIG = {
  diasParaFrente: 14,          // quantos dias a grade mostra
  duracaoSessaoMin: 50,        // duração da sessão (informativa)
  formatos: {
    online: {
      horarios: {
        0: [],                          // domingo: sem atendimento
        1: [14],                        // segunda
        2: [17],                        // terça
        3: [18],                        // quarta
        4: [8, 11, 15, 18],             // quinta
        5: [8, 9, 10, 11],              // sexta: grade 08:00–11:00 (confirmar no WhatsApp)
        6: []                           // sábado: sem atendimento
      },
      confirmarDias: [5]
    }
  }
};

const DIAS_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

function pad2(n) { return String(n).padStart(2, '0'); }
function isoDe(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseISO(iso) { const p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }

function gerarDias(hoje, config) {
  const cfg = config || AGENDA_CONFIG;
  const dias = [];
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  for (let i = 0; i < cfg.diasParaFrente; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const ds = d.getDay();
    // Dia aberto se algum formato atende nesse dia da semana.
    const aberto = Object.keys(cfg.formatos).some(function (f) {
      return (cfg.formatos[f].horarios[ds] || []).length > 0;
    });
    dias.push({ dataISO: isoDe(d), diaSemana: ds, aberto: aberto, hoje: i === 0 });
  }
  return dias;
}

function slotsDoDia(dataISO, agora, formato, config) {
  const cfg = config || AGENDA_CONFIG;
  const fmt = cfg.formatos[formato] || cfg.formatos.online;
  const d = parseISO(dataISO);
  const ds = d.getDay();
  const horas = fmt.horarios[ds] || [];
  const confirmar = (fmt.confirmarDias || []).indexOf(ds) >= 0;
  return horas.map(function (h) {
    const inicio = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0, 0, 0);
    return { hora: pad2(h) + ':00', disponivel: inicio.getTime() > agora.getTime(), confirmar: confirmar };
  });
}

function montarMensagem(dados) {
  const d = parseISO(dados.dataISO);
  const nome = String(dados.nome || '').trim().replace(/\s+/g, ' ');
  const formato = 'online';
  let msg = 'Olá, Dra. Kercilany! Sou ' + nome + '. Vi o site e quero saber se ' +
    DIAS_SEMANA[d.getDay()] + ', ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) +
    ' às ' + dados.hora + ' está livre para uma consulta ' + formato + '.';
  const obs = String(dados.observacao || '').trim().replace(/\s+/g, ' ');
  if (obs) msg += ' ' + obs;
  return msg;
}


// --- Agenda (v3): interface em 3 passos -> WhatsApp ---
(function () {
  var diasEl = document.getElementById('agenda-dias');
  if (!diasEl) return;
  var slotsEl = document.getElementById('agenda-slots');
  var resumoEl = document.getElementById('agenda-resumo');
  var cta = document.getElementById('agenda-cta');
  var nomeEl = document.getElementById('agenda-nome');
  var obsEl = document.getElementById('agenda-obs');
  var erroNome = document.getElementById('erro-agenda-nome');
  var estado = { dataISO: null, hora: null, formato: 'online' };
  var agora = new Date();

  function rotuloDia(d) {
    var dt = parseISO(d.dataISO);
    return DIAS_SEMANA[d.diaSemana] + ', ' + dt.getDate() + ' de ' + MESES[dt.getMonth()] + (d.aberto ? '' : ' (sem atendimento)');
  }

  function renderDias() {
    diasEl.innerHTML = '';
    gerarDias(agora).forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dia-btn';
      b.setAttribute('aria-pressed', estado.dataISO === d.dataISO ? 'true' : 'false');
      b.setAttribute('aria-label', rotuloDia(d));
      if (!d.aberto) b.disabled = true;
      var dt = parseISO(d.dataISO);
      b.innerHTML = '<span class="dia-sem">' + DIAS_CURTOS[d.diaSemana] + '</span><span class="dia-num">' + dt.getDate() + '</span><span class="dia-mes">' + MESES[dt.getMonth()].slice(0, 3) + '</span>';
      b.addEventListener('click', function () {
        estado.dataISO = d.dataISO; estado.hora = null;
        renderDias(); renderSlots(); atualizar();
      });
      diasEl.appendChild(b);
    });
  }

  var notaSexta = document.getElementById('agenda-nota-sexta');

  function renderSlots() {
    slotsEl.innerHTML = '';
    if (notaSexta) notaSexta.hidden = true;
    if (!estado.dataISO) { slotsEl.innerHTML = '<p class="agenda-vazio">Escolha um dia acima para ver os horários.</p>'; return; }
    var slots = slotsDoDia(estado.dataISO, new Date(), estado.formato);
    if (!slots.length) { slotsEl.innerHTML = '<p class="agenda-vazio">Sem atendimento neste dia. Tente outro dia.</p>'; return; }
    var livres = slots.filter(function (s) { return s.disponivel; });
    if (!livres.length) { slotsEl.innerHTML = '<p class="agenda-vazio">Os horários de hoje já passaram. Escolha outro dia.</p>'; return; }
    if (notaSexta && slots.some(function (s) { return s.confirmar; })) notaSexta.hidden = false;
    slots.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'slot-btn' + (s.confirmar ? ' slot-confirmar' : '');
      b.textContent = s.hora + (s.confirmar ? ' *' : '');
      b.setAttribute('aria-pressed', estado.hora === s.hora ? 'true' : 'false');
      b.setAttribute('aria-label', 'Horário ' + s.hora + (s.disponivel ? (s.confirmar ? ' (confirmar no WhatsApp)' : '') : ' (já passou)'));
      if (!s.disponivel) b.disabled = true;
      b.addEventListener('click', function () { estado.hora = s.hora; renderSlots(); atualizar(); });
      slotsEl.appendChild(b);
    });
  }


  function atualizar() {
    var nome = nomeEl.value.trim().replace(/\s+/g, ' ');
    var falta = [];
    if (!estado.dataISO) falta.push('um dia');
    if (!estado.hora) falta.push('um horário');
    if (nome.length < 2) falta.push('seu nome');
    if (falta.length) {
      cta.setAttribute('aria-disabled', 'true'); cta.removeAttribute('href');
      resumoEl.textContent = 'Falta escolher: ' + falta.join(', ') + '.';
      return;
    }
    var d = parseISO(estado.dataISO);
    resumoEl.textContent = 'Você escolheu: ' + DIAS_SEMANA[d.getDay()] + ', ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' às ' + estado.hora + ' — ' + 'teleconsulta' + '.';
    cta.setAttribute('aria-disabled', 'false');
    cta.setAttribute('href', waUrl(montarMensagem({ nome: nome, dataISO: estado.dataISO, hora: estado.hora, formato: estado.formato, observacao: obsEl.value })));
  }
  nomeEl.addEventListener('input', function () { erroNome.textContent = ''; nomeEl.removeAttribute('aria-invalid'); atualizar(); });
  obsEl.addEventListener('input', atualizar);
  cta.addEventListener('click', function (ev) {
    if (cta.getAttribute('aria-disabled') === 'true') {
      ev.preventDefault();
      if (nomeEl.value.trim().length < 2) { erroNome.textContent = 'Falta só o seu nome — como posso te chamar?'; nomeEl.setAttribute('aria-invalid', 'true'); nomeEl.focus(); }
    }
  });

  renderDias(); renderSlots(); atualizar();
})();
