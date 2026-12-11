/* ==========================================================================
   ER Services — Capa de Datos, Migración, Simulación de Autenticación y API
   --------------------------------------------------------------------------
   NOTA DE ARQUITECTURA Y SEGURIDAD (PROTOTIPO FRONTEND):
   Este módulo almacena la información en localStorage para fines de demostración.
   La autenticación y el hash de demostración (Auth.hashDemo) simulan el flujo
   de roles sin servidor y NO sustituyen la autenticación real con backend,
   sesiones HTTP-only / JWT ni el hashing criptográfico (bcrypt/Argon2).

   Para migrar a Producción (Frontend -> API REST -> PostgreSQL):
   Reemplace los métodos de Store y Auth por llamadas fetch() asíncronas
   contra endpoints protegidos del servidor.
   ========================================================================== */

const TIPOS = [
  'Mantenimiento preventivo',
  'Mantenimiento correctivo',
  'Formateo',
  'Instalación de software',
  'Diagnóstico'
];

const ESTADOS = [
  'Pendiente',
  'Asignado',
  'En diagnóstico',
  'En reparación',
  'Esperando repuesto',
  'Terminado',
  'Entregado'
];

const ESTADOS_GRUPO = {
  PENDIENTES: ['Pendiente', 'Asignado'],
  EN_PROCESO: ['En diagnóstico', 'En reparación', 'Esperando repuesto', 'En proceso'],
  FINALIZADOS: ['Terminado', 'Entregado']
};

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Urgente'];
const TIPOS_EQUIPO = ['Portátil', 'PC de escritorio', 'All-in-One'];
const [PRE, COR, FMT, SW, DIA] = TIPOS;

const DEMO_SALT = 'er-services-demo-salt-2026';

/**
 * Simulador determinístico de hashing solo para evitar guardar claves demo en texto plano
 * dentro de localStorage. No reemplaza Argon2/bcrypt en un backend real.
 */
function demoHash(plain) {
  const input = `${DEMO_SALT}:${String(plain || '')}`;
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `demo_h1_${part1}${part2}`;
}

function slugUsername(nombre) {
  return String(nombre || 'usuario')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .split(/\s+/)[0]
    .replace(/[^a-z0-9._-]/g, '') || 'tecnico';
}

const clientes = [
  ['C-001', 'Juan Pérez', '300 111 2201', 'juan.perez@example.com'],
  ['C-002', 'María Gómez', '300 111 2202', 'maria.gomez@example.com'],
  ['C-003', 'Andrés Torres', '300 111 2203', 'andres.torres@example.com'],
  ['C-004', 'Laura Martínez', '300 111 2204', 'laura.martinez@example.com'],
  ['C-005', 'Camilo Ortega', '300 111 2205', 'camilo.ortega@example.com'],
  ['C-006', 'Sofía Ramírez', '300 111 2206', 'sofia.ramirez@example.com'],
  ['C-007', 'Pedro Sánchez', '300 111 2207', 'pedro.sanchez@example.com'],
  ['C-008', 'Daniela Rojas', '300 111 2208', 'daniela.rojas@example.com']
].map(([id, nombre, telefono, correo]) => ({ id, nombre, telefono, correo }));

const tecnicos = [
  ['T-01', 'Carlos Rodríguez', 'Hardware y mantenimiento', '310 222 3301', 'Activo'],
  ['T-02', 'Ana Molina', 'Software y formateo', '310 222 3302', 'Activo'],
  ['T-03', 'Luis Herrera', 'Diagnóstico y redes', '310 222 3303', 'Activo'],
  ['T-04', 'Jorge Castillo', 'Portátiles', '310 222 3304', 'Inactivo']
].map(([id, nombre, especialidad, telefono, estado]) => ({
  id,
  nombre,
  especialidad,
  telefono,
  estado
}));

