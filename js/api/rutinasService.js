import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

const usuarioId = () => obtenerSesion().id;

export const rutinasService = {
  listar: () => llamar('rutinas.listar', { usuarioId: usuarioId() }),
  guardar: (rutina) => llamar('rutinas.guardar', { usuarioId: usuarioId(), rutina }),
  eliminar: (id) => llamar('rutinas.eliminar', { usuarioId: usuarioId(), id }),
  marcar: (marca) => llamar('rutinas.marcar', { usuarioId: usuarioId(), ...marca })
};
