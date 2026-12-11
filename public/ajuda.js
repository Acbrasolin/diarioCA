const {
  apiFetch,
  escapeHtml,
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
  [STATUS.APROVADO]: 'Em andamento',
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

const faqBuscaEl = document.querySelector('#faq-busca');
const faqCards = [...document.querySelectorAll('#faq-lista .help-topic-card')];
const faqVazioEl = document.querySelector('#faq-vazio');

const selectCategoria = document.querySelector('#suporte-categoria');
const listaChamadosEl = document.querySelector('#lista-chamados');
const chamadosVazioEl = document.querySelector('#chamados-vazio');
const conversaDialogEl = document.querySelector('#conversa-dialog');
const conversaHistoricoEl = document.querySelector('#conversa-historico');
const conversaFormEl = document.querySelector('#form-resposta-conversa');
const conversaRespostaEl = document.querySelector('#conversa-resposta');
const conversaStatusEl = document.querySelector('#conversa-status');
const conversaErroEl = document.querySelector('#conversa-erro');
const enviarRespostaBtn = document.querySelector('#enviar-resposta');

let usuarioAtual = null;
let faqCatAtual = 'todas';
let chamados = [];
let reclamacaoEmResposta = null;
let botaoQueAbriuConversa = null;

function isCoordenador() {
  return Boolean(usuarioAtual?.coordenador);
}

function formatarDataHora(valor) {
  if (!valor) {
    return '—';
  }
  const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]} às ${match[4]}:${match[5]}`;
  }
  return String(valor);
}

function configurarShell(usuario) {
  const nome = nomeExibicao(usuario);
  const avatarTexto = iniciais(usuario);
  const coord = Boolean(usuario.coordenador);
  const geral = coord && usuario.coordenador.id_curso === null;

  document.querySelectorAll('.avatar').forEach((el) => {
    el.textContent = avatarTexto;
  });

  document.querySelector('.profile-info b').textContent = usuario.email;
  document.querySelector('.top-user b').textContent = nome;

  if (coord) {
    document.querySelector('.profile-info small').textContent = geral ? 'Coordenador geral' : 'Coordenador de curso';
    document.querySelector('.top-user small').textContent = usuario.cargo?.descritivo || 'Coordenação';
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
        <a href="/reservas.html" class="nav-item"><span class="nav-icon">⌑</span>Reservar espaço</a>
      `
      : `
        <a href="/coordenador.html" class="nav-item"><span class="nav-icon">▦</span>Eventos e solicitações</a>
        <a href="/reservas.html" class="nav-item"><span class="nav-icon">⌑</span>Reservar espaço</a>
      `;

    document.querySelector('#sidebar-quick-nav').innerHTML = `
      <a href="/ajuda.html" class="nav-item active"><span class="nav-icon">?</span>Ajuda e suporte</a>
    `;
  } else {
    const rm = usuario.aluno?.rm ? `Aluno · RM ${usuario.aluno.rm}` : 'Aluno';
    const etecNome = usuario.aluno?.classe?.etec?.descritivo || 'Etec Professor Camargo Aranha';
    const cursoNome = usuario.aluno?.classe?.curso?.descritivo || 'Portal escolar';
    document.querySelector('.profile-info small').textContent = rm;
    document.querySelector('.top-user small').textContent = usuario.cargo?.descritivo || 'Aluno';
    document.querySelector('#breadcrumb-root').textContent = 'Portal do aluno';
    document.querySelector('#brand-link').href = '/index.html';
    document.querySelector('#footer-back').href = '/index.html';
    document.querySelector('.school-chip span:nth-child(2)').innerHTML = `${escapeHtml(etecNome)}<small>${escapeHtml(cursoNome)}</small>`;
  }
}

function filtrarFaq() {
  const termo = faqBuscaEl.value.trim().toLowerCase();
  let visiveis = 0;

  faqCards.forEach((card) => {
    const catOk = faqCatAtual === 'todas' || card.dataset.cat === faqCatAtual;
    const texto = card.textContent.toLowerCase();
    const buscaOk = !termo || texto.includes(termo);
    const mostrar = catOk && buscaOk;
    card.hidden = !mostrar;
    if (mostrar) {
      visiveis++;
    }
  });

  faqVazioEl.hidden = visiveis > 0;
}

