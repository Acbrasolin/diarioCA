const token = localStorage.getItem('token');
if (!token) {
  window.location.href = '/login.html';
}

const filters = [...document.querySelectorAll('.mural-panel .filters .filter')];
const emptyState = document.querySelector('#empty-state');
const showMore = document.querySelector('#show-more');
const feedEl = document.querySelector('#feed');
const feedBuscaEl = document.querySelector('#feed-busca');
let expanded = false;
let toastTimer;
let usuarioAtual = null;
let salasDisponiveis = [];
let notificacoes = [];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function filtroMuralAtivo() {
  return document.querySelector('.mural-panel .filter.active')?.dataset.filter || 'all';
}

const PUB_STATUS = {
  1: 'Pendente',
  2: 'Aprovada',
  3: 'Recusada',
  4: 'Cancelada',
  5: 'Concluída',
};

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function respostaServidorIndisponivel() {
  return new Response(JSON.stringify({
    message: 'Não foi possível conectar ao servidor. Verifique se a aplicação está rodando e acesse pelo endereço correto (ex.: http://diarioca.test ou http://127.0.0.1:8000).',
  }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function apiFetch(url, options = {}) {
  let resp;

  try {
    resp = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    return respostaServidorIndisponivel();
  }

  if (resp.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '/login.html';
    return null;
  }

  const tipoConteudo = resp.headers.get('content-type') || '';
  if (!tipoConteudo.includes('application/json')) {
    return respostaServidorIndisponivel();
  }

  return resp;
}

function getFeedItems() {
  return [...document.querySelectorAll('.feed-item')];
}

function applyFilter(kind) {
  const termo = feedBuscaEl?.value.trim().toLowerCase() || '';
  let visible = 0;

  getFeedItems().forEach((item, index) => {
    const inscrito = item.dataset.joined === 'true' || Boolean(item.querySelector('.join-button.joined'));
    const matchKind = kind === 'all'
      || (kind === 'joined' ? inscrito : item.dataset.kind === kind);
    const matchBusca = !termo || item.textContent.toLowerCase().includes(termo);
    const shouldShow = matchKind && matchBusca && (expanded || index < 3 || kind !== 'all');

    item.hidden = !shouldShow;
    if (shouldShow) visible++;
  });

  emptyState.hidden = visible > 0;
  showMore.hidden = kind !== 'all';
  showMore.textContent = expanded ? 'Mostrar menos publicações ↑' : 'Ver todas as publicações ↓';

  if (kind === 'joined' && visible === 0) {
    emptyState.querySelector('b').textContent = 'Nenhum evento inscrito';
    emptyState.querySelector('p').textContent = 'Inscreva-se em um evento do mural para vê-lo aqui.';
  } else {
    emptyState.querySelector('b').textContent = 'Nada por aqui ainda';
    emptyState.querySelector('p').textContent = 'Não há publicações nesta categoria.';
  }
}

function renderEventos(eventos, inscricoesIds = [], isAluno = false) {
  if (!eventos || eventos.length === 0) {
    feedEl.innerHTML = '';
    applyFilter(filtroMuralAtivo());
    return;
  }

  const meses = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const inscritosSet = new Set(inscricoesIds);

  feedEl.innerHTML = eventos.map((ev, idx) => {
    const kind = ev.id_classe ? 'class' : 'public';
    const dataObj = new Date(`${ev.data_evento}T00:00:00`);
    const dia = String(dataObj.getDate()).padStart(2, '0');
    const mes = meses[dataObj.getMonth()] || '';
    const hora = ev.hora_inicio ? ev.hora_inicio.slice(0, 5) : 'Dia todo';
    const sala = ev.sala ? ev.sala.descritivo : 'Local a definir';
    const turma = ev.classe?.curso?.descritivo ? `EVENTO · ${ev.classe.curso.descritivo}` : 'EVENTO · TODA A ESCOLA';
    const inscrito = inscritosSet.has(ev.id_evento);

    return `
      <article class="feed-item ${idx >= 3 ? 'extra-item' : ''}" data-kind="${kind}" data-joined="${inscrito}">
        <div class="feed-icon ${ev.id_classe ? 'class-icon' : 'event-icon'}">${ev.id_classe ? '▧' : '✦'}</div>
        <div class="feed-body">
          <div class="feed-meta">
            <span class="type-label ${ev.id_classe ? 'class-label' : 'public-label'}">${escapeHtml(turma)}</span>
            <span>${ev.letivo ? 'Letivo' : 'Extra'}</span>
          </div>
          <h3>${escapeHtml(ev.titulo)}</h3>
          <p>${escapeHtml(ev.descricao || 'Sem descrição adicional.')}</p>
          <div class="feed-footer">
            <span class="feed-date ${ev.id_classe ? 'blue-date' : ''}"><b>${dia}</b><small>${mes}</small></span>
            <span class="event-place">${hora} <i>·</i> ${escapeHtml(sala)}</span>
            ${isAluno ? `
              <button class="join-button ${inscrito ? 'joined' : ''}" data-id="${ev.id_evento}" data-event="${escapeHtml(ev.titulo)}">
                ${inscrito ? 'Inscrito ✓' : 'Inscrever-se ＋'}
              </button>
            ` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  document.querySelectorAll('.join-button').forEach(button => {
    button.addEventListener('click', async () => {
      const id = button.dataset.id;
      const resp = await apiFetch(`/api/eventos/${id}/inscrever`, { method: 'POST' });
      if (!resp) return;
      const data = await resp.json();
      if (resp.ok) {
        button.classList.add('joined');
        button.textContent = 'Inscrito ✓';
        button.closest('.feed-item')?.setAttribute('data-joined', 'true');
        showToast(data.message || `Inscrição em “${button.dataset.event}” confirmada!`);
      } else {
        showToast(data.message || 'Não foi possível realizar a inscrição.');
      }
    });
  });

  const allTabCount = document.querySelector('.mural-panel .filter[data-filter="all"] span');
  if (allTabCount) allTabCount.textContent = String(eventos.length);

  applyFilter(filtroMuralAtivo());
}

async function carregarDashboard() {
  const resp = await apiFetch('/api/inicio');
  if (!resp || !resp.ok) return;

  const data = await resp.json();
  const u = data.usuario;
  usuarioAtual = u;
  salasDisponiveis = Array.isArray(data.salas) ? data.salas : [];

  if (u.coordenador) {
    window.location.href = u.coordenador.id_curso === null
      ? '/coordenador-geral.html'
      : '/coordenador.html';
    return;
  }

  const nome = u.email.split('@')[0];
  const iniciais = nome.slice(0, 2).toUpperCase();
  const isAluno = Boolean(u.aluno);
  const etecNome = u.coordenador?.etec?.descritivo || u.aluno?.classe?.etec?.descritivo || 'ETEC';
  const cargoLabel = isAluno ? `Aluno · RM ${u.aluno.rm}` : (u.coordenador?.id_curso ? 'Coordenador' : 'Coordenador Geral');

  document.querySelectorAll('.avatar').forEach(el => { el.textContent = iniciais; });
  document.querySelector('.profile-info b').textContent = u.email;
  document.querySelector('.profile-info small').textContent = cargoLabel;
  document.querySelector('.top-user b').textContent = nome;
  document.querySelector('.top-user small').textContent = u.cargo?.descritivo || '';
  document.querySelector('.welcome-row h1').innerHTML = `Olá, ${nome} <span class="wave">✦</span>`;

  const schoolChipSpan = document.querySelector('.school-chip span:nth-child(2)');
  if (schoolChipSpan) {
    schoolChipSpan.innerHTML = `${etecNome}<small>${isAluno ? (u.aluno.classe?.curso?.descritivo || '') : 'Coordenação'}</small>`;
  }

  // Atualiza salas no modal de reserva
  const salaSelect = document.querySelector('#reservation-form select');
  if (salaSelect && Array.isArray(data.salas)) {
    salaSelect.innerHTML = '<option value="">Escolha um espaço</option>';
    data.salas.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id_sala;
      opt.textContent = s.descritivo;
      salaSelect.appendChild(opt);
    });
  }

  // Atualiza contadores
  const statCards = document.querySelectorAll('.stat-card b');
  if (statCards[0]) statCards[0].innerHTML = `${String(data.eventos.length).padStart(2, '0')} <span>eventos</span>`;
  if (isAluno && data.dados_aluno) {
    if (statCards[1]) statCards[1].innerHTML = `${String(data.dados_aluno.total_inscricoes).padStart(2, '0')} <span>eventos</span>`;
    if (statCards[3]) statCards[3].innerHTML = `${String(data.dados_aluno.total_reservas).padStart(2, '0')} <span>enviadas</span>`;

    const resLabel = document.querySelector('#res-status-label');
    const resRoom = document.querySelector('#res-room-name');
    const resMeta = document.querySelector('#res-room-meta');
    const reserva = data.dados_aluno.minha_reserva;

    if (resLabel && resRoom && resMeta) {
      if (reserva) {
        const statusDesc = (reserva.status?.descritivo || 'Pendente').toUpperCase();
        const [ano, mes, dia] = String(reserva.data_evento || '').split('-');
        const dataFmt = ano && mes && dia ? `${dia}/${mes}/${ano}` : reserva.data_evento;
        const horaIni = reserva.hora_inicio ? reserva.hora_inicio.slice(0, 5) : '';
        const horaFim = reserva.hora_fim ? reserva.hora_fim.slice(0, 5) : '';
        const horarioTxt = horaIni ? (horaFim ? `${horaIni}–${horaFim}` : horaIni) : 'Dia todo';
        const aprovador = reserva.coordenador?.usuario?.email;

        resLabel.textContent = `● ${statusDesc}`;
        resRoom.textContent = reserva.sala?.descritivo || reserva.titulo || 'Espaço solicitado';
        resMeta.textContent = aprovador
          ? `${dataFmt} · ${horarioTxt} · Por ${aprovador}`
          : `${dataFmt} · ${horarioTxt}`;
      } else {
        resLabel.textContent = '● SEM RESERVAS';
        resRoom.textContent = 'Nenhuma solicitação enviada';
        resMeta.textContent = 'Veja as salas disponíveis ou solicite um espaço.';
      }
    }
  }

  renderEventos(data.eventos, data.dados_aluno?.inscricoes_ids || [], isAluno);
  await carregarGrade(false);
  await Promise.all([carregarPublicacao(u), carregarNotificacoes()]);
  atualizarResumoCalendarioInicio(data);
}

function formatarDataHoraNotificacao(valor) {
  if (!valor) {
    return '';
  }

  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]} às ${match[4]}:${match[5]}`;
  }

  return String(valor);
}

function renderNotificacoes() {
  const listaEl = document.querySelector('#notification-list');
  const vazioEl = document.querySelector('#notification-empty');
  const badgeEl = document.querySelector('#notification-badge');

  if (!listaEl || !vazioEl || !badgeEl) {
    return;
  }

  const naoLidas = notificacoes.filter((item) => !item.visualizada).length;
  badgeEl.hidden = naoLidas === 0;
  badgeEl.textContent = naoLidas > 9 ? '9+' : String(naoLidas);

  vazioEl.hidden = notificacoes.length > 0;

  listaEl.innerHTML = notificacoes.map((item) => `
    <button class="notification-item ${item.visualizada ? 'read' : ''}" type="button" data-notificacao="${item.id_notificacao}">
      <span class="notification-item-title">${escapeHtml(item.titulo)}</span>
      <span class="notification-item-text">${escapeHtml(item.mensagem)}</span>
      <span class="notification-item-date">${escapeHtml(formatarDataHoraNotificacao(item.data_criacao))}</span>
    </button>
  `).join('');
}

async function carregarNotificacoes() {
  const resp = await apiFetch('/api/notificacoes');

  if (!resp || !resp.ok) {
    return;
  }

  notificacoes = await resp.json();
  renderNotificacoes();
}

function materiasDoRegistro(registro) {
  if (!registro?.aula) {
    return [];
  }

  return [
    'primeiraMateria',
    'segundaMateria',
    'terceiraMateria',
    'quartaMateria',
    'quintaMateria',
    'sextaMateria',
  ].map((relacao) => {
    const snake = relacao.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);
    return (registro.aula[relacao] || registro.aula[snake])?.descritivo;
  }).filter(Boolean);
}

function materiasDaGrade(diaId) {
  const registro = calState.grade.find((item) => Number(item.id_dia_semana) === Number(diaId));

  return materiasDoRegistro(registro);
}

function eventosDaGradeParaData(dataStr) {
  const dia = new Date(`${dataStr}T00:00:00`).getDay();

  if (dia < 1 || dia > 5) {
    return [];
  }

  const materias = materiasDaGrade(dia);

  if (materias.length === 0) {
    return [];
  }

  return [{
    id: `grade-${dataStr}`,
    titulo: 'Aulas do dia',
    descricao: materias.join(' · '),
    data: dataStr,
    hora_inicio: null,
    hora_fim: null,
    origem: 'turma',
    podeEditar: false,
    isGrade: true,
  }];
}

function renderGrade(dados) {
  const diasEl = document.querySelector('#grade-dias');
  const vazioEl = document.querySelector('#grade-vazio');
  const labelEl = document.querySelector('#grade-classe-label');
  const hojeTituloEl = document.querySelector('#grade-hoje-titulo');
  const hojeListaEl = document.querySelector('#grade-hoje-lista');

  if (!diasEl) {
    return;
  }

  const classes = dados.classes || [];
  const classe = classes.find((item) => Number(item.id_classe) === Number(dados.id_classe));
  if (labelEl) {
    labelEl.textContent = classe
      ? [classe.ano?.descritivo, classe.curso?.descritivo, classe.periodo?.descritivo].filter(Boolean).join(' · ')
      : 'Turma não identificada';
  }

  const dias = (dados.dias_semana || []).slice(0, 5);
  const nomesCurtos = ['SEG', 'TER', 'QUA', 'QUI', 'SEX'];
  const gradeMap = new Map(calState.grade.map((item) => [Number(item.id_dia_semana), item]));

  diasEl.innerHTML = dias.map((dia, index) => {
    const registro = gradeMap.get(Number(dia.id_dia_semana));
    const materias = materiasDoRegistro(registro);

    return `
      <article class="grade-day-card">
        <header><b>${nomesCurtos[index] || ''}</b><span>${escapeHtml(dia.descritivo)}</span></header>
        ${materias.length > 0
          ? `<ol>${materias.map((materia, aulaIndex) => `
              <li><span class="grade-slot-num">${aulaIndex + 1}ª</span><span>${escapeHtml(materia)}</span></li>
            `).join('')}</ol>`
          : '<p class="grade-day-empty">Sem aulas cadastradas.</p>'}
      </article>
    `;
  }).join('');

  if (vazioEl) {
    vazioEl.hidden = calState.grade.length > 0;
  }

  const hoje = new Date();
  const hojeIso = hojeLocalISO();
  const diaHoje = hoje.getDay();
  const materiasHoje = diaHoje >= 1 && diaHoje <= 5 ? materiasDaGrade(diaHoje) : [];
  const nomeDia = hoje.toLocaleDateString('pt-BR', { weekday: 'long' });
  const dataHoje = hoje.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  if (hojeTituloEl) {
    hojeTituloEl.textContent = `${nomeDia.charAt(0).toUpperCase() + nomeDia.slice(1)}, ${dataHoje}`;
  }

  if (hojeListaEl) {
    hojeListaEl.innerHTML = materiasHoje.length > 0
      ? materiasHoje.map((materia, index) => `
          <div class="grade-hoje-item"><span>${index + 1}ª aula</span><b>${escapeHtml(materia)}</b></div>
        `).join('')
      : `<p class="grade-day-empty">${diaHoje === 0 || diaHoje === 6 ? 'Fim de semana, sem aulas.' : 'Nenhuma aula cadastrada para hoje.'}</p>`;
  }
}

async function carregarGrade(atualizarTelas = true) {
  const resp = await apiFetch('/api/grade');

  if (!resp || !resp.ok) {
    return;
  }

  const dados = await resp.json();
  calState.grade = dados.grade || [];
  renderGrade(dados);

  if (atualizarTelas) {
    renderCalendario();
    renderDiaSelecionado();
  }
}

async function carregarPublicacao(usuario) {
  const painel = document.querySelector('#publicacao-panel');

  if (!painel) {
    return;
  }

  if (!usuario?.aluno) {
    painel.hidden = true;
    return;
  }

  painel.hidden = false;

  const resp = await apiFetch('/api/solicitacoes-publicacao');
  const lista = resp && resp.ok ? await resp.json() : [];
  const pendente = lista.find((item) => item.id_status === 1);
  const ultima = lista[0];
  const statusEl = document.querySelector('#publicacao-status');
  const solicitarBtn = document.querySelector('#solicitar-publicacao');
  const criarBtn = document.querySelector('#abrir-evento');
  const dotEl = document.querySelector('#publicacao-dot');
  const historicoEl = document.querySelector('#publicacao-historico');

  if (!statusEl || !solicitarBtn || !criarBtn) {
    return;
  }

  if (usuario.aluno.pode_publicar) {
    statusEl.textContent = 'Você está autorizado a publicar eventos no mural e no calendário da escola.';
    solicitarBtn.hidden = true;
    criarBtn.hidden = false;
    if (dotEl) dotEl.className = 'status-dot aprovado';
  } else if (pendente) {
    statusEl.textContent = 'Sua solicitação de autorização está em análise pela coordenação.';
    solicitarBtn.hidden = true;
    criarBtn.hidden = true;
    if (dotEl) dotEl.className = 'status-dot pendente';
  } else {
    statusEl.textContent = ultima && ultima.id_status === 3
      ? 'Sua última solicitação foi recusada. Você pode solicitar novamente.'
      : 'Solicite autorização da coordenação para publicar seus próprios eventos.';
    solicitarBtn.hidden = false;
    criarBtn.hidden = true;
    if (dotEl) dotEl.className = ultima && ultima.id_status === 3 ? 'status-dot recusado' : 'status-dot';
  }

  if (historicoEl) {
    historicoEl.innerHTML = lista.length === 0
      ? ''
      : `<p class="publication-history-title">Histórico de solicitações</p>${lista.slice(0, 3).map((item) => `
          <div class="publication-history-item">
            <span>${escapeHtml(formatarDataHoraNotificacao(item.data_solicitacao))}</span>
            <span class="status-badge ${item.id_status === 2 ? 'aprovada' : item.id_status === 3 ? 'recusada' : 'pendente'}">${PUB_STATUS[item.id_status] || 'Pendente'}</span>
          </div>
        `).join('')}`;
  }
}

// ===== Notificações, busca, grade e publicação =====
const notificationToggle = document.querySelector('#notification-toggle');
const notificationPanel = document.querySelector('#notification-panel');

notificationToggle?.addEventListener('click', (event) => {
  event.stopPropagation();
  const abrir = notificationPanel?.hidden ?? false;
  notificationPanel?.toggleAttribute('hidden', !abrir);
  notificationToggle.setAttribute('aria-expanded', String(abrir));

  if (abrir) {
    carregarNotificacoes();
  }
});

document.addEventListener('click', (event) => {
  if (!notificationPanel || notificationPanel.hidden) {
    return;
  }

  if (!notificationPanel.contains(event.target) && event.target !== notificationToggle) {
    notificationPanel.setAttribute('hidden', '');
    notificationToggle?.setAttribute('aria-expanded', 'false');
  }
});

document.querySelector('#notification-list')?.addEventListener('click', async (event) => {
  const item = event.target.closest('[data-notificacao]');
  if (!item) {
    return;
  }

  const id = item.dataset.notificacao;
  const resp = await apiFetch(`/api/notificacoes/${id}/lida`, { method: 'PATCH' });

  if (resp && resp.ok) {
    notificacoes = notificacoes.map((n) => (
      String(n.id_notificacao) === String(id) ? { ...n, visualizada: true } : n
    ));
    renderNotificacoes();
  }
});

document.querySelector('#notification-read-all')?.addEventListener('click', async () => {
  const resp = await apiFetch('/api/notificacoes/todas-lidas', { method: 'PATCH' });

  if (resp && resp.ok) {
    notificacoes = notificacoes.map((n) => ({ ...n, visualizada: true }));
    renderNotificacoes();
    showToast('Todas as notificações foram marcadas como lidas.');
  }
});

document.querySelector('#search-toggle')?.addEventListener('click', () => {
  navegar('mural');
  document.querySelector('.nav-item[data-page="Mural"]')?.classList.add('active');
  document.querySelector('.nav-item[data-page="Início"]')?.classList.remove('active');
  document.querySelector('#current-page').textContent = 'Mural';
  document.querySelector('#mural')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => feedBuscaEl?.focus(), 300);
});

feedBuscaEl?.addEventListener('input', () => applyFilter(filtroMuralAtivo()));

document.querySelector('#grade-atualizar')?.addEventListener('click', () => carregarGrade());

document.querySelector('#solicitar-publicacao')?.addEventListener('click', async () => {
  const resp = await apiFetch('/api/solicitacoes-publicacao', { method: 'POST' });

  if (!resp) {
    return;
  }

  const data = await resp.json();

  if (!resp.ok) {
    showToast(data.message || 'Não foi possível enviar a solicitação.');
    return;
  }

  showToast(data.message || 'Solicitação enviada.');
  await carregarPublicacao(usuarioAtual ? { ...usuarioAtual } : null);
});

const eventoModal = document.querySelector('#evento-modal');

function abrirEventoModal() {
  if (!eventoModal) {
    return;
  }

  const selectSala = document.querySelector('#evento-sala');
  if (selectSala) {
    selectSala.innerHTML = '<option value="">Local a definir</option>';
    salasDisponiveis.forEach((sala) => {
      const opt = document.createElement('option');
      opt.value = sala.id_sala;
      opt.textContent = sala.descritivo;
      selectSala.appendChild(opt);
    });
  }

  document.querySelector('#evento-data').value = hojeLocalISO();
  document.querySelector('#evento-erro')?.setAttribute('hidden', '');

  eventoModal.classList.add('open');
  eventoModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function fecharEventoModal() {
  if (!eventoModal) {
    return;
  }

  eventoModal.classList.remove('open');
  eventoModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelector('#abrir-evento')?.addEventListener('click', abrirEventoModal);
document.querySelector('#evento-modal-close')?.addEventListener('click', fecharEventoModal);
eventoModal?.addEventListener('click', (event) => {
  if (event.target === eventoModal) {
    fecharEventoModal();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && eventoModal?.classList.contains('open')) {
    fecharEventoModal();
  }
});

document.querySelector('#evento-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const erroEl = document.querySelector('#evento-erro');
  const visibilidade = document.querySelector('#evento-classe').value;
  const idClasse = visibilidade === 'minha' ? usuarioAtual?.aluno?.id_classe ?? null : null;

  const payload = {
    titulo: document.querySelector('#evento-titulo').value.trim(),
    descricao: document.querySelector('#evento-descricao').value.trim() || null,
    data_evento: document.querySelector('#evento-data').value,
    hora_inicio: document.querySelector('#evento-inicio').value || null,
    hora_fim: document.querySelector('#evento-fim').value || null,
    id_sala: document.querySelector('#evento-sala').value || null,
    id_classe: idClasse,
    letivo: document.querySelector('#evento-letivo').checked,
  };

  const resp = await apiFetch('/api/eventos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!resp) {
    return;
  }

  const data = await resp.json().catch(() => ({}));

  if (!resp.ok) {
    const mensagem = data.errors ? Object.values(data.errors).flat()[0] : data.message;
    if (erroEl) {
      erroEl.textContent = mensagem || 'Não foi possível publicar o evento.';
      erroEl.hidden = false;
    }
    return;
  }

  fecharEventoModal();
  document.querySelector('#evento-form')?.reset();
  showToast(data.message || 'Evento publicado no mural!');
  await carregarDashboard();
});

filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => {
    const active = filter === button;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-selected', String(active));
  });
  applyFilter(button.dataset.filter);
}));

