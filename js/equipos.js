(() => {
  const filtroCliente = new URLSearchParams(location.search).get('cliente') || '';
  let estadoGrupo = 'todos';

  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>Equipos registrados</h2>
        <p>Identifica rápidamente qué computadores están pendientes, en reparación, terminados o entregados.</p>
      </div>
      <button class="btn primary" id="nuevo">+ Registrar equipo</button>
    </div>

    <div class="toolbar">
      <input type="search" id="q" placeholder="Buscar por ID, cliente, marca, modelo o serie…" aria-label="Buscar equipo">
      <div class="segmented" id="eqStateTabs">
        <button type="button" class="seg-btn active" data-egroup="todos">Todos</button>
        <button type="button" class="seg-btn" data-egroup="pendientes">Pendientes</button>
        <button type="button" class="seg-btn" data-egroup="proceso">En proceso</button>
        <button type="button" class="seg-btn" data-egroup="terminados">Terminados</button>
        <button type="button" class="seg-btn" data-egroup="entregados">Entregados</button>
      </div>
    </div>

    <div id="chip"></div>
    <section class="card"><div id="lista"></div></section>`;

  function render() {
    const q = $('#q').value.toLowerCase();
    const c = Store.find('clientes', filtroCliente);
    $('#chip').innerHTML = c ? `<p class="chip">Cliente: ${esc(c.nombre)} · <a href="equipos.html">Quitar filtro</a></p>` : '';

    const rows = Store.db.equipos.filter(e => {
      if (filtroCliente && e.clienteId !== filtroCliente) return false;
      const cl = Store.find('clientes', e.clienteId);
      const est = Q.estadoEquipo(e.id);
      const grupo = Q.grupoEstado(est);
      if (estadoGrupo !== 'todos' && grupo !== estadoGrupo) return false;
      return `${e.id} ${cl ? cl.nombre : ''} ${e.marca} ${e.modelo} ${e.tipo} ${e.serie || ''} ${est}`.toLowerCase().includes(q);
    });

    $('#lista').innerHTML = table([
      ['ID', e => `<strong>${esc(e.id)}</strong>`],
      ['Cliente', e => {
        const cl = Store.find('clientes', e.clienteId);
        return cl ? `<a href="clientes.html?id=${esc(cl.id)}">${esc(cl.nombre)}</a>` : '—';
      }],
      ['Equipo y modelo', e => `${esc(e.marca)} ${esc(e.modelo)}<span class="cell-sub">${esc(e.tipo)} · Serie: ${esc(e.serie || '—')}</span>`],
      ['Ingreso', e => fmtDate(e.ingreso)],
      ['Estado actual', e => badge(Q.estadoEquipo(e.id))],
      ['Último servicio / Técnico', e => {
        const s = Q.ultimoServicio(e.id);
        if (!s) return '<span class="muted">Sin servicio</span>';
        const tec = Store.find('tecnicos', s.tecnicoId);
        return `<button class="link" data-ver="${esc(s.id)}">${esc(s.id)} · ${esc(s.tipo)}</button><span class="cell-sub">${esc(tec ? tec.nombre : 'Sin asignar')}</span>`;
      }],
      ['Acciones', e => `<a class="btn sm" href="servicios.html?nuevo=1&equipo=${esc(e.id)}">+ Nuevo servicio</a>`]
    ], rows, 'No se encontraron equipos con ese criterio.');
  }

  $('#q').oninput = render;

  $('#eqStateTabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-egroup]');
    if (!btn) return;
    estadoGrupo = btn.dataset.egroup;
    $('#eqStateTabs').querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    render();
  });

  $('#nuevo').onclick = () => openForm('Registrar equipo', [
    field('Cliente propietario', 'clienteId', 'text', { options: Store.db.clientes.map(c => [c.id, `${c.nombre} (${c.id})`]), value: filtroCliente }),
    field('Tipo de equipo', 'tipo', 'text', { options: TIPOS_EQUIPO }),
    field('Marca', 'marca', 'text', { placeholder: 'Ej. Lenovo, HP, Dell, Apple' }),
    field('Modelo', 'modelo', 'text', { placeholder: 'Ej. IdeaPad 3, MacBook Pro 14' }),
    field('Número de serie / Referencia', 'serie', 'text', { required: false, placeholder: 'Ej. SN-2026-001' }),
    field('Fecha de ingreso', 'ingreso', 'date', { value: new Date().toISOString().slice(0, 10) })
  ], d => {
    const id = Store.nextId('equipos', 'E', 3);
    Store.db.equipos.push({
      id,
      clienteId: d.clienteId,
      tipo: d.tipo,
      marca: d.marca.trim(),
      modelo: d.modelo.trim(),
      serie: (d.serie || '').trim() || `SER-${id}`,
      ingreso: d.ingreso
    });
    Store.registrarActividad('Equipo registrado', `${id} · ${d.marca.trim()} ${d.modelo.trim()}`);
    changed();
    toast(`Equipo ${id} registrado`);
  });

  App.render = render;
  render();
})();
