// Casilla circular y tarjeta de tarea, reutilizadas en todas las vistas.
import { crear } from '../nucleo/dom.js';
import { abrirModalTarea } from './modalTarea.js';

export function casilla(control, tarea) {
  const hecha = tarea.estado === 'Completada';
  return crear('button', {
    type: 'button',
    class: `casilla${hecha ? ' casilla--marcada' : ''}`,
    'aria-pressed': String(hecha),
    'aria-label': `${hecha ? 'Marcar pendiente' : 'Completar'}: ${tarea.titulo}`,
    onclick: () => control.alternar(tarea)
  });
}

export function tarjetaTarea(control, tarea, { arrastrable = false } = {}) {
  const horario = [tarea.horaInicio, tarea.horaFin].filter(Boolean).join(' – ');
  const clases = ['tarea', `tarea--${tarea.categoria.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}`];
  if (tarea.estado === 'Completada') clases.push('tarea--hecha');

  return crear('article', {
    class: clases.join(' '),
    draggable: arrastrable ? 'true' : null,
    ondragstart: arrastrable ? (e) => e.dataTransfer.setData('text/plain', tarea.id) : null
  },
    casilla(control, tarea),
    crear('button', { type: 'button', class: 'tarea__cuerpo', onclick: () => abrirModalTarea(control, tarea) },
      horario && crear('span', { class: 'tarea__hora' }, horario),
      crear('span', { class: 'tarea__titulo' }, tarea.titulo),
      crear('span', { class: 'tarea__meta' }, `${tarea.prioridad} · ${tarea.estado}`)));
}