function renderizarChamados() {
  document.querySelector('#stat-chamados').textContent = String(chamados.length);
  chamadosVazioEl.hidden = chamados.length > 0;

  if (chamados.length === 0) {
    listaChamadosEl.innerHTML = '';
    return;
  }

  listaChamadosEl.innerHTML = chamados.map((item) => {
    const statusLabel = STATUS_LABELS[item.id_status] || item.status?.descritivo || 'Pendente';
    const statusClass = STATUS_CLASSES[item.id_status] || 'neutra';
    const categoria = item.categoria?.descritivo || 'Suporte';
    const autor = item.usuario?.email || usuarioAtual?.email || 'Usuário';
    const responsavel = item.coordenador?.usuario?.email;

    return `
      <article class="coord-item">
        <div class="coord-item-body">
          <div class="coord-item-tags">
            <span class="tipo-tag">${escapeHtml(categoria)}</span>
            <span class="status-badge ${statusClass}">${escapeHtml(statusLabel)}</span>
          </div>
          <h3>${escapeHtml(item.descricao)}</h3>
          ${item.resposta ? `<p><b>Resposta da escola:</b> ${escapeHtml(item.resposta)}</p>` : '<p>Aguardando retorno da coordenação.</p>'}
          ${item.arquivo_url ? `<p class="coord-attachment"><a href="${escapeHtml(item.arquivo_url)}" target="_blank" rel="noopener">📎 Ver documento anexado</a></p>` : ''}
          <div class="coord-meta">
            <span><b>Enviado por</b> ${escapeHtml(autor)}</span>
            <span><b>Data</b> ${escapeHtml(formatarDataHora(item.data_criacao))}</span>
            ${responsavel ? `<span><b>Respondido por</b> ${escapeHtml(responsavel)}</span>` : ''}
          </div>
        </div>
        ${isCoordenador() && item.id_status === STATUS.PENDENTE ? `
          <div class="coord-actions">
          <button type="button" class="action-button" data-responder="${item.id_reclamacao}" aria-haspopup="dialog" aria-controls="conversa-dialog">Responder</button>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');
}

async function carregarChamados() {
  const resp = await apiFetch('/api/reclamacoes');
  if (!resp || !resp.ok) {
    return;
  }

  const dados = await resp.json();
  chamados = Array.isArray(dados.reclamacoes) ? dados.reclamacoes : [];

  if (Array.isArray(dados.categorias)) {
    const atual = selectCategoria.value;
    selectCategoria.innerHTML = '<option value="">Selecione uma categoria</option>';
    dados.categorias.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = String(cat.id_categoria);
      opt.textContent = cat.descritivo;
      selectCategoria.appendChild(opt);
    });
    if (atual) {
      selectCategoria.value = atual;
    }
  }

  renderizarChamados();
}

document.querySelectorAll('[data-faq-cat]').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('[data-faq-cat]').forEach((f) => {
      const ativo = f === botao;
      f.classList.toggle('active', ativo);
      f.setAttribute('aria-selected', String(ativo));
    });
    faqCatAtual = botao.dataset.faqCat;
    filtrarFaq();
  });
});

faqBuscaEl.addEventListener('input', filtrarFaq);

document.querySelector('#form-suporte').addEventListener('submit', async (event) => {
  event.preventDefault();
  const idCategoria = selectCategoria.value;
  const descricao = document.querySelector('#suporte-descricao').value.trim();
  const arquivo = document.querySelector('#suporte-arquivo')?.files?.[0];

  const corpo = new FormData();
  corpo.append('id_categoria', idCategoria);
  corpo.append('descricao', descricao);
  if (arquivo) {
    corpo.append('arquivo', arquivo);
  }

  const resp = await apiFetch('/api/reclamacoes', {
    method: 'POST',
    body: corpo,
  });

  if (!resp) {
    return;
  }

  const dados = await resp.json();
  if (!resp.ok) {
    const erro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    showToast(erro || dados.message || 'Não foi possível enviar sua solicitação.');
    return;
  }

  event.target.reset();
  showToast('Mensagem enviada para atendimento!');
  await carregarChamados();
});

