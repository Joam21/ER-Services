/* ==========================================================================
   ER Services — Shell Compartido, Control de Roles, Modales y Gráficos
   ========================================================================== */

const NAV_ADMIN = [
  ['index.html', 'Dashboard', 'dashboard', 'dashboard'],
  ['servicios.html', 'Servicios', 'servicios', 'servicios'],
  ['equipos.html', 'Equipos', 'equipos', 'equipos'],
  ['clientes.html', 'Clientes', 'clientes', 'clientes'],
  ['tecnicos.html', 'Técnicos', 'tecnicos', 'tecnicos'],
  ['usuarios.html', 'Usuarios', 'usuarios', 'usuarios'],
  ['reportes.html', 'Reportes', 'reportes', 'reportes']
];

const NAV_TECNICO = [
  ['index.html', 'Mi mesa de trabajo', 'dashboard', 'dashboard'],
  ['servicios.html', 'Mis servicios', 'servicios', 'servicios'],
  ['index.html?vista=historial', 'Historial de trabajos', 'historial', 'historial']
];

const ADMIN_ONLY_PAGES = ['clientes', 'equipos', 'tecnicos', 'usuarios', 'reportes'];

const ICONS = {
  dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  clientes: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9',
  equipos: 'M3 5h18v11H3zM8 20h8M12 16v4',
  servicios: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z',
  tecnicos: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  usuarios: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 12 0v1M19 8v6M22 11h-6',
  reportes: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  historial: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  menu: 'M3 6h18M3 12h18M3 18h18',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  check: 'M20 6L9 17l-5-5',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5v5l3 2'
};

const COLORS = {
  'Pendiente': '#F59E0B',
  'Asignado': '#00B4D8',
  'En diagnóstico': '#6366F1',
  'En reparación': '#0066FF',
  'Esperando repuesto': '#F43F5E',
  'Terminado': '#10B981',
  'Entregado': '#667085'
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const App = { render() {} };

const icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n] || ICONS.dashboard}"/></svg>`;
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(v) || 0);
const fmtDate = d => {
  if (!d || !d.includes('-')) return d || '—';
  const [y, m, dd] = d.split('-');
  return `${dd}/${m}/${y}`;
};

function badgeClass(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

const badge = e => `<span class="badge b-${badgeClass(e)}">${esc(e)}</span>`;
const prioBadge = p => `<span class="prio prio-${badgeClass(p || 'Media')}">${esc(p || 'Media')}</span>`;
const contar = (list, key, cats) => cats.map(c => list.filter(s => s[key] === c).length);

function initials(name) {
  return String(name || 'ER')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || '')
    .join('')
    .toUpperCase() || 'ER';
}

function showBrandLoader(durationMs = 380) {
  let loader = $('#brandLoader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'brandLoader';
    loader.className = 'brand-loader';
    loader.innerHTML = `<div class="brand-loader-box"><img src="assets/brand/logo-sidebar.png" alt="ER Services"><div class="brand-loader-bar"><span></span></div></div>`;
    document.body.appendChild(loader);
  }
  loader.classList.add('show');
  setTimeout(() => loader.classList.remove('show'), durationMs);
}

/* ---------- Protección de rutas e inicialización del layout ---------- */
function enforceAccess() {
  const page = document.body.dataset.page;
  if (page === 'login') return null;

  const user = Auth.currentUser();
  if (!user) {
    location.href = 'login.html';
    return null;
  }

  if (user.rol === 'tecnico' && ADMIN_ONLY_PAGES.includes(page)) {
    location.href = 'index.html?denegado=1';
    return null;
  }
  return user;
}

