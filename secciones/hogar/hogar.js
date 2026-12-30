import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, inicioSemana, aTexto, formatear } from '../../js/nucleo/fechas.js';
import { hogarService } from '../../js/api/hogarService.js';
import { avisar } from '../../js/componentes/avisos.js';
import { abrirModal, campo } from '../../js/componentes/modal.js';

const HABITACIONES = ['Cocina', 'Baño', 'Dormitorio', 'Living', 'Lavadero', 'Plantas', 'Toda la casa'];
const LISTAS = ['Comida', 'Casa'];

// Fuera de montar(): así los guardados terminan aunque cambies de sección.
let cola = Promise.resolve();
const enCola = (tarea) => {
  const resultado = cola.then(tarea);
  cola = resultado.catch(() => {});
  return resultado;
};

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  let elementos = [];
  let semana = inicioSemana(hoy());
  let lista = LISTAS[0];
  let activa = true;

  const deTipo = (tipo) => elementos.filter((e) => e.tipo === tipo)
    .sort((a, b) => a.fechaCreacion.localeCompare(b.fechaCreacion));

  async function cargar() {
    try {
      elementos = await enCola(() => hogarService.listar());
      contenedor.querySelectorAll('[data-form] button').forEach((b) => (b.disabled = false));
      dibujar();
    } catch (error) {
      avisar(error.message);
    }
  }

  function fallo(error) {
    avisar(error.message);
    if (activa) cargar();
  }

  /** Los cambios se ven al instante y se guardan después. */
  function actualizar(elemento, cambios) {
    Object.assign(elemento.datos, cambios);
    const copia = structuredClone(elemento);
    dibujar();
    enCola(() => hogarService.guardar(copia)).catch(fallo);
  }

  function quitar(...quitados) {
    elementos = elementos.filter((e) => !quitados.includes(e));
    dibujar();
    quitados.forEach((e) => enCola(() => hogarService.eliminar(e.id)).catch(fallo));
  }

  async function agregar(tipo, datos) {
    const nuevo = await enCola(() => hogarService.guardar({ tipo, datos }));
    elementos.push(nuevo);
    dibujar();
  }

  const casilla = (hecho, etiqueta, alTocar) => crear('button', {
    type: 'button', class: `casilla${hecho ? ' casilla--marcada' : ''}`,
    'aria-pressed': String(hecho), 'aria-label': etiqueta, onclick: alTocar
  });
  const botonQuitar = (etiqueta, alTocar) => crear('button', {
    type: 'button', class: 'hogar__quitar', 'aria-label': `Eliminar ${etiqueta}`, onclick: alTocar
  }, '×');

  function nuevoQuehacer(dia) {
    abrirModal({
      titulo: 'Nuevo quehacer',
      campos: [
        campo('Qué hay que hacer', crear('input', { name: 'texto', required: true, maxlength: 60 })),
        campo('Habitación', crear('select', { name: 'habitacion' }, HABITACIONES.map((h) => crear('option', {}, h)))),
        crear('p', { class: 'texto-suave' }, 'Se repite todas las semanas en este día.')
      ],
      alGuardar: (datos) => agregar('quehacer', { ...datos, dia, semanas: [] })
    });
  }

  function dibujarSemana() {
    const domingo = sumarDias(semana, 6);
    const corto = { day: 'numeric', month: 'short' };
    $('[data-rango]').textContent = semana === inicioSemana(hoy())
      ? 'Esta semana'
      : `${formatear(semana, corto)} – ${formatear(domingo, corto)}`;

    $('[data-semana]').replaceChildren(...[0, 1, 2, 3, 4, 5, 6].map((dia) => {
      const fecha = sumarDias(semana, dia);
      // Aparecen desde la semana en que se crearon.
      const delDia = deTipo('quehacer').filter((q) =>
        q.datos.dia === dia && inicioSemana(aTexto(new Date(q.fechaCreacion))) <= semana);

      return crear('section', { class: `tarjeta quehaceres__dia${fecha === hoy() ? ' es-hoy' : ''}` },
        crear('h3', {}, formatear(fecha, { weekday: 'short' }), crear('span', {}, formatear(fecha, { day: 'numeric' }))),
        delDia.map((q) => {
          const hecho = q.datos.semanas.includes(semana);
          return crear('div', { class: `quehacer${hecho ? ' quehacer--hecho' : ''}` },
            casilla(hecho, q.datos.texto, () => actualizar(q, {
              // Se guardan las últimas 60 semanas hechas.
              semanas: hecho ? q.datos.semanas.filter((s) => s !== semana) : [...q.datos.semanas, semana].slice(-60)
            })),
            crear('div', {},
              crear('span', {}, q.datos.texto),
              crear('small', {}, q.datos.habitacion)),
            botonQuitar(q.datos.texto, () => confirm('¿Eliminar este quehacer de todas las semanas?') && quitar(q)));
        }),
        crear('button', { type: 'button', class: 'boton-agregar', onclick: () => nuevoQuehacer(dia) }, '+ Agregar'));
    }));
  }

  /** Fila tildable, para arreglos y compras. */
  function fila(e, extra, cambios) {
    const hecho = e.datos.hecho;
    return crear('div', { class: `hogar__fila${hecho ? ' hogar__fila--hecha' : ''}` },
      casilla(hecho, e.datos.texto, () => actualizar(e, cambios(!hecho))),
      crear('span', { class: 'hogar__texto' }, e.datos.texto),
      extra && crear('small', { class: 'texto-suave' }, extra),
      botonQuitar(e.datos.texto, () => quitar(e)));
  }

  function dibujar() {
    if (!activa) return;
    dibujarSemana();

    const arreglos = deTipo('arreglo');
    $('[data-cuenta-arreglos]').textContent = `${arreglos.filter((a) => !a.datos.hecho).length} pendientes`;
    $('[data-arreglos]').replaceChildren(...arreglos.map((a) => fila(a,
      a.datos.hecho && `Hecho ${formatear(a.datos.fechaHecho, { day: 'numeric', month: 'short' })}`,
      (hecho) => ({ hecho, fechaHecho: hecho ? hoy() : '' }))));

    const compras = deTipo('compra');
    const visibles = compras.filter((c) => c.datos.lista === lista).sort((a, b) => a.datos.hecho - b.datos.hecho);
    $('[data-cuenta-compras]').textContent = `${compras.filter((c) => c.datos.hecho).length} de ${compras.length}`;
    $('[data-pestanas]').replaceChildren(...LISTAS.map((nombre) => crear('button', {
      type: 'button', class: nombre === lista ? 'activo' : '',
      onclick: () => { lista = nombre; dibujar(); }
    }, `${nombre} ${compras.filter((c) => c.datos.lista === nombre && !c.datos.hecho).length}`)));
    $('[data-compras]').replaceChildren(...visibles.map((c) => fila(c, c.datos.cantidad, (hecho) => ({ hecho }))));
    $('[data-limpiar]').hidden = !visibles.some((c) => c.datos.hecho);

    $('[data-contactos]').replaceChildren(...deTipo('contacto').map((c) =>
      crear('div', { class: 'hogar__fila' },
        crear('span', { class: 'hogar__inicial' }, c.datos.nombre.charAt(0).toUpperCase()),
        crear('div', { class: 'hogar__texto' }, c.datos.nombre, crear('small', { class: 'texto-suave' }, c.datos.paraQue)),
        crear('a', { href: `tel:${c.datos.telefono.replace(/[^\d+]/g, '')}` }, c.datos.telefono),
        botonQuitar(c.datos.nombre, () => confirm(`¿Eliminar a ${c.datos.nombre}?`) && quitar(c)))));
  }

  contenedor.querySelectorAll('[data-form]').forEach((formulario) =>
    formulario.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const tipo = formulario.dataset.form;
      const boton = formulario.querySelector('button');
      const datos = Object.fromEntries(new FormData(formulario));
      if (tipo !== 'contacto') datos.hecho = false;
      if (tipo === 'compra') datos.lista = lista;

      boton.disabled = true;
      try {
        await agregar(tipo, datos);
        formulario.reset();
      } catch (error) {
        avisar(error.message);
      }
      boton.disabled = false;
    }));

  $('[data-limpiar]').addEventListener('click', () =>
    quitar(...deTipo('compra').filter((c) => c.datos.lista === lista && c.datos.hecho)));
  contenedor.querySelectorAll('[data-mover]').forEach((boton) =>
    boton.addEventListener('click', () => {
      semana = sumarDias(semana, Number(boton.dataset.mover));
      dibujar();
    }));
  $('[data-hoy]').addEventListener('click', () => { semana = inicioSemana(hoy()); dibujar(); });

  cargar();
  return () => { activa = false; };
}
