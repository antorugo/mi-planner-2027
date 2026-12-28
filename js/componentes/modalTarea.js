// Ventana para crear, editar y eliminar tareas.
import { crear } from '../nucleo/dom.js';
import { hoy } from '../nucleo/fechas.js';

export const CATEGORIAS = ['Personal', 'Trabajo', 'Estudio', 'Hogar', 'Hábito'];
const PRIORIDADES = ['Alta', 'Media', 'Baja'];

/** base: tarea existente (tiene id) o valores iniciales para una nueva. */
export function abrirModalTarea(control, base = {}) {
  const esNueva = !base.id;
  const valores = { fecha: hoy(), prioridad: 'Media', categoria: 'Personal', ...base };

  const campo = (texto, control_) => crear('label', {}, texto, control_);
  const entrada = (name, type, extra = {}) =>
    crear('input', { name, type, value: valores[name] || '', ...extra });
  const lista = (name, opciones) =>
    crear('select', { name }, opciones.map((o) =>
      crear('option', { value: o, selected: valores[name] === o }, o)));

  const error = crear('p', { class: 'formulario__error', role: 'alert' });
  const descripcion = crear('textarea', { name: 'descripcion', rows: 3, maxlength: 500 });
  descripcion.value = valores.descripcion || '';

  const guardar = crear('button', { class: 'boton boton--principal', type: 'submit' }, 'Guardar');
  const dialogo = crear('dialog', { class: 'modal' });
  const cerrar = () => dialogo.close();

  async function ejecutar(accion) {
    error.textContent = '';
    dialogo.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      await accion();
      cerrar();
    } catch (e) {
      error.textContent = e.message;
      dialogo.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  }

  const formulario = crear('form', {
    class: 'formulario',
    onsubmit: (evento) => {
      evento.preventDefault();
      const datos = Object.fromEntries(new FormData(formulario));
      if (datos.horaInicio && datos.horaFin && datos.horaFin <= datos.horaInicio) {
        error.textContent = 'La hora de fin tiene que ser posterior a la de inicio.';
        return;
      }
      if (esNueva) ejecutar(() => control.crear(datos));
      else {
        control.modificar(base.id, datos);
        cerrar();
      }
    }
  },
    crear('h2', {}, esNueva ? 'Nueva tarea' : 'Editar tarea'),
    campo('Título', entrada('titulo', 'text', { required: true, maxlength: 100 })),
    campo('Descripción', descripcion),
    campo('Fecha', entrada('fecha', 'date', { required: true })),
    crear('div', { class: 'formulario__fila' },
      campo('Hora de inicio', entrada('horaInicio', 'time')),
      campo('Hora de fin', entrada('horaFin', 'time'))),
    crear('div', { class: 'formulario__fila' },
      campo('Prioridad', lista('prioridad', PRIORIDADES)),
      campo('Categoría', lista('categoria', CATEGORIAS))),
    error,
    crear('div', { class: 'modal__acciones' },
      !esNueva && crear('button', {
        class: 'boton boton--peligro', type: 'button',
        onclick: () => confirm('¿Eliminar esta tarea?') && ejecutar(() => control.eliminar(base.id))
      }, 'Eliminar'),
      crear('button', { class: 'boton', type: 'button', onclick: cerrar }, 'Cancelar'),
      guardar));

  dialogo.append(formulario);
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}