function initLayout() {
  const page = document.body.dataset.page;
  if (page === 'login') return;

  const user = enforceAccess();
  if (!user) return;

  const params = new URLSearchParams(location.search);
  const vista = params.get('vista');
  const navItems = user.rol === 'admin' ? NAV_ADMIN : NAV_TECNICO;
  const activeKey = (user.rol === 'tecnico' && page === 'dashboard' && vista === 'historial') ? 'historial' : page;
  const activeNav = navItems.find(n => n[2] === activeKey) || navItems[0];

  const roleLabel = user.rol === 'admin' ? 'Administrador' : 'Técnico';
  const tec = user.tecnicoId ? Store.find('tecnicos', user.tecnicoId) : null;

  $('#sidebar').innerHTML = `
    <div class="brand">
      <div class="brand-logo-wrap">
        <img src="assets/brand/logo-sidebar.png" alt="ER Services" class="brand-logo-img">
      </div>
      <div class="brand-text">
        <span class="brand-name">ER Services</span>
        <span class="brand-tagline">Tu equipo, en buenas manos</span>
      </div>
    </div>
    <span class="nav-label">${user.rol === 'admin' ? 'Gestión del taller' : 'Área técnica'}</span>
    <nav>
      ${navItems.map(([href, label, key, ic]) =>
        `<a href="${href}" class="${key === activeKey ? 'active' : ''}">${icon(ic)}<span>${label}</span></a>`
      ).join('')}
    </nav>
    <div class="sidebar-foot">
      <div class="session-pill">
        <span class="avatar ${user.rol === 'tecnico' ? 'tech' : ''}">${esc(initials(user.nombre))}</span>
        <div class="session-pill-info">
          <strong>${esc(user.nombre)}</strong>
          <span>${roleLabel}${tec ? ` · ${esc(tec.id)}` : ''}</span>
        </div>
      </div>
      <button type="button" class="btn-logout-side" id="logoutSidebarBtn">${icon('logout')}<span>Cerrar sesión</span></button>
    </div>`;

  const visibles = Q.serviciosVisibles(user);
  const pend = visibles.filter(s => !ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));

  $('#topbar').innerHTML = `
    <button class="icon-btn menu-btn" id="menuBtn" aria-label="Abrir menú">${icon('menu')}</button>
    <span class="topbar-brand-chip"><img src="assets/brand/logo-sidebar.png" alt="ER Services"></span>
    <div class="topbar-title-wrap">
      <h1>${esc(activeNav[1])}</h1>
      <p class="topbar-sub">${user.rol === 'admin' ? 'ER Services · Administración de Servicio Técnico' : `Mesa técnica · ${esc(tec ? tec.especialidad : user.nombre)}`}</p>
    </div>
    <button class="icon-btn" id="notifBtn" aria-label="Servicios por atender">${icon('bell')}<span class="dot">${pend.length}</span></button>
    <button class="user" id="userBtn">
      <span class="avatar ${user.rol === 'tecnico' ? 'tech' : ''}">${esc(initials(user.nombre))}</span>
      <span class="uname">${esc(user.nombre)}</span>
      <span class="role-chip">${roleLabel}</span>
    </button>`;

  $('#menuBtn').onclick = () => document.body.classList.toggle('nav-open');
  $('#logoutSidebarBtn').onclick = () => Auth.logout();

  $('#notifBtn').onclick = () => openModal(
    user.rol === 'admin' ? 'Servicios activos por atender' : 'Mis trabajos pendientes o en curso',
    pend.length
      ? `<ul class="notes">${pend.map(Q.vista).map(s =>
          `<li>
            <div><strong>${esc(s.id)}</strong> · ${esc(s.equipo)}<span class="cell-sub">${esc(s.cliente)} · ${fmtDate(s.fecha)}</span></div>
            <div class="actions">${badge(s.estado)}<button class="btn sm" data-ver="${esc(s.id)}">Abrir</button></div>
          </li>`).join('')}</ul>`
      : '<p class="empty">No tienes servicios pendientes en este momento.</p>'
  );

  $('#userBtn').onclick = () => {
    const resetBtnHtml = user.rol === 'admin'
      ? '<button class="btn danger" id="resetDemoBtn">Restablecer datos demo</button>'
      : '';
    openModal('Sesión activa', `
      <dl class="detail">
        <dt>Nombre</dt><dd>${esc(user.nombre)}</dd>
        <dt>Usuario</dt><dd>@${esc(user.username)} (${esc(user.correo)})</dd>
        <dt>Rol</dt><dd><span class="badge b-rol-${esc(user.rol)}">${roleLabel}</span></dd>
        ${tec ? `<dt>Técnico vinculado</dt><dd>${esc(tec.id)} · ${esc(tec.especialidad)}</dd>` : ''}
        <dt>Sede</dt><dd>Norte de Santander, Colombia</dd>
      </dl>
      <div class="alert-info">
        <strong>Entorno de prototipo (localStorage):</strong> Las credenciales y permisos se simulan en el navegador para demostración de roles. No representa seguridad de producción.
      </div>
      <div class="form-actions" style="margin-top:16px">
        ${resetBtnHtml}
        <button class="btn ghost" data-close>Cerrar</button>
        <button class="btn primary" id="logoutModalBtn">Cerrar sesión</button>
      </div>`);
    $('#logoutModalBtn').onclick = () => Auth.logout();
    const rb = $('#resetDemoBtn');
    if (rb) rb.onclick = () => { if (confirm('¿Restablecer todos los datos a los valores iniciales de demostración?')) Store.reset(); };
  };

  if (params.get('denegado') === '1') {
    toast('Acceso restringido: esa sección es exclusiva del administrador.', 'error');
  }
}

