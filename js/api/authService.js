import { llamar } from './cliente.js';

export const authService = {
  ingresar: (usuario, contrasena) => llamar('auth.ingresar', { usuario, contrasena }),
  registrar: (usuario, contrasena) => llamar('auth.registrar', { usuario, contrasena })
};
