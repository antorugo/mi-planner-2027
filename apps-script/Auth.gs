/**
 * Auth.gs — registro e inicio de sesión simples.
 * Columnas de Usuarios: ID | Usuario | Contraseña
 */
function registrarUsuario(datos) {
  const usuario = String(datos.usuario || '').trim();
  const contrasena = String(datos.contrasena || '');

  if (usuario.length < 3) throw new Error('El usuario debe tener al menos 3 caracteres.');
  if (!contrasena) throw new Error('Ingresá una contraseña.');
  if (buscarUsuario(usuario)) throw new Error('Ese nombre de usuario ya está en uso.');

  const id = Utilities.getUuid();
  const numeroFila = obtenerHoja(HOJAS.USUARIOS).getLastRow() + 1;
  escribirFila(HOJAS.USUARIOS, numeroFila, [id, usuario, contrasena]);

  return { id: id, usuario: usuario };
}

function iniciarSesion(datos) {
  const fila = buscarUsuario(String(datos.usuario || '').trim());

  if (!fila || fila[2] !== String(datos.contrasena || '')) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  return { id: fila[0], usuario: fila[1] }; // la contraseña nunca se devuelve
}

/** No distingue mayúsculas: "Kiara" y "kiara" son el mismo usuario. */
function buscarUsuario(nombre) {
  const buscado = nombre.toLowerCase();
  return leerFilas(HOJAS.USUARIOS).find(function (fila) {
    return fila[1].toLowerCase() === buscado;
  });
}
