(() => {
  let adminTab = 'atencion';
  let techFilter = 'activos';
  let techSearch = '';

  function renderAdminDashboard() {
    const { servicios, clientes, equipos, tecnicos, actividad } = Store.db;
    const pendientes = servicios.filter(s => ESTADOS_GRUPO.PENDIENTES.includes(s.estado));
    const enProceso = servicios.filter(s => ESTADOS_GRUPO.EN_PROCESO.includes(s.estado));
    const terminados = servicios.filter(s => s.estado === 'Terminado');
    const entregados = servicios.filter(s => s.estado === 'Entregado');
    const finalizados = servicios.filter(s => ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));
    const ingresos = finalizados.reduce((a, s) => a + (Number(s.valor) || 0), 0);
    const ticketProm = finalizados.length ? ingresos / finalizados.length : 0;

    const activosTec = tecnicos.filter(t => t.estado === 'Activo').length;
    const esperandoRep = servicios.filter(s => s.estado === 'Esperando repuesto').length;
    const sinDiag = pendientes.filter(s => !s.diagnostico).length;

    $('#content').innerHTML = `
      <div class="page-intro">
        <div>
          <h2>Resumen operativo</h2>
          <p>Estado general del taller, atención de equipos y flujo de reparaciones.</p>
        </div>
        <div class="actions">
          <a class="btn" href="equipos.html">Ver equipos</a>
          <a class="btn primary" href="servicios.html?nuevo=1">+ Registrar servicio</a>
        </div>
      </div>

      <section class="grid stats">
        ${statCard('Servicios pendientes', pendientes.length, 'clock', `${sinDiag} pendientes de diagnóstico`, true)}
        ${statCard('En reparación', enProceso.length, 'servicios', `${esperandoRep} esperando repuesto`)}
        ${statCard('Equipos terminados', finalizados.length, 'check', `${terminados.length} listos · ${entregados.length} entregados`)}
        ${statCard('Ingresos', money(ingresos), 'reportes', `Promedio ${money(ticketProm)} por orden`)}
      </section>

      <section class="resource-strip" aria-label="Indicadores de recursos">
        <div class="resource-metrics">
          <div class="resource-item"><span>Clientes registrados:</span><strong>${clientes.length}</strong></div>
          <div class="resource-item"><span>Técnicos activos:</span><strong>${activosTec} / ${tecnicos.length}</strong></div>
          <div class="resource-item"><span>Equipos en sistema:</span><strong>${equipos.length}</strong></div>
        </div>
        <div class="actions">
          <a class="btn sm" href="clientes.html">Clientes</a>
          <a class="btn sm" href="tecnicos.html">Técnicos</a>
          <a class="btn sm" href="usuarios.html">Usuarios</a>
        </div>
      </section>

      <section class="grid admin-split">
        <article class="card">
          <div class="card-head">
            <h2>Seguimiento de equipos y servicios</h2>
            <div class="segmented" id="adminTabs">
              <button type="button" class="seg-btn${adminTab === 'atencion' ? ' active' : ''}" data-tab="atencion">Requieren atención</button>
              <button type="button" class="seg-btn${adminTab === 'proceso' ? ' active' : ''}" data-tab="proceso">En proceso</button>
              <button type="button" class="seg-btn${adminTab === 'finalizados' ? ' active' : ''}" data-tab="finalizados">Terminados / Entregados</button>
              <button type="button" class="seg-btn${adminTab === 'recientes' ? ' active' : ''}" data-tab="recientes">Recientes</button>
            </div>
          </div>
          <div id="adminTabla"></div>
        </article>

        <article class="card">
          <div class="card-head">
            <h2>Actividad reciente</h2>
            <a class="link" href="servicios.html">Ver todos</a>
          </div>
          <div id="adminActividad"></div>
        </article>
      </section>

      <section class="grid charts">
        <article class="card span2"><h2>Servicios por mes</h2><div id="chMes"></div></article>
        <article class="card"><h2>Estado de servicios</h2><div id="chEst"></div></article>
        <article class="card wide"><h2>Tipos de servicio</h2><div id="chTipo"></div></article>
      </section>`;

    renderAdminTabla();

    const actList = (actividad || []).slice(0, 7);
    $('#adminActividad').innerHTML = actList.length
      ? `<ul class="timeline">${actList.map(a => `
          <li class="timeline-item">
            <div class="timeline-meta"><span>${fmtDate(a.fecha)}${a.hora ? ` · ${esc(a.hora)}` : ''}</span><span>${esc(a.autor)}</span></div>
            <div class="timeline-title">${esc(a.accion)}</div>
            <p class="timeline-desc">${esc(a.detalle)}${a.servicioId ? ` · <button type="button" class="link" data-ver="${esc(a.servicioId)}">Abrir</button>` : ''}</p>
          </li>`).join('')}</ul>`
      : '<p class="empty">Sin movimientos recientes.</p>';

    const porMes = {};
    servicios.forEach(s => { const k = s.fecha.slice(0, 7); porMes[k] = (porMes[k] || 0) + 1; });
    const ks = Object.keys(porMes).sort().slice(-6);
    barChart($('#chMes'), ks.map(k => MESES[+k.slice(5) - 1]), ks.map(k => porMes[k]));
    estadoDonut($('#chEst'), servicios);
    hbars($('#chTipo'), TIPOS, contar(servicios, 'tipo', TIPOS));
  }

  function renderAdminTabla() {
    const all = Store.db.servicios.map(Q.vista).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
    let rows = all;
    if (adminTab === 'atencion') {
      const prioOrder = { Urgente: 0, Alta: 1, Media: 2, Baja: 3 };
      rows = all
        .filter(s => !ESTADOS_GRUPO.FINALIZADOS.includes(s.estado))
        .filter(s => ESTADOS_GRUPO.PENDIENTES.includes(s.estado) || s.estado === 'Esperando repuesto' || s.prioridad === 'Urgente' || s.prioridad === 'Alta')
        .sort((a, b) => (prioOrder[a.prioridad] ?? 2) - (prioOrder[b.prioridad] ?? 2) || b.fecha.localeCompare(a.fecha));
    } else if (adminTab === 'proceso') {
      rows = all.filter(s => ESTADOS_GRUPO.EN_PROCESO.includes(s.estado));
    } else if (adminTab === 'finalizados') {
      rows = all.filter(s => ESTADOS_GRUPO.FINALIZADOS.includes(s.estado)).slice(0, 8);
    } else {
      rows = all.slice(0, 8);
    }

    $('#adminTabla').innerHTML = table([
      ['Código', s => `<strong>${esc(s.id)}</strong>`],
      ['Equipo', s => `${esc(s.equipo)}<span class="cell-sub">${esc(s.cliente)}</span>`],
      ['Técnico', s => esc(s.tecnico)],
      ['Prioridad', s => prioBadge(s.prioridad)],
      ['Estado', s => badge(s.estado)],
      ['', btnVer]
    ], rows, 'No hay servicios en esta categoría.');
  }

  function renderTecnicoWorkspace(user) {
    const tec = user.tecnicoId ? Store.find('tecnicos', user.tecnicoId) : null;
    const nombreTec = tec ? tec.nombre : user.nombre;
    const especialidad = tec ? tec.especialidad : 'Servicio técnico';
    const params = new URLSearchParams(location.search);
    const soloHistorial = params.get('vista') === 'historial';

    const misServicios = Q.serviciosVisibles(user).map(Q.vista)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
    const pendientes = misServicios.filter(s => ESTADOS_GRUPO.PENDIENTES.includes(s.estado));
    const enProceso = misServicios.filter(s => ESTADOS_GRUPO.EN_PROCESO.includes(s.estado));
    const terminados = misServicios.filter(s => ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));

    $('#content').innerHTML = `
      <div class="page-intro">
        <div>
          <h2>Hola, ${esc(nombreTec)}</h2>
          <p>${esc(especialidad)}${tec ? ` · Código ${esc(tec.id)}` : ''} · Tienes ${pendientes.length} equipo(s) pendientes y ${enProceso.length} en proceso.</p>
        </div>
        <div class="actions">
          <a class="btn${!soloHistorial ? ' primary' : ''}" href="index.html">Trabajos asignados</a>
          <a class="btn${soloHistorial ? ' primary' : ''}" href="index.html?vista=historial">Historial realizado (${terminados.length})</a>
        </div>
      </div>

      <section class="grid stats">
        ${statCard('Trabajos asignados', misServicios.length, 'servicios', 'Total histórico asignado', true)}
        ${statCard('Equipos pendientes', pendientes.length, 'clock', 'Pendientes y recién asignados')}
        ${statCard('Equipos en proceso', enProceso.length, 'equipos', 'Diagnóstico, reparación o repuesto')}
        ${statCard('Equipos terminados', terminados.length, 'check', 'Reparaciones finalizadas')}
      </section>

      ${!soloHistorial ? `
      <section class="card">
        <div class="card-head">
          <h2>Trabajos asignados <small>(${misServicios.length - terminados.length} activos)</small></h2>
          <div class="segmented" id="techFilters">
            <button type="button" class="seg-btn${techFilter === 'activos' ? ' active' : ''}" data-tfilter="activos">Activos</button>
            <button type="button" class="seg-btn${techFilter === 'pendientes' ? ' active' : ''}" data-tfilter="pendientes">Pendientes</button>
            <button type="button" class="seg-btn${techFilter === 'proceso' ? ' active' : ''}" data-tfilter="proceso">En proceso</button>
            <button type="button" class="seg-btn${techFilter === 'todos' ? ' active' : ''}" data-tfilter="todos">Todos</button>
          </div>
        </div>
        <div class="toolbar">
          <input type="search" id="techSearch" value="${esc(techSearch)}" placeholder="Buscar por código S-xxx, cliente o equipo…" aria-label="Buscar trabajo asignado">
        </div>
        <div id="techJobsList"></div>
      </section>` : ''}

      <section class="card" id="historialSection">
        <div class="card-head">
          <h2>Historial de trabajos realizados <small>(${terminados.length})</small></h2>
        </div>
        <div id="techHistoryTable"></div>
      </section>`;

    if (!soloHistorial) {
      renderTechJobs(misServicios);
      $('#techSearch').addEventListener('input', e => {
        techSearch = e.target.value.toLowerCase();
        renderTechJobs(misServicios);
      });
    }

    $('#techHistoryTable').innerHTML = table([
      ['Código', s => `<strong>${esc(s.id)}</strong>`],
      ['Cliente', s => esc(s.cliente)],
      ['Equipo y modelo', s => `${esc(s.equipo)}<span class="cell-sub">${esc(s.equipoTipo)}</span>`],
      ['Diagnóstico', s => esc(s.diagnostico || '—')],
      ['Solución aplicada', s => esc(s.solucion || '—')],
      ['Finalizado', s => fmtDate(s.fechaFin || s.fecha)],
      ['Estado', s => badge(s.estado)],
      ['', btnVer]
    ], terminados, 'Aún no registras trabajos finalizados.');
  }

  function renderTechJobs(misServicios) {
    let rows = misServicios;
    if (techFilter === 'activos') {
      rows = rows.filter(s => !ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));
    } else if (techFilter === 'pendientes') {
      rows = rows.filter(s => ESTADOS_GRUPO.PENDIENTES.includes(s.estado));
    } else if (techFilter === 'proceso') {
      rows = rows.filter(s => ESTADOS_GRUPO.EN_PROCESO.includes(s.estado));
    }

    if (techSearch) {
      rows = rows.filter(s => `${s.id} ${s.cliente} ${s.equipo} ${s.problema} ${s.estado}`.toLowerCase().includes(techSearch));
    }

    const host = $('#techJobsList');
    if (!rows.length) {
      host.innerHTML = '<p class="empty">No tienes trabajos que coincidan con este filtro.</p>';
      return;
    }

    host.innerHTML = `<div class="tech-jobs-grid">${rows.map(s => `
      <article class="job-card">
        <div class="job-card-head">
          <div>
            <span class="job-code">${esc(s.id)} · ${esc(s.tipo)}</span>
            <h3 class="job-title">${esc(s.equipo)}</h3>
            <div class="job-client">Cliente: ${esc(s.cliente)} · ${esc(s.equipoTipo)}</div>
          </div>
          ${badge(s.estado)}
        </div>
        <div class="job-problem">
          <strong>Problema reportado</strong>
          ${esc(s.problema)}
        </div>
        ${s.diagnostico ? `<div class="job-problem"><strong>Diagnóstico actual</strong>${esc(s.diagnostico)}</div>` : ''}
        <div class="job-meta">
          <span>Recepción: ${fmtDate(s.fecha)}</span>
          ${prioBadge(s.prioridad)}
        </div>
        <div class="job-foot">
          <span class="muted" style="font-size:0.8rem">${s.solucion ? 'Solución documentada' : 'Pendiente de cierre técnico'}</span>
          <button type="button" class="btn primary sm" data-ver="${esc(s.id)}">Gestionar trabajo</button>
        </div>
      </article>`).join('')}</div>`;
  }

  $('#content').addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      adminTab = tabBtn.dataset.tab;
      $('#adminTabs').querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === tabBtn));
      renderAdminTabla();
      return;
    }
    const tfBtn = e.target.closest('[data-tfilter]');
    if (tfBtn) {
      techFilter = tfBtn.dataset.tfilter;
      $('#techFilters').querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === tfBtn));
      const user = Auth.currentUser();
      if (user) {
        const mis = Q.serviciosVisibles(user).map(Q.vista).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
        renderTechJobs(mis);
      }
    }
  });

  function render() {
    const user = Auth.currentUser();
    if (!user) return;
    if (user.rol === 'admin') renderAdminDashboard();
    else renderTecnicoWorkspace(user);
  }

  App.render = render;
  render();
})();
