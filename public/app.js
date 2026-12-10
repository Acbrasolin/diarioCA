const token = localStorage.getItem('token');
if (!token) {
  window.location.href = '/login.html';
}

const filters = [...document.querySelectorAll('.filter')];
const emptyState = document.querySelector('#empty-state');
const showMore = document.querySelector('#show-more');
const feedEl = document.querySelector('#feed');
let expanded = false;
let toastTimer;

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

async function apiFetch(url, options = {}) {
  const resp = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  if (resp.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '/login.html';
    return null;
  }

  return resp;
}

function getFeedItems() {
  return [...document.querySelectorAll('.feed-item')];
}

function applyFilter(kind) {
  let visible = 0;
  getFeedItems().forEach((item, index) => {
    const match = kind === 'all' || item.dataset.kind === kind;
    const shouldShow = match && (expanded || index < 3 || kind !== 'all');
    item.hidden = !shouldShow;
    if (shouldShow) visible++;
  });
  emptyState.hidden = visible > 0;
  showMore.hidden = kind !== 'all';
  showMore.textContent = expanded ? 'Mostrar menos publicações ↑' : 'Ver todas as publicações ↓';
}

function renderEventos(eventos, inscricoesIds = [], isAluno = false) {
  if (!eventos || eventos.length === 0) {
    feedEl.innerHTML = '';
    applyFilter(document.querySelector('.filter.active').dataset.filter);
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
      <article class="feed-item ${idx >= 3 ? 'extra-item' : ''}" data-kind="${kind}">
        <div class="feed-icon ${ev.id_classe ? 'class-icon' : 'event-icon'}">${ev.id_classe ? '▧' : '✦'}</div>
        <div class="feed-body">
          <div class="feed-meta">
            <span class="type-label ${ev.id_classe ? 'class-label' : 'public-label'}">${turma}</span>
            <span>${ev.letivo ? 'Letivo' : 'Extra'}</span>
          </div>
          <h3>${ev.titulo}</h3>
          <p>${ev.descricao || 'Sem descrição adicional.'}</p>
          <div class="feed-footer">
            <span class="feed-date ${ev.id_classe ? 'blue-date' : ''}"><b>${dia}</b><small>${mes}</small></span>
            <span class="event-place">${hora} <i>·</i> ${sala}</span>
            ${isAluno ? `
              <button class="join-button ${inscrito ? 'joined' : ''}" data-id="${ev.id_evento}" data-event="${ev.titulo}">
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
        showToast(data.message || `Inscrição em “${button.dataset.event}” confirmada!`);
      } else {
        showToast(data.message || 'Não foi possível realizar a inscrição.');
      }
    });
  });

  const allTabCount = document.querySelector('.filter[data-filter="all"] span');
  if (allTabCount) allTabCount.textContent = String(eventos.length);

  applyFilter(document.querySelector('.filter.active').dataset.filter);
}

async function carregarDashboard() {
  const resp = await apiFetch('/api/inicio');
  if (!resp || !resp.ok) return;

  const data = await resp.json();
  const u = data.usuario;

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
  atualizarResumoCalendarioInicio(data);
}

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
  applyFilter(document.querySelector('.filter.active').dataset.filter);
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
document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', e => {
  if (link.dataset.page === 'Calendário') {
    e.preventDefault();
  }
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
  document.querySelector('#current-page').textContent = link.dataset.page;
  document.querySelector('#sidebar').classList.remove('open');

  if (link.dataset.page === 'Calendário') {
    abrirAbaCalendario();
  } else {
    fecharAbaCalendario();
  }
}));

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
  permissoes: { pode_editar_turma: false, is_representante: false, is_docente: false },
};

function abrirAbaCalendario() {
  document.querySelector('.hero-grid')?.setAttribute('hidden', '');
  document.querySelector('.stats-grid')?.setAttribute('hidden', '');
  document.querySelector('.content-grid')?.setAttribute('hidden', '');
  document.querySelector('#calendario-view')?.removeAttribute('hidden');
  carregarCalendario();
}

function fecharAbaCalendario() {
  document.querySelector('.hero-grid')?.removeAttribute('hidden');
  document.querySelector('.stats-grid')?.removeAttribute('hidden');
  document.querySelector('.content-grid')?.removeAttribute('hidden');
  document.querySelector('#calendario-view')?.setAttribute('hidden', '');
}

document.querySelector('#calendar-open')?.addEventListener('click', () => {
  document.querySelector('.nav-item[data-page="Calendário"]')?.click();
});

document.querySelectorAll('a[href="#calendario"]').forEach(a => {
  a.addEventListener('click', e => {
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
      <strong>${ev.titulo}</strong>
      ${ev.descricao ? `<p style="margin:0;font-size:13px;color:#4b5563;">${ev.descricao}</p>` : ''}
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
