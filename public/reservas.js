const {
  apiFetch,
  escapeHtml,
  formatarData,
  nomeExibicao,
  iniciais,
  showToast,
  setupMenu,
  setupLogout,
  carregarUsuario,
} = window.CoordCA;

const STATUS = {
  PENDENTE: 1,
  APROVADO: 2,
  RECUSADO: 3,
  CANCELADO: 4,
  CONCLUIDO: 5,
};

const STATUS_LABELS = {
  [STATUS.PENDENTE]: 'Pendente',
  [STATUS.APROVADO]: 'Aprovada',
  [STATUS.RECUSADO]: 'Recusada',
  [STATUS.CANCELADO]: 'Cancelada',
  [STATUS.CONCLUIDO]: 'Concluída',
};

const STATUS_CLASSES = {
  [STATUS.PENDENTE]: 'pendente',
  [STATUS.APROVADO]: 'aprovada',
  [STATUS.RECUSADO]: 'recusada',
  [STATUS.CANCELADO]: 'neutra',
  [STATUS.CONCLUIDO]: 'aprovada',
};

const FILTROS_STATUS = {
  pendente: STATUS.PENDENTE,
  aprovada: STATUS.APROVADO,
  recusada: STATUS.RECUSADO,
};

const gridSalasEl = document.querySelector('#grid-salas');
const salasVazioEl = document.querySelector('#salas-vazio');
const tabelaBodyEl = document.querySelector('#tabela-reservas tbody');
const tabelaEl = document.querySelector('#tabela-reservas');
const reservasVazioEl = document.querySelector('#reservas-vazio');
const listaSolicitacoesEl = document.querySelector('#lista-solicitacoes');
const solicitacoesVazioEl = document.querySelector('#solicitacoes-vazio');

const filtroDataEl = document.querySelector('#filtro-data');
const filtroSalaEl = document.querySelector('#filtro-sala');
const filtroBuscaEl = document.querySelector('#filtro-busca');

const modalReservaEl = document.querySelector('#modal-reserva');
const modalSalaEl = document.querySelector('#modal-sala');
const resSalaSelect = document.querySelector('#res-sala');
const resDataInput = document.querySelector('#res-data');

let usuarioAtual = null;
let salas = [];
let reservasConfirmadas = [];
let solicitacoes = [];
let filtroStatusAtual = 'todas';

function isCoordenador() {
  return Boolean(usuarioAtual?.coordenador);
}

function isCoordenadorGeral() {
  return isCoordenador() && usuarioAtual.coordenador.id_curso === null;
}

function hojeIso() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function formatarHorario(inicio, fim) {
  if (!inicio) {
    return 'Dia todo';
  }
  const ini = String(inicio).slice(0, 5);
  const end = fim ? String(fim).slice(0, 5) : null;
  return end ? `${ini} – ${end}` : ini;
}

function formatarDataHora(valor) {
  if (!valor) {
    return '—';
  }
  const texto = String(valor).trim();
  const matchIso = texto.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (matchIso) {
    return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]} às ${matchIso[4]}:${matchIso[5]}`;
  }
  const dt = new Date(texto);
  if (Number.isNaN(dt.getTime())) {
    return texto;
  }
  const data = dt.toLocaleDateString('pt-BR');
  const hora = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${data} às ${hora}`;
}

function quemReservouEvento(evento) {
  const email = evento.criador?.email || 'Não identificado';
  if (evento.criador?.aluno) {
    const curso = evento.criador.aluno.classe?.curso?.descritivo;
    const detalhe = [`RM ${evento.criador.aluno.rm}`, curso].filter(Boolean).join(' · ');
    return { email, detalhe: detalhe || 'Aluno' };
  }
  if (evento.criador?.coordenador) {
    return { email, detalhe: 'Coordenação' };
  }
  return { email, detalhe: evento.classe?.curso?.descritivo || 'Portal escolar' };
}

function quemAprovouEvento(evento) {
  if (evento.coordenador?.usuario?.email) {
    return evento.coordenador.usuario.email;
  }
  if (evento.criador?.coordenador && evento.criador?.email) {
    return evento.criador.email;
  }
  return 'Coordenação';
}

