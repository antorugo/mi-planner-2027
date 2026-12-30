import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

const usuarioId = () => obtenerSesion().id;

export const hogarService = {
  listar: () => llamar('hogar.listar', { usuarioId: usuarioId() }),
  guardar: (elemento) => llamar('hogar.guardar', { usuarioId: usuarioId(), elemento }),
  eliminar: (id) => llamar('hogar.eliminar', { usuarioId: usuarioId(), id })
};
