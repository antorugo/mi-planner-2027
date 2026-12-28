/**
 * Tasks.gs — crear, leer, modificar y eliminar tareas.
 *
 * CAMPOS sigue el MISMO ORDEN que las columnas de HOJAS.TAREAS.
 * El frontend solo conoce estos nombres, nunca las columnas de la planilla.
 */
const CAMPOS_TAREA = ['id', 'usuarioId', 'titulo', 'descripcion', 'fecha', 'horaInicio',
  'horaFin', 'prioridad', 'categoria', 'estado', 'fechaCreacion'];

const CAMPOS_EDITABLES = ['titulo', 'descripcion', 'fecha', 'horaInicio', 'horaFin',
  'prioridad', 'categoria', 'estado'];

function listarTareas(datos) {
  exigirUsuario(datos.usuarioId);

  return leerFilas(HOJAS.TAREAS)
    .filter(function (fila) { return fila[1] === datos.usuarioId; })
    .map(filaATarea);
}

function crearTarea(datos) {
  exigirUsuario(datos.usuarioId);

  const tarea = {
    id: Utilities.getUuid(),
    usuarioId: datos.usuarioId,
    descripcion: '',
    horaInicio: '',
    horaFin: '',
    prioridad: 'Media',
    categoria: 'Personal',
    estado: 'Pendiente',
    fechaCreacion: new Date().toISOString()
  };
  copiarEditables(datos.tarea, tarea);
  validarTarea(tarea);

  escribirFila(HOJAS.TAREAS, obtenerHoja(HOJAS.TAREAS).getLastRow() + 1, tareaAFila(tarea));
  return tarea;
}

function actualizarTarea(datos) {
  const encontrada = buscarTarea(datos.id, datos.usuarioId);
  const tarea = filaATarea(encontrada.fila);

  copiarEditables(datos.cambios, tarea);
  validarTarea(tarea);

  escribirFila(HOJAS.TAREAS, encontrada.numeroFila, tareaAFila(tarea));
  return tarea;
}

function eliminarTarea(datos) {
  const encontrada = buscarTarea(datos.id, datos.usuarioId);
  obtenerHoja(HOJAS.TAREAS).deleteRow(encontrada.numeroFila);
  return { id: datos.id };
}

/* ---------- Ayudantes ---------- */

function exigirUsuario(usuarioId) {
  const existe = leerFilas(HOJAS.USUARIOS).some(function (fila) { return fila[0] === usuarioId; });
  if (!existe) throw new Error('Usuario no válido. Volvé a iniciar sesión.');
}

/** Solo encuentra la tarea si además pertenece a ese usuario. */
function buscarTarea(id, usuarioId) {
  const filas = leerFilas(HOJAS.TAREAS);
  const indice = filas.findIndex(function (fila) {
    return fila[0] === id && fila[1] === usuarioId;
  });
  if (indice === -1) throw new Error('No se encontró la tarea.');
  return { fila: filas[indice], numeroFila: indice + 2 }; // +1 encabezado, +1 base 1
}

function copiarEditables(origen, destino) {
  CAMPOS_EDITABLES.forEach(function (campo) {
    if (origen && origen[campo] !== undefined) destino[campo] = String(origen[campo]).trim();
  });
}

function validarTarea(tarea) {
  if (!tarea.titulo) throw new Error('La tarea necesita un título.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarea.fecha || '')) throw new Error('La fecha no es válida.');
}

function filaATarea(fila) {
  const tarea = {};
  CAMPOS_TAREA.forEach(function (campo, i) { tarea[campo] = fila[i]; });
  return tarea;
}

function tareaAFila(tarea) {
  return CAMPOS_TAREA.map(function (campo) { return tarea[campo] || ''; });
}