function statusBadge(statusId) {
  const label = STATUS_LABELS[statusId] || 'Sem status';
  const classe = STATUS_CLASSES[statusId] || 'neutra';
  return `<span class="status-badge ${classe}">${label}</span>`;
}

function configurarShell(usuario) {
  const nome = nomeExibicao(usuario);
  const avatarTexto = iniciais(usuario);
  const coord = Boolean(usuario.coordenador);
  const geral = coord && usuario.coordenador.id_curso === null;

  document.querySelectorAll('.avatar').forEach((el) => {
    el.textContent = avatarTexto;
  });

  const profileNome = document.querySelector('.profile-info b');
  const profileCargo = document.querySelector('.profile-info small');
  const topNome = document.querySelector('.top-user b');
  const topCargo = document.querySelector('.top-user small');

  if (profileNome) profileNome.textContent = usuario.email;
  if (topNome) topNome.textContent = nome;

  if (coord) {
    const cargoTexto = geral ? 'Coordenador geral' : 'Coordenador de curso';
    if (profileCargo) profileCargo.textContent = cargoTexto;
    if (topCargo) topCargo.textContent = usuario.cargo?.descritivo || 'Coordenação';
    document.querySelector('#breadcrumb-root').textContent = geral ? 'Painel administrativo' : 'Painel da coordenação';
    document.querySelector('#nav-caption').textContent = geral ? 'PAINEL ADMINISTRATIVO' : 'PAINEL DA COORDENAÇÃO';
    document.querySelector('#brand-link').href = geral ? '/coordenador-geral.html' : '/coordenador.html';
    document.querySelector('#footer-back').href = geral ? '/coordenador-geral.html' : '/coordenador.html';

    const etecNome = usuario.coordenador?.etec?.descritivo || 'ETEC';
    const cursoNome = usuario.coordenador?.curso?.descritivo || 'Coordenação';
    document.querySelector('.school-chip span:nth-child(2)').innerHTML = `${escapeHtml(etecNome)}<small>${escapeHtml(cursoNome)}</small>`;

    document.querySelector('#sidebar-nav').innerHTML = geral
      ? `
        <a href="/coordenador-geral.html" class="nav-item"><span class="nav-icon">♜</span>Coordenadores</a>
        <a href="/reservas.html" class="nav-item active"><span class="nav-icon">⌑</span>Reservar espaço</a>
        <span class="nav-item disabled"><span class="nav-icon">✎</span>Reclamações <span class="nav-count">em breve</span></span>
      `
      : `
        <a href="/coordenador.html" class="nav-item"><span class="nav-icon">▦</span>Eventos e solicitações</a>
        <a href="/reservas.html" class="nav-item active"><span class="nav-icon">⌑</span>Reservar espaço</a>
        <span class="nav-item disabled"><span class="nav-icon">✎</span>Reclamações <span class="nav-count">em breve</span></span>
      `;

    document.querySelector('#sidebar-quick-nav').innerHTML = `
      <a href="/ajuda.html" class="nav-item"><span class="nav-icon">?</span>Ajuda e suporte</a>
    `;

    document.querySelector('#page-title').textContent = 'Gestão de espaços e reservas';
    document.querySelector('#page-subtitle').textContent = 'Controle salas ocupadas, horários reservados, responsáveis, aprovações e novas solicitações.';
    document.querySelector('#titulo-solicitacoes').textContent = 'Solicitações de reserva recebidas';
    document.querySelector('#abrir-nova-sala').hidden = false;
    document.querySelector('#modal-reserva-title').textContent = 'Nova reserva confirmada';
    document.querySelector('#modal-reserva-intro').textContent = 'Como coordenador, sua reserva entra imediatamente confirmada na agenda da sala.';
    document.querySelector('#btn-submit-reserva').innerHTML = 'Confirmar reserva <span>→</span>';
    document.querySelector('#modal-reserva-note').textContent = 'O sistema valida automaticamente conflitos de horário na mesma sala.';
  } else {
    const rm = usuario.aluno?.rm ? `Aluno · RM ${usuario.aluno.rm}` : 'Aluno';
    const etecNome = usuario.aluno?.classe?.etec?.descritivo || 'Etec Professor Camargo Aranha';
    const cursoNome = usuario.aluno?.classe?.curso?.descritivo || 'Portal escolar';
    if (profileCargo) profileCargo.textContent = rm;
    if (topCargo) topCargo.textContent = usuario.cargo?.descritivo || 'Aluno';
    document.querySelector('#breadcrumb-root').textContent = 'Portal do aluno';
    document.querySelector('#nav-caption').textContent = 'MENU PRINCIPAL';
    document.querySelector('#brand-link').href = '/index.html';
    document.querySelector('#footer-back').href = '/index.html';
    document.querySelector('.school-chip span:nth-child(2)').innerHTML = `${escapeHtml(etecNome)}<small>${escapeHtml(cursoNome)}</small>`;

    document.querySelector('#sidebar-nav').innerHTML = `
      <a href="/index.html" class="nav-item"><span class="nav-icon">⌂</span>Início</a>
      <a href="/index.html#mural" class="nav-item"><span class="nav-icon">▤</span>Mural</a>
      <a href="/index.html#calendario" class="nav-item"><span class="nav-icon">▦</span>Calendário</a>
      <a href="/reservas.html" class="nav-item active"><span class="nav-icon">⌑</span>Reservar espaço</a>
    `;

    document.querySelector('#titulo-solicitacoes').textContent = 'Minhas solicitações de reserva';
  }
}