function changed() {
  Store.save();
  initLayout();
  App.render();
}

/* ---------- Modales y avisos ---------- */
function openModal(title, html) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="overlay"><div class="modal" role="dialog" aria-modal="true"><header><h2>${title}</h2><button class="icon-btn" data-close aria-label="Cerrar">✕</button></header><div class="modal-body">${html}</div></div></div>`;
  root.onclick = e => {
    if (e.target.closest('[data-close]') || e.target.classList.contains('overlay')) closeModal();
  };
  return $('.modal-body', root);
}

const closeModal = () => {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
};

let toastTimer;
function toast(msg, type = 'ok') {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.className = type === 'error' ? 'show error' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.className = '';
  }, 3000);
}

/* ---------- Formularios ---------- */
const optHtml = (options, value = '') => '<option value="">Seleccione…</option>' + options.map(o => {
  const [v, l] = Array.isArray(o) ? o : [o, o];
  return `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(l)}</option>`;
}).join('');

function field(label, name, type = 'text', { options, value = '', required = true, placeholder = '' } = {}) {
  const req = required ? ' required' : '';
  const ph = placeholder ? ` placeholder="${esc(placeholder)}"` : '';
  const input = options
    ? `<select name="${esc(name)}"${req}>${optHtml(options, value)}</select>`
    : type === 'textarea'
      ? `<textarea name="${esc(name)}" rows="3"${req}${ph}>${esc(value)}</textarea>`
      : `<input name="${esc(name)}" type="${esc(type)}" value="${esc(value)}"${req}${ph}${type === 'number' ? ' min="0" step="1000"' : ''}>`;
  return `<label class="fld${type === 'textarea' ? ' full' : ''}">${label}${input}</label>`;
}

function openForm(title, fields, onSave) {
  const body = openModal(title, `<form class="form-grid">${fields.join('')}<div class="form-actions"><button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn primary">Guardar</button></div></form>`);
  const form = $('form', body);
  form.onsubmit = e => {
    e.preventDefault();
    onSave(Object.fromEntries(new FormData(form)));
    closeModal();
  };
  return form;
}

