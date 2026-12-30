import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, inicioSemana } from '../../js/nucleo/fechas.js';
import { proyectosService } from '../../js/api/proyectosService.js';
import { tareasService } from '../../js/api/tareasService.js';
import { avisar } from '../../js/componentes/avisos.js';
import { color, selectorColor } from '../../js/componentes/colores.js';
import { abrirModal, campo } from '../../js/componentes/modal.js';

// Área del proyecto -> categoría de la tarea que se crea en tu semana.
const AREAS = { Negocio: 'Trabajo', Hogar: 'Hogar', Viajes: 'Personal', Personal: 'Personal' };

let cola = Promise.resolve();

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  let proyectos = [];
  let tareas = [];
  let filtro = 'Todos';
  let activa = true;

  async function cargar() {
    try {
      await cola;
      [proyectos, tareas] = await Promise.all([proyectosService.listar(), tareasService.listar()]);
      dibujar();
    } catch (error) {
      avisar(error.message);
    }
  }

  /** Tilda o destilda un paso: se ve al instante y se guarda después. */
  function marcar(proyecto, paso, hecho) {
    paso.hecho = hecho;
    const copia = structuredClone(proyecto);
    dibujar();
    cola = cola.then(() => proyectosService.guardar(copia)).catch((error) => {
      avisar(error.message);
      setTimeout(() => activa && cargar());
    });
  }

  async function pasarASemana(proyecto, paso, boton) {
    boton.disabled = true;
    try {
      const tarea = await tareasService.crear({
        titulo: paso.texto,
        descripcion: `Proyecto: ${proyecto.nombre}`,
        fecha: hoy(),
        categoria: AREAS[proyecto.area] || 'Personal'
      });
      tareas.push(tarea);
      avisar('Agregada a hoy en tu planificación');
      dibujar();
    } catch (error) {
      avisar(error.message);
      boton.disabled = false;
    }
  }

  const enLaSemana = (paso) => {
    const lunes = inicioSemana(hoy());
    return tareas.some((t) => t.titulo === paso.texto && t.estado !== 'Completada' &&
      t.fecha >= lunes && t.fecha <= sumarDias(lunes, 6));
  };

  function editar(proyecto = {}) {
    const descripcion = crear('textarea', { name: 'descripcion', rows: 2, maxlength: 300 });
    descripcion.value = proyecto.descripcion || '';
    const pasos = crear('textarea', { name: 'pasos', rows: 6, required: true, maxlength: 3000 });
    pasos.value = (proyecto.pasos || []).map((p) => p.texto).join('\n');

    abrirModal({
      titulo: proyecto.id ? 'Editar proyecto' : 'Nuevo proyecto',
      campos: [
        campo('Nombre', crear('input', { name: 'nombre', required: true, maxlength: 60, value: proyecto.nombre || '' })),
        campo('Área', crear('select', { name: 'area' },
          Object.keys(AREAS).map((a) => crear('option', { selected: proyecto.area === a }, a)))),
        campo('Descripción', descripcion),
        campo('Pasos, en orden (uno por línea)', pasos),
        selectorColor(proyecto.color)
      ],
      alGuardar: async (datos) => {
        await cola;
        // Un paso que no cambió de texto conserva si estaba hecho.
        const libres = [...(proyecto.pasos || [])];
        const nuevos = datos.pasos.split('\n').map((t) => t.trim()).filter(Boolean).map((texto) => {
          const i = libres.findIndex((p) => p.texto === texto);
          return i === -1 ? { texto, hecho: false } : libres.splice(i, 1)[0];
        });
        await proyectosService.guardar({ ...datos, id: proyecto.id, pasos: nuevos });
        await cargar();
      },
      alEliminar: proyecto.id && (async () => {
        await cola;
        await proyectosService.eliminar(proyecto.id);
        await cargar();
      }),
      confirmacion: '¿Eliminar este proyecto?'
    });
  }

  function tarjeta(p) {
    const hechos = p.pasos.filter((s) => s.hecho);
    const siguiente = p.pasos.find((s) => !s.hecho);
    const porcentaje = Math.round((hechos.length / p.pasos.length) * 100);
    const estado = !siguiente ? 'Terminado' : hechos.length ? 'En progreso' : 'Sin empezar';

    const portada = crear('button', { type: 'button', class: 'proyecto__portada', 'aria-label': `Editar ${p.nombre}`, onclick: () => editar(p) });
    portada.style.background = color(p.color);
    const barra = crear('i');
    barra.style.width = `${porcentaje}%`;
    barra.style.background = color(p.color);

    const agregada = siguiente && enLaSemana(siguiente);

    return crear('article', { class: 'tarjeta proyecto' },
      portada,
      crear('div', { class: 'proyecto__cuerpo' },
        crear('button', { type: 'button', class: 'proyecto__nombre', onclick: () => editar(p) }, p.nombre),
        crear('div', { class: 'proyecto__etiquetas' }, crear('small', {}, p.area), crear('small', {}, estado)),
        p.descripcion && crear('p', { class: 'texto-suave' }, p.descripcion),
        crear('div', { class: 'proyecto__progreso' },
          crear('span', { role: 'progressbar', 'aria-valuenow': porcentaje }, barra),
          crear('small', {}, `${porcentaje}%`)),
        crear('div', { class: 'proyecto__fila' },
          crear('small', { class: 'texto-suave' }, `${hechos.length} de ${p.pasos.length} pasos`),
          siguiente && crear('button', {
            type: 'button', class: 'boton', 'data-semana': true, disabled: agregada,
            onclick: (e) => pasarASemana(p, siguiente, e.currentTarget)
          }, agregada ? '✓ En tu semana' : '+ Tarea')),
        siguiente && crear('h3', {}, 'Siguiente paso'),
        siguiente && crear('button', { type: 'button', class: 'lista__item proyecto__paso', onclick: () => marcar(p, siguiente, true) },
          crear('span', { class: 'casilla' }),
          crear('span', { class: 'lista__nombre' }, siguiente.texto)),
        hechos.length > 0 && crear('button', {
          type: 'button', class: 'boton-agregar',
          onclick: () => marcar(p, hechos[hechos.length - 1], false)
        }, '↺ Deshacer último paso')));
  }

  function dibujar() {
    if (!activa) return;
    $('[data-filtros]').replaceChildren(...['Todos', ...Object.keys(AREAS)].map((area) =>
      crear('button', {
        type: 'button', class: filtro === area ? 'activo' : '',
        onclick: () => { filtro = area; dibujar(); }
      }, area)));

    const visibles = proyectos.filter((p) => filtro === 'Todos' || p.area === filtro);
    $('[data-grilla]').replaceChildren(...(visibles.length
      ? visibles.map(tarjeta)
      : [crear('p', { class: 'texto-suave' }, 'No hay proyectos acá todavía.')]));
  }

  $('[data-nuevo]').addEventListener('click', () => editar());
  cargar();
  return () => { activa = false; };
}
