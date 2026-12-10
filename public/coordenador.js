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
let solicitacoes = [];
let filtroAtual = 'pendente';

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

document.querySelectorAll('.filter').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((filtro) => {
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

  if (usuario.coordenador.id_curso === null) {
    window.location.href = '/coordenador-geral.html';
    return;
  }

  preencherShell(usuario);
  await carregarSolicitacoes();
})();
