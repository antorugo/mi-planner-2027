/**
 * Config.gs — nombres de hojas y columnas.
 *
 * NUEVA HOJA (para una futura sección):
 *   1. Agregá una entrada en HOJAS con su nombre y columnas.
 *   2. Ejecutá configurarHojas() desde el editor (no borra datos existentes).
 *   3. Creá su archivo .gs y registrá sus acciones en Code.gs.
 */
const HOJAS = {
  USUARIOS: {
    nombre: 'Usuarios',
    columnas: ['ID', 'Usuario', 'Contraseña']
  },
  TAREAS: {
    nombre: 'Tareas',
    columnas: ['ID', 'UsuarioID', 'Título', 'Descripción', 'Fecha', 'Hora de inicio',
      'Hora de finalización', 'Prioridad', 'Categoría', 'Estado', 'Fecha de creación']
  }
};

/** Ejecutar UNA VEZ desde el editor de Apps Script. */
function configurarHojas() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(HOJAS).forEach(function (clave) {
    const definicion = HOJAS[clave];
    const hoja = libro.getSheetByName(definicion.nombre) || libro.insertSheet(definicion.nombre);

    // Todo como texto plano: evita que Sheets convierta fechas, horas o "0123".
    hoja.getRange(1, 1, hoja.getMaxRows(), definicion.columnas.length).setNumberFormat('@');
    hoja.getRange(1, 1, 1, definicion.columnas.length)
      .setValues([definicion.columnas])
      .setFontWeight('bold');
    hoja.setFrozenRows(1);
  });
}

/* ---------- Ayudantes de hojas, compartidos por todos los servicios ---------- */

function obtenerHoja(definicion) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(definicion.nombre);
  if (!hoja) throw new Error('Falta la hoja "' + definicion.nombre + '". Ejecutá configurarHojas().');
  return hoja;
}

/** Devuelve las filas de datos (sin encabezado) como texto. */
function leerFilas(definicion) {
  return obtenerHoja(definicion).getDataRange().getDisplayValues().slice(1);
}

/** Escribe una fila como texto. numeroFila es el número real en la hoja. */
function escribirFila(definicion, numeroFila, valores) {
  const hoja = obtenerHoja(definicion);
  if (numeroFila > hoja.getMaxRows()) hoja.insertRowsAfter(hoja.getMaxRows(), 100);

  const seguros = valores.map(function (valor) {
    const texto = String(valor);
    // Impide que un texto como "=1+1" se guarde como fórmula.
    return /^['=+\-@]/.test(texto) ? "'" + texto : texto;
  });

  hoja.getRange(numeroFila, 1, 1, seguros.length).setNumberFormat('@').setValues([seguros]);
}