showMore.addEventListener('click', () => {
  expanded = !expanded;
  applyFilter(filtroMuralAtivo());
});

document.querySelector('.mural-panel .round-arrow')?.addEventListener('click', () => {
  expanded = true;
  selecionarFiltroMural('all');
  document.querySelector('#mural')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

const modal = document.querySelector('#modal');
const openModal = () => {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => modal.querySelector('select').focus(), 50);
};
const closeModal = () => {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
};

document.querySelectorAll('#reserve-open, #reserve-open-2').forEach(button => button.addEventListener('click', openModal));
document.querySelector('#reservation-details')?.addEventListener('click', () => {
  window.location.href = '/reservas.html';
});
document.querySelector('#modal-close').addEventListener('click', closeModal);
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

document.querySelector('#reservation-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const selects = form.querySelectorAll('select');
  const idSala = selects[0].value;
  const dataEvento = form.querySelector('input[type="date"]').value;
  const horarioTexto = selects[1].value;
  const [horaInicio, horaFim] = horarioTexto.split('–').map(h => h.trim());
  const descricao = form.querySelector('textarea').value;

  const resp = await apiFetch('/api/solicitacoes-eventos', {
    method: 'POST',
    body: JSON.stringify({
      titulo: `Reserva: ${selects[0].selectedOptions[0]?.textContent || 'Espaço'}`,
      descricao,
      data_evento: dataEvento,
      hora_inicio: horaInicio,
      hora_fim: horaFim,
      id_sala: idSala || null,
    }),
  });

  if (!resp) return;
  const data = await resp.json();
  if (!resp.ok) {
    showToast(data.message || 'Erro ao enviar solicitação.');
    return;
  }

  closeModal();
  form.reset();
  showToast(data.message || 'Solicitação enviada para a coordenação.');
  await carregarDashboard();
});

