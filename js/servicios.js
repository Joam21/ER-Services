(() => {
  const user = Auth.currentUser();
  if (!user) return;
  const isAdmin = user.rol === 'admin';

  const params = new URLSearchParams(location.search);
  const f = {
    q: '',
    estado: '',
    tipo: '',
    tecnico: '',
    prioridad: '',
    cliente: isAdmin ? (params.get('cliente') || '') : ''
  };
  const hoy = new Date().toISOString().slice(0, 10);
  const opts = arr => arr.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');

  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>${isAdmin ? 'Servicios y Reparaciones' : 'Mis Servicios Asignados'}</h2>
        <p>${isAdmin
          ? 'Administra ingresos, asignaciones a técnicos, diagnósticos y estado de entrega.'
          : 'Consulta únicamente los equipos asignados a tu cuenta y actualiza su avance técnico.'}</p>
      </div>
      ${isAdmin ? '<button class="btn primary" id="nuevo">+ Registrar servicio</button>' : ''}
    </div>

    <div class="toolbar">
      <input type="search" id="q" placeholder="Buscar por código, cliente, equipo o problema…" aria-label="Buscar servicio">
      <select id="fEstado" aria-label="Estado">
        <option value="">Todos los estados</option>
        <option value="__pendientes">Grupo: Pendientes de reparación</option>
        <option value="__proceso">Grupo: En proceso</option>
        <option value="__finalizados">Grupo: Terminados y entregados</option>
        ${opts(ESTADOS)}
      </select>
      <select id="fPrioridad" aria-label="Prioridad">
        <option value="">Todas las prioridades</option>
        ${opts(PRIORIDADES)}
      </select>
      <select id="fTipo" aria-label="Tipo">
        <option value="">Todos los tipos</option>
        ${opts(TIPOS)}
      </select>
      ${isAdmin ? `<select id="fTecnico" aria-label="Técnico">
        <option value="">Todos los técnicos</option>
        ${Store.db.tecnicos.map(t => `<option value="${esc(t.id)}">${esc(t.nombre)}</option>`).join('')}
      </select>` : ''}
    </div>

    <div id="chip"></div>
    <section class="card"><div id="lista"></div></section>`;

  function matchEstado(estado) {
    if (!f.estado) return true;
    if (f.estado === '__pendientes') return ESTADOS_GRUPO.PENDIENTES.includes(estado);
    if (f.estado === '__proceso') return ESTADOS_GRUPO.EN_PROCESO.includes(estado);
    if (f.estado === '__finalizados') return ESTADOS_GRUPO.FINALIZADOS.includes(estado);
    return estado === f.estado;
  }

  function render() {
    const cl = isAdmin ? Store.find('clientes', f.cliente) : null;
    $('#chip').innerHTML = cl ? `<p class="chip">Cliente: ${esc(cl.nombre)} · <a href="servicios.html">Quitar filtro</a></p>` : '';

    if (isAdmin && $('#fTecnico')) {
      const curTec = $('#fTecnico').value;
      $('#fTecnico').innerHTML = `<option value="">Todos los técnicos</option>${Store.db.tecnicos.map(t => `<option value="${esc(t.id)}"${t.id === curTec ? ' selected' : ''}>${esc(t.nombre)}</option>`).join('')}`;
    }

    const base = Q.serviciosVisibles(user).map(Q.vista);
    const rows = base
      .filter(s =>
        matchEstado(s.estado) &&
        (!f.tipo || s.tipo === f.tipo) &&
        (!f.prioridad || (s.prioridad || 'Media') === f.prioridad) &&
        (!f.tecnico || s.tecnicoId === f.tecnico) &&
        (!f.cliente || s.clienteId === f.cliente) &&
        (!f.q || `${s.id} ${s.cliente} ${s.equipo} ${s.tipo} ${s.tecnico} ${s.problema}`.toLowerCase().includes(f.q))
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));

    const cols = isAdmin
      ? [
          ['Código', s => `<strong>${esc(s.id)}</strong>`],
          ['Cliente', s => `<a href="clientes.html?id=${esc(s.clienteId)}">${esc(s.cliente)}</a>`],
          ['Equipo y modelo', s => `${esc(s.equipo)}<span class="cell-sub">${esc(s.equipoTipo)} · ${esc(s.tipo)}</span>`],
          ['Técnico', s => esc(s.tecnico)],
          ['Prioridad', s => prioBadge(s.prioridad)],
          ['Recepción', s => fmtDate(s.fecha)],
          ['Estado', s => badge(s.estado)],
          ['Valor', s => money(s.valor)],
          ['Acciones', s => `${btnVer(s)}<button class="btn sm danger" data-del="${esc(s.id)}">Eliminar</button>`]
        ]
      : [
          ['Código', s => `<strong>${esc(s.id)}</strong>`],
          ['Cliente', s => esc(s.cliente)],
          ['Equipo y modelo', s => `${esc(s.equipo)}<span class="cell-sub">${esc(s.equipoTipo)} · ${esc(s.tipo)}</span>`],
          ['Problema reportado', s => esc(s.problema)],
          ['Recepción', s => fmtDate(s.fecha)],
          ['Prioridad', s => prioBadge(s.prioridad)],
          ['Estado', s => badge(s.estado)],
          ['Acciones', btnVer]
        ];

    $('#lista').innerHTML = table(cols, rows, 'No hay servicios que coincidan con los filtros seleccionados.');
  }

  [['q', 'q'], ['fEstado', 'estado'], ['fPrioridad', 'prioridad'], ['fTipo', 'tipo'], ['fTecnico', 'tecnico']].forEach(([id, k]) => {
    const el = $('#' + id);
    if (el) el.addEventListener('input', e => {
      f[k] = k === 'q' ? e.target.value.toLowerCase() : e.target.value;
      render();
    });
  });

  if (isAdmin) {
    $('#content').addEventListener('click', e => {
      const b = e.target.closest('[data-del]');
      if (b && confirm(`¿Eliminar el servicio ${b.dataset.del}?`)) {
        Store.db.servicios = Store.db.servicios.filter(s => s.id !== b.dataset.del);
        Store.registrarActividad('Servicio eliminado', `Se eliminó la orden ${b.dataset.del}`);
        changed();
        toast('Servicio eliminado');
      }
    });

    function nuevoServicio(pre = {}) {
      const db = Store.db;
      const eqOpts = cid => db.equipos.filter(e => e.clienteId === cid).map(e => [e.id, `${e.marca} ${e.modelo} (${e.id})`]);
      const form = openForm('Registrar servicio técnico', [
        field('Cliente', 'clienteId', 'text', { options: db.clientes.map(c => [c.id, `${c.nombre} (${c.id})`]), value: pre.clienteId || '' }),
        field('Equipo', 'equipoId', 'text', { options: eqOpts(pre.clienteId), value: pre.equipoId || '' }),
        field('Técnico asignado', 'tecnicoId', 'text', {
          options: db.tecnicos.filter(t => t.estado === 'Activo').map(t => [t.id, `${t.nombre} (${t.especialidad})`]),
          required: false
        }),
        field('Tipo de servicio', 'tipo', 'text', { options: TIPOS }),
        field('Fecha de ingreso', 'fecha', 'date', { value: hoy }),
        field('Prioridad', 'prioridad', 'text', { options: PRIORIDADES, value: 'Media' }),
        field('Estado inicial', 'estado', 'text', { options: ESTADOS, value: 'Pendiente' }),
        field('Valor estimado (COP)', 'valor', 'number', { value: '80000' }),
        field('Problema reportado', 'problema', 'textarea', { placeholder: 'Describe la falla o requerimiento reportado por el cliente…' }),
        field('Diagnóstico preliminar', 'diagnostico', 'textarea', { required: false, placeholder: 'Opcional: hallazgos iniciales al recibir el equipo…' }),
        field('Observaciones', 'observaciones', 'textarea', { required: false, placeholder: 'Accesorios entregados, cargador, contraseñas o notas…' }),
        '<p class="hint">Si el cliente no tiene equipos registrados, regístralo primero en el módulo Equipos.</p>'
      ], d => {
        const estadoFinal = (d.tecnicoId && d.estado === 'Pendiente') ? 'Asignado' : d.estado;
        const nuevoId = Store.nextId('servicios', 'S', 3);
        const tec = d.tecnicoId ? Store.find('tecnicos', d.tecnicoId) : null;
        db.servicios.push({
          id: nuevoId,
          clienteId: d.clienteId,
          equipoId: d.equipoId,
          tipo: d.tipo,
          tecnicoId: d.tecnicoId || '',
          fecha: d.fecha,
          fechaFin: ESTADOS_GRUPO.FINALIZADOS.includes(estadoFinal) ? d.fecha : '',
          prioridad: d.prioridad || 'Media',
          estado: estadoFinal,
          valor: Number(d.valor) || 0,
          problema: d.problema.trim(),
          diagnostico: (d.diagnostico || '').trim(),
          observaciones: (d.observaciones || '').trim(),
          solucion: '',
          historial: [{
            fecha: d.fecha,
            autor: user.nombre,
            rol: user.rol,
            estado: estadoFinal,
            detalle: tec ? `Ingreso registrado y asignado a ${tec.nombre}` : 'Ingreso registrado pendiente de asignación'
          }]
        });
        Store.registrarActividad(
          'Nuevo servicio',
          `${nuevoId} registrado${tec ? ` y asignado a ${tec.nombre}` : ''}`,
          nuevoId
        );
        changed();
        toast(`Servicio ${nuevoId} guardado correctamente`);
      });

      form.elements.clienteId.onchange = () => {
        form.elements.equipoId.innerHTML = optHtml(eqOpts(form.elements.clienteId.value));
      };
      form.elements.tecnicoId.onchange = () => {
        if (form.elements.tecnicoId.value && form.elements.estado.value === 'Pendiente') {
          form.elements.estado.value = 'Asignado';
        }
      };
    }

    $('#nuevo').onclick = () => nuevoServicio();

    if (params.get('nuevo')) {
      const e = Store.find('equipos', params.get('equipo'));
      nuevoServicio(e ? { equipoId: e.id, clienteId: e.clienteId } : {});
    }
  }

  App.render = render;
  render();

  if (params.get('id')) {
    showServicio(params.get('id'));
  }
})();
