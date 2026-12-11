(() => {
  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>Reportes</h2>
        <p>Indicadores de productividad técnica, distribución por estado e ingresos por servicios finalizados.</p>
      </div>
    </div>
    <div class="toolbar">
      <label class="fld">Desde<input type="date" id="desde"></label>
      <label class="fld">Hasta<input type="date" id="hasta"></label>
      <button type="button" class="btn ghost" id="limpiar">Limpiar filtros</button>
    </div>
    <section class="grid stats" id="kpis"></section>
    <section class="grid charts3">
      <article class="card"><h2>Servicios por tipo</h2><div id="rTipo"></div></article>
      <article class="card"><h2>Servicios por estado</h2><div id="rEstado"></div></article>
      <article class="card"><h2>Servicios por técnico</h2><div id="rTecnico"></div></article>
    </section>
    <section class="card"><h2>Detalle del período</h2><div id="rTabla"></div></section>`;

  function render() {
    const d = $('#desde').value;
    const h = $('#hasta').value;
    const list = Store.db.servicios
      .filter(s => (!d || s.fecha >= d) && (!h || s.fecha <= h))
      .map(Q.vista)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));

    const term = list.filter(s => ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));
    const pend = list.filter(s => !ESTADOS_GRUPO.FINALIZADOS.includes(s.estado));

    $('#kpis').innerHTML =
      statCard('Servicios en período', list.length, 'servicios', 'Total órdenes registradas', true) +
      statCard('En curso / pendientes', pend.length, 'clock', 'Órdenes aún abiertas') +
      statCard('Terminados y entregados', term.length, 'check', 'Reparaciones finalizadas') +
      statCard('Ingresos', money(term.reduce((a, s) => a + (Number(s.valor) || 0), 0)), 'reportes', 'Suma de servicios finalizados');

    hbars($('#rTipo'), TIPOS, contar(list, 'tipo', TIPOS));
    estadoDonut($('#rEstado'), list);
    const tec = Store.db.tecnicos;
    hbars($('#rTecnico'), tec.map(t => t.nombre), tec.map(t => list.filter(s => s.tecnicoId === t.id).length));

    $('#rTabla').innerHTML = table([
      ['Código', s => `<strong>${esc(s.id)}</strong>`],
      ['Cliente', s => esc(s.cliente)],
      ['Equipo', s => esc(s.equipo)],
      ['Servicio', s => esc(s.tipo)],
      ['Técnico', s => esc(s.tecnico)],
      ['Fecha', s => fmtDate(s.fecha)],
      ['Estado', s => badge(s.estado)],
      ['Valor', s => money(s.valor)],
      ['', btnVer]
    ], list, 'No hay servicios en el rango de fechas seleccionado.');
  }

  ['desde', 'hasta'].forEach(id => $('#' + id).addEventListener('input', render));
  $('#limpiar').onclick = () => { $('#desde').value = ''; $('#hasta').value = ''; render(); };
  App.render = render;
  render();
})();