document.querySelector('#logout-btn')?.addEventListener('click', async () => {
  await apiFetch('/api/logout', { method: 'POST' });
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  window.location.href = '/login.html';
});

document.querySelector('#menu-toggle').addEventListener('click', () => document.querySelector('#sidebar').classList.toggle('open'));

function navegar(secao) {
  const inicioAtivo = ['inicio', 'mural', 'eventos'].includes(secao);

  ['.hero-grid', '.stats-grid', '.content-grid'].forEach((seletor) => {
    document.querySelector(seletor)?.toggleAttribute('hidden', !inicioAtivo);
  });

  document.querySelector('#calendario-view')?.toggleAttribute('hidden', secao !== 'calendario');
  document.querySelector('#grade-view')?.toggleAttribute('hidden', secao !== 'grade');

  if (secao === 'calendario') {
    carregarCalendario();
  }

  if (secao === 'grade') {
    carregarGrade();
  }
}

function selecionarFiltroMural(kind) {
  filters.forEach((filter) => {
    const active = filter.dataset.filter === kind;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-selected', String(active));
  });
  applyFilter(kind);
}

const PAGINAS_INTERNAS = {
  'Início': 'inicio',
  'Mural': 'mural',
  'Calendário': 'calendario',
  'Grade horária': 'grade',
  'Meus eventos': 'eventos',
};

