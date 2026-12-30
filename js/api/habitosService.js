import { llamar } from './cliente.js';
import { obtenerSesion } from '../nucleo/sesion.js';

const usuarioId = () => obtenerSesion().id;

export const habitosService = {
  listar: () => llamar('habitos.listar', { usuarioId: usuarioId() }),
  guardar: (habito) => llamar('habitos.guardar', { usuarioId: usuarioId(), habito }),
  eliminar: (id) => llamar('habitos.eliminar', { usuarioId: usuarioId(), id }),
  marcar: (marca) => llamar('habitos.marcar', { usuarioId: usuarioId(), ...marca })
};