const equipos = [
  ['E-001', 'C-001', 'Lenovo', 'Portátil', 'IdeaPad 3', '2026-07-03', 'LNV-IP3-8821'],
  ['E-002', 'C-001', 'HP', 'PC de escritorio', 'Pavilion TP01', '2026-04-09', 'HP-TP01-4402'],
  ['E-003', 'C-002', 'Dell', 'Portátil', 'Inspiron 15', '2026-06-21', 'DL-IN15-9910'],
  ['E-004', 'C-003', 'Asus', 'Portátil', 'VivoBook 14', '2026-06-10', 'AS-VB14-3178'],
  ['E-005', 'C-004', 'HP', 'All-in-One', '24-df', '2026-05-19', 'HP-24DF-7721'],
  ['E-006', 'C-005', 'Acer', 'Portátil', 'Aspire 5', '2026-05-08', 'AC-A5-5509'],
  ['E-007', 'C-006', 'Lenovo', 'All-in-One', 'IdeaCentre 3', '2026-08-20', 'LNV-IC3-2044'],
  ['E-008', 'C-007', 'Dell', 'PC de escritorio', 'OptiPlex 3080', '2026-04-22', 'DL-OP3080-112'],
  ['E-009', 'C-008', 'MSI', 'Portátil', 'Modern 14', '2026-08-05', 'MSI-M14-6319'],
  ['E-010', 'C-003', 'HP', 'PC de escritorio', 'ProDesk 400', '2026-07-25', 'HP-PD400-883'],
  ['E-011', 'C-005', 'Dell', 'Portátil', 'Latitude 3420', '2026-07-14', 'DL-L3420-419']
].map(([id, clienteId, marca, tipo, modelo, ingreso, serie]) => ({
  id,
  clienteId,
  marca,
  tipo,
  modelo,
  ingreso,
  serie
}));