const PAGINA_POR_HASH = Object.fromEntries(
  Object.entries(PAGINAS_INTERNAS).map(([pagina, slug]) => [slug, pagina])
);

function definirHashPagina(page) {
  const slug = PAGINAS_INTERNAS[page];
  if (!slug) return;
  const novoHash = `#/${slug}`;
  if (window.location.hash !== novoHash) {
    history.replaceState(null, '', novoHash);
  }
}

function paginaDoHash() {
  const slug = window.location.hash.replace(/^#\/?/, '');
  return PAGINA_POR_HASH[slug] || null;
}

function ativarPagina(page, { scroll = true } = {}) {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add('active');

  const currentPage = document.querySelector('#current-page');
  if (currentPage) currentPage.textContent = page;

  document.querySelector('#sidebar')?.classList.remove('open');

  const comportamento = scroll ? 'smooth' : 'auto';

  if (page === 'Calendário') {
    navegar('calendario');
    if (scroll) window.scrollTo({ top: 0, behavior: comportamento });
    return;
  }

  if (page === 'Grade horária') {
    navegar('grade');
    window.scrollTo({ top: 0, behavior: comportamento });
    return;
  }

  navegar(page === 'Meus eventos' ? 'eventos' : page === 'Mural' ? 'mural' : 'inicio');

  if (page === 'Meus eventos') {
    selecionarFiltroMural('joined');
  }

  if (page === 'Mural' || page === 'Meus eventos') {
    document.querySelector('#mural')?.scrollIntoView({ behavior: comportamento, block: 'start' });
  } else {
    window.scrollTo({ top: 0, behavior: comportamento });
  }
}

document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', e => {
  const page = link.dataset.page;

  if (!Object.prototype.hasOwnProperty.call(PAGINAS_INTERNAS, page)) {
    return;
  }

  e.preventDefault();
  definirHashPagina(page);
  ativarPagina(page);
}));