function adicionarBolhaConversa(rotulo, texto, classe, detalhe = '') {
  const bolha = document.createElement('article');
  bolha.className = `conversation-message ${classe}`;
  if (classe === 'student-message') {
    bolha.tabIndex = -1;
  }

  const titulo = document.createElement('b');
  titulo.textContent = rotulo;
  bolha.appendChild(titulo);

  const mensagem = document.createElement('p');
  mensagem.textContent = texto;
  bolha.appendChild(mensagem);

  if (detalhe) {
    const meta = document.createElement('small');
    meta.textContent = detalhe;
    bolha.appendChild(meta);
  }

  conversaHistoricoEl.appendChild(bolha);
}

function abrirConversa(reclamacao, botao) {
  reclamacaoEmResposta = reclamacao;
  botaoQueAbriuConversa = botao;
  conversaFormEl.reset();
  conversaStatusEl.value = String(STATUS.CONCLUIDO);
  conversaErroEl.hidden = true;
  conversaErroEl.textContent = '';
  conversaHistoricoEl.replaceChildren();

  const aluno = reclamacao.usuario?.email || 'Aluno';
  const categoria = reclamacao.categoria?.descritivo || 'Atendimento';
  const data = formatarDataHora(reclamacao.data_criacao);
  adicionarBolhaConversa('Mensagem do aluno', reclamacao.descricao, 'student-message', `${aluno} · ${categoria} · ${data}`);

  if (reclamacao.resposta) {
    const coordenador = reclamacao.coordenador?.usuario?.email || 'Coordenação';
    adicionarBolhaConversa('Resposta da coordenação', reclamacao.resposta, 'response-message', coordenador);
  }

  conversaDialogEl.showModal();
  conversaHistoricoEl.querySelector('.student-message')?.focus();
}

function exibirErroConversa(mensagem) {
  conversaErroEl.textContent = mensagem;
  conversaErroEl.hidden = false;
  conversaErroEl.focus();
}

listaChamadosEl.addEventListener('click', (event) => {
  const botao = event.target.closest('[data-responder]');
  if (!botao) {
    return;
  }

  const reclamacao = chamados.find((item) => String(item.id_reclamacao) === botao.dataset.responder);
  if (reclamacao) {
    abrirConversa(reclamacao, botao);
  }
});

document.querySelector('#fechar-conversa').addEventListener('click', () => conversaDialogEl.close());
document.querySelector('#cancelar-conversa').addEventListener('click', () => conversaDialogEl.close());

conversaDialogEl.addEventListener('close', () => {
  if (botaoQueAbriuConversa?.isConnected) {
    botaoQueAbriuConversa.focus();
  }
  botaoQueAbriuConversa = null;
  reclamacaoEmResposta = null;
});

conversaFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!reclamacaoEmResposta) {
    exibirErroConversa('Selecione uma conversa antes de responder.');
    return;
  }

  const resposta = conversaRespostaEl.value.trim();
  if (resposta.length < 3) {
    exibirErroConversa('Escreva uma resposta com pelo menos 3 caracteres.');
    conversaRespostaEl.focus();
    return;
  }

  enviarRespostaBtn.disabled = true;
  enviarRespostaBtn.textContent = 'Enviando...';
  conversaErroEl.hidden = true;

  const resp = await apiFetch(`/api/reclamacoes/${reclamacaoEmResposta.id_reclamacao}/responder`, {
    method: 'PATCH',
    body: JSON.stringify({
      resposta,
      id_status: Number(conversaStatusEl.value),
    }),
  });

  if (!resp) {
    enviarRespostaBtn.disabled = false;
    enviarRespostaBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
    return;
  }

  const dados = await resp.json();
  if (!resp.ok) {
    const erro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    exibirErroConversa(erro || dados.message || 'Não foi possível enviar a resposta.');
    enviarRespostaBtn.disabled = false;
    enviarRespostaBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
    return;
  }

  conversaDialogEl.close();
  showToast(dados.message || 'Resposta enviada com sucesso.');
  await carregarChamados();
  enviarRespostaBtn.disabled = false;
  enviarRespostaBtn.innerHTML = 'Enviar resposta <span aria-hidden="true">→</span>';
});
document.querySelector('#recarregar-chamados').addEventListener('click', carregarChamados);

setupMenu();
setupLogout();

(async function iniciar() {
  const usuario = await carregarUsuario();
  if (!usuario) {
    return;
  }

  usuarioAtual = usuario;
  configurarShell(usuario);
  await carregarChamados();

  if (window.location.hash === '#suporte-form') {
    const secao = document.querySelector('#suporte-form');
    secao?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => selectCategoria?.focus({ preventScroll: true }), 400);
  }
})();