function preencherSelectsSalas() {
  const valorFiltro = filtroSalaEl.value;
  filtroSalaEl.innerHTML = '<option value="">Todas as salas</option>';
  resSalaSelect.innerHTML = '<option value="">Escolha um espaço</option>';

  salas.forEach((sala) => {
    const optFiltro = document.createElement('option');
    optFiltro.value = String(sala.id_sala);
    optFiltro.textContent = sala.descritivo;
    filtroSalaEl.appendChild(optFiltro);

    const optModal = document.createElement('option');
    optModal.value = String(sala.id_sala);
    optModal.textContent = sala.descritivo;
    resSalaSelect.appendChild(optModal);
  });

  if (valorFiltro) {
    filtroSalaEl.value = valorFiltro;
  }
}

function correspondeBusca(textoAlvo, termo) {
  if (!termo) {
    return true;
  }
  return textoAlvo.toLowerCase().includes(termo);
}

function filtrarReservasConfirmadas() {
  const data = filtroDataEl.value;
  const salaId = filtroSalaEl.value;
  const termo = filtroBuscaEl.value.trim().toLowerCase();

  return reservasConfirmadas.filter((ev) => {
    if (data && ev.data_evento !== data) {
      return false;
    }
    if (salaId && String(ev.id_sala) !== String(salaId)) {
      return false;
    }
    if (termo) {
      const autor = quemReservouEvento(ev).email;
      const aprovador = quemAprovouEvento(ev);
      const alvo = [
        ev.sala?.descritivo,
        ev.titulo,
        ev.descricao,
        autor,
        aprovador,
      ].filter(Boolean).join(' ');
      if (!correspondeBusca(alvo, termo)) {
        return false;
      }
    }
    return true;
  });
}

function filtrarSolicitacoes() {
  const data = filtroDataEl.value;
  const salaId = filtroSalaEl.value;
  const termo = filtroBuscaEl.value.trim().toLowerCase();

  return solicitacoes.filter((s) => {
    if (filtroStatusAtual !== 'todas' && s.id_status !== FILTROS_STATUS[filtroStatusAtual]) {
      return false;
    }
    if (data && s.data_evento !== data) {
      return false;
    }
    if (salaId && String(s.id_sala) !== String(salaId)) {
      return false;
    }
    if (termo) {
      const alvo = [
        s.sala?.descritivo,
        s.titulo,
        s.descricao,
        s.aluno?.usuario?.email,
        s.coordenador?.usuario?.email,
      ].filter(Boolean).join(' ');
      if (!correspondeBusca(alvo, termo)) {
        return false;
      }
    }
    return true;
  });
}

