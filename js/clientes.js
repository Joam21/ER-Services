(() => {
  let selected = new URLSearchParams(location.search).get('id');

  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>Clientes</h2>
        <p>Directorio de propietarios, sus equipos registrados e historial completo de reparaciones.</p>
      </div>
      <button class="btn primary" id="nuevo">+ Nuevo cliente</button>
    </div>

    <div class="toolbar">
      <input type="search" id="q" placeholder="Buscar por nombre, ID, teléfono o correo…" aria-label="Buscar cliente">
    </div>
    <section class="card"><div id="lista"></div></section>
    <section id="detalle"></section>`;

  function renderDetalle() {
    const c = Store.find('clientes', selected);
    if (!c) {
      $('#detalle').innerHTML = '';
      return;
    }
    const sv = Store.db.servicios
      .filter(s => s.clienteId === c.id)
      .map(Q.vista)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));

    $('#detalle').innerHTML = `
      <article class="card">
        <div class="card-head">
          <h2>${esc(c.nombre)} <small>${esc(c.id)}</small></h2>
          <div class="actions">
            <a class="btn sm" href="equipos.html?cliente=${esc(c.id)}">Ver equipos</a>
            <a class="btn sm" href="servicios.html?cliente=${esc(c.id)}">Ver servicios</a>
          </div>
        </div>
        <p class="muted" style="margin-top:0">${esc(c.telefono)} · ${esc(c.correo)}</p>

        <h3>Equipos vinculados</h3>
        ${table([
          ['ID', e => `<strong>${esc(e.id)}</strong>`],
          ['Equipo', e => `${esc(e.marca)} ${esc(e.modelo)}`],
          ['Tipo', e => esc(e.tipo)],
          ['Serie', e => esc(e.serie || '—')],
          ['Estado actual', e => badge(Q.estadoEquipo(e.id))],
          ['', e => `<a class="btn sm" href="servicios.html?nuevo=1&equipo=${esc(e.id)}">+ Nuevo servicio</a>`]
        ], Q.equiposDe(c.id), 'Este cliente aún no tiene equipos registrados.')}

        <h3>Historial de servicios</h3>
        ${table([
          ['Código', s => `<strong>${esc(s.id)}</strong>`],
          ['Equipo', s => esc(s.equipo)],
          ['Servicio', s => esc(s.tipo)],
          ['Técnico', s => esc(s.tecnico)],
          ['Ingreso', s => fmtDate(s.fecha)],
          ['Diagnóstico / Solución', s => esc(s.solucion || s.diagnostico || s.problema)],
          ['Estado', s => badge(s.estado)],
          ['Valor', s => money(s.valor)],
          ['', btnVer]
        ], sv, 'Sin servicios registrados para este cliente.')}
      </article>`;
  }

  function render() {
    const q = $('#q').value.toLowerCase();
    const rows = Store.db.clientes.filter(c => `${c.id} ${c.nombre} ${c.telefono} ${c.correo}`.toLowerCase().includes(q));
    $('#lista').innerHTML = table([
      ['ID', c => `<strong>${esc(c.id)}</strong>`],
      ['Nombre', c => esc(c.nombre)],
      ['Teléfono', c => esc(c.telefono)],
      ['Correo', c => esc(c.correo)],
      ['Equipos', c => Q.equiposDe(c.id).length],
      ['', c => `<button type="button" class="btn sm" data-sel="${esc(c.id)}">Ver detalle</button>`]
    ], rows, 'No se encontraron clientes.');
    renderDetalle();
  }

  $('#q').oninput = render;

  $('#content').addEventListener('click', e => {
    const b = e.target.closest('[data-sel]');
    if (b) {
      selected = b.dataset.sel;
      renderDetalle();
      $('#detalle').scrollIntoView({ behavior: 'smooth' });
    }
  });

  $('#nuevo').onclick = () => openForm('Nuevo cliente', [
    field('Nombre completo', 'nombre', 'text', { placeholder: 'Ej. Valeria Duarte' }),
    field('Teléfono', 'telefono', 'tel', { placeholder: 'Ej. 311 456 7890' }),
    field('Correo electrónico', 'correo', 'email', { placeholder: 'cliente@correo.com' })
  ], d => {
    const id = Store.nextId('clientes', 'C', 3);
    Store.db.clientes.push({
      id,
      nombre: d.nombre.trim(),
      telefono: d.telefono.trim(),
      correo: d.correo.trim()
    });
    Store.registrarActividad('Cliente registrado', `${id} · ${d.nombre.trim()}`);
    selected = id;
    changed();
    toast(`Cliente ${id} registrado`);
  });

  App.render = render;
  render();
  if (selected) $('#detalle').scrollIntoView();
})();
