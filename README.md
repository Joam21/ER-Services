# ER Services

Prototipo web académico para gestionar un taller de servicio técnico de computadores. Cada orden vincula al cliente, su equipo y el técnico asignado, y conserva el problema reportado, diagnóstico, observaciones, solución, estado y valor estimado en COP.

**[Abrir ER Services](https://joam21.github.io/ER-Services/index.html)**

## Funcionalidades de la v2.0

| Área | Funciones |
| --- | --- |
| Acceso de demostración | Inicio de sesión por usuario o correo, detección automática del rol y bloqueo de cuentas inactivas. |
| Administración | Panel operativo con indicadores, actividad reciente y gráficos por mes, tipo y estado. |
| Clientes y equipos | Registro, búsqueda, historial de reparaciones y consulta del estado derivado de la orden más reciente del equipo. |
| Órdenes de servicio | Registro y asignación de trabajos, filtros por estado, prioridad y tipo, ficha técnica e historial de cambios. |
| Mesa del técnico | Trabajos asignados a la cuenta, actualización de la ficha e historial de trabajos terminados o entregados. |
| Técnicos y usuarios | Alta de un técnico con cuenta vinculada, activación o desactivación y gestión de roles y claves de demostración. |
| Reportes | Filtro por fecha de ingreso, gráficos y suma de valores estimados de órdenes terminadas o entregadas. |

Las órdenes admiten siete estados: **Pendiente, Asignado, En diagnóstico, En reparación, Esperando repuesto, Terminado y Entregado**. La interfaz es adaptable y muestra un menú específico para cada rol.

## Probar la demostración

Abra **Cuentas de demostración** en la pantalla de acceso y seleccione un perfil para completar el formulario. El administrador gestiona el taller y el técnico trabaja con sus propias asignaciones. El prototipo incluye clientes, equipos y órdenes ficticios listos para explorar.

La aplicación usa HTML, CSS y JavaScript nativo. Se sirve como sitio estático desde la raíz de la rama `main`. Los gráficos se generan en el navegador y los recursos se cargan mediante rutas relativas.

Para servir una copia local, ejecute desde la carpeta del proyecto:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra [el acceso local](http://127.0.0.1:8000/login.html). La aplicación se ejecuta sin compilación ni instalación de dependencias propias.

## Datos y alcance

- El navegador guarda los registros en `localStorage` bajo `erservices.v1` y la sesión bajo `erservices.session.v1`. Los cambios son locales al perfil y al origen.
- El acceso y los permisos se simulan en el cliente. Las cuentas incluidas son ficticias y están destinadas a la demostración.
- El indicador **Ingresos** suma valores estimados de órdenes finalizadas. Los cobros, la facturación y la sincronización entre dispositivos quedan fuera del alcance.
- `js/data.js` contiene el modelo, la persistencia y el acceso. `js/app.js` comparte la navegación, la ficha de orden y los gráficos. `css/styles.css` y `assets/brand/` contienen los estilos y recursos visuales utilizados.
