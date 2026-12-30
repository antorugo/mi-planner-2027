// Ventana con formulario, para crear y editar.
import { crear } from '../nucleo/dom.js';

export const campo = (texto, control) => crear('label', {}, texto, control);

/** alGuardar recibe los valores del formulario. alEliminar es opcional. */
export function abrirModal({ titulo, campos, alGuardar, alEliminar, confirmacion }) {
  const error = crear('p', { class: 'formulario__error', role: 'alert' });
  const dialogo = crear('dialog', { class: 'modal' });

  async function ejecutar(accion) {
    error.textContent = '';
    dialogo.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      await accion();
      dialogo.close();
    } catch (e) {
      error.textContent = e.message;
      dialogo.querySelectorAll('button').forEach((b) => (b.disabled = false));
    }
  }

  const formulario = crear('form', {
    class: 'formulario',
    onsubmit: (evento) => {
      evento.preventDefault();
      ejecutar(() => alGuardar(Object.fromEntries(new FormData(formulario))));
    }
  },
    crear('h2', {}, titulo),
    campos,
    error,
    crear('div', { class: 'modal__acciones' },
      alEliminar && crear('button', {
        type: 'button', class: 'boton boton--peligro',
        onclick: () => confirm(confirmacion) && ejecutar(alEliminar)
      }, 'Eliminar'),
      crear('button', { type: 'button', class: 'boton', onclick: () => dialogo.close() }, 'Cancelar'),
      crear('button', { type: 'submit', class: 'boton boton--principal' }, 'Guardar')));

  dialogo.append(formulario);
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}
