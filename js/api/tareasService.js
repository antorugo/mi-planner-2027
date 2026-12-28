// NUEVO SERVICIO: creá un archivo como este por cada tipo de dato (ej. notasService.js).
import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

const usuarioId = () => obtenerSesion().id;

export const tareasService = {
  listar: () => llamar('tareas.listar', { usuarioId: usuarioId() }),
  crear: (tarea) => llamar('tareas.crear', { usuarioId: usuarioId(), tarea }),
  actualizar: (id, cambios) => llamar('tareas.actualizar', { usuarioId: usuarioId(), id, cambios }),
  eliminar: (id) => llamar('tareas.eliminar', { usuarioId: usuarioId(), id })
};
