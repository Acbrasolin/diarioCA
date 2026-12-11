(function () {
  const token = localStorage.getItem('token');

  if (!token) {
    window.location.href = '/login.html';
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
    const corpoFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

    let resp;

    try {
      resp = await fetch(url, {
        ...options,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.body && !corpoFormData ? { 'Content-Type': 'application/json' } : {}),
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

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));
  }

  function formatarData(iso) {
    if (!iso) {
      return '—';
    }

    const [ano, mes, dia] = String(iso).split('-');

    return ano && mes && dia ? `${dia}/${mes}/${ano}` : String(iso);
  }

  function nomeExibicao(usuario) {
    return (usuario?.email || '').split('@')[0] || 'Usuário';
  }

  function iniciais(usuario) {
    return nomeExibicao(usuario).slice(0, 2).toUpperCase();
  }

  function preencherShell(usuario) {
    const nome = nomeExibicao(usuario);

    document.querySelectorAll('.avatar').forEach((el) => {
      el.textContent = iniciais(usuario);
    });

    const profileNome = document.querySelector('.profile-info b');
    if (profileNome) {
      profileNome.textContent = usuario.email;
    }

    const profileCargo = document.querySelector('.profile-info small');
    if (profileCargo) {
      profileCargo.textContent = usuario.coordenador?.id_curso
        ? 'Coordenador de curso'
        : 'Coordenador geral';
    }

    const topNome = document.querySelector('.top-user b');
    if (topNome) {
      topNome.textContent = nome;
    }

    const topCargo = document.querySelector('.top-user small');
    if (topCargo) {
      topCargo.textContent = usuario.cargo?.descritivo || 'Coordenação';
    }

    const school = document.querySelector('.school-chip span:nth-child(2)');
    if (school) {
      school.innerHTML = `${escapeHtml(usuario.coordenador?.etec?.descritivo || 'ETEC')}<small>${escapeHtml(usuario.coordenador?.curso?.descritivo || 'Coordenação')}</small>`;
    }
  }

  function showToast(message) {
    const toast = document.querySelector('#toast');
    if (!toast) {
      return;
    }

    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  function setupMenu() {
    document.querySelector('#menu-toggle')?.addEventListener('click', () => {
      document.querySelector('#sidebar')?.classList.toggle('open');
    });

    document.querySelectorAll('.nav-item[href]').forEach((link) => {
      link.addEventListener('click', () => {
        document.querySelector('#sidebar')?.classList.remove('open');
      });
    });
  }

  function setupLogout() {
    document.querySelector('#logout-btn')?.addEventListener('click', async () => {
      await apiFetch('/api/logout', { method: 'POST' });
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      window.location.href = '/login.html';
    });
  }

  async function carregarUsuario() {
    const resp = await apiFetch('/api/me');

    if (!resp || !resp.ok) {
      return null;
    }

    return resp.json();
  }

  window.CoordCA = {
    apiFetch,
    escapeHtml,
    formatarData,
    nomeExibicao,
    iniciais,
    preencherShell,
    showToast,
    setupMenu,
    setupLogout,
    carregarUsuario,
  };
})();