function renderizarEstatisticas(confirmadasFiltradas) {
  const pendentes = solicitacoes.filter((s) => s.id_status === STATUS.PENDENTE).length;
  const salasComReserva = new Set(confirmadasFiltradas.map((ev) => ev.id_sala).filter(Boolean)).size;

  document.querySelector('#stat-salas').textContent = String(salas.length);
  document.querySelector('#stat-confirmadas').textContent = String(confirmadasFiltradas.length);
  document.querySelector('#stat-pendentes').textContent = String(pendentes);
  document.querySelector('#stat-ocupadas').textContent = `${salasComReserva}/${salas.length}`;
  document.querySelector('#pill-confirmadas').textContent = `${confirmadasFiltradas.length} ${confirmadasFiltradas.length === 1 ? 'reserva' : 'reservas'}`;

  document.querySelector('#count-todas').textContent = String(solicitacoes.length);
  document.querySelector('#count-pendente').textContent = String(pendentes);
  document.querySelector('#count-aprovada').textContent = String(solicitacoes.filter((s) => s.id_status === STATUS.APROVADO).length);
  document.querySelector('#count-recusada').textContent = String(solicitacoes.filter((s) => s.id_status === STATUS.RECUSADO).length);
}

function renderizarSalas() {
  const dataFiltro = filtroDataEl.value;
  const salaSelecionada = filtroSalaEl.value;

  salasVazioEl.hidden = salas.length > 0;
  if (salas.length === 0) {
    gridSalasEl.innerHTML = '';
    return;
  }

  gridSalasEl.innerHTML = salas.map((sala) => {
    const reservasDaSala = reservasConfirmadas.filter((ev) => {
      if (String(ev.id_sala) !== String(sala.id_sala)) {
        return false;
      }
      if (dataFiltro && ev.data_evento !== dataFiltro) {
        return false;
      }
      return true;
    });

    const ocupada = reservasDaSala.length > 0;
    const ativa = String(salaSelecionada) === String(sala.id_sala);
    const proxima = reservasDaSala[0];
    const autorProxima = proxima ? quemReservouEvento(proxima).email : null;
    const podeExcluir = isCoordenador()
      && !reservasConfirmadas.some((ev) => String(ev.id_sala) === String(sala.id_sala))
      && !solicitacoes.some((s) => String(s.id_sala) === String(sala.id_sala));

    return `
      <article class="room-card ${ocupada ? 'is-reserved' : 'is-free'} ${ativa ? 'is-selected' : ''}" data-room-id="${sala.id_sala}">
        <div class="room-card-top">
          <span class="room-badge ${ocupada ? 'reserved' : 'free'}">
            ${ocupada ? `● Reservada (${reservasDaSala.length})` : '● Disponível'}
          </span>
          ${podeExcluir ? `<button type="button" class="room-delete-btn" data-delete-sala="${sala.id_sala}" title="Excluir sala sem vínculos">✕</button>` : ''}
        </div>
        <h3>${escapeHtml(sala.descritivo)}</h3>
        <p class="room-etec">${escapeHtml(sala.etec?.descritivo || 'Etec Professor Camargo Aranha')}</p>
        ${proxima ? `
          <div class="room-next">
            <strong>${escapeHtml(proxima.titulo)}</strong>
            <span>${formatarData(proxima.data_evento)} · ${escapeHtml(formatarHorario(proxima.hora_inicio, proxima.hora_fim))}</span>
            <small>Por ${escapeHtml(autorProxima)}</small>
          </div>
        ` : `
          <div class="room-next empty">
            <span>${dataFiltro ? 'Livre na data selecionada' : 'Sem reservas confirmadas'}</span>
          </div>
        `}
      </article>
    `;
  }).join('');
}