const servicios = [
  ['S-001', 'E-001', PRE, 'T-01', '2026-09-24', 'En reparación', 80000, 'Equipo lento y con exceso de polvo', 'Alta',
    'Disipador obstruido por pelusa y pasta térmica completamente seca en CPU.',
    'Ventilador presentaba ruido térmico al superar 80 °C.', '', ''],
  ['S-002', 'E-002', SW, 'T-02', '2026-09-26', 'Pendiente', 50000, 'Instalar Office y antivirus', 'Media',
    '', 'Cliente solicita respaldo previo de documentos.', '', ''],
  ['S-003', 'E-003', COR, 'T-01', '2026-09-22', 'En diagnóstico', 150000, 'No enciende, posible falla del cargador', 'Urgente',
    'Cargador entrega 19.5V estables; se detecta caída de tensión en etapa de entrada de la placa.',
    'Se informó al cliente posible intervención en regulador DC.', '', ''],
  ['S-004', 'E-004', FMT, 'T-02', '2026-09-18', 'Terminado', 90000, 'Sistema operativo dañado', 'Alta',
    'Sectores lógicos corruptos en partición EFI tras corte eléctrico.',
    'Listo para entrega y verificación con el cliente.',
    'Respaldo de información, reinstalación limpia de Windows 11 y drivers oficiales.', '2026-09-19'],
  ['S-005', 'E-005', DIA, 'T-03', '2026-09-15', 'Terminado', 40000, 'La pantalla se congela', 'Media',
    'Controlador de video desactualizado y sobrecalentamiento leve en GPU integrada.',
    'Equipo estable durante 4 horas de prueba.',
    'Actualización de BIOS, controlador gráfico y limpieza de rejillas.', '2026-09-16'],
  ['S-006', 'E-006', PRE, 'T-01', '2026-08-28', 'Entregado', 80000, 'Mantenimiento periódico', 'Baja',
    'Acumulación moderada de polvo en turbina de enfriamiento.',
    'Entregado a conformidad.',
    'Limpieza interna general y cambio de pasta térmica.', '2026-08-29'],
  ['S-007', 'E-007', COR, 'T-03', '2026-08-20', 'Entregado', 180000, 'Cambio de fuente de poder', 'Alta',
    'Fuente original con condensadores dañados sin salida de 12V.',
    'Garantía de 90 días sobre repuesto.',
    'Reemplazo de fuente de poder certificada y prueba de voltaje.', '2026-08-22'],
  ['S-008', 'E-008', FMT, 'T-02', '2026-08-12', 'Entregado', 85000, 'Virus y lentitud extrema', 'Media',
    'Presencia de adware persistente y múltiples procesos dañinos al inicio.',
    'Se recomendó uso de cuenta estándar.',
    'Formateo completo, instalación de sistema operativo y suite de seguridad.', '2026-08-13'],
  ['S-009', 'E-009', SW, 'T-02', '2026-08-05', 'Entregado', 60000, 'Instalación de programas de diseño', 'Media',
    'Sistema limpio apto para suites creativas.',
    'Licencias configuradas por el cliente.',
    'Instalación, optimización de memoria virtual y calibración básica.', '2026-08-06'],
  ['S-010', 'E-010', PRE, 'T-01', '2026-07-25', 'Entregado', 70000, 'Limpieza interna y pasta térmica', 'Baja',
    'Temperaturas de CPU en 86 °C en reposo.',
    'Temperaturas estabilizadas en 44 °C.',
    'Limpieza profunda con aire comprimido, alcohol isopropílico y pasta térmica Arctic.', '2026-07-26'],
  ['S-011', 'E-011', DIA, 'T-03', '2026-07-14', 'Entregado', 40000, 'Reinicios aleatorios', 'Media',
    'Módulo de memoria RAM con falso contacto en ranura DIMM.',
    'Pruebas MemTest aprobadas sin errores.',
    'Limpieza de contactos de RAM y reasentamiento seguro.', '2026-07-15'],
  ['S-012', 'E-001', FMT, 'T-02', '2026-07-03', 'Entregado', 90000, 'Reinstalar Windows', 'Media',
    'Sistema con errores críticos de actualización.',
    'Equipo entregado con partición de recuperación.',
    'Reinstalación limpia y configuración de controladores Lenovo.', '2026-07-04'],
  ['S-013', 'E-003', PRE, 'T-04', '2026-06-21', 'Entregado', 75000, 'Mantenimiento periódico', 'Baja',
    'Mantenimiento preventivo semestral.',
    'Sin anomalías de hardware.',
    'Limpieza de chasis, teclado, ventilador y actualización de firmware.', '2026-06-22'],
  ['S-014', 'E-004', COR, 'T-04', '2026-06-10', 'Entregado', 200000, 'Cambio de pantalla', 'Alta',
    'Panel LCD fracturado por impacto.',
    'Flex de video verificado en buen estado.',
    'Sustitución de pantalla Full HD 14" y calibración de bisagras.', '2026-06-12'],
  ['S-015', 'E-005', SW, 'T-02', '2026-05-19', 'Entregado', 55000, 'Instalar suite ofimática', 'Baja',
    'Equipo sin suite ofimática configurada.',
    'Usuario capacitado en acceso rápido.',
    'Instalación y activación de suite ofimática y utilidades PDF.', '2026-05-19'],
  ['S-016', 'E-006', DIA, 'T-03', '2026-05-08', 'Entregado', 40000, 'Sobrecalentamiento', 'Media',
    'Perfil de energía bloqueado en máximo rendimiento y ducto bloqueado.',
    'Se recomendó base ventilada.',
    'Limpieza de ventilador y ajuste de curva térmica.', '2026-05-09'],
  ['S-017', 'E-008', PRE, 'T-01', '2026-04-22', 'Entregado', 70000, 'Mantenimiento periódico', 'Baja',
    'Polvo acumulado en fuente y disipador.',
    'Entregado en oficina del cliente.',
    'Limpieza interna, cambio de pasta térmica y revisión de disco SMART.', '2026-04-23'],
  ['S-018', 'E-002', COR, 'T-01', '2026-04-09', 'Entregado', 160000, 'Cambio de disco duro', 'Alta',
    'Disco mecánico original con sectores reasignados críticos.',
    'Disco anterior entregado al cliente.',
    'Instalación de SSD NVMe 500GB y migración de sistema.', '2026-04-11'],
  ['S-019', 'E-007', PRE, 'T-01', '2026-09-28', 'Asignado', 80000, 'Limpieza preventiva programada', 'Media',
    '', 'Asignado para atención prioritaria de mantenimiento.', '', '']
].map(([id, equipoId, tipo, tecnicoId, fecha, estado, valor, problema, prioridad, diagnostico, observaciones, solucion, fechaFin]) => ({
  id,
  clienteId: equipos.find(e => e.id === equipoId).clienteId,
  equipoId,
  tipo,
  tecnicoId,
  fecha,
  fechaFin: fechaFin || '',
  prioridad: prioridad || 'Media',
  estado,
  valor,
  problema,
  diagnostico: diagnostico || '',
  observaciones: observaciones || '',
  solucion: solucion || '',
  historial: [
    {
      fecha,
      autor: 'Administrador General',
      rol: 'admin',
      estado,
      detalle: `Ingreso registrado (${estado})`
    }
  ]
}));

