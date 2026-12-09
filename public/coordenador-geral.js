const {
  apiFetch,
  escapeHtml,
  preencherShell,
  showToast,
  setupMenu,
  setupLogout,
  carregarUsuario,
} = window.CoordCA;

const tabelaCorpo = document.querySelector('#tabela-coordenadores tbody');
const tabelaEl = document.querySelector('#tabela-coordenadores');
const vaziaEl = document.querySelector('#tabela-vazia');
const modalEl = document.querySelector('#modal-coordenador');
const cursoWrap = document.querySelector('#curso-wrap');
const selectEtec = document.querySelector('#nova-etec');
const selectCurso = document.querySelector('#novo-curso');
const selectTipo = document.querySelector('#novo-tipo');

let coordenadores = [];
let filtroAtual = 'todos';

function ehGeral(coordenador) {
  return coordenador.id_curso === null;
}

function tipoTag(coordenador) {
  return ehGeral(coordenador)
    ? '<span class="tipo-tag geral">Geral</span>'
    : '<span class="tipo-tag">De curso</span>';
}

function atualizarEstatisticas() {
  const gerais = coordenadores.filter(ehGeral).length;
  const etecs = new Set(coordenadores.map((c) => c.id_etec)).size;

  document.querySelector('#stat-total').textContent = coordenadores.length;
  document.querySelector('#stat-gerais').textContent = gerais;
  document.querySelector('#stat-curso').textContent = coordenadores.length - gerais;
  document.querySelector('#stat-etecs').textContent = etecs;

  document.querySelector('#count-todos').textContent = coordenadores.length;
  document.querySelector('#count-geral').textContent = gerais;
  document.querySelector('#count-curso').textContent = coordenadores.length - gerais;
}

function renderizar() {
  atualizarEstatisticas();

  const filtrados = coordenadores.filter((c) => {
    if (filtroAtual === 'geral') {
      return ehGeral(c);
    }

    if (filtroAtual === 'curso') {
      return !ehGeral(c);
    }

    return true;
  });

  tabelaCorpo.innerHTML = filtrados.map((coordenador) => `
    <tr>
      <td class="email">${escapeHtml(coordenador.usuario?.email || '—')}</td>
      <td>${tipoTag(coordenador)}</td>
      <td>${escapeHtml(coordenador.etec?.descritivo || '—')}</td>
      <td>${escapeHtml(coordenador.curso?.descritivo || '—')}</td>
    </tr>
  `).join('');

  tabelaEl.hidden = filtrados.length === 0;
  vaziaEl.hidden = filtrados.length > 0;
}

async function carregarCoordenadores() {
  const resp = await apiFetch('/api/coordenadores');

  if (!resp) {
    return;
  }

  if (resp.status === 403) {
    window.location.href = '/coordenador.html';
    return;
  }

  if (!resp.ok) {
    showToast('Não foi possível carregar os coordenadores.');
    return;
  }

  const dados = await resp.json();
  coordenadores = Array.isArray(dados) ? dados : [];
  renderizar();
}

function preencherSelect(select, itens, placeholder) {
  select.innerHTML = `<option value="">${placeholder}</option>`;

  itens.forEach((item) => {
    const option = document.createElement('option');
    option.value = item.id_etec ?? item.id_curso;
    option.textContent = item.descritivo;
    select.appendChild(option);
  });
}

async function carregarCatalogos() {
  const resp = await apiFetch('/api/coordenadores/catalogos');

  if (!resp || !resp.ok) {
    showToast('Não foi possível carregar ETECs e cursos.');
    return;
  }

  const dados = await resp.json();
  preencherSelect(selectEtec, dados.etecs || [], 'Selecione a ETEC');
  preencherSelect(selectCurso, dados.cursos || [], 'Selecione o curso');
}

function abrirModal() {
  modalEl.classList.add('open');
  modalEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.querySelector('#novo-email').focus();
}

function fecharModal() {
  modalEl.classList.remove('open');
  modalEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function alternarCurso() {
  const deCurso = selectTipo.value === 'curso';
  cursoWrap.hidden = !deCurso;
  selectCurso.required = deCurso;

  if (!deCurso) {
    selectCurso.value = '';
  }
}

document.querySelector('#abrir-cadastro').addEventListener('click', abrirModal);
document.querySelector('#modal-close').addEventListener('click', fecharModal);
document.querySelector('#recarregar').addEventListener('click', carregarCoordenadores);

modalEl.addEventListener('click', (event) => {
  if (event.target === modalEl) {
    fecharModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalEl.classList.contains('open')) {
    fecharModal();
  }
});

selectTipo.addEventListener('change', alternarCurso);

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

document.querySelector('#form-coordenador').addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.querySelector('#novo-email').value.trim();
  const senha = document.querySelector('#nova-senha').value;
  const senhaConfirmacao = document.querySelector('#nova-senha-conf').value;

  if (!/^[A-Za-z0-9._%+-]+@cps\.sp\.gov\.br$/i.test(email)) {
    showToast('Use um e-mail institucional @cps.sp.gov.br.');
    return;
  }

  if (senha.length < 6) {
    showToast('A senha deve ter no mínimo 6 caracteres.');
    return;
  }

  if (senha !== senhaConfirmacao) {
    showToast('As senhas não conferem.');
    return;
  }

  const deCurso = selectTipo.value === 'curso';

  const resp = await apiFetch('/api/coordenadores', {
    method: 'POST',
    body: JSON.stringify({
      email,
      senha,
      senha_confirmation: senhaConfirmacao,
      id_etec: selectEtec.value,
      id_curso: deCurso ? selectCurso.value : null,
    }),
  });

  if (!resp) {
    return;
  }

  const dados = await resp.json();

  if (!resp.ok) {
    const primeiroErro = dados.errors ? Object.values(dados.errors)[0][0] : null;
    showToast(primeiroErro || dados.message || 'Não foi possível cadastrar o coordenador.');
    return;
  }

  fecharModal();
  event.target.reset();
  alternarCurso();
  showToast(dados.message || 'Coordenador cadastrado e acesso liberado.');
  await carregarCoordenadores();
});

setupMenu();
setupLogout();
alternarCurso();

(async function iniciar() {
  const usuario = await carregarUsuario();

  if (!usuario) {
    return;
  }

  if (!usuario.coordenador) {
    window.location.href = '/index.html';
    return;
  }

  if (usuario.coordenador.id_curso !== null) {
    window.location.href = '/coordenador.html';
    return;
  }

  preencherShell(usuario);
  await Promise.all([carregarCatalogos(), carregarCoordenadores()]);
})();
