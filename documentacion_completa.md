# SoporteColab — Plataforma de Gestión Colaborativa de Solicitudes de Soporte

## Arquitectura del Proyecto (MVC)

```
AplicacionWeb/
├── package.json                    # Dependencias y scripts npm (dev, seed, db:sprint3, db:schema)
├── .env                            # Variables de entorno (DB, puerto, session secret)
├── .gitignore                      # Archivos ignorados por Git
├── database/
│   ├── schema.sql                  # Script SQL base (PostgreSQL)
│   ├── sprint3.sql                 # Script SQL Sprint 3 (tabla exportaciones e índices)
│   └── ejecutar-sql.js             # Utilidad Node.js para ejecutar scripts SQL
└── src/
    ├── app.js                      # Punto de entrada de Express y montaje de rutas
    ├── config/
    │   ├── database.js             # Pool de conexiones PostgreSQL (pg)
    │   └── constants.js            # Estados, transiciones estrictas y roles
    ├── models/                     # MODELO (M) — Acceso a datos
    │   ├── UsuarioModel.js         # Usuarios y autenticación
    │   ├── SolicitudModel.js       # Solicitudes CRUD, filtros (HU09), KPIs (HU10, HU12)
    │   ├── ComentarioModel.js      # Comentarios inmutables (HU06)
    │   ├── CategoriaModel.js       # Categorías de soporte
    │   ├── HistorialModel.js       # Auditoría codificada (HU11), historial_tickets/estados (HU08) y exportaciones (HU12)
    │   └── NotificacionModel.js    # Notificaciones en app
    ├── controllers/                # CONTROLADOR (C) — Lógica de negocio
    │   ├── AuthController.js       # Login/Logout (HU01)
    │   ├── DashboardController.js  # Panel principal por rol
    │   ├── SolicitudController.js  # HU02-HU05, HU07 (estados estrictos), HU08 (confirmar/reabrir)
    │   ├── ComentarioController.js # HU06 (comentarios inmutables y validados)
    │   ├── BusquedaController.js   # HU09 (búsqueda y filtros)
    │   ├── IndicadoresController.js# HU10 (KPIs agregados sin ranking individual)
    │   ├── AuditoriaController.js  # HU11 (auditoría en solo lectura con actores codificados)
    │   ├── ReporteController.js    # HU12 (exportación CSV segura y trazable)
    │   └── NotificacionController.js
    ├── middlewares/                # Capas transversales
    │   ├── auth.js                 # Autenticación + Autorización por rol (CC2)
    │   └── validators.js           # Validación de entradas express-validator
    ├── routes/                     # Definición de rutas
    │   ├── authRoutes.js           # /auth/*
    │   ├── dashboardRoutes.js      # /dashboard
    │   ├── solicitudRoutes.js      # /solicitudes/* (incluye HU06, HU07, HU08, HU09, HU12)
    │   ├── indicadoresRoutes.js    # /indicadores (HU10 - Coordinador)
    │   ├── auditoriaRoutes.js      # /auditoria (HU11 - Auditor y Coordinador)
    │   └── notificacionRoutes.js   # /notificaciones/*
    ├── views/                      # VISTA (V) — EJS + Bootstrap 5
    │   ├── layouts/
    │   │   ├── main.ejs            # Layout principal con navbar reactiva por rol
    │   │   └── auth.ejs            # Layout para login
    │   ├── auth/login.ejs          # Formulario de login
    │   ├── dashboard/index.ejs     # Panel con estadísticas y tabla principal
    │   ├── solicitudes/
    │   │   ├── crear.ejs           # Formulario nueva solicitud
    │   │   ├── detalle.ejs         # Detalle con acciones contextuales por rol
    │   │   ├── gestionar.ejs       # Lista priorizada/asignable (coordinador)
    │   │   └── buscar.ejs          # HU09: Buscador avanzado y filtros
    │   ├── indicadores/
    │   │   └── index.ejs           # HU10: Panel de métricas agregadas (sin ranking individual)
    │   ├── auditoria/
    │   │   └── index.ejs           # HU11: Historial de auditoría con actores codificados
    │   ├── notificaciones/index.ejs
    │   └── errors/
    │       ├── 404.ejs
    │       └── 500.ejs
    ├── public/                     # Archivos estáticos
    │   ├── css/styles.css          # Sistema de diseño y variables CSS
    │   └── js/main.js              # JavaScript frontend interactivo
    └── database/
        └── seed.js                 # Script de inicialización y datos de prueba
```

---

## Cobertura de Historias de Usuario

