// Bloque lateral: Prioritarias, Tareas y Hábitos.
import { crear } from '../nucleo/dom.js';
import { casilla } from './tarjetaTarea.js';
import { abrirModalTarea } from './modalTarea.js';
import { ordenarPorHora } from './controlTareas.js';
import { formatear } from '../nucleo/fechas.js';

const GRUPOS = [
  { nombre: 'Prioritarias', filtro: (t) => t.categoria !== 'Hábito' && t.prioridad === 'Alta', nueva: { prioridad: 'Alta' } },
  { nombre: 'Tareas', filtro: (t) => t.categoria !== 'Hábito' && t.prioridad !== 'Alta', nueva: {} },
  { nombre: 'Hábitos', filtro: (t) => t.categoria === 'Hábito', nueva: { categoria: 'Hábito' } }
];

export function dibujarListas(contenedor, control, tareas, fechaNueva) {
  contenedor.replaceChildren(...GRUPOS.map((grupo) => {
    const elementos = ordenarPorHora(tareas.filter(grupo.filtro));

    return crear('section', { class: 'tarjeta lista' },
      crear('h3', {}, grupo.nombre),
      elementos.length === 0 && crear('p', { class: 'texto-suave' }, 'Nada por acá.'),
      elementos.map((t) =>
        crear('div', { class: `lista__item${t.estado === 'Completada' ? ' lista__item--hecho' : ''}` },
          casilla(control, t),
          crear('button', { type: 'button', class: 'lista__nombre', onclick: () => abrirModalTarea(control, t) },
            t.titulo),
          crear('small', {}, formatear(t.fecha, { day: 'numeric', month: 'short' })))),
      crear('button', {
        type: 'button', class: 'boton-agregar',
        onclick: () => abrirModalTarea(control, { ...grupo.nueva, fecha: fechaNueva })
      }, '+ Agregar'));
  }));
}
