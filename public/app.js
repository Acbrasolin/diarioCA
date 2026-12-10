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
document.querySelectorAll('.nav-item').forEach(link => link.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
  link.classList.add('active');
  document.querySelector('#current-page').textContent = link.dataset.page;
  document.querySelector('#sidebar').classList.remove('open');
}));

carregarDashboard();
