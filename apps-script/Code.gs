/**
 * Code.gs — punto de entrada de la aplicación web.
 *
 * El frontend envía: { "accion": "tareas.listar", "datos": { ... } }
 * y recibe:          { "ok": true, "datos": ... }  o  { "ok": false, "error": "..." }
 *
 * NUEVO SERVICIO: creá Archivo.gs y registrá sus acciones en ACCIONES.
 */
function obtenerAcciones() {
  // Es una función (y no una constante) para no depender del orden de los archivos.
  return {
    'auth.registrar': { funcion: registrarUsuario, escribe: true },
    'auth.ingresar': { funcion: iniciarSesion, escribe: false },
    'tareas.listar': { funcion: listarTareas, escribe: false },
    'tareas.crear': { funcion: crearTarea, escribe: true },
    'tareas.actualizar': { funcion: actualizarTarea, escribe: true },
    'tareas.eliminar': { funcion: eliminarTarea, escribe: true }
  };
}

function doPost(e) {
  try {
    const pedido = JSON.parse(e.postData.contents);
    const accion = obtenerAcciones()[pedido.accion];
    if (!accion) throw new Error('Acción desconocida.');

    let datos;
    if (accion.escribe) {
      // El bloqueo evita que dos pedidos simultáneos se pisen.
      const bloqueo = LockService.getScriptLock();
      bloqueo.waitLock(10000);
      try {
        datos = accion.funcion(pedido.datos || {});
        SpreadsheetApp.flush();
      } finally {
        bloqueo.releaseLock();
      }
    } else {
      datos = accion.funcion(pedido.datos || {});
    }

    return responder({ ok: true, datos: datos });
  } catch (error) {
    return responder({ ok: false, error: error.message });
  }
}

/** Sirve para comprobar desde el navegador que la publicación funciona. */
function doGet() {
  return responder({ ok: true, datos: 'API de Mi Planner funcionando' });
}

function responder(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}
