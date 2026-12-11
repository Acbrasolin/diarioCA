const {
  apiFetch,
  escapeHtml,
  formatarData,
  preencherShell,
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

const FILTROS = {
  pendente: STATUS.PENDENTE,
  aprovada: STATUS.APROVADO,
  recusada: STATUS.RECUSADO,
};

const listaEl = document.querySelector('#lista-solicitacoes');
const vaziaEl = document.querySelector('#lista-vazia');
const reclamacoesEl = document.querySelector('#coord-reclamacoes-list');
const reclamacoesVaziaEl = document.querySelector('#coord-reclamacoes-vazia');
const conversaDialogEl = document.querySelector('#coord-conversa-dialog');
const conversaHistoricoEl = document.querySelector('#coord-conversa-historico');
const conversaFormEl = document.querySelector('#coord-conversa-form');
const conversaRespostaEl = document.querySelector('#coord-conversa-resposta');
const conversaStatusEl = document.querySelector('#coord-conversa-status');
const conversaErroEl = document.querySelector('#coord-conversa-erro');
const conversaEnviarBtn = document.querySelector('#coord-conversa-enviar');
const calendarioDialogEl = document.querySelector('#coord-cal-dialog');
const calendarioFormEl = document.querySelector('#coord-cal-form');
const calendarioClasseFilterEl = document.querySelector('#coord-cal-class');
const calendarioClasseEl = document.querySelector('#coord-cal-event-class');
let solicitacoes = [];
let filtroAtual = 'pendente';
let reclamacoes = [];
let publicacoes = [];
let filtroReclamacaoAtual = 'pending';
let reclamacaoAtual = null;
let botaoConversaAtual = null;
let classesCoordenador = [];
let usuarioCoordenador = null;

const calState = {
  cursor: new Date(),
  selectedDate: new Date().toLocaleDateString('sv-SE'),
  filter: 'all',
  classId: '',
  pessoal: [],
  turma: [],
  escola: [],
};

function statusBadge(statusId) {
  const label = STATUS_LABELS[statusId] || 'Sem status';
  const classe = STATUS_CLASSES[statusId] || 'neutra';

  return `<span class="status-badge ${classe}">${label}</span>`;
}

function horario(solicitacao) {
  if (!solicitacao.hora_inicio) {
    return 'Dia todo';
  }

  const inicio = solicitacao.hora_inicio.slice(0, 5);
  const fim = solicitacao.hora_fim ? solicitacao.hora_fim.slice(0, 5) : null;

  return fim ? `${inicio} – ${fim}` : inicio;
}

function solicitacaoCard(solicitacao) {
  const pendente = solicitacao.id_status === STATUS.PENDENTE;
  const aluno = solicitacao.aluno?.usuario?.email || 'Aluno não identificado';
  const curso = solicitacao.aluno?.classe?.curso?.descritivo || solicitacao.classe?.curso?.descritivo || 'Turma';
  const sala = solicitacao.sala?.descritivo || 'Local a definir';
  const aprovador = solicitacao.coordenador?.usuario?.email;
  const rotuloAprovador = solicitacao.id_status === STATUS.RECUSADO ? 'Recusado por' : 'Aprovado por';

  return `
    <article class="coord-item">
      <div class="coord-item-body">
        <div class="coord-item-tags">
          <span class="tipo-tag">${escapeHtml(curso)}</span>
          ${statusBadge(solicitacao.id_status)}
        </div>
        <h3>${escapeHtml(solicitacao.titulo)}</h3>
        <p>${escapeHtml(solicitacao.descricao || 'Sem descrição adicional.')}</p>
        <div class="coord-meta">
          <span><b>Aluno</b> ${escapeHtml(aluno)}</span>
          <span><b>Data</b> ${formatarData(solicitacao.data_evento)}</span>
          <span><b>Horário</b> ${escapeHtml(horario(solicitacao))}</span>
          <span><b>Local</b> ${escapeHtml(sala)}</span>
          ${aprovador && !pendente ? `<span><b>${rotuloAprovador}</b> ${escapeHtml(aprovador)}</span>` : ''}
        </div>
      </div>
      ${pendente ? `
        <div class="coord-actions">
          <button class="action-button" type="button" data-acao="aprovar" data-id="${solicitacao.id_solicitacao_evento}">Aprovar</button>
          <button class="action-button danger" type="button" data-acao="recusar" data-id="${solicitacao.id_solicitacao_evento}">Recusar</button>
        </div>
      ` : ''}
    </article>
  `;
}

function atualizarEstatisticas() {
  const contar = (statusId) => solicitacoes.filter((s) => s.id_status === statusId).length;

  document.querySelector('#stat-total').textContent = solicitacoes.length;
  document.querySelector('#stat-pendentes').textContent = contar(STATUS.PENDENTE);
  document.querySelector('#stat-aprovadas').textContent = contar(STATUS.APROVADO);
  document.querySelector('#stat-recusadas').textContent = contar(STATUS.RECUSADO);

  document.querySelector('#count-pendente').textContent = contar(STATUS.PENDENTE);
  document.querySelector('#count-aprovada').textContent = contar(STATUS.APROVADO);
  document.querySelector('#count-recusada').textContent = contar(STATUS.RECUSADO);
  document.querySelector('#count-todas').textContent = solicitacoes.length;
}

function renderizar() {
  atualizarEstatisticas();

  const filtradas = filtroAtual === 'todas'
    ? solicitacoes
    : solicitacoes.filter((s) => s.id_status === FILTROS[filtroAtual]);

  listaEl.innerHTML = filtradas.map(solicitacaoCard).join('');
  vaziaEl.hidden = filtradas.length > 0;

  document.querySelector('#atualizado-em').textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function dataLocalISO(data = new Date()) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

function dataHoraCalendario(valor) {
  if (!valor) {
    return 'Dia todo';
  }

  return String(valor).slice(0, 5);
}

function eventosCalendarioCoordenador() {
  const eventos = [];

  calState.pessoal.forEach((evento) => {
    eventos.push({
      id: evento.id_calendario_evento,
      titulo: evento.titulo,
      descricao: evento.descricao,
      data: String(evento.data_evento).slice(0, 10),
      horaInicio: evento.hora_inicio ? String(evento.hora_inicio).slice(0, 5) : null,
      horaFim: evento.hora_fim ? String(evento.hora_fim).slice(0, 5) : null,
      origem: 'pessoal',
      turma: null,
      podeEditar: true,
    });
  });

  calState.turma.forEach((evento) => {
    const classe = evento.classe;
    const turma = [classe?.ano?.descritivo, classe?.curso?.sigla, classe?.periodo?.descritivo]
      .filter(Boolean)
      .join(' · ');
    eventos.push({
      id: evento.id_calendario_evento,
      titulo: evento.titulo,
      descricao: evento.descricao,
      data: String(evento.data_evento).slice(0, 10),
      horaInicio: evento.hora_inicio ? String(evento.hora_inicio).slice(0, 5) : null,
      horaFim: evento.hora_fim ? String(evento.hora_fim).slice(0, 5) : null,
      origem: 'turma',
      turma: turma || 'Turma / turno',
      idClasse: evento.id_classe,
      podeEditar: true,
    });
  });

  calState.escola.forEach((evento) => {
    const turma = evento.classe?.curso?.descritivo || null;
    eventos.push({
      id: evento.id_evento,
      titulo: evento.titulo,
      descricao: evento.descricao,
      data: String(evento.data_evento).slice(0, 10),
      horaInicio: evento.hora_inicio ? String(evento.hora_inicio).slice(0, 5) : null,
      horaFim: evento.hora_fim ? String(evento.hora_fim).slice(0, 5) : null,
      origem: 'escola',
      turma,
      podeEditar: false,
    });
  });

  return eventos.filter((evento) => calState.filter === 'all' || evento.origem === calState.filter);
}

function renderizarCalendarioCoordenador() {
  const year = calState.cursor.getFullYear();
  const month = calState.cursor.getMonth();
  const titulo = document.querySelector('#coord-cal-title');
  const grid = document.querySelector('#coord-cal-grid');
  const mes = new Date(year, month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  titulo.textContent = `${mes.charAt(0).toLocaleUpperCase('pt-BR')}${mes.slice(1)}`;

  const eventos = eventosCalendarioCoordenador();
  grid.replaceChildren();

  for (let diaVazio = 0; diaVazio < new Date(year, month, 1).getDay(); diaVazio++) {
    const vazio = document.createElement('div');
    vazio.className = 'calendar-day other-month';
    vazio.setAttribute('aria-hidden', 'true');
    grid.appendChild(vazio);
  }

  const hoje = dataLocalISO();
  const diasNoMes = new Date(year, month + 1, 0).getDate();
  for (let dia = 1; dia <= diasNoMes; dia++) {
    const data = `${year}-${String(month + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    const eventosDoDia = eventos.filter((evento) => evento.data === data);
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'calendar-day';
    botao.setAttribute('aria-label', `${new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR', { dateStyle: 'full' })}${eventosDoDia.length ? `, ${eventosDoDia.length} compromissos` : ''}`);
    if (data === hoje) {
      botao.classList.add('today');
    }
    if (data === calState.selectedDate) {
      botao.classList.add('selected');
    }

    const numero = document.createElement('span');
    numero.className = 'calendar-day-num';
    numero.textContent = String(dia);
    botao.appendChild(numero);

    if (eventosDoDia.length > 0) {
      const pontos = document.createElement('span');
      pontos.className = 'calendar-dots';
      eventosDoDia.slice(0, 5).forEach((evento) => {
        const ponto = document.createElement('span');
        ponto.className = `cal-dot ${evento.origem}`;
        ponto.setAttribute('aria-hidden', 'true');
        pontos.appendChild(ponto);
      });
      botao.appendChild(pontos);
    }

    botao.addEventListener('click', () => {
      calState.selectedDate = data;
      renderizarCalendarioCoordenador();
      renderizarDiaCalendarioCoordenador();
    });
    grid.appendChild(botao);
  }

  renderizarDiaCalendarioCoordenador();
}

function adicionarTexto(elementoPai, tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) {
    elemento.className = classe;
  }
  elemento.textContent = texto;
  elementoPai.appendChild(elemento);
  return elemento;
}

function renderizarDiaCalendarioCoordenador() {
  const lista = document.querySelector('#coord-cal-day-list');
  const titulo = document.querySelector('#coord-cal-day-title');
  const dataSelecionada = new Date(`${calState.selectedDate}T00:00:00`);
  titulo.textContent = dataSelecionada.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const eventos = eventosCalendarioCoordenador()
    .filter((evento) => evento.data === calState.selectedDate)
    .sort((a, b) => (a.horaInicio || '').localeCompare(b.horaInicio || ''));
  lista.replaceChildren();

  if (eventos.length === 0) {
    adicionarTexto(lista, 'p', '', 'Nenhum compromisso neste dia.');
    return;
  }

  eventos.forEach((evento) => {
    const card = document.createElement('article');
    card.className = 'cal-event-card';
    const cabecalho = document.createElement('div');
    cabecalho.className = 'cal-event-head';
    const tipo = { pessoal: 'Pessoal', turma: 'Turma / turno', escola: 'Escola' }[evento.origem];
    adicionarTexto(cabecalho, 'span', `type-label ${evento.origem === 'pessoal' ? 'public-label' : evento.origem === 'turma' ? 'class-label' : ''}`, tipo);
    const horario = evento.horaInicio
      ? `${evento.horaInicio}${evento.horaFim ? ` – ${evento.horaFim}` : ''}`
      : 'Dia todo';
    adicionarTexto(cabecalho, 'small', '', horario);
    card.appendChild(cabecalho);
    adicionarTexto(card, 'strong', '', evento.titulo);
    if (evento.turma) {
      adicionarTexto(card, 'small', 'calendar-event-class', evento.turma);
    }
    if (evento.descricao) {
      adicionarTexto(card, 'p', '', evento.descricao);
    }

    if (evento.podeEditar) {
      const acoes = document.createElement('div');
      acoes.className = 'cal-event-actions';
      const editar = document.createElement('button');
      editar.type = 'button';
      editar.textContent = 'Editar';
      editar.addEventListener('click', () => abrirModalCalendarioCoordenador(evento));
      const excluir = document.createElement('button');
      excluir.type = 'button';
      excluir.className = 'danger';
      excluir.textContent = 'Excluir';
      excluir.addEventListener('click', async () => {
        const resp = await apiFetch(`/api/calendario/${evento.id}`, { method: 'DELETE' });
        if (!resp) {
          return;
        }
        const dados = await resp.json();
        if (!resp.ok) {
          showToast(dados.message || 'Não foi possível remover o compromisso.');
          return;
        }
        showToast(dados.message || 'Compromisso removido.');
        await carregarCalendarioCoordenador();
      });
      acoes.append(editar, excluir);
      card.appendChild(acoes);
    }

    lista.appendChild(card);
  });
}

async function carregarClassesCoordenador() {
  const resp = await apiFetch('/api/cadastro/classes');
  if (!resp || !resp.ok) {
    return;
  }

  const todasClasses = await resp.json();
  const etecId = usuarioCoordenador?.coordenador?.id_etec;
  classesCoordenador = todasClasses.filter((classe) => !etecId || Number(classe.id_etec) === Number(etecId));

  [calendarioClasseFilterEl, calendarioClasseEl].forEach((select, index) => {
    const opcaoInicial = index === 0 ? 'Todas as turmas' : 'Selecione uma turma';
    select.replaceChildren(new Option(opcaoInicial, ''));
    classesCoordenador.forEach((classe) => {
      const nome = [classe.ano?.descritivo, classe.curso?.sigla, classe.periodo?.descritivo]
        .filter(Boolean)
        .join(' · ');
      select.add(new Option(nome || classe.curso?.descritivo || `Turma ${classe.id_classe}`, String(classe.id_classe)));
    });
  });
}

async function carregarCalendarioCoordenador() {
  const query = calState.classId ? `?id_classe=${encodeURIComponent(calState.classId)}` : '';
  const resp = await apiFetch(`/api/calendario${query}`);
  if (!resp || !resp.ok) {
    return;
  }

  const dados = await resp.json();
  calState.pessoal = dados.pessoal || [];
  calState.turma = dados.turma || [];
  calState.escola = dados.eventos_escola || [];
  renderizarCalendarioCoordenador();
}

function atualizarCampoTurmaCalendario() {
  const mostrar = document.querySelector('#coord-cal-type').value === 'turma';
  document.querySelector('#coord-cal-class-label').hidden = !mostrar;
  calendarioClasseEl.hidden = !mostrar;
  calendarioClasseEl.required = mostrar;
}

function abrirModalCalendarioCoordenador(evento = null) {
  const formulario = calendarioFormEl;
  formulario.reset();
  document.querySelector('#coord-cal-event-id').value = evento ? String(evento.id) : '';
  document.querySelector('#coord-cal-dialog-title').textContent = evento ? 'Editar compromisso' : 'Novo compromisso';
  document.querySelector('#coord-cal-type').value = evento?.origem || 'pessoal';
  document.querySelector('#coord-cal-type').disabled = Boolean(evento);
  document.querySelector('#coord-cal-title-input').value = evento?.titulo || '';
  document.querySelector('#coord-cal-date').value = evento?.data || calState.selectedDate;
  document.querySelector('#coord-cal-start').value = evento?.horaInicio || '';
  document.querySelector('#coord-cal-end').value = evento?.horaFim || '';
  document.querySelector('#coord-cal-description').value = evento?.descricao || '';
  calendarioClasseEl.disabled = Boolean(evento);
  calendarioClasseEl.value = evento?.origem === 'turma' ? String(evento.idClasse || calState.classId || '') : '';
  document.querySelector('#coord-cal-erro').hidden = true;
  atualizarCampoTurmaCalendario();
  calendarioDialogEl.showModal();
  document.querySelector('#coord-cal-title-input').focus();
}

async function salvarCalendarioCoordenador(event) {
  event.preventDefault();
  const tipo = document.querySelector('#coord-cal-type').value;
  const id = document.querySelector('#coord-cal-event-id').value;
  const respostaErro = document.querySelector('#coord-cal-erro');
  respostaErro.hidden = true;
  const payload = {
    tipo,
    titulo: document.querySelector('#coord-cal-title-input').value.trim(),
    data_evento: document.querySelector('#coord-cal-date').value,
    hora_inicio: document.querySelector('#coord-cal-start').value || null,
    hora_fim: document.querySelector('#coord-cal-end').value || null,
    descricao: document.querySelector('#coord-cal-description').value.trim() || null,
    id_classe: tipo === 'turma' ? Number(calendarioClasseEl.value) : null,
  };

  const botao = calendarioFormEl.querySelector('[type="submit"]');
  botao.disabled = true;
  const resp = await apiFetch(id ? `/api/calendario/${id}` : '/api/calendario', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify(payload),
  });
  botao.disabled = false;
  if (!resp) {
    return;
  }

  const dados = await resp.json();
  if (!resp.ok) {
    respostaErro.textContent = dados.errors ? Object.values(dados.errors)[0][0] : (dados.message || 'Não foi possível salvar o compromisso.');
    respostaErro.hidden = false;
    respostaErro.focus();
    return;
  }

  calendarioDialogEl.close();
  calState.selectedDate = payload.data_evento;
  if (tipo === 'turma' && payload.id_classe) {
    calState.classId = String(payload.id_classe);
    calendarioClasseFilterEl.value = calState.classId;
  }
  showToast(id ? 'Compromisso atualizado.' : 'Compromisso salvo.');
  await carregarCalendarioCoordenador();
}

async function carregarSolicitacoes() {
  const resp = await apiFetch('/api/solicitacoes-eventos');

  if (!resp) {
    return;
  }

  if (!resp.ok) {
    showToast('Não foi possível carregar as solicitações.');
    return;
  }

  const dados = await resp.json();
  solicitacoes = Array.isArray(dados) ? dados : [];
  renderizar();
}

async function responderSolicitacao(id, acao) {
  if (acao === 'recusar' && !window.confirm('Recusar esta solicitação? O aluno será notificado.')) {
    return;
  }

  const resp = await apiFetch(`/api/solicitacoes-eventos/${id}/${acao}`, { method: 'PATCH' });

  if (!resp) {
    return;
  }

  const dados = await resp.json();

  if (!resp.ok) {
    showToast(dados.message || 'Não foi possível concluir a ação.');
    return;
  }

  const solicitacao = solicitacoes.find((s) => String(s.id_solicitacao_evento) === String(id));
  if (solicitacao) {
    solicitacao.id_status = acao === 'aprovar' ? STATUS.APROVADO : STATUS.RECUSADO;
    if (dados.solicitacao?.coordenador) {
      solicitacao.coordenador = dados.solicitacao.coordenador;
    }
  }

  renderizar();
  showToast(dados.message || 'Solicitação atualizada.');
}

function reclamacaoEhEncerrada(reclamacao) {
  return [STATUS.RECUSADO, STATUS.CANCELADO, STATUS.CONCLUIDO].includes(Number(reclamacao.id_status));
}

function reclamacaoPassaNoFiltro(reclamacao) {
  if (filtroReclamacaoAtual === 'pending') {
    return Number(reclamacao.id_status) === STATUS.PENDENTE;
  }
  if (filtroReclamacaoAtual === 'progress') {
    return Number(reclamacao.id_status) === STATUS.APROVADO;
  }
  if (filtroReclamacaoAtual === 'closed') {
    return reclamacaoEhEncerrada(reclamacao);
  }
  return true;
}

function dataHoraReclamacao(valor) {
  if (!valor) {
    return '—';
  }
  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]} às ${match[4]}:${match[5]}` : String(valor);
}

function reclamacaoCard(reclamacao) {
  const statusId = Number(reclamacao.id_status);
  const status = STATUS_LABELS[statusId] || reclamacao.status?.descritivo || 'Pendente';
  const statusClass = STATUS_CLASSES[statusId] || 'neutra';
  const categoria = reclamacao.categoria?.descritivo || 'Atendimento';
  const aluno = reclamacao.usuario?.email || 'Aluno não identificado';
  const podeResponder = [STATUS.PENDENTE, STATUS.APROVADO].includes(statusId);
  const respostaHtml = reclamacao.resposta
    ? `<p><b>Resposta da coordenação:</b> ${escapeHtml(reclamacao.resposta)}</p>`
    : '<p>Aguardando retorno da coordenação.</p>';

  return `
    <article class="coord-item">
      <div class="coord-item-body">
        <div class="coord-item-tags">
          <span class="tipo-tag">${escapeHtml(categoria)}</span>
          <span class="status-badge ${statusClass}">${escapeHtml(status)}</span>
        </div>
        <h3>${escapeHtml(reclamacao.descricao)}</h3>
        ${respostaHtml}
        <div class="coord-meta">
          <span><b>Aluno</b> ${escapeHtml(aluno)}</span>
          <span><b>Enviada</b> ${escapeHtml(dataHoraReclamacao(reclamacao.data_criacao))}</span>
          ${reclamacao.coordenador?.usuario?.email ? `<span><b>Responsável</b> ${escapeHtml(reclamacao.coordenador.usuario.email)}</span>` : ''}
        </div>
      </div>
      ${podeResponder ? `<div class="coord-actions"><button class="action-button" type="button" data-reclamacao-responder="${reclamacao.id_reclamacao}" aria-haspopup="dialog" aria-controls="coord-conversa-dialog">${statusId === STATUS.APROVADO ? 'Continuar conversa' : 'Responder'}</button></div>` : ''}
    </article>
  `;
}

function renderizarReclamacoes() {
  const pendentes = reclamacoes.filter((item) => Number(item.id_status) === STATUS.PENDENTE).length;
  const emAndamento = reclamacoes.filter((item) => Number(item.id_status) === STATUS.APROVADO).length;
  const encerradas = reclamacoes.filter(reclamacaoEhEncerrada).length;
  document.querySelector('#coord-count-pending').textContent = String(pendentes);
  document.querySelector('#coord-count-progress').textContent = String(emAndamento);
  document.querySelector('#coord-count-closed').textContent = String(encerradas);
  document.querySelector('#coord-count-all').textContent = String(reclamacoes.length);

  const filtradas = reclamacoes.filter(reclamacaoPassaNoFiltro);
  reclamacoesEl.innerHTML = filtradas.map(reclamacaoCard).join('');
  reclamacoesVaziaEl.hidden = filtradas.length > 0;
}

async function carregarReclamacoes() {
  const resp = await apiFetch('/api/reclamacoes');
  if (!resp || !resp.ok) {
    return;
  }
  const dados = await resp.json();
  reclamacoes = Array.isArray(dados.reclamacoes) ? dados.reclamacoes : [];
  renderizarReclamacoes();
}

function publicacaoCard(item) {
  const statusId = Number(item.id_status);
  const status = STATUS_LABELS[statusId] || item.status?.descritivo || 'Pendente';
  const statusClass = STATUS_CLASSES[statusId] || 'neutra';
  const aluno = item.aluno?.usuario?.email || 'Aluno não identificado';
  const rm = item.aluno?.rm ? `RM ${item.aluno.rm}` : '';
  const classe = item.aluno?.classe?.curso?.descritivo
    ? `${item.aluno.classe.ano?.descritivo || ''} · ${item.aluno.classe.curso.descritivo}`.trim()
    : '';
  const pendente = statusId === STATUS.PENDENTE;

  return `
    <article class="coord-item">
      <div class="coord-item-body">
        <div class="coord-item-tags">
          <span class="tipo-tag">Publicação no mural</span>
          <span class="status-badge ${statusClass}">${escapeHtml(status)}</span>
        </div>
        <h3>${escapeHtml(aluno)}</h3>
        <p>Solicitou autorização para publicar eventos no mural da escola.</p>
        <div class="coord-meta">
          <span><b>Turma</b> ${escapeHtml([rm, classe].filter(Boolean).join(' · ') || '—')}</span>
          <span><b>Solicitado em</b> ${escapeHtml(dataHoraReclamacao(item.data_solicitacao))}</span>
          ${item.data_resposta ? `<span><b>Respondido em</b> ${escapeHtml(dataHoraReclamacao(item.data_resposta))}</span>` : ''}
        </div>
      </div>
      ${pendente ? `
        <div class="coord-actions">
          <button class="action-button" type="button" data-publicacao-acao="aprovar" data-publicacao-id="${item.id_solicitacao}">Aprovar</button>
          <button class="action-button danger" type="button" data-publicacao-acao="recusar" data-publicacao-id="${item.id_solicitacao}">Recusar</button>
        </div>
      ` : ''}
    </article>
  `;
}

function renderizarPublicacoes() {
  const lista = document.querySelector('#coord-publicacoes-list');
  const vazia = document.querySelector('#coord-publicacoes-vazia');
  if (!lista || !vazia) {
    return;
  }
  lista.innerHTML = publicacoes.map(publicacaoCard).join('');
  vazia.hidden = publicacoes.length > 0;
}

async function carregarPublicacoes() {
  const resp = await apiFetch('/api/solicitacoes-publicacao');
  if (!resp || !resp.ok) {
    return;
  }
  publicacoes = await resp.json();
  if (!Array.isArray(publicacoes)) {
    publicacoes = [];
  }
  renderizarPublicacoes();
}

async function responderPublicacao(id, acao) {
  if (acao === 'recusar' && !window.confirm('Recusar este pedido de publicação? O aluno será notificado.')) {
    return;
  }

  const resp = await apiFetch(`/api/solicitacoes-publicacao/${id}/${acao}`, { method: 'PATCH' });
  if (!resp) {
    return;
  }

  const dados = await resp.json();
  if (!resp.ok) {
    showToast(dados.message || 'Não foi possível concluir a ação.');
    return;
  }

  showToast(dados.message || 'Pedido atualizado.');
  await carregarPublicacoes();
}

function adicionarMensagemReclamacao(rotulo, texto, classe, detalhe = '') {
  const mensagem = document.createElement('article');
  mensagem.className = `conversation-message ${classe}`;
  if (classe === 'student-message') {
    mensagem.tabIndex = -1;
  }
  adicionarTexto(mensagem, 'b', '', rotulo);
  adicionarTexto(mensagem, 'p', '', texto);
  if (detalhe) {
    adicionarTexto(mensagem, 'small', '', detalhe);
  }
  conversaHistoricoEl.appendChild(mensagem);
}

function abrirConversaReclamacao(reclamacao, botao) {
  reclamacaoAtual = reclamacao;
  botaoConversaAtual = botao;
  conversaFormEl.reset();
  conversaErroEl.hidden = true;
  conversaErroEl.textContent = '';
  conversaStatusEl.value = String(Number(reclamacao.id_status) === STATUS.APROVADO ? STATUS.APROVADO : STATUS.CONCLUIDO);
  conversaHistoricoEl.replaceChildren();
  const autor = reclamacao.usuario?.email || 'Aluno';
  const categoria = reclamacao.categoria?.descritivo || 'Atendimento';
  adicionarMensagemReclamacao('Mensagem do aluno', reclamacao.descricao, 'student-message', `${autor} · ${categoria} · ${dataHoraReclamacao(reclamacao.data_criacao)}`);
  if (reclamacao.resposta) {
    adicionarMensagemReclamacao('Resposta da coordenação', reclamacao.resposta, 'response-message', reclamacao.coordenador?.usuario?.email || 'Coordenação');
  }
  conversaDialogEl.showModal();
  conversaHistoricoEl.querySelector('.student-message')?.focus();
}

function mostrarErroConversa(mensagem) {
  conversaErroEl.textContent = mensagem;
  conversaErroEl.hidden = false;
  conversaErroEl.focus();
}

document.querySelectorAll('#coord-reclamacoes-filtros [data-complaint-filter]').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('#coord-reclamacoes-filtros [data-complaint-filter]').forEach((filtro) => {
      const ativo = filtro === botao;
      filtro.classList.toggle('active', ativo);
      filtro.setAttribute('aria-selected', String(ativo));
    });
    filtroReclamacaoAtual = botao.dataset.complaintFilter;
    renderizarReclamacoes();
  });
});

reclamacoesEl.addEventListener('click', (event) => {
  const botao = event.target.closest('[data-reclamacao-responder]');
  if (!botao) {
    return;
  }
  const reclamacao = reclamacoes.find((item) => String(item.id_reclamacao) === botao.dataset.reclamacaoResponder);
  if (reclamacao) {
    abrirConversaReclamacao(reclamacao, botao);
  }
});

document.querySelector('#coord-conversa-fechar').addEventListener('click', () => conversaDialogEl.close());
document.querySelector('#coord-conversa-cancelar').addEventListener('click', () => conversaDialogEl.close());
conversaDialogEl.addEventListener('close', () => {
  if (botaoConversaAtual?.isConnected) {
    botaoConversaAtual.focus();
  }
  botaoConversaAtual = null;
  reclamacaoAtual = null;
});

conversaFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!reclamacaoAtual) {
    mostrarErroConversa('Selecione uma conversa antes de responder.');
    return;
  }
  const resposta = conversaRespostaEl.value.trim();
  if (resposta.length < 3) {
    mostrarErroConversa('Escreva uma resposta com pelo menos 3 caracteres.');
    conversaRespostaEl.focus();
    return;
  }

  conversaEnviarBtn.disabled = true;
  conversaEnviarBtn.textContent = 'Enviando...';
  const resp = await apiFetch(`/api/reclamacoes/${reclamacaoAtual.id_reclamacao}/responder`, {
    method: 'PATCH',
    body: JSON.stringify({ resposta, id_status: Number(conversaStatusEl.value) }),
  });
  if (!resp) {
    conversaEnviarBtn.disabled = false;
    conversaEnviarBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
    return;
  }
  const dados = await resp.json();
  if (!resp.ok) {
    const erro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    mostrarErroConversa(erro || dados.message || 'Não foi possível enviar a resposta.');
    conversaEnviarBtn.disabled = false;
    conversaEnviarBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
    return;
  }

  conversaDialogEl.close();
  showToast(dados.message || 'Resposta enviada.');
  await carregarReclamacoes();
  conversaEnviarBtn.disabled = false;
  conversaEnviarBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
});

document.querySelectorAll('#solicitacoes .filter').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('#solicitacoes .filter').forEach((filtro) => {
      const ativo = filtro === botao;
      filtro.classList.toggle('active', ativo);
      filtro.setAttribute('aria-selected', String(ativo));
    });

    filtroAtual = botao.dataset.filtro;
    renderizar();
  });
});

listaEl.addEventListener('click', (event) => {
  const botao = event.target.closest('[data-acao]');

  if (!botao) {
    return;
  }

  botao.disabled = true;
  responderSolicitacao(botao.dataset.id, botao.dataset.acao);
});

document.querySelector('#recarregar').addEventListener('click', carregarSolicitacoes);
document.querySelector('#coord-reclamacoes-atualizar').addEventListener('click', carregarReclamacoes);

document.querySelector('#coord-publicacoes-atualizar')?.addEventListener('click', carregarPublicacoes);
document.querySelector('#coord-publicacoes-list')?.addEventListener('click', (event) => {
  const botao = event.target.closest('[data-publicacao-acao]');
  if (!botao) {
    return;
  }
  botao.disabled = true;
  responderPublicacao(botao.dataset.publicacaoId, botao.dataset.publicacaoAcao);
});

document.querySelector('#coord-cal-prev').addEventListener('click', () => {
  calState.cursor = new Date(calState.cursor.getFullYear(), calState.cursor.getMonth() - 1, 1);
  calState.selectedDate = dataLocalISO(calState.cursor);
  renderizarCalendarioCoordenador();
});

document.querySelector('#coord-cal-next').addEventListener('click', () => {
  calState.cursor = new Date(calState.cursor.getFullYear(), calState.cursor.getMonth() + 1, 1);
  calState.selectedDate = dataLocalISO(calState.cursor);
  renderizarCalendarioCoordenador();
});

document.querySelector('#coord-cal-today').addEventListener('click', () => {
  calState.cursor = new Date();
  calState.selectedDate = dataLocalISO();
  renderizarCalendarioCoordenador();
});

document.querySelectorAll('#coord-cal-filters [data-cal-filter]').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('#coord-cal-filters [data-cal-filter]').forEach((filtro) => {
      const ativo = filtro === botao;
      filtro.classList.toggle('active', ativo);
      filtro.setAttribute('aria-selected', String(ativo));
    });
    calState.filter = botao.dataset.calFilter;
    renderizarCalendarioCoordenador();
  });
});

calendarioClasseFilterEl.addEventListener('change', async () => {
  calState.classId = calendarioClasseFilterEl.value;
  await carregarCalendarioCoordenador();
});

document.querySelector('#coord-cal-new').addEventListener('click', () => abrirModalCalendarioCoordenador());
document.querySelector('#coord-cal-type').addEventListener('change', atualizarCampoTurmaCalendario);
document.querySelector('#coord-cal-fechar').addEventListener('click', () => calendarioDialogEl.close());
document.querySelector('#coord-cal-cancelar').addEventListener('click', () => calendarioDialogEl.close());
calendarioFormEl.addEventListener('submit', salvarCalendarioCoordenador);

document.querySelectorAll('.main-nav a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.main-nav a[href^="#"]').forEach((item) => item.classList.toggle('active', item === link));
    const rotulo = link.cloneNode(true);
    rotulo.querySelector('.nav-icon')?.remove();
    document.querySelector('.breadcrumb b').textContent = rotulo.textContent.trim();
  });
});

setupMenu();
setupLogout();

(async function iniciar() {
  const usuario = await carregarUsuario();

  if (!usuario) {
    return;
  }

  if (!usuario.coordenador) {
    window.location.href = '/index.html';
    return;
  }

  usuarioCoordenador = usuario;
  preencherShell(usuario);

  if (usuario.coordenador.id_curso === null) {
    const brand = document.querySelector('.brand');
    if (brand) {
      brand.href = '/coordenador-geral.html';
    }

    const nav = document.querySelector('.main-nav');
    if (nav) {
      const link = document.createElement('a');
      link.href = '/coordenador-geral.html';
      link.className = 'nav-item';
      link.innerHTML = '<span class="nav-icon">♜</span>Coordenadores';
      nav.prepend(link);
    }
  }

  await Promise.all([
    carregarSolicitacoes(),
    carregarReclamacoes(),
    carregarPublicacoes(),
    carregarClassesCoordenador(),
  ]);
  await carregarCalendarioCoordenador();

  if (window.location.hash) {
    document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
})();
