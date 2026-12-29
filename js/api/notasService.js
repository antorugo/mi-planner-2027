import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

// El usuario se toma al crear el servicio: así el último autoguardado
// funciona aunque en ese momento se esté cerrando la sesión.
export function crearNotasService() {
  const usuarioId = obtenerSesion().id;
  return {
    listar: () => llamar('notas.listar', { usuarioId }),
    crear: () => llamar('notas.crear', { usuarioId }),
    actualizar: (id, cambios) => llamar('notas.actualizar', { usuarioId, id, cambios }),
    eliminar: (id) => llamar('notas.eliminar', { usuarioId, id })
  };
}
