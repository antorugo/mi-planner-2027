// Arranque: decide entre login y dashboard, y arma el menú.
import { CATEGORIAS_MENU, RUTA_INICIAL } from './rutas.js';
import { crear } from './nucleo/dom.js';
import { icono } from './componentes/iconos.js';
import { mostrarRuta, cancelarCargas } from './nucleo/router.js';
import { obtenerSesion, guardarSesion, borrarSesion } from './nucleo/sesion.js';
import { authService } from './api/authService.js';

const $ = (selector) => document.querySelector(selector);
const app = $('#pantalla-app');
const login = $('#pantalla-login');
const formulario = $('#form-login');
let modo = 'ingresar';

/* ---------- Menú lateral ---------- */
function armarMenu() {
  $('#menu').replaceChildren(...CATEGORIAS_MENU.map((categoria) =>
    crear('div', { class: 'lateral__grupo' },
      crear('p', { class: 'lateral__categoria' }, categoria.titulo),
      categoria.secciones.map((s) => crear(s.lista ? 'a' : 'span', {
        class: `lateral__item${s.lista ? '' : ' lateral__item--pronto'}`,
        href: s.lista ? `#/${s.id}` : null,
        'data-ruta': s.id,
        title: s.lista ? s.nombre : `${s.nombre} (próximamente)`,
        onclick: s.lista ? () => app.classList.remove('app--menu-abierto') : null
      },
        icono(s.icono),
        crear('span', { class: 'lateral__texto' }, s.nombre),
        !s.lista && crear('small', { class: 'lateral__texto' }, 'Pronto'))))));

  $('#boton-contraer').replaceChildren(icono('contraer'));
  $('#boton-menu').replaceChildren(icono('menu'));
  $('#boton-salir').replaceChildren(icono('salir'), crear('span', { class: 'lateral__texto' }, 'Cerrar sesión'));
}

/* ---------- Estados de la app ---------- */
function actualizarPantalla() {
  const sesion = obtenerSesion();
  login.hidden = Boolean(sesion);
  app.hidden = !sesion;
  if (!sesion) return;
  $('#nombre-usuario').textContent = sesion.usuario;
  mostrarRuta();
}

function cambiarModo(nuevo) {
  modo = nuevo;
  document.querySelectorAll('[data-modo]').forEach((b) =>
    b.classList.toggle('activo', b.dataset.modo === modo));
  formulario.querySelector('[type="submit"]').textContent = modo === 'ingresar' ? 'Ingresar' : 'Crear cuenta';
  formulario.contrasena.autocomplete = modo === 'ingresar' ? 'current-password' : 'new-password';
  formulario.querySelector('.formulario__error').textContent = '';
}

document.querySelectorAll('[data-modo]').forEach((b) =>
  b.addEventListener('click', () => cambiarModo(b.dataset.modo)));

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const boton = formulario.querySelector('[type="submit"]');
  const error = formulario.querySelector('.formulario__error');
  error.textContent = '';
  boton.disabled = true;
  boton.textContent = 'Un momento…';

  try {
    const usuario = await authService[modo](formulario.usuario.value.trim(), formulario.contrasena.value);
    guardarSesion(usuario);
    formulario.reset();
    cambiarModo('ingresar');
    location.hash = `#/${RUTA_INICIAL}`;
    actualizarPantalla();
  } catch (e) {
    cambiarModo(modo);
    error.textContent = e.message;
  } finally {
    boton.disabled = false;
  }
});

$('#boton-salir').addEventListener('click', () => {
  borrarSesion();
  cancelarCargas();
  app.classList.remove('app--menu-abierto');
  actualizarPantalla();
});

$('#boton-contraer').addEventListener('click', () => {
  // En celular el botón cierra el menú; en pantallas grandes lo contrae.
  if (matchMedia('(max-width: 760px)').matches) app.classList.remove('app--menu-abierto');
  else app.classList.toggle('app--contraida');
});
$('#boton-menu').addEventListener('click', () => app.classList.add('app--menu-abierto'));
$('#velo').addEventListener('click', () => app.classList.remove('app--menu-abierto'));
window.addEventListener('hashchange', () => obtenerSesion() && mostrarRuta());

armarMenu();
actualizarPantalla();
