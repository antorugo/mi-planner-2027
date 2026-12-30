import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

const usuarioId = () => obtenerSesion().id;

export const proyectosService = {
  listar: () => llamar('proyectos.listar', { usuarioId: usuarioId() }),
  guardar: (proyecto) => llamar('proyectos.guardar', { usuarioId: usuarioId(), proyecto }),
  eliminar: (id) => llamar('proyectos.eliminar', { usuarioId: usuarioId(), id })
};
