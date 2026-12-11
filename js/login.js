(() => {
  if (Auth.currentUser()) {
    location.href = 'index.html';
    return;
  }

  const form = document.getElementById('loginForm');
  const userInput = document.getElementById('loginUser');
  const passInput = document.getElementById('loginPass');
  const toggleBtn = document.getElementById('togglePass');
  const eyeIcon = document.getElementById('eyeIcon');
  const errorBox = document.getElementById('loginError');
  const demoContainer = document.getElementById('demoAccounts');

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.add('show');
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.remove('show');
  }

  toggleBtn.addEventListener('click', () => {
    const show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    toggleBtn.setAttribute('aria-pressed', String(show));
    eyeIcon.innerHTML = show
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  });

  [userInput, passInput].forEach(el => el.addEventListener('input', clearError));

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearError();
    const res = Auth.login(userInput.value, passInput.value);
    if (!res.ok) {
      showError(res.error);
      passInput.focus();
      return;
    }

    const loader = document.createElement('div');
    loader.className = 'brand-loader show';
    loader.innerHTML = '<div class="brand-loader-box"><img src="assets/brand/logo-sidebar.png" alt="ER Services"><div class="brand-loader-bar"><span></span></div></div>';
    document.body.appendChild(loader);

    setTimeout(() => {
      location.href = 'index.html';
    }, 260);
  });

  function renderDemoAccounts() {
    const usuarios = Store.db.usuarios || [];
    demoContainer.innerHTML = usuarios.map(u => {
      const roleTxt = u.rol === 'admin' ? 'Administrador' : 'Técnico';
      const statusTxt = u.activo ? '' : ' · Inactiva';
      const hint = u.demoPassHint || (u.rol === 'admin' ? 'admin123' : 'tecnico123');
      return `<button type="button" class="demo-acc-btn" data-user="${esc(u.username)}" data-pass="${esc(hint)}">
        <span><strong>${esc(u.nombre)}</strong> <span class="muted">(${roleTxt}${statusTxt})</span></span>
        <code>${esc(u.username)} / ${esc(hint)}</code>
      </button>`;
    }).join('');
  }

  demoContainer.addEventListener('click', e => {
    const btn = e.target.closest('[data-user]');
    if (!btn) return;
    userInput.value = btn.dataset.user;
    passInput.value = btn.dataset.pass;
    clearError();
    userInput.focus();
  });

  renderDemoAccounts();
})();
