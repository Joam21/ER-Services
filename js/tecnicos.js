(() => {
  $('#content').innerHTML = `
    <div class="page-intro">
      <div>
        <h2>Técnicos</h2>
        <p>Personal técnico certificado y sus cuentas de acceso vinculadas sin duplicar registros.</p>
      </div>
      <div class="actions">
        <a class="btn" href="usuarios.html">Gestionar usuarios y roles</a>
        <button class="btn primary" id="nuevo">+ Nuevo técnico</button>
      </div>
    </div>
    <section class="card"><div id="lista"></div></section>`;

  function render() {
    $('#lista').innerHTML = table([
      ['ID', t => `<strong>${esc(t.id)}</strong>`],
      ['Nombre', t => esc(t.nombre)],
      ['Especialidad', t => esc(t.especialidad)],
      ['Teléfono', t => esc(t.telefono)],
      ['Cuenta de acceso', t => {
        const u = Q.usuarioDeTecnico(t.id);
        return u ? `<code>@${esc(u.username)}</code><span class="cell-sub">${esc(u.correo)}</span>` : '<span class="muted">Sin cuenta vinculada</span>';
      }],
      ['Activos', t => Store.db.servicios.filter(s => s.tecnicoId === t.id && !ESTADOS_GRUPO.FINALIZADOS.includes(s.estado)).length],
      ['Finalizados', t => Store.db.servicios.filter(s => s.tecnicoId === t.id && ESTADOS_GRUPO.FINALIZADOS.includes(s.estado)).length],
      ['Estado', t => badge(t.estado)],
      ['Acciones', t => `
        <button type="button" class="btn sm" data-toggle="${esc(t.id)}">${t.estado === 'Activo' ? 'Desactivar' : 'Activar'}</button>
        <button type="button" class="btn sm" data-cred="${esc(t.id)}">Acceso</button>
        <a class="btn sm" href="servicios.html">Ver servicios</a>`]
    ], Store.db.tecnicos);
  }

  $('#content').addEventListener('click', e => {
    const bToggle = e.target.closest('[data-toggle]');
    if (bToggle) {
      const t = Store.find('tecnicos', bToggle.dataset.toggle);
      if (!t) return;
      t.estado = t.estado === 'Activo' ? 'Inactivo' : 'Activo';
      const u = Q.usuarioDeTecnico(t.id);
      if (u) u.activo = t.estado === 'Activo';
      Store.registrarActividad('Estado de técnico', `${t.nombre} (${t.id}) marcado como ${t.estado}`);
      changed();
      toast(`Técnico ${t.estado.toLowerCase()}`);
      return;
    }

    const bCred = e.target.closest('[data-cred]');
    if (bCred) {
      const t = Store.find('tecnicos', bCred.dataset.cred);
      if (!t) return;
      const u = Q.usuarioDeTecnico(t.id);
      if (!u) {
        const form = openForm(`Asociar cuenta a ${esc(t.nombre)}`, [
          field('Usuario de acceso', 'username', 'text', { value: slugUsername(t.nombre) }),
          field('Correo corporativo', 'correo', 'email', { value: `${slugUsername(t.nombre)}@erservices.co` }),
          field('Contraseña de demostración', 'password', 'text', { value: 'tecnico123' })
        ], d => {
          Store.asociarCuentaATecnico({
            tecnicoId: t.id,
            nombre: t.nombre,
            username: d.username,
            correo: d.correo,
            rol: 'tecnico',
            password: d.password,
            activo: t.estado === 'Activo'
          });
          changed();
          toast(`Cuenta @${d.username} asociada a ${t.nombre}`);
        });
        return form;
      }

      openModal(`Acceso vinculado · ${esc(t.nombre)}`, `
        <dl class="detail">
          <dt>Técnico</dt><dd>${esc(t.nombre)} (${esc(t.id)})</dd>
          <dt>Usuario</dt><dd><code>@${esc(u.username)}</code></dd>
          <dt>Correo</dt><dd>${esc(u.correo)}</dd>
          <dt>Rol</dt><dd><span class="badge b-rol-${esc(u.rol)}">${u.rol === 'admin' ? 'Administrador' : 'Técnico'}</span></dd>
          <dt>Estado</dt><dd>${badge(u.activo ? 'Activa' : 'Inactiva')}</dd>
          <dt>Clave demo actual</dt><dd><code>${esc(u.demoPassHint || 'tecnico123')}</code></dd>
        </dl>
        <div class="actions">
          <a class="btn" href="usuarios.html">Ir a Usuarios</a>
          <button type="button" class="btn primary" id="resetPassTec">Restablecer clave demo</button>
        </div>`);
      $('#resetPassTec').onclick = () => {
        const nueva = prompt('Nueva contraseña de demostración para este técnico:', 'tecnico123');
        if (!nueva) return;
        Store.restablecerCredencialesDemo(u.id, nueva);
        closeModal();
        changed();
        toast(`Credencial demo actualizada para @${u.username}`);
      };
    }
  });

  $('#nuevo').onclick = () => {
    const form = openForm('Registrar técnico y cuenta de acceso', [
      field('Nombre completo', 'nombre', 'text', { placeholder: 'Ej. Mateo Vega' }),
      field('Especialidad', 'especialidad', 'text', { placeholder: 'Ej. Portátiles y microelectrónica' }),
      field('Teléfono', 'telefono', 'tel', { placeholder: 'Ej. 310 555 0199' }),
      field('Estado inicial', 'estado', 'text', { options: ['Activo', 'Inactivo'], value: 'Activo' }),
      field('Usuario de acceso', 'username', 'text', { placeholder: 'Ej. mateo' }),
      field('Correo electrónico', 'correo', 'email', { placeholder: 'mateo@erservices.co' }),
      field('Contraseña de demostración', 'password', 'text', { value: 'tecnico123' }),
      '<p class="hint">Se creará el técnico y su usuario vinculado automáticamente sin duplicar registros.</p>'
    ], d => {
      const res = Store.registrarTecnicoConUsuario(d);
      changed();
      toast(`Técnico ${res.tecnico.nombre} creado · Usuario: ${res.usuario.username}`);
    });

    let userTouched = false;
    let mailTouched = false;
    const fNombre = form.elements.nombre;
    const fUser = form.elements.username;
    const fMail = form.elements.correo;

    fUser.addEventListener('input', () => { userTouched = Boolean(fUser.value.trim()); });
    fMail.addEventListener('input', () => { mailTouched = Boolean(fMail.value.trim()); });
    fNombre.addEventListener('input', () => {
      const slug = slugUsername(fNombre.value);
      if (!userTouched) fUser.value = slug;
      if (!mailTouched) fMail.value = `${slug}@erservices.co`;
    });
  };

  App.render = render;
  render();
})();