function renderizarTabelaConfirmadas(lista) {
  tabelaEl.hidden = lista.length === 0;
  reservasVazioEl.hidden = lista.length > 0;

  if (lista.length === 0) {
    tabelaBodyEl.innerHTML = '';
    return;
  }

  tabelaBodyEl.innerHTML = lista.map((ev) => {
    const reservou = quemReservouEvento(ev);
    const aprovou = quemAprovouEvento(ev);
    const podeCancelar = isCoordenador() || Number(ev.id_usuario_criador) === Number(usuarioAtual?.id_usuario);

    return `
      <tr>
        <td>
          <span class="tipo-tag">${escapeHtml(ev.sala?.descritivo || 'Sem sala')}</span>
        </td>
        <td>
          <div class="cell-title">${escapeHtml(ev.titulo)}</div>
          <div class="cell-sub">${escapeHtml(ev.descricao || 'Sem observações')}</div>
        </td>
        <td>
          <div class="cell-title">${formatarData(ev.data_evento)}</div>
          <div class="cell-sub">${escapeHtml(formatarHorario(ev.hora_inicio, ev.hora_fim))}</div>
        </td>
        <td>
          <div class="email">${escapeHtml(reservou.email)}</div>
          <div class="cell-sub">${escapeHtml(reservou.detalhe)}</div>
        </td>
        <td>
          <div class="email">${escapeHtml(aprovou)}</div>
          <div class="cell-sub">Coordenação</div>
        </td>
        <td>
          <div class="table-actions">
            <span class="status-badge aprovada">Confirmada</span>
            ${podeCancelar ? `<button type="button" class="action-button danger" data-cancelar-evento="${ev.id_evento}">Cancelar</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderizarSolicitacoes(lista) {
  solicitacoesVazioEl.hidden = lista.length > 0;

  if (lista.length === 0) {
    listaSolicitacoesEl.innerHTML = '';
    return;
  }

  listaSolicitacoesEl.innerHTML = lista.map((s) => {
    const pendente = s.id_status === STATUS.PENDENTE;
    const aprovouEmail = s.coordenador?.usuario?.email;
    const reservouEmail = s.aluno?.usuario?.email || usuarioAtual?.email || 'Aluno';
    const rmTexto = s.aluno?.rm ? ` (RM ${s.aluno.rm})` : '';
    const salaNome = s.sala?.descritivo || 'Sala não definida';
    const cursoNome = s.aluno?.classe?.curso?.descritivo || s.classe?.curso?.descritivo || 'Turma';

    let rotuloAprovacao = 'Aprovação';
    let textoAprovacao = 'Aguardando coordenação';
    if (s.id_status === STATUS.APROVADO) {
      rotuloAprovacao = 'Aprovado por';
      textoAprovacao = aprovouEmail || 'Coordenação';
    } else if (s.id_status === STATUS.RECUSADO) {
      rotuloAprovacao = 'Recusado por';
      textoAprovacao = aprovouEmail || 'Coordenação';
    }

    return `
      <article class="coord-item">
        <div class="coord-item-body">
          <div class="coord-item-tags">
            <span class="tipo-tag">${escapeHtml(salaNome)}</span>
            <span class="tipo-tag geral">${escapeHtml(cursoNome)}</span>
            ${statusBadge(s.id_status)}
          </div>
          <h3>${escapeHtml(s.titulo)}</h3>
          <p>${escapeHtml(s.descricao || 'Sem descrição adicional.')}</p>
          <div class="coord-meta">
            <span><b>Data</b> ${formatarData(s.data_evento)}</span>
            <span><b>Horário reservado</b> ${escapeHtml(formatarHorario(s.hora_inicio, s.hora_fim))}</span>
            <span><b>Reservado em</b> ${escapeHtml(formatarDataHora(s.data_solicitacao))}</span>
            <span><b>Quem reservou</b> ${escapeHtml(reservouEmail + rmTexto)}</span>
            <span><b>${rotuloAprovacao}</b> ${escapeHtml(textoAprovacao)}</span>
          </div>
        </div>
        ${isCoordenador() && pendente ? `
          <div class="coord-actions">
            <button class="action-button" type="button" data-acao="aprovar" data-id="${s.id_solicitacao_evento}">Aprovar</button>
            <button class="action-button danger" type="button" data-acao="recusar" data-id="${s.id_solicitacao_evento}">Recusar</button>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');
}

function renderizarTudo() {
  const confirmadasFiltradas = filtrarReservasConfirmadas();
  const solicitacoesFiltradas = filtrarSolicitacoes();

  renderizarEstatisticas(confirmadasFiltradas);
  renderizarSalas();
  renderizarTabelaConfirmadas(confirmadasFiltradas);
  renderizarSolicitacoes(solicitacoesFiltradas);

  document.querySelector('#atualizado-em').textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

async function carregarDados() {
  const [respSalas, respEventos, respSolicitacoes] = await Promise.all([
    apiFetch('/api/salas'),
    apiFetch('/api/eventos?com_sala=1'),
    apiFetch('/api/solicitacoes-eventos'),
  ]);

  if (respSalas && respSalas.ok) {
    salas = await respSalas.json();
    preencherSelectsSalas();
  }

  if (respEventos && respEventos.ok) {
    const dadosEv = await respEventos.json();
    reservasConfirmadas = (dadosEv.eventos || []).filter((ev) => ev.id_sala !== null);
  }

  if (respSolicitacoes && respSolicitacoes.ok) {
    const dadosSol = await respSolicitacoes.json();
    solicitacoes = Array.isArray(dadosSol) ? dadosSol : [];
  }

  renderizarTudo();
}

function abrirModal(el) {
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function fecharModal(el) {
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelector('#abrir-reserva').addEventListener('click', () => {
  if (!resDataInput.value) {
    resDataInput.value = filtroDataEl.value || hojeIso();
  }
  if (filtroSalaEl.value) {
    resSalaSelect.value = filtroSalaEl.value;
  }
  abrirModal(modalReservaEl);
  setTimeout(() => resSalaSelect.focus(), 50);
});

document.querySelector('#abrir-nova-sala').addEventListener('click', () => {
  abrirModal(modalSalaEl);
  setTimeout(() => document.querySelector('#nova-sala-nome').focus(), 50);
});

document.querySelector('#modal-reserva-close').addEventListener('click', () => fecharModal(modalReservaEl));
document.querySelector('#modal-sala-close').addEventListener('click', () => fecharModal(modalSalaEl));
modalReservaEl.addEventListener('click', (e) => { if (e.target === modalReservaEl) fecharModal(modalReservaEl); });
modalSalaEl.addEventListener('click', (e) => { if (e.target === modalSalaEl) fecharModal(modalSalaEl); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (modalReservaEl.classList.contains('open')) fecharModal(modalReservaEl);
    if (modalSalaEl.classList.contains('open')) fecharModal(modalSalaEl);
  }
});

document.querySelectorAll('.preset-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelector('#res-inicio').value = chip.dataset.inicio;
    document.querySelector('#res-fim').value = chip.dataset.fim;
  });
});

document.querySelector('#form-reserva').addEventListener('submit', async (event) => {
  event.preventDefault();
  const idSala = resSalaSelect.value;
  const titulo = document.querySelector('#res-titulo').value.trim();
  const dataEvento = resDataInput.value;
  const horaInicio = document.querySelector('#res-inicio').value;
  const horaFim = document.querySelector('#res-fim').value;
  const descricao = document.querySelector('#res-descricao').value.trim();

  if (horaFim <= horaInicio) {
    showToast('O horário de término deve ser maior que o de início.');
    return;
  }

  const endpoint = isCoordenador() ? '/api/eventos' : '/api/solicitacoes-eventos';
  const payload = {
    titulo,
    descricao,
    data_evento: dataEvento,
    hora_inicio: horaInicio,
    hora_fim: horaFim,
    id_sala: idSala,
    ...(isCoordenador() ? { letivo: true } : {}),
  };

  const resp = await apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!resp) return;
  const dados = await resp.json();

  if (!resp.ok) {
    const primeiroErro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    showToast(primeiroErro || dados.message || 'Não foi possível enviar a reserva.');
    return;
  }

  fecharModal(modalReservaEl);
  event.target.reset();
  resDataInput.value = hojeIso();
  document.querySelector('#res-inicio').value = '10:00';
  document.querySelector('#res-fim').value = '11:30';

  showToast(dados.message || 'Reserva registrada com sucesso.');
  await carregarDados();
});

document.querySelector('#form-sala').addEventListener('submit', async (event) => {
  event.preventDefault();
  const descritivo = document.querySelector('#nova-sala-nome').value.trim();
  const idEtec = usuarioAtual?.coordenador?.id_etec;

  const resp = await apiFetch('/api/salas', {
    method: 'POST',
    body: JSON.stringify({ descritivo, id_etec: idEtec }),
  });

  if (!resp) return;
  const dados = await resp.json();

  if (!resp.ok) {
    const primeiroErro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    showToast(primeiroErro || dados.message || 'Não foi possível cadastrar a sala.');
    return;
  }

  fecharModal(modalSalaEl);
  event.target.reset();
  showToast(dados.message || 'Sala cadastrada com sucesso.');
  await carregarDados();
});

gridSalasEl.addEventListener('click', async (event) => {
  const deleteBtn = event.target.closest('[data-delete-sala]');
  if (deleteBtn) {
    event.stopPropagation();
    if (!window.confirm('Excluir esta sala permanentemente?')) return;
    const resp = await apiFetch(`/api/salas/${deleteBtn.dataset.deleteSala}`, { method: 'DELETE' });
    if (!resp) return;
    const dados = await resp.json();
    showToast(dados.message || 'Sala atualizada.');
    if (resp.ok) {
      if (filtroSalaEl.value === deleteBtn.dataset.deleteSala) filtroSalaEl.value = '';
      await carregarDados();
    }
    return;
  }

  const card = event.target.closest('[data-room-id]');
  if (!card) return;
  const id = card.dataset.roomId;
  filtroSalaEl.value = filtroSalaEl.value === id ? '' : id;
  renderizarTudo();
});

tabelaBodyEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-cancelar-evento]');
  if (!btn) return;
  if (!window.confirm('Cancelar esta reserva confirmada e liberar a sala?')) return;

  btn.disabled = true;
  const resp = await apiFetch(`/api/eventos/${btn.dataset.cancelarEvento}`, { method: 'DELETE' });
  if (!resp) return;
  const dados = await resp.json();

  if (!resp.ok) {
    btn.disabled = false;
    showToast(dados.message || 'Não foi possível cancelar a reserva.');
    return;
  }

  showToast(dados.message || 'Reserva cancelada e sala liberada.');
  await carregarDados();
});

listaSolicitacoesEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-acao]');
  if (!btn) return;

  const { acao, id } = btn.dataset;
  if (acao === 'recusar' && !window.confirm('Recusar esta solicitação de reserva?')) return;

  btn.disabled = true;
  const resp = await apiFetch(`/api/solicitacoes-eventos/${id}/${acao}`, { method: 'PATCH' });
  if (!resp) return;
  const dados = await resp.json();

  if (!resp.ok) {
    btn.disabled = false;
    showToast(dados.message || 'Não foi possível atualizar a solicitação.');
    return;
  }

  showToast(dados.message || 'Solicitação atualizada.');
  await carregarDados();
});

document.querySelectorAll('#painel-solicitacoes .filter').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('#painel-solicitacoes .filter').forEach((f) => {
      const ativo = f === botao;
      f.classList.toggle('active', ativo);
      f.setAttribute('aria-selected', String(ativo));
    });
    filtroStatusAtual = botao.dataset.filtro;
    renderizarTudo();
  });
});

filtroDataEl.addEventListener('change', renderizarTudo);
filtroSalaEl.addEventListener('change', renderizarTudo);
filtroBuscaEl.addEventListener('input', renderizarTudo);

document.querySelector('#btn-hoje').addEventListener('click', () => {
  filtroDataEl.value = hojeIso();
  renderizarTudo();
});

document.querySelector('#btn-limpar-filtros').addEventListener('click', () => {
  filtroDataEl.value = '';
  filtroSalaEl.value = '';
  filtroBuscaEl.value = '';
  renderizarTudo();
});

document.querySelector('#recarregar').addEventListener('click', carregarDados);

setupMenu();
setupLogout();

(async function iniciar() {
  const usuario = await carregarUsuario();
  if (!usuario) return;

  usuarioAtual = usuario;
  configurarShell(usuario);
  resDataInput.value = hojeIso();
  await carregarDados();
})();
