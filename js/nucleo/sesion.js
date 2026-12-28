const CLAVE = 'miPlanner.sesion';

export function obtenerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE));
  } catch {
    return null;
  }
}

export const guardarSesion = (usuario) => localStorage.setItem(CLAVE, JSON.stringify(usuario));
export const borrarSesion = () => localStorage.removeItem(CLAVE);