| Sprint | HU | Descripción | Archivo(s) Principal(es) | Estado |
|:---:|:---:|---|---|:---:|
| 1 | HU01 | Iniciar sesión por rol | `AuthController.js`, `auth.js` | ✅ |
| 1 | HU02 | Crear solicitud | `SolicitudController.crear()` | ✅ |
| 1 | HU03 | Consultar solicitudes propias | `SolicitudController.verDetalle()` | ✅ |
| 1 | HU04 | Priorizar solicitudes | `SolicitudController.actualizarPrioridad()` | ✅ |
| 2 | HU05 | Asignar solicitud a agente | `SolicitudController.asignar()` | ✅ |
| 2 | HU06 | Registrar comentarios inmutables | `ComentarioController.crear()`, `solicitudRoutes.js` | ✅ *(Corregido)* |
| 2 | HU07 | Cambiar estado (máquina estricta) | `SolicitudController.cambiarEstado()`, `constants.js` | ✅ *(Corregido)* |
| 2 | HU08 | Confirmar o reabrir solución | `SolicitudController.confirmar/reabrir()` | ✅ *(Corregido)* |
| 2 | CC1  | Prioridad Alta → Justificación | `validators.js`, `SolicitudController.js` | ✅ |
| 3 | HU09 | Búsqueda y filtrado de solicitudes | `BusquedaController.js`, `SolicitudModel.js`, `buscar.ejs` | ✅ |
| 3 | HU10 | Indicadores agregados de gestión | `IndicadoresController.js`, `SolicitudModel.js`, `indicadores/index.ejs` | ✅ |
| 3 | HU11 | Auditoría y trazabilidad codificada | `AuditoriaController.js`, `HistorialModel.js`, `auditoria/index.ejs` | ✅ |
| 3 | HU12 | Exportación segura de reportes CSV | `ReporteController.js`, `HistorialModel.js` | ✅ |
| 3 | CC2  | Privacidad y Sólo Lectura | `auth.js`, `ReporteController.js`, `AuditoriaController.js` | ✅ |

---

## Criterios de Aceptación Verificados

### HU01 — Iniciar sesión
- ✅ Credenciales válidas permiten acceso según rol asignado.
- ✅ Credenciales inválidas devuelven mensaje genérico para mitigar enumeración de usuarios.
- ✅ Cierre de sesión seguro con destrucción de sesión.
- ✅ Restricción de acceso transversal entre roles no autorizados.

### HU02 — Crear solicitud
- ✅ Título, descripción y categoría obligatorios con validación en servidor.
- ✅ Generación de código correlativo único (`SOL-00001`).
- ✅ Registro automático de fecha, estado inicial "Nuevo" y propietario actual.

### HU03 — Consultar solicitudes propias
- ✅ El rol Solicitante visualiza únicamente sus propios tickets.
- ✅ Vista de detalle con estado, historial y trazabilidad.

### HU04 — Priorizar solicitudes
- ✅ Niveles válidos: Baja, Media, Alta, Urgente.
- ✅ Registro del cambio en `historial_prioridad` y tabla `auditoria`.
- ✅ Gestión exclusiva del Coordinador.

### HU05 — Asignar solicitud a agente
- ✅ Asignación restringida a usuarios con rol Agente activos.
- ✅ Trazabilidad en `historial_asignaciones`.
- ✅ Generación de notificación interna en la aplicación.

### HU06 — Registrar comentarios *(Ajustes Sprint 2)*
- ✅ **Validación estricta de contenido:** Se rechazan textos vacíos o con solo espacios tanto en backend como frontend.
- ✅ **Inmutabilidad absoluta:** Bloqueo de métodos `PUT`, `PATCH` y `DELETE` respondiendo con código HTTP `405 Method Not Allowed`.
- ✅ No se permite agregar comentarios a solicitudes que se encuentren en estado "Cerrado".

### HU07 — Cambiar estado del ticket *(Ajustes Sprint 2)*
- ✅ **Máquina de estados estricta:** Flujo secuencial `Nuevo` → `Abierto` → `En Progreso` → `Resuelto`.
- ✅ **Bloqueo de saltos indebidos:** Un agente NO puede saltar de "Nuevo" directamente a "Cerrado" ni transicionar a "Cerrado" o "Reabierto" mediante este endpoint.
- ✅ En caso de enviar un estado inválido o no permitido, el backend retorna código HTTP `400 Bad Request`.
- ✅ Registro obligatorio de cada transición en `historial_estados` y `auditoria`.

### HU08 — Confirmar o reabrir solución *(Ajustes estrictos de negocio)*
- ✅ **Exclusividad del Solicitante (Creador):** Solo el usuario creador del ticket (`propietario_id === usuario_id`) puede confirmar o reabrir. Si otro usuario lo intenta, se rechaza con código HTTP `403 Forbidden`.
- ✅ **Precondición estricta de estado:** El ticket original debe estar obligatoriamente en estado `"Resuelta"` (o `"Resuelto"`). En caso contrario, la petición se rechaza retornando código HTTP `400 Bad Request`.
- ✅ **Ruta Confirmar (`POST /solicitudes/:id/confirmar`):**
  - Cambia el estado del ticket a `"Cerrado"`.
  - Inserta el evento en la tabla `historial_tickets` (y en `historial_estados` para compatibilidad de vistas).
  - Registra el evento en la tabla `auditoria`.