const usuarios = [
  {
    id: 'U-01',
    nombre: 'Administrador General',
    username: 'admin',
    correo: 'admin@erservices.co',
    rol: 'admin',
    tecnicoId: null,
    activo: true,
    esDemo: true,
    demoPassHint: 'admin123',
    passHash: demoHash('admin123')
  },
  {
    id: 'U-02',
    nombre: 'Carlos Rodríguez',
    username: 'carlos',
    correo: 'carlos@erservices.co',
    rol: 'tecnico',
    tecnicoId: 'T-01',
    activo: true,
    esDemo: true,
    demoPassHint: 'tecnico123',
    passHash: demoHash('tecnico123')
  },
  {
    id: 'U-03',
    nombre: 'Ana Molina',
    username: 'ana',
    correo: 'ana@erservices.co',
    rol: 'tecnico',
    tecnicoId: 'T-02',
    activo: true,
    esDemo: true,
    demoPassHint: 'tecnico123',
    passHash: demoHash('tecnico123')
  },
  {
    id: 'U-04',
    nombre: 'Luis Herrera',
    username: 'luis',
    correo: 'luis@erservices.co',
    rol: 'tecnico',
    tecnicoId: 'T-03',
    activo: true,
    esDemo: true,
    demoPassHint: 'tecnico123',
    passHash: demoHash('tecnico123')
  },
  {
    id: 'U-05',
    nombre: 'Jorge Castillo',
    username: 'jorge',
    correo: 'jorge@erservices.co',
    rol: 'tecnico',
    tecnicoId: 'T-04',
    activo: false,
    esDemo: true,
    demoPassHint: 'tecnico123',
    passHash: demoHash('tecnico123')
  }
];

const actividad = [
  {
    id: 'A-001',
    fecha: '2026-09-28',
    hora: '09:15',
    autor: 'Administrador General',
    rol: 'admin',
    accion: 'Asignación',
    detalle: 'Servicio S-019 asignado a Carlos Rodríguez',
    servicioId: 'S-019'
  },
  {
    id: 'A-002',
    fecha: '2026-09-26',
    hora: '14:40',
    autor: 'Administrador General',
    rol: 'admin',
    accion: 'Nuevo ingreso',
    detalle: 'Registrado servicio S-002 (HP Pavilion TP01)',
    servicioId: 'S-002'
  },
  {
    id: 'A-003',
    fecha: '2026-09-24',
    hora: '16:10',
    autor: 'Carlos Rodríguez',
    rol: 'tecnico',
    accion: 'En reparación',
    detalle: 'S-001 pasó a En reparación con diagnóstico registrado',
    servicioId: 'S-001'
  },
  {
    id: 'A-004',
    fecha: '2026-09-22',
    hora: '11:25',
    autor: 'Carlos Rodríguez',
    rol: 'tecnico',
    accion: 'Diagnóstico',
    detalle: 'Diagnóstico preliminar agregado en S-003 (Dell Inspiron 15)',
    servicioId: 'S-003'
  },
  {
    id: 'A-005',
    fecha: '2026-09-19',
    hora: '17:05',
    autor: 'Ana Molina',
    rol: 'tecnico',
    accion: 'Finalizado',
    detalle: 'S-004 marcado como Terminado · Listo para entrega',
    servicioId: 'S-004'
  }
];

const SEED = { clientes, tecnicos, equipos, servicios, usuarios, actividad };

