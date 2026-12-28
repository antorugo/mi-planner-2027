// Carga secciones/<id>/<id>.{html,css,js} dentro de #contenido sin recargar la página.
import { CATEGORIAS_MENU, RUTA_INICIAL } from '../rutas.js';

const secciones = CATEGORIAS_MENU.flatMap((c) => c.secciones);
let limpiar = null;
let turno = 0;

function cargarEstilo(id) {
  if (document.querySelector(`link[data-seccion="${id}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `secciones/${id}/${id}.css`;
  link.dataset.seccion = id;
  document.head.append(link);
}

export async function mostrarRuta() {
  const miTurno = ++turno;
  const pedida = location.hash.slice(2);
  const id = secciones.some((s) => s.id === pedida && s.lista) ? pedida : RUTA_INICIAL;
  const contenido = document.getElementById('contenido');

  document.querySelectorAll('[data-ruta]').forEach((e) =>
    e.classList.toggle('activo', e.dataset.ruta === id));

  try {
    cargarEstilo(id);
    const [respuesta, modulo] = await Promise.all([
      fetch(`secciones/${id}/${id}.html`),
      import(`../../secciones/${id}/${id}.js`)
    ]);
    if (!respuesta.ok) throw new Error('Falta el HTML de la sección');
    const html = await respuesta.text();
    if (miTurno !== turno) return; // el usuario ya cambió de sección

    cerrarSeccion();
    contenido.innerHTML = html;
    limpiar = modulo.montar(contenido) || null;
  } catch (error) {
    console.error(error);
    contenido.textContent = 'No se pudo cargar la sección.';
  }
}

export function cerrarSeccion() {
  if (limpiar) limpiar();
  limpiar = null;
  document.querySelectorAll('dialog').forEach((d) => d.remove());
}

export function cancelarCargas() {
  turno++;
  cerrarSeccion();
  document.getElementById('contenido').replaceChildren();
}