/* ---------- Tablas y Tarjetas ---------- */
function table(cols, rows, empty = 'Sin registros.') {
  if (!rows.length) return `<p class="empty">${empty}</p>`;
  return `<div class="table-wrap"><table><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const btnVer = s => `<button class="btn sm" data-ver="${esc(s.id)}">Gestionar</button>`;

const statCard = (l, v, i, sub, accent = false) => `
  <article class="card stat">
    <div class="stat-top">
      <small>${esc(l)}</small>
      <span class="stat-ic${accent ? ' accent' : ''}">${icon(i)}</span>
    </div>
    <strong>${v}</strong>
    ${sub ? `<em>${esc(sub)}</em>` : ''}
  </article>`;

/* ---------- Modal Completo de Servicio Técnico (Admin + Técnico) ---------- */
function showServicio(id) {
  const raw = Store.find('servicios', id);
  if (!raw) {
    toast('El servicio solicitado no existe.', 'error');
    return;
  }

  const user = Auth.currentUser();
  if (!Auth.canAccessService(raw)) {
    toast('Acceso denegado: solo puedes consultar o actualizar servicios asignados a ti.', 'error');
    return;
  }

  const s = Q.vista(raw);
  const isAdmin = user && user.rol === 'admin';
  const clienteLink = isAdmin
    ? `<a href="clientes.html?id=${esc(s.clienteId)}">${esc(s.cliente)}</a>`
    : esc(s.cliente);

  const infoRows = [
    ['Cliente', `${clienteLink}${s.clienteTel ? ` · <span class="muted">${esc(s.clienteTel)}</span>` : ''}`],
    ['Equipo', `${esc(s.equipo)} <span class="muted">(${esc(s.equipoTipo)} · Serie: ${esc(s.equipoSerie)})</span>`],
    ['Tipo de servicio', esc(s.tipo)],
    ['Fecha de ingreso', fmtDate(s.fecha)],
    ['Finalización', s.fechaFin ? fmtDate(s.fechaFin) : 'En curso'],
    ['Estado actual', `${badge(s.estado)} &nbsp; ${prioBadge(s.prioridad)}`],
    ['Valor estimado', money(s.valor)],
    ['Problema reportado', esc(s.problema)]
  ];

  const tecnicosActivos = Store.db.tecnicos.filter(t => t.estado === 'Activo' || t.id === raw.tecnicoId);
  const tecnicoControl = isAdmin
    ? `<label class="fld">Técnico asignado
         <select id="nuevoTecnico">
           ${tecnicosActivos.map(t => `<option value="${esc(t.id)}"${t.id === raw.tecnicoId ? ' selected' : ''}>${esc(t.nombre)} (${esc(t.id)})</option>`).join('')}
         </select>
       </label>`
    : `<label class="fld">Técnico asignado<input type="text" value="${esc(s.tecnico)}" disabled></label>`;

  const historialHtml = (raw.historial || []).length
    ? `<div class="service-history">
         <h4>Historial de la orden</h4>
         <ul class="timeline">
           ${raw.historial.map(h => `
             <li class="timeline-item">
               <div class="timeline-meta"><span>${fmtDate(h.fecha)} · ${esc(h.autor)}</span><span>${esc(h.estado)}</span></div>
               <p class="timeline-desc">${esc(h.detalle)}</p>
             </li>`).join('')}
         </ul>
       </div>`
    : '';

  openModal(`Orden de Servicio ${esc(s.id)}`, `
    <dl class="detail">${infoRows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <div class="service-work-box">
      <div class="form-grid">
        <label class="fld">Estado de la reparación
          <select id="nuevoEstado">
            ${ESTADOS.map(e => `<option value="${esc(e)}"${e === s.estado ? ' selected' : ''}>${esc(e)}</option>`).join('')}
          </select>
        </label>
        <label class="fld">Prioridad
          <select id="nuevaPrioridad">
            ${PRIORIDADES.map(p => `<option value="${esc(p)}"${p === (s.prioridad || 'Media') ? ' selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </label>
        ${tecnicoControl}
        <label class="fld full">Diagnóstico técnico
          <textarea id="diagnosticoInput" rows="2" placeholder="Registra la causa raíz o hallazgos de la revisión técnica…">${esc(raw.diagnostico || '')}</textarea>
        </label>
        <label class="fld full">Observaciones
          <textarea id="observacionesInput" rows="2" placeholder="Notas de seguimiento, repuestos pendientes o avisos al cliente…">${esc(raw.observaciones || '')}</textarea>
        </label>
        <label class="fld full">Solución aplicada
          <textarea id="solucionInput" rows="2" placeholder="Describe el trabajo realizado, cambios de piezas o pruebas finales…">${esc(raw.solucion || '')}</textarea>
        </label>
      </div>
      <div class="actions" style="margin-top:16px">
        <button type="button" class="btn ghost" data-close>Cerrar</button>
        ${raw.estado !== 'Terminado' && raw.estado !== 'Entregado'
          ? '<button type="button" class="btn success" id="btnFinalizarServicio">✓ Finalizar servicio</button>'
          : ''}
        <button type="button" class="btn primary" id="btnEstado">Guardar cambios</button>
      </div>
    </div>
    ${historialHtml}`);

  function guardarOrden(estadoOverride = null) {
    const payload = {
      estado: estadoOverride || $('#nuevoEstado').value,
      prioridad: $('#nuevaPrioridad').value,
      diagnostico: $('#diagnosticoInput').value,
      observaciones: $('#observacionesInput').value,
      solucion: $('#solucionInput').value
    };
    const selTec = $('#nuevoTecnico');
    if (selTec) payload.tecnicoId = selTec.value;

    const res = Store.actualizarServicioTecnico(raw.id, payload);
    if (!res.ok) {
      toast(res.error, 'error');
      return;
    }
    closeModal();
    changed();
    toast(estadoOverride === 'Terminado' ? `Servicio ${raw.id} marcado como Terminado` : `Orden ${raw.id} actualizada`);
  }

  $('#btnEstado').onclick = () => guardarOrden();
  const btnFin = $('#btnFinalizarServicio');
  if (btnFin) {
    btnFin.onclick = () => guardarOrden('Terminado');
  }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-ver]');
  if (b) showServicio(b.dataset.ver);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ---------- Gráficos SVG (sin librerías externas) ---------- */
function barChart(el, labels, values) {
  if (!el) return;
  const W = 520, H = 210, p = 28, max = Math.max(...values, 1), bw = (W - p * 2) / Math.max(values.length, 1);
  el.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Servicios por mes">` + values.map((v, i) => {
    const h = (H - p * 2) * v / max, x = p + i * bw + bw * 0.22, cx = x + bw * 0.28;
    return `<rect class="bar" x="${x}" y="${H - p - h}" width="${bw * 0.56}" height="${h}" rx="5"/><text class="lbl" x="${cx}" y="${H - p - h - 6}" text-anchor="middle">${v}</text><text class="lbl" x="${cx}" y="${H - 8}" text-anchor="middle">${labels[i]}</text>`;
  }).join('') + '</svg>';
}