const Store = {
  key: 'erservices.v1',
  db: null,

  init() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(this.key));
    } catch (e) {
      saved = null;
    }
    if (saved && typeof saved === 'object') {
      this.db = saved;
      this.migrate();
      this.save();
    } else {
      this.db = JSON.parse(JSON.stringify(SEED));
      this.save();
    }
  },

  /**
   * Migración no destructiva: garantiza compatibilidad con registros antiguos de erservices.v1.
   */
  migrate() {
    const db = this.db;
    if (!Array.isArray(db.clientes)) db.clientes = JSON.parse(JSON.stringify(SEED.clientes));
    if (!Array.isArray(db.tecnicos)) db.tecnicos = JSON.parse(JSON.stringify(SEED.tecnicos));
    if (!Array.isArray(db.equipos)) db.equipos = JSON.parse(JSON.stringify(SEED.equipos));
    if (!Array.isArray(db.servicios)) db.servicios = JSON.parse(JSON.stringify(SEED.servicios));
    if (!Array.isArray(db.usuarios)) db.usuarios = JSON.parse(JSON.stringify(SEED.usuarios));
    if (!Array.isArray(db.actividad)) db.actividad = JSON.parse(JSON.stringify(SEED.actividad));

    db.equipos = db.equipos.map(eq => ({
      serie: eq.serie || `SER-${eq.id}`,
      ...eq
    }));

    db.servicios = db.servicios.map(s => {
      const estadoMigrado = s.estado === 'En proceso' ? 'En reparación' : (s.estado || 'Pendiente');
      const esFinal = ESTADOS_GRUPO.FINALIZADOS.includes(estadoMigrado);
      return {
        ...s,
        estado: estadoMigrado,
        prioridad: s.prioridad || 'Media',
        diagnostico: s.diagnostico || '',
        observaciones: s.observaciones || '',
        solucion: s.solucion || '',
        fechaFin: s.fechaFin || (esFinal ? s.fecha : ''),
        historial: Array.isArray(s.historial) && s.historial.length
          ? s.historial
          : [{ fecha: s.fecha || new Date().toISOString().slice(0, 10), autor: 'Sistema', rol: 'admin', estado: estadoMigrado, detalle: 'Registro migrado' }]
      };
    });

    // Garantizar que el administrador demo exista
    if (!db.usuarios.some(u => u.rol === 'admin')) {
      db.usuarios.unshift(JSON.parse(JSON.stringify(SEED.usuarios[0])));
    }

    // Vincular automáticamente técnicos antiguos que no tengan cuenta de usuario
    db.tecnicos.forEach(t => {
      const hasUser = db.usuarios.some(u => u.tecnicoId === t.id);
      if (!hasUser) {
        const baseUser = slugUsername(t.nombre);
        let username = baseUser;
        let idx = 2;
        while (db.usuarios.some(u => u.username.toLowerCase() === username.toLowerCase())) {
          username = `${baseUser}${idx++}`;
        }
        db.usuarios.push({
          id: this.nextId('usuarios', 'U', 2),
          nombre: t.nombre,
          username,
          correo: `${username}@erservices.co`,
          rol: 'tecnico',
          tecnicoId: t.id,
          activo: t.estado === 'Activo',
          esDemo: true,
          demoPassHint: 'tecnico123',
          passHash: demoHash('tecnico123')
        });
      }
    });
  },

  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.db));
    } catch (e) {
      /* Modo memoria si localStorage no está disponible */
    }
  },

  reset() {
    try {
      localStorage.removeItem(this.key);
      localStorage.removeItem(Auth.sessionKey);
    } catch (e) {
      /* noop */
    }
    location.href = 'login.html';
  },

  find(col, id) {
    return (this.db[col] || []).find(r => r.id === id);
  },

  nextId(col, prefix, pad) {
    const items = this.db[col] || [];
    const n = Math.max(0, ...items.map(r => {
      const num = parseInt(String(r.id || '').split('-')[1], 10);
      return Number.isFinite(num) ? num : 0;
    })) + 1;
    return `${prefix}-${String(n).padStart(pad, '0')}`;
  },

  registrarActividad(accion, detalle, servicioId = null) {
    const user = Auth.currentUser();
    const ahora = new Date();
    const fecha = ahora.toISOString().slice(0, 10);
    const hora = ahora.toTimeString().slice(0, 5);
    this.db.actividad.unshift({
      id: this.nextId('actividad', 'A', 3),
      fecha,
      hora,
      autor: user ? user.nombre : 'Sistema',
      rol: user ? user.rol : 'admin',
      accion,
      detalle,
      servicioId
    });
    if (this.db.actividad.length > 40) this.db.actividad.length = 40;
  },

  /**
   * Crea un técnico y su cuenta de usuario asociada evitando duplicados.
   */
  registrarTecnicoConUsuario({ nombre, especialidad, telefono, estado = 'Activo', username, correo, password }) {
    const cleanName = String(nombre || '').trim();
    const baseUser = slugUsername(username || cleanName);
    let uniqueUser = baseUser;
    let i = 2;
    while (this.db.usuarios.some(u => u.username.toLowerCase() === uniqueUser.toLowerCase())) {
      uniqueUser = `${baseUser}${i++}`;
    }

    const cleanCorreo = String(correo || `${uniqueUser}@erservices.co`).trim().toLowerCase();
    const rawPass = String(password || 'tecnico123').trim() || 'tecnico123';

    const tecnico = {
      id: this.nextId('tecnicos', 'T', 2),
      nombre: cleanName,
      especialidad: String(especialidad || '').trim(),
      telefono: String(telefono || '').trim(),
      estado
    };
    this.db.tecnicos.push(tecnico);

    const usuario = {
      id: this.nextId('usuarios', 'U', 2),
      nombre: cleanName,
      username: uniqueUser,
      correo: cleanCorreo,
      rol: 'tecnico',
      tecnicoId: tecnico.id,
      activo: estado === 'Activo',
      esDemo: true,
      demoPassHint: rawPass,
      passHash: demoHash(rawPass)
    };
    this.db.usuarios.push(usuario);

    this.registrarActividad('Nuevo técnico', `${tecnico.nombre} (${tecnico.id}) vinculado a @${usuario.username}`);
    this.save();
    return { tecnico, usuario, claveDemo: rawPass };
  },

  /**
   * Asocia una cuenta nueva o actualiza la cuenta existente de un técnico.
   */
  asociarCuentaATecnico({ tecnicoId, nombre, username, correo, rol = 'tecnico', password, activo = true }) {
    const tec = tecnicoId ? this.find('tecnicos', tecnicoId) : null;
    const existente = tecnicoId ? this.db.usuarios.find(u => u.tecnicoId === tecnicoId) : null;
    const cleanUser = String(username || slugUsername(nombre || (tec ? tec.nombre : 'usuario'))).trim().toLowerCase();
    const cleanMail = String(correo || `${cleanUser}@erservices.co`).trim().toLowerCase();
    const rawPass = String(password || '').trim();

    if (existente) {
      existente.username = cleanUser;
      existente.correo = cleanMail;
      existente.rol = rol;
      existente.activo = Boolean(activo);
      if (tec) existente.nombre = tec.nombre;
      if (rawPass) {
        existente.passHash = demoHash(rawPass);
        existente.demoPassHint = rawPass;
      }
      if (tec) tec.estado = existente.activo ? 'Activo' : 'Inactivo';
      this.registrarActividad('Cuenta actualizada', `Usuario @${existente.username} actualizado (${rol})`);
      this.save();
      return existente;
    }

    const finalPass = rawPass || (rol === 'admin' ? 'admin123' : 'tecnico123');
    const nuevo = {
      id: this.nextId('usuarios', 'U', 2),
      nombre: String(nombre || (tec ? tec.nombre : cleanUser)).trim(),
      username: cleanUser,
      correo: cleanMail,
      rol,
      tecnicoId: tecnicoId || null,
      activo: Boolean(activo),
      esDemo: true,
      demoPassHint: finalPass,
      passHash: demoHash(finalPass)
    };
    this.db.usuarios.push(nuevo);
    if (tec) tec.estado = nuevo.activo ? 'Activo' : 'Inactivo';
    this.registrarActividad('Usuario creado', `Cuenta @${nuevo.username} asociada`);
    this.save();
    return nuevo;
  },

  restablecerCredencialesDemo(usuarioId, nuevaClave) {
    const u = this.find('usuarios', usuarioId);
    if (!u) return null;
    const pass = String(nuevaClave || (u.rol === 'admin' ? 'admin123' : 'tecnico123')).trim();
    u.passHash = demoHash(pass);
    u.demoPassHint = pass;
    this.registrarActividad('Credenciales demo', `Restablecida clave de demostración para @${u.username}`);
    this.save();
    return { usuario: u, claveDemo: pass };
  },

  /**
   * Actualiza un servicio verificando permisos de rol y registrando trazabilidad.
   */
  actualizarServicioTecnico(servicioId, cambios = {}) {
    const raw = this.find('servicios', servicioId);
    if (!raw) return { ok: false, error: 'Servicio no encontrado.' };
    const user = Auth.currentUser();
    if (!Auth.canAccessService(raw)) {
      return { ok: false, error: 'No tienes autorización para modificar este servicio.' };
    }

    const hoy = new Date().toISOString().slice(0, 10);
    const prevEstado = raw.estado;
    const prevTecnico = raw.tecnicoId;
    const notasHistorial = [];

    if (typeof cambios.estado === 'string' && ESTADOS.includes(cambios.estado) && cambios.estado !== raw.estado) {
      raw.estado = cambios.estado;
      notasHistorial.push(`Estado: ${prevEstado} → ${raw.estado}`);
      if (ESTADOS_GRUPO.FINALIZADOS.includes(raw.estado)) {
        raw.fechaFin = raw.fechaFin || hoy;
      } else {
        raw.fechaFin = '';
      }
    }

    if (typeof cambios.prioridad === 'string' && PRIORIDADES.includes(cambios.prioridad)) {
      raw.prioridad = cambios.prioridad;
    }

    // Solo administrador puede reasignar técnico
    if (Auth.isAdmin() && typeof cambios.tecnicoId === 'string' && cambios.tecnicoId && cambios.tecnicoId !== raw.tecnicoId) {
      raw.tecnicoId = cambios.tecnicoId;
      const tNuevo = this.find('tecnicos', raw.tecnicoId);
      if (raw.estado === 'Pendiente') {
        raw.estado = 'Asignado';
      }
      notasHistorial.push(`Asignado a ${tNuevo ? tNuevo.nombre : raw.tecnicoId}`);
    }

    if (typeof cambios.diagnostico === 'string' && cambios.diagnostico.trim() !== raw.diagnostico) {
      raw.diagnostico = cambios.diagnostico.trim();
      if (raw.diagnostico) notasHistorial.push('Diagnóstico actualizado');
    }

    if (typeof cambios.observaciones === 'string' && cambios.observaciones.trim() !== raw.observaciones) {
      raw.observaciones = cambios.observaciones.trim();
      if (raw.observaciones) notasHistorial.push('Observaciones actualizadas');
    }

    if (typeof cambios.solucion === 'string' && cambios.solucion.trim() !== raw.solucion) {
      raw.solucion = cambios.solucion.trim();
      if (raw.solucion) notasHistorial.push('Solución registrada');
    }

    if (ESTADOS_GRUPO.FINALIZADOS.includes(raw.estado) && !raw.fechaFin) {
      raw.fechaFin = hoy;
    }

    if (!Array.isArray(raw.historial)) raw.historial = [];
    const detalleHist = notasHistorial.length ? notasHistorial.join(' · ') : 'Ficha técnica actualizada';
    raw.historial.unshift({
      fecha: hoy,
      autor: user ? user.nombre : 'Sistema',
      rol: user ? user.rol : 'admin',
      estado: raw.estado,
      detalle: detalleHist
    });

    const vista = Q.vista(raw);
    this.registrarActividad(raw.estado, `${raw.id} (${vista.equipo}): ${detalleHist}`, raw.id);
    this.save();
    return { ok: true, servicio: raw, prevTecnico };
  }
};