document.querySelectorAll('a[href="#mural"], a[href="#eventos"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    if (a.dataset.page) {
      return;
    }
    e.preventDefault();
    const alvo = a.getAttribute('href') === '#eventos' ? 'Meus eventos' : 'Mural';
    document.querySelector(`.nav-item[data-page="${alvo}"]`)?.click();
  });
});

// ===== Calendário Pessoal, Turma/Turno & Integração com Início =====
function hojeLocalISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const calState = {
  cursor: new Date(),
  selectedDate: hojeLocalISO(),
  filter: 'all',
  pessoal: [],
  turma: [],
  escola: [],
  grade: [],
  permissoes: { pode_editar_turma: false, is_representante: false, is_docente: false },
};

function abrirAbaCalendario() {
  navegar('calendario');
}

function fecharAbaCalendario() {
  navegar('inicio');
}

document.querySelector('#calendar-open')?.addEventListener('click', () => {
  document.querySelector('.nav-item[data-page="Calendário"]')?.click();
});

document.querySelectorAll('a[href="#calendario"]').forEach(a => {
  a.addEventListener('click', e => {
    if (a.dataset.page) {
      return;
    }
    e.preventDefault();
    document.querySelector('.nav-item[data-page="Calendário"]')?.click();
  });
});

function normalizarEventosCalendario() {
  const lista = [];
  calState.pessoal.forEach(ev => lista.push({
    id: ev.id_calendario_evento,
    titulo: ev.titulo,
    descricao: ev.descricao,
    data: String(ev.data_evento).slice(0, 10),
    hora_inicio: ev.hora_inicio ? ev.hora_inicio.slice(0, 5) : null,
    hora_fim: ev.hora_fim ? ev.hora_fim.slice(0, 5) : null,
    origem: 'pessoal',
    podeEditar: true,
  }));
  calState.turma.forEach(ev => lista.push({
    id: ev.id_calendario_evento,
    titulo: ev.titulo,
    descricao: ev.descricao,
    data: String(ev.data_evento).slice(0, 10),
    hora_inicio: ev.hora_inicio ? ev.hora_inicio.slice(0, 5) : null,
    hora_fim: ev.hora_fim ? ev.hora_fim.slice(0, 5) : null,
    origem: 'turma',
    podeEditar: calState.permissoes.pode_editar_turma,
  }));
  calState.escola.forEach(ev => lista.push({
    id: ev.id_evento,
    titulo: ev.titulo,
    descricao: ev.descricao,
    data: String(ev.data_evento).slice(0, 10),
    hora_inicio: ev.hora_inicio ? ev.hora_inicio.slice(0, 5) : null,
    hora_fim: ev.hora_fim ? ev.hora_fim.slice(0, 5) : null,
    origem: 'escola',
    inscrito: Boolean(ev.inscrito),
    podeEditar: false,
  }));

  if (calState.filter === 'all' || calState.filter === 'turma') {
    const year = calState.cursor.getFullYear();
    const month = calState.cursor.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
      const dataStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      lista.push(...eventosDaGradeParaData(dataStr));
    }
  }

  return lista.filter(ev => calState.filter === 'all' || ev.origem === calState.filter);
}

