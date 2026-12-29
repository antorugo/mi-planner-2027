// Ventana para crear, editar y eliminar rutinas.
import { crear } from '../../js/nucleo/dom.js';

const FRECUENCIAS = [['manana', 'Mañana (diaria)'], ['noche', 'Noche (diaria)'], ['semanal', 'Semanal'], ['mensual', 'Mensual']];
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function abrirModalRutina(base, { guardar, eliminar }) {
  const lista = (name, opciones, elegido) => crear('select', { name },
    opciones.map(([valor, texto]) => crear('option', { value: valor, selected: String(elegido) === String(valor) }, texto)));
  const campo = (texto, control) => crear('label', {}, texto, control);

  const frecuencia = lista('frecuencia', FRECUENCIAS, base.frecuencia || 'manana');
  const diaSemana = campo('Día de la semana', lista('diaSemana', DIAS.map((d, i) => [i, d]), base.frecuencia === 'semanal' ? base.dia : 0));
  const diaMes = campo('Día del mes', crear('input', { name: 'diaMes', type: 'number', min: 1, max: 31, value: base.frecuencia === 'mensual' ? base.dia : 1 }));
  const pasos = crear('textarea', { name: 'pasos', rows: 6, required: true, maxlength: 2000 });
  pasos.value = (base.pasos || []).map((p) => p.texto).join('\n');

  const mostrarDia = () => {
    diaSemana.hidden = frecuencia.value !== 'semanal';
    diaMes.hidden = frecuencia.value !== 'mensual';
  };
  frecuencia.addEventListener('change', mostrarDia);
  mostrarDia();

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
      const datos = Object.fromEntries(new FormData(formulario));
      // Un paso que no cambió conserva su id (y sus marcas).
      const libres = [...(base.pasos || [])];
      const nuevosPasos = datos.pasos.split('\n').map((t) => t.trim()).filter(Boolean).map((texto) => {
        const i = libres.findIndex((p) => p.texto === texto);
        return i === -1 ? { texto } : libres.splice(i, 1)[0];
      });
      ejecutar(() => guardar({
        id: base.id,
        nombre: datos.nombre,
        frecuencia: datos.frecuencia,
        hora: datos.hora,
        dia: datos.frecuencia === 'semanal' ? datos.diaSemana : datos.frecuencia === 'mensual' ? datos.diaMes : '',
        pasos: nuevosPasos
      }));
    }
  },
    crear('h2', {}, base.id ? 'Editar rutina' : 'Nueva rutina'),
    campo('Nombre', crear('input', { name: 'nombre', required: true, maxlength: 50, value: base.nombre || '' })),
    crear('div', { class: 'formulario__fila' },
      campo('Se repite', frecuencia),
      campo('Hora (para el calendario)', crear('input', { name: 'hora', type: 'time', value: base.hora || '' }))),
    diaSemana,
    diaMes,
    campo('Pasos (uno por línea)', pasos),
    error,
    crear('div', { class: 'modal__acciones' },
      base.id && crear('button', {
        type: 'button', class: 'boton boton--peligro',
        onclick: () => confirm('¿Eliminar esta rutina y su historial?') && ejecutar(() => eliminar(base.id))
      }, 'Eliminar'),
      crear('button', { type: 'button', class: 'boton', onclick: () => dialogo.close() }, 'Cancelar'),
      crear('button', { type: 'submit', class: 'boton boton--principal' }, 'Guardar')));

  dialogo.append(formulario);
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}