- ✅ **Ruta Reabrir (`POST /solicitudes/:id/reabrir`):**
  - El body de la petición **DEBE incluir el campo `motivo`** (texto no vacío).
  - Si el campo `motivo` no existe, es texto vacío o contiene solo espacios, tanto el middleware (`validarReapertura`) como el controlador retornan un error con código HTTP `400 Bad Request`.
  - Si es válido, cambia el estado a `"Reabierto"`.
  - Inserta el evento en la tabla `historial_tickets` incluyendo obligatoriamente el texto del motivo.
  - Inserta un comentario de sistema asociado a la reapertura y notifica al agente asignado.
- ✅ **Soporte Dual (API REST / Web):** Las rutas devuelven respuestas JSON con sus códigos de estado HTTP estándar (`200`, `400`, `401`, `403`, `404`) para clientes API o pruebas automatizadas, y redirección con mensajes flash para navegación web.

### Cambio de Alcance Sprint 2 (CC1)
- ✅ Prioridad "Alta" o "Urgente" requiere obligatoriamente justificación y fecha objetivo.


---

### Sprint 3: Nuevas Funcionalidades y Cumplimiento

### HU09 — Búsqueda y filtrado de solicitudes
- ✅ Búsqueda por texto libre en `título` y `descripción`.
- ✅ Filtros combinables por `estado`, `prioridad` y `categoría`.
- ✅ **Respeto a roles y permisos:** El solicitante solo busca sobre sus propios tickets; agentes y coordinadores buscan sobre todo el universo de tickets.
- ✅ Preservación de filtros en la interfaz tras la consulta.

### HU10 — Indicadores agregados de gestión
- ✅ Métricas agregadas a nivel de proceso:
  - Volumen total de tickets y distribución por estado.
  - Distribución por prioridad y por categoría.
  - Tiempo mediano de ciclo (creación a resolución) calculado mediante `PERCENTILE_CONT(0.5)`.
- ✅ **Cumplimiento de Privacidad:** NO se incluye ranking, métricas individuales ni comparación por agente. Acceso restringido a Coordinadores.

### HU11 — Auditoría y trazabilidad con actores codificados
- ✅ Historial completo de cambios: fecha/hora, campo modificado, valor anterior y nuevo.
- ✅ **Codificación de actores:** Se anonimizan los identificadores reemplazando nombres reales por `"Usuario 1"`, `"Usuario 2"` mediante `DENSE_RANK() OVER (ORDER BY usuario_id)`.
- ✅ **Modo sólo lectura:** Los auditores no tienen botones ni endpoints de modificación/creación/eliminación.

### HU12 — Exportación segura de reportes CSV
- ✅ Descarga de reporte en formato CSV con los filtros aplicados en HU09.
- ✅ **Cumplimiento de Privacidad (CC2):** Se omiten deliberadamente los campos de texto libre (`descripción` y `comentarios`) para proteger información sensible y datos personales.
- ✅ **Trazabilidad:** Cada exportación queda registrada en la tabla `registro_exportaciones` (usuario, filtros usados, cantidad de registros y fecha).

### Cambio de Alcance Sprint 3 (CC2)
- ✅ Rol Auditor opera estrictamente en **modo lectura** (acceso a `/auditoria` y visualización de tickets, sin acciones mutables).
- ✅ La exportación CSV garantiza que no se expongan datos cualitativos ni comentarios de usuarios.

---

## Usuarios de Prueba

| Usuario | Contraseña | Rol | Acceso y Permisos |
|---|---|---|---|
| `solicitante1` | `Password123!` | Solicitante | Crear tickets, ver propios, comentar, confirmar/reabrir propios, buscar propios |
| `solicitante2` | `Password123!` | Solicitante | Crear tickets, ver propios, comentar, confirmar/reabrir propios, buscar propios |
| `agente1` | `Password123!` | Agente | Ver asignados, atender tickets, cambiar estado secuencial, registrar comentarios |
| `agente2` | `Password123!` | Agente | Ver asignados, atender tickets, cambiar estado secuencial, registrar comentarios |
| `coordinador1` | `Password123!` | Coordinador | Priorizar, asignar agentes, KPIs agregados (`/indicadores`), auditoría, exportar CSV |
| `auditor1` | `Password123!` | Auditor | Consulta en solo lectura de auditoría codificada (`/auditoria`), detalle de tickets |

---

## Puesta en Marcha

```bash
# 1. Configurar base de datos PostgreSQL
# Crear la base de datos "soporte_colaborativo" en PostgreSQL
# Verificar o editar las credenciales en el archivo .env

# 2. Instalar dependencias
npm install

# 3. Inicializar base de datos completa con datos semilla (Sprint 1, 2 y 3)
npm run seed

# 4. (Alternativa) Ejecutar scripts SQL individuales
npm run db:schema    # Esquema base inicial
npm run db:sprint3   # Tabla registro_exportaciones e índices de rendimiento

# 5. Iniciar la aplicación en modo desarrollo
npm run dev

# 6. Abrir en el navegador
# http://localhost:3000
```