function donut(el, labels, values, colors) {
  if (!el) return;
  const total = values.reduce((a, b) => a + b, 0), t = total || 1;
  let off = 0;
  const seg = values.map((v, i) => {
    const p = v / t * 100;
    const s = `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${colors[i]}" stroke-width="5.5" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${25 - off}"/>`;
    off += p;
    return s;
  }).join('');
  el.innerHTML = `<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="Distribución">${seg}<text class="tot" x="21" y="23.5" text-anchor="middle">${total}</text></svg><ul class="legend">${labels.map((l, i) => `<li><i style="background:${colors[i]}"></i><span>${esc(l)}</span><b>${values[i]}</b></li>`).join('')}</ul></div>`;
}

function hbars(el, labels, values) {
  if (!el) return;
  const max = Math.max(...values, 1);
  el.innerHTML = labels.map((l, i) => `<div class="hbar"><span>${esc(l)}</span><div class="track"><div class="fill" style="width:${values[i] / max * 100}%"></div></div><b>${values[i]}</b></div>`).join('');
}

const estadoDonut = (el, list) => {
  const cats = ESTADOS.filter(e => list.some(s => s.estado === e));
  const used = cats.length ? cats : ESTADOS;
  donut(el, used, contar(list, 'estado', used), used.map(e => COLORS[e] || '#0066FF'));
};

initLayout();
const scrimEl = $('.scrim');
if (scrimEl) scrimEl.onclick = () => document.body.classList.remove('nav-open');