function atualizarResumoCalendarioInicio(data) {
  const todos = [
    ...(data.calendario_resumo?.pessoal || []).map(e => ({
      titulo: e.titulo,
      data: String(e.data_evento).slice(0, 10),
      hora: e.hora_inicio ? e.hora_inicio.slice(0, 5) : 'Dia todo',
      sub: 'Calendário pessoal',
      turma: false,
    })),
    ...(data.calendario_resumo?.turma || []).map(e => ({
      titulo: e.titulo,
      data: String(e.data_evento).slice(0, 10),
      hora: e.hora_inicio ? e.hora_inicio.slice(0, 5) : 'Dia todo',
      sub: 'Calendário da turma',
      turma: true,
    })),
    ...(data.eventos || []).map(e => ({
      titulo: e.titulo,
      data: String(e.data_evento).slice(0, 10),
      hora: e.hora_inicio ? e.hora_inicio.slice(0, 5) : 'Dia todo',
      sub: e.sala?.descritivo || 'Evento da escola',
      turma: false,
    })),
  ].sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

  const hojeStr = hojeLocalISO();
  const proximos = todos.filter(e => e.data >= hojeStr);

  // Atualiza stat-card "Próximo compromisso"
  const statCards = document.querySelectorAll('.stat-card b');
  if (statCards[2]) {
    if (proximos.length > 0) {
      const p = proximos[0];
      const diaLabel = p.data === hojeStr ? 'Hoje' : p.data.split('-').reverse().slice(0, 2).join('/');
      statCards[2].innerHTML = `${diaLabel} <span>às ${p.hora}</span>`;
    } else {
      statCards[2].innerHTML = `Livre <span>sem pendências</span>`;
    }
  }

  // Atualiza week-card (SUA SEMANA)
  const weekCard = document.querySelector('.week-card');
  if (!weekCard) return;
  const hoje = new Date();
  const mesNome = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const h3 = weekCard.querySelector('.card-heading h3');
  if (h3) h3.textContent = mesNome.charAt(0).toUpperCase() + mesNome.slice(1);

  const weekStrip = weekCard.querySelector('.week-strip');
  if (weekStrip) {
    const diasNomes = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
    const inicioSemana = new Date(hoje);
    const diffSeg = (hoje.getDay() + 6) % 7;
    inicioSemana.setDate(hoje.getDate() - diffSeg);
    weekStrip.innerHTML = '';
    for (let i = 0; i < 7; i++) {
      const d = new Date(inicioSemana);
      d.setDate(inicioSemana.getDate() + i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const temEvento = todos.some(ev => ev.data === dStr);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day' + (dStr === hojeStr ? ' today' : '');
      btn.innerHTML = `<small>${diasNomes[d.getDay()]}</small><b>${d.getDate()}</b>${temEvento ? '<i></i>' : ''}`;
      btn.addEventListener('click', () => {
        calState.selectedDate = dStr;
        calState.cursor = new Date(d.getFullYear(), d.getMonth(), 1);
        document.querySelector('.nav-item[data-page="Calendário"]')?.click();
      });
      weekStrip.appendChild(btn);
    }
  }

  const previews = weekCard.querySelectorAll('.agenda-preview');
  previews.forEach((el, idx) => {
    const item = proximos[idx];
    if (!item) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    el.querySelector('.agenda-time').textContent = item.hora;
    el.querySelector('b').textContent = item.titulo;
    el.querySelector('small').textContent = `${item.data.split('-').reverse().slice(0, 2).join('/')} · ${item.sub}`;
  });
}

async function carregarCalendario() {
  const resp = await apiFetch('/api/calendario');
  if (!resp.ok) return;
  const data = await resp.json();
  calState.pessoal = data.pessoal || [];
  calState.turma = data.turma || [];
  calState.escola = data.eventos_escola || [];
  calState.permissoes = data.permissoes || { pode_editar_turma: false };

  const badge = document.querySelector('#cal-turma-perm-badge');
  if (badge) {
    badge.textContent = calState.permissoes.pode_editar_turma
      ? (calState.permissoes.is_docente ? 'Docente · Edita turma' : 'Representante · Edita turma')
      : 'Turma: somente leitura';
  }

  const turmaOpt = document.querySelector('#cal-event-type option[value="turma"]');
  if (turmaOpt) {
    turmaOpt.disabled = !calState.permissoes.pode_editar_turma;
  }

  renderCalendario();
  renderDiaSelecionado();
}

function renderCalendario() {
  const year = calState.cursor.getFullYear();
  const month = calState.cursor.getMonth();
  const titleEl = document.querySelector('#cal-month-title');
  const mesTexto = new Date(year, month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  if (titleEl) titleEl.textContent = mesTexto.charAt(0).toUpperCase() + mesTexto.slice(1);

  const grid = document.querySelector('#cal-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = hojeLocalISO();
  const eventos = normalizarEventosCalendario();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-day other-month';
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayEvents = eventos.filter(ev => ev.data === dateStr);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-day';
    if (dateStr === todayStr) btn.classList.add('today');
    if (dateStr === calState.selectedDate) btn.classList.add('selected');

    const num = document.createElement('span');
    num.className = 'calendar-day-num';
    num.textContent = d;
    btn.appendChild(num);

    if (dayEvents.length > 0) {
      const dots = document.createElement('div');
      dots.className = 'calendar-dots';
      dayEvents.slice(0, 5).forEach(ev => {
        const dot = document.createElement('span');
        dot.className = `cal-dot ${ev.origem}`;
        dots.appendChild(dot);
      });
      btn.appendChild(dots);
    }

    btn.addEventListener('click', () => {
      calState.selectedDate = dateStr;
      renderCalendario();
      renderDiaSelecionado();
    });

    grid.appendChild(btn);
  }
}

function renderDiaSelecionado() {
  const titleEl = document.querySelector('#cal-selected-date-title');
  const listEl = document.querySelector('#cal-day-list');
  if (!listEl) return;

  const [y, m, d] = calState.selectedDate.split('-');
  if (titleEl) titleEl.textContent = `${d}/${m}/${y}`;

  const eventos = normalizarEventosCalendario()
    .filter(ev => ev.data === calState.selectedDate)
    .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''));

  if (eventos.length === 0) {
    listEl.innerHTML = '<p style="color:#6b7280;font-size:14px;">Nenhum compromisso neste dia.</p>';
    return;
  }

  listEl.innerHTML = '';
  eventos.forEach(ev => {
    const card = document.createElement('div');
    card.className = 'cal-event-card';
    const labelMap = { pessoal: 'PESSOAL', turma: 'TURMA / TURNO', escola: 'ESCOLA' };
    const horario = ev.hora_inicio ? `${ev.hora_inicio}${ev.hora_fim ? ' – ' + ev.hora_fim : ''}` : 'Dia todo';
    const inscritoBadge = ev.origem === 'escola' && ev.inscrito
      ? '<span class="approved-label" style="font-size:11px;margin-left:6px;">● Inscrito ✓</span>'
      : '';

    card.innerHTML = `
      <div class="cal-event-head">
        <div><span class="type-label">${labelMap[ev.origem]}</span>${inscritoBadge}</div>
        <small style="color:#6b7280;">${horario}</small>
      </div>
      <strong>${escapeHtml(ev.titulo)}</strong>
      ${ev.descricao ? `<p style="margin:0;font-size:13px;color:#4b5563;">${escapeHtml(ev.descricao)}</p>` : ''}
    `;

    if (ev.podeEditar) {
      const actions = document.createElement('div');
      actions.className = 'cal-event-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Editar';
      editBtn.addEventListener('click', () => abrirModalCalendario(ev));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'danger';
      delBtn.textContent = 'Excluir';
      delBtn.addEventListener('click', async () => {
        const resp = await apiFetch(`/api/calendario/${ev.id}`, { method: 'DELETE' });
        if (resp.ok) {
          showToast('Compromisso removido.');
          await carregarCalendario();
          carregarDashboard();
        } else {
          const err = await resp.json();
          showToast(err.message || 'Sem permissão para excluir.');
        }
      });

      actions.append(editBtn, delBtn);
      card.appendChild(actions);
    }

    listEl.appendChild(card);
  });
}

