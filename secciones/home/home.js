// Home no tiene datos propios: resume las tareas de Planificación.
import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, formatear } from '../../js/nucleo/fechas.js';
import { obtenerSesion } from '../../js/nucleo/sesion.js';
import { crearControlTareas, ordenarPorHora } from '../../js/componentes/controlTareas.js';
import { tarjetaTarea } from '../../js/componentes/tarjetaTarea.js';
import { abrirModalTarea } from '../../js/componentes/modalTarea.js';
import { dibujarListas } from '../../js/componentes/listaTareas.js';

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  const agenda = $('[data-agenda]');
  const listas = $('[data-listas]');
  let filtro = 'hoy';
  let activa = true;

  const control = crearControlTareas(dibujar);

  function dibujar() {
    if (!activa) return;
    const tareas = control.obtener();
    const fechaHoy = hoy();

    agenda.replaceChildren(...[0, 1, 2, 3].map((n) => {
      const fecha = sumarDias(fechaHoy, n);
      const delDia = ordenarPorHora(tareas.filter((t) => t.fecha === fecha));
      const nombre = ['Hoy', 'Mañana'][n] || formatear(fecha, { weekday: 'long' });

      return crear('div', { class: 'agenda__dia' },
        crear('h4', {}, nombre, crear('span', {}, formatear(fecha, { day: 'numeric', month: 'short' }))),
        delDia.map((t) => tarjetaTarea(control, t)),
        delDia.length === 0 && crear('p', { class: 'texto-suave' }, 'Libre'));
    }));

    const visibles = tareas.filter((t) => filtro === 'pendientes'
      ? t.estado !== 'Completada'
      // Para hoy: lo de hoy más lo atrasado sin completar.
      : t.fecha === fechaHoy || (t.fecha < fechaHoy && t.estado !== 'Completada'));
    dibujarListas(listas, control, visibles, fechaHoy);
  }

  const hora = new Date().getHours();
  const saludo = hora >= 6 && hora < 13 ? 'Buen día' : hora >= 13 && hora < 20 ? 'Buenas tardes' : 'Buenas noches';
  $('[data-saludo]').textContent = `${saludo}, ${obtenerSesion().usuario}`;
  $('[data-fecha]').textContent = formatear(hoy(), { weekday: 'long', day: 'numeric', month: 'long' });
  $('[data-nueva]').addEventListener('click', () => abrirModalTarea(control));
  contenedor.querySelectorAll('[data-filtro]').forEach((boton) =>
    boton.addEventListener('click', () => {
      filtro = boton.dataset.filtro;
      contenedor.querySelectorAll('[data-filtro]').forEach((b) => b.classList.toggle('activo', b === boton));
      dibujar();
    }));

  control.cargar();
  return () => { activa = false; };
}
