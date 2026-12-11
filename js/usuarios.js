(() => {
  const activeUser = Auth.currentUser();

  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>Usuarios y Control de Accesos</h2>
        <p>Administra cuentas de acceso, roles y su vínculo directo con los técnicos registrados.</p>
      </div>
      <div class="actions">
        <button class="btn" id="btnAsociar">Asociar cuenta a técnico</button>
        <button class="btn primary" id="btnNuevoTecUser">+ Registrar técnico y usuario</button>
      </div>
    </div>

    <section class="card">
      <div class="card-head">
        <h2>Cuentas registradas <small>(Modo demostración)</small></h2>
        <input type="search" id="qUser" placeholder="Buscar usuario, nombre o correo…" aria-label="Buscar usuario" style="max-width:280px">
      </div>
      <div id="listaUsuarios"></div>
    </section>

    <section class="card">
      <h2>Arquitectura y límites del prototipo</h2>
      <div class="alert-info">
        <strong>Simulación de seguridad en frontend:</strong> Este prototipo opera sin servidor sobre <code>localStorage</code>. Las claves de demostración no se almacenan en texto plano directo sino mediante <code>Auth.hashDemo()</code>; sin embargo, toda lógica ejecutada en el navegador es inspeccionable. En la migración a producción (<strong>Frontend → API REST → PostgreSQL</strong>), el inicio de sesión, verificación de JWT/sesión y validación de permisos por rol se ejecutarán en el servidor.
      </div>
    </section>`;

  function render() {
    const q = ($('#qUser').value || '').toLowerCase();
    const rows = Store.db.usuarios.filter(u =>
      `${u.id} ${u.nombre} ${u.username} ${u.correo} ${u.rol}`.toLowerCase().includes(q)
    );

    $('#listaUsuarios').innerHTML = table([
      ['ID', u => `<strong>${esc(u.id)}</strong>`],
      ['Nombre', u => esc(u.nombre)],
      ['Usuario / Correo', u => `<code>@${esc(u.username)}</code><span class="cell-sub">${esc(u.correo)}</span>`],
      ['Rol', u => `<span class="badge b-rol-${esc(u.rol)}">${u.rol === 'admin' ? 'Administrador' : 'Técnico'}</span>`],
      ['Técnico asociado', u => {
        if (!u.tecnicoId) return '<span class="muted">Gestión administrativa</span>';
        const t = Store.find('tecnicos', u.tecnicoId);
        return t ? `${esc(t.id)} · ${esc(t.nombre)}<span class="cell-sub">${esc(t.especialidad)}</span>` : esc(u.tecnicoId);
      }],
      ['Estado', u => badge(u.activo ? 'Activa' : 'Inactiva')],
      ['Acciones', u => {
        const esActual = activeUser && activeUser.id === u.id;
        return `
          <button type="button" class="btn sm" data-rol="${esc(u.id)}"${esActual ? ' disabled title="No puedes cambiar tu propio rol activo"' : ''}>Cambiar rol</button>
          <button type="button" class="btn sm" data-estado="${esc(u.id)}"${esActual ? ' disabled title="No puedes desactivar tu propia sesión"' : ''}>${u.activo ? 'Desactivar' : 'Activar'}</button>
          <button type="button" class="btn sm" data-reset="${esc(u.id)}">Restablecer clave</button>`;
      }]
    ], rows, 'No se encontraron cuentas de usuario.');
  }

  $('#qUser').addEventListener('input', render);

  $('#content').addEventListener('click', e => {
    const bEstado = e.target.closest('[data-estado]');
    if (bEstado) {
      const u = Store.find('usuarios', bEstado.dataset.estado);
      if (!u) return;
      if (activeUser && u.id === activeUser.id) {
        toast('No puedes desactivar tu propia sesión activa.', 'error');
        return;
      }
      u.activo = !u.activo;
      if (u.tecnicoId) {
        const tec = Store.find('tecnicos', u.tecnicoId);
        if (tec) tec.estado = u.activo ? 'Activo' : 'Inactivo';
      }
      Store.registrarActividad('Estado de cuenta', `Cuenta @${u.username} ${u.activo ? 'activada' : 'desactivada'}`);
      changed();
      toast(`Cuenta @${u.username} ${u.activo ? 'activada' : 'desactivada'}`);
      return;
    }

    const bRol = e.target.closest('[data-rol]');
    if (bRol) {
      const u = Store.find('usuarios', bRol.dataset.rol);
      if (!u) return;
      if (activeUser && u.id === activeUser.id) {
        toast('No puedes modificar tu propio rol mientras estás conectado.', 'error');
        return;
      }
      openForm(`Asignar rol · @${esc(u.username)}`, [
        field('Rol del sistema', 'rol', 'text', { options: [['admin', 'Administrador'], ['tecnico', 'Técnico']], value: u.rol }),
        field('Vincular a técnico (si aplica)', 'tecnicoId', 'text', {
          options: Store.db.tecnicos.map(t => [t.id, `${t.id} · ${t.nombre}`]),
          value: u.tecnicoId || '',
          required: false
        })
      ], d => {
        u.rol = d.rol;
        u.tecnicoId = d.rol === 'tecnico' ? (d.tecnicoId || u.tecnicoId || null) : null;
        Store.registrarActividad('Cambio de rol', `Usuario @${u.username} ahora tiene rol ${u.rol === 'admin' ? 'Administrador' : 'Técnico'}`);
        changed();
        toast(`Rol actualizado para @${u.username}`);
      });
      return;
    }

    const bReset = e.target.closest('[data-reset]');
    if (bReset) {
      const u = Store.find('usuarios', bReset.dataset.reset);
      if (!u) return;
      const defaultPass = u.rol === 'admin' ? 'admin123' : 'tecnico123';
      openForm(`Restablecer credencial demo · @${esc(u.username)}`, [
        field('Nueva contraseña de demostración', 'password', 'text', { value: defaultPass }),
        '<p class="hint">Solo para entorno de pruebas del prototipo. No usar contraseñas reales personales.</p>'
      ], d => {
        const res = Store.restablecerCredencialesDemo(u.id, d.password);
        changed();
        toast(`Clave demo actualizada para @${res.usuario.username}: ${res.claveDemo}`);
      });
    }
  });

  $('#btnNuevoTecUser').onclick = () => {
    const form = openForm('Registrar técnico y usuario vinculado', [
      field('Nombre completo', 'nombre', 'text', { placeholder: 'Ej. Mateo Vega' }),
      field('Especialidad', 'especialidad', 'text', { placeholder: 'Ej. Hardware y microsoldadura' }),
      field('Teléfono', 'telefono', 'tel', { placeholder: 'Ej. 310 555 0199' }),
      field('Estado', 'estado', 'text', { options: ['Activo', 'Inactivo'], value: 'Activo' }),
      field('Usuario de acceso', 'username', 'text', { placeholder: 'Ej. mateo' }),
      field('Correo electrónico', 'correo', 'email', { placeholder: 'mateo@erservices.co' }),
      field('Contraseña demo', 'password', 'text', { value: 'tecnico123' })
    ], d => {
      const res = Store.registrarTecnicoConUsuario(d);
      changed();
      toast(`Registrado ${res.tecnico.nombre} con usuario @${res.usuario.username}`);
    });

    let userTouched = false;
    let mailTouched = false;
    form.elements.username.addEventListener('input', () => { userTouched = Boolean(form.elements.username.value.trim()); });
    form.elements.correo.addEventListener('input', () => { mailTouched = Boolean(form.elements.correo.value.trim()); });
    form.elements.nombre.addEventListener('input', () => {
      const slug = slugUsername(form.elements.nombre.value);
      if (!userTouched) form.elements.username.value = slug;
      if (!mailTouched) form.elements.correo.value = `${slug}@erservices.co`;
    });
  };

  $('#btnAsociar').onclick = () => {
    const form = openForm('Asociar o actualizar cuenta de técnico', [
      field('Técnico', 'tecnicoId', 'text', {
        options: Store.db.tecnicos.map(t => {
          const u = Q.usuarioDeTecnico(t.id);
          return [t.id, `${t.id} · ${t.nombre}${u ? ` (@${u.username})` : ' (sin cuenta)'}`];
        })
      }),
      field('Usuario de acceso', 'username', 'text', { placeholder: 'Ej. carlos' }),
      field('Correo electrónico', 'correo', 'email', { placeholder: 'carlos@erservices.co' }),
      field('Rol asignado', 'rol', 'text', { options: [['tecnico', 'Técnico'], ['admin', 'Administrador']], value: 'tecnico' }),
      field('Contraseña demo (opcional si ya existe)', 'password', 'text', { value: 'tecnico123', required: false }),
      field('Estado de cuenta', 'activo', 'text', { options: [['1', 'Activa'], ['0', 'Inactiva']], value: '1' })
    ], d => {
      const u = Store.asociarCuentaATecnico({
        tecnicoId: d.tecnicoId,
        username: d.username,
        correo: d.correo,
        rol: d.rol,
        password: d.password,
        activo: d.activo === '1'
      });
      changed();
      toast(`Cuenta @${u.username} vinculada correctamente`);
    });

    form.elements.tecnicoId.onchange = () => {
      const t = Store.find('tecnicos', form.elements.tecnicoId.value);
      if (!t) return;
      const u = Q.usuarioDeTecnico(t.id);
      const slug = slugUsername(t.nombre);
      form.elements.username.value = u ? u.username : slug;
      form.elements.correo.value = u ? u.correo : `${slug}@erservices.co`;
      form.elements.rol.value = u ? u.rol : 'tecnico';
      form.elements.activo.value = (u ? u.activo : t.estado === 'Activo') ? '1' : '0';
    };
  };

  App.render = render;
  render();
})();
