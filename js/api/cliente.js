// ÚNICO archivo que sabe que el backend es Apps Script.
// Para migrar a Node + Express: cambiá esta función (o cada servicio por rutas REST).
import { CONFIG } from '../config.js';

export async function llamar(accion, datos = {}) {
  if (!CONFIG.URL_API) {
    throw new Error('Falta configurar URL_API en js/config.js (ver README).');
  }

  let respuesta;
  try {
    respuesta = await fetch(CONFIG.URL_API, {
      method: 'POST',
      // text/plain evita el preflight CORS, que Apps Script no responde.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion, datos })
    });
    respuesta = await respuesta.json();
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisá tu conexión y la URL.');
  }

  if (!respuesta.ok) throw new Error(respuesta.error);
  return respuesta.datos;
}