const calModal = document.querySelector('#calendar-modal');
function abrirModalCalendario(ev = null) {
  if (!calModal) return;
  document.querySelector('#cal-event-id').value = ev ? ev.id : '';
  document.querySelector('#calendar-modal-title').textContent = ev ? 'Editar compromisso' : 'Novo compromisso';
  const typeSelect = document.querySelector('#cal-event-type');
  typeSelect.value = ev ? ev.origem : 'pessoal';
  typeSelect.disabled = Boolean(ev);
  document.querySelector('#cal-event-title').value = ev ? ev.titulo : '';
  document.querySelector('#cal-event-date').value = ev ? ev.data : calState.selectedDate;
  document.querySelector('#cal-event-start').value = ev?.hora_inicio || '';
  document.querySelector('#cal-event-end').value = ev?.hora_fim || '';
  document.querySelector('#cal-event-desc').value = ev?.descricao || '';

  calModal.classList.add('open');
  calModal.setAttribute('aria-hidden', 'false');
}

function fecharModalCalendario() {
  if (!calModal) return;
  calModal.classList.remove('open');
  calModal.setAttribute('aria-hidden', 'true');
}

document.querySelector('#cal-new-btn')?.addEventListener('click', () => abrirModalCalendario());
document.querySelector('#cal-modal-close')?.addEventListener('click', fecharModalCalendario);
calModal?.addEventListener('click', e => { if (e.target === calModal) fecharModalCalendario(); });