const Auth = {
  sessionKey: 'erservices.session.v1',

  hashDemo: demoHash,

  currentUser() {
    let sess = null;
    try {
      sess = JSON.parse(localStorage.getItem(this.sessionKey));
    } catch (e) {
      return null;
    }
    if (!sess || !sess.userId) return null;
    const u = Store.find('usuarios', sess.userId);
    if (!u || !u.activo) return null;
    if (u.rol === 'tecnico' && u.tecnicoId) {
      const tec = Store.find('tecnicos', u.tecnicoId);
      if (!tec || tec.estado !== 'Activo') return null;
    }
    return u;
  },

  login(identificador, password) {
    const idClean = String(identificador || '').trim().toLowerCase();
    const passClean = String(password || '');
    if (!idClean || !passClean) {
      return { ok: false, error: 'Ingresa tu usuario o correo electrónico y tu contraseña.' };
    }

    const user = Store.db.usuarios.find(u =>
      u.username.toLowerCase() === idClean ||
      u.correo.toLowerCase() === idClean ||
      u.id.toLowerCase() === idClean ||
      (u.tecnicoId && u.tecnicoId.toLowerCase() === idClean)
    );

    if (!user || user.passHash !== demoHash(passClean)) {
      return { ok: false, error: 'Credenciales incorrectas. Verifica tu usuario o correo y contraseña.' };
    }

    if (!user.activo) {
      return { ok: false, error: 'Esta cuenta está desactivada. Solicita activación al administrador.' };
    }

    if (user.rol === 'tecnico' && user.tecnicoId) {
      const tec = Store.find('tecnicos', user.tecnicoId);
      if (!tec || tec.estado !== 'Activo') {
        return { ok: false, error: 'El perfil de técnico asociado se encuentra inactivo.' };
      }
    }

    const sessionPayload = {
      userId: user.id,
      rol: user.rol,
      tecnicoId: user.tecnicoId || null,
      loginAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(this.sessionKey, JSON.stringify(sessionPayload));
    } catch (e) {
      /* noop */
    }
    Store.registrarActividad('Inicio de sesión', `${user.nombre} (${user.rol === 'admin' ? 'Administrador' : 'Técnico'})`);
    Store.save();
    return { ok: true, user };
  },

  logout() {
    try {
      localStorage.removeItem(this.sessionKey);
    } catch (e) {
      /* noop */
    }
    location.href = 'login.html';
  },

  isAdmin() {
    const u = this.currentUser();
    return Boolean(u && u.rol === 'admin');
  },

  isTecnico() {
    const u = this.currentUser();
    return Boolean(u && u.rol === 'tecnico');
  },

  canAccessService(servicio) {
    const u = this.currentUser();
    if (!u || !servicio) return false;
    if (u.rol === 'admin') return true;
    return u.rol === 'tecnico' && Boolean(u.tecnicoId) && servicio.tecnicoId === u.tecnicoId;
  }
};