document.querySelector('#cal-prev')?.addEventListener('click', () => {
  calState.cursor = new Date(calState.cursor.getFullYear(), calState.cursor.getMonth() - 1, 1);
  renderCalendario();
});
document.querySelector('#cal-next')?.addEventListener('click', () => {
  calState.cursor = new Date(calState.cursor.getFullYear(), calState.cursor.getMonth() + 1, 1);
  renderCalendario();
});
document.querySelector('#cal-today')?.addEventListener('click', () => {
  calState.cursor = new Date();
  calState.selectedDate = hojeLocalISO();
  renderCalendario();
  renderDiaSelecionado();
});

document.querySelectorAll('#cal-filters .filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#cal-filters .filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    calState.filter = btn.dataset.calFilter;
    renderCalendario();
    renderDiaSelecionado();
  });
});

document.querySelector('#calendar-form')?.addEventListener('submit', async e => {
  e.preventDefault();
  const id = document.querySelector('#cal-event-id').value;
  const payload = {
    tipo: document.querySelector('#cal-event-type').value,
    titulo: document.querySelector('#cal-event-title').value.trim(),
    data_evento: document.querySelector('#cal-event-date').value,
    hora_inicio: document.querySelector('#cal-event-start').value || null,
    hora_fim: document.querySelector('#cal-event-end').value || null,
    descricao: document.querySelector('#cal-event-desc').value.trim() || null,
  };

  const resp = await apiFetch(id ? `/api/calendario/${id}` : '/api/calendario', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(payload),
  });

  const data = await resp.json();
  if (!resp.ok) {
    showToast(data.message || 'Erro ao salvar compromisso.');
    return;
  }

  fecharModalCalendario();
  showToast(id ? 'Compromisso atualizado!' : 'Compromisso salvo!');
  calState.selectedDate = payload.data_evento;
  await carregarCalendario();
  carregarDashboard();
});

carregarDashboard();

const paginaInicial = paginaDoHash();
if (paginaInicial) {
  ativarPagina(paginaInicial, { scroll: false });
}

window.addEventListener('hashchange', () => {
  const page = paginaDoHash();
  if (page) {
    ativarPagina(page, { scroll: false });
  }
});