/* Contrato de abstracción preparado para futura migración a Backend + PostgreSQL */
const Repository = {
  mode: 'localStorage-prototype',
  listServicios: () => Q.serviciosVisibles(Auth.currentUser()),
  getServicio: id => {
    const s = Store.find('servicios', id);
    return Auth.canAccessService(s) ? s : null;
  },
  updateServicio: (id, data) => Store.actualizarServicioTecnico(id, data)
};

Store.init();

const Q = {
  grupoEstado(estado) {
    if (!estado || estado === 'Sin servicio') return 'sin-servicio';
    if (ESTADOS_GRUPO.PENDIENTES.includes(estado)) return 'pendientes';
    if (ESTADOS_GRUPO.EN_PROCESO.includes(estado)) return 'proceso';
    if (estado === 'Terminado') return 'terminados';
    if (estado === 'Entregado') return 'entregados';
    return 'proceso';
  },

  vista(s) {
    const c = Store.find('clientes', s.clienteId);
    const e = Store.find('equipos', s.equipoId);
    const t = Store.find('tecnicos', s.tecnicoId);
    return {
      ...s,
      cliente: c ? c.nombre : '—',
      clienteTel: c ? c.telefono : '',
      equipo: e ? `${e.marca} ${e.modelo}` : '—',
      equipoTipo: e ? e.tipo : '—',
      equipoSerie: e ? (e.serie || '—') : '—',
      tecnico: t ? t.nombre : 'Sin asignar',
      grupoEstado: Q.grupoEstado(s.estado)
    };
  },

  equiposDe: cid => Store.db.equipos.filter(e => e.clienteId === cid),

  ultimoServicio: eid => Store.db.servicios
    .filter(s => s.equipoId === eid)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id))[0],

  estadoEquipo(eid) {
    const s = Q.ultimoServicio(eid);
    return s ? s.estado : 'Sin servicio';
  },

  serviciosVisibles(user) {
    if (!user) return [];
    if (user.rol === 'admin') return Store.db.servicios.slice();
    if (user.rol === 'tecnico' && user.tecnicoId) {
      return Store.db.servicios.filter(s => s.tecnicoId === user.tecnicoId);
    }
    return [];
  },

  usuarioDeTecnico(tid) {
    return Store.db.usuarios.find(u => u.tecnicoId === tid) || null;
  }
};
