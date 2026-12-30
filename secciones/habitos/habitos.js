import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, sumarMeses, aFecha, aTexto, formatear } from '../../js/nucleo/fechas.js';
import { habitosService } from '../../js/api/habitosService.js';
import { avisar } from '../../js/componentes/avisos.js';
import { color, selectorColor } from '../../js/componentes/colores.js';
import { abrirModal, campo } from '../../js/componentes/modal.js';

const FRECUENCIAS = ['Todos los días', 'Algunas veces por semana', 'Una vez por semana'];
const DIAS = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

// Fuera de montar(): así los guardados terminan aunque cambies de sección.
let cola = Promise.resolve();

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  let habitos = [];
  let marcados = new Set(); // "idHabito|AAAA-MM-DD"
  let fin = hoy();
  let activa = true;

  const clave = (h, fecha) => `${h.id}|${fecha}`;

  async function cargar() {
    try {
      await cola;
      const datos = await habitosService.listar();
      habitos = datos.habitos;
      marcados = new Set(datos.dias.map((d) => `${d.habitoId}|${d.fecha}`));
      dibujar();
    } catch (error) {
      avisar(error.message);
    }
  }

  function alternar(habito, fecha) {
    const marcado = !marcados.has(clave(habito, fecha));
    marcados[marcado ? 'add' : 'delete'](clave(habito, fecha));
    dibujar();

    cola = cola.then(() => habitosService.marcar({ habitoId: habito.id, fecha, marcado })).catch((error) => {
      avisar(error.message);
      setTimeout(() => activa && cargar());
    });
  }

  function editar(habito = {}) {
    const motivo = crear('textarea', { name: 'motivo', rows: 3, maxlength: 300 });
    motivo.value = habito.motivo || '';

    abrirModal({
      titulo: habito.id ? 'Editar hábito' : 'Nuevo hábito',
      campos: [
        campo('Nombre', crear('input', { name: 'nombre', required: true, maxlength: 60, value: habito.nombre || '' })),
        campo('¿Por qué empezás?', motivo),
        campo('Frecuencia', crear('select', { name: 'frecuencia' },
          FRECUENCIAS.map((f) => crear('option', { selected: habito.frecuencia === f }, f)))),
        selectorColor(habito.color)
      ],
      alGuardar: async (datos) => {
        await habitosService.guardar({ ...datos, id: habito.id });
        await cargar();
      },
      alEliminar: habito.id && (async () => {
        await cola;
        await habitosService.eliminar(habito.id);
        await cargar();
      }),
      confirmacion: '¿Eliminar este hábito y sus días marcados?'
    });
  }

  function dibujarTabla() {
    const fechas = Array.from({ length: 30 }, (_, i) => sumarDias(fin, i - 29));
    const corto = { day: 'numeric', month: 'short' };
    $('[data-rango]').textContent = `${formatear(fechas[0], corto)} – ${formatear(fin, { ...corto, year: 'numeric' })}`;

    if (!habitos.length) {
      $('[data-tabla]').replaceChildren(crear('p', { class: 'texto-suave' }, 'Todavía no hay hábitos. Creá el primero con “+ Hábito”.'));
      return;
    }

    const tabla = crear('div', { class: 'matriz' },
      crear('span', { class: 'matriz__nombre' }),
      fechas.map((f) => crear('small', { class: f === hoy() ? 'es-hoy' : '' }, String(aFecha(f).getDate()))),
      habitos.flatMap((h) => [
        crear('button', { type: 'button', class: 'matriz__nombre', title: 'Editar', onclick: () => editar(h) }, h.nombre),
        ...fechas.map((f) => {
          const hecho = marcados.has(clave(h, f));
          const celda = crear('button', {
            type: 'button', class: 'matriz__dia', 'data-clave': clave(h, f),
            disabled: f > hoy(), 'aria-pressed': String(hecho),
            'aria-label': `${h.nombre}, ${formatear(f, corto)}`,
            onclick: () => alternar(h, f)
          });
          if (hecho) celda.style.background = color(h.color);
          return celda;
        })
      ]));
    $('[data-tabla]').replaceChildren(tabla);
  }

  function tarjeta(h) {
    const meses = [5, 4, 3, 2, 1, 0].map((atras) => {
      const inicio = sumarMeses(hoy(), -atras);
      const cantidadDias = aFecha(sumarDias(sumarMeses(inicio, 1), -1)).getDate();
      const fechas = Array.from({ length: cantidadDias }, (_, i) => sumarDias(inicio, i))
        .filter((f) => marcados.has(clave(h, f)));
      return { inicio, fechas, proporcion: fechas.length / cantidadDias };
    });

    const fechas = meses.flatMap((m) => m.fechas);
    let resumen = 'Todavía sin días marcados.';
    if (fechas.length) {
      // El promedio se cuenta desde que se creó, o desde la primera marca si es anterior.
      const desde = [aTexto(new Date(h.fechaCreacion)), fechas[0]].sort()[0];
      const semanas = Math.max(1, (aFecha(hoy()) - aFecha(desde > meses[0].inicio ? desde : meses[0].inicio)) / 864e5 + 1) / 7;
      const porSemana = Math.min(7, Math.round(fechas.length / Math.max(1, semanas)));
      const conteo = [0, 0, 0, 0, 0, 0, 0];
      fechas.forEach((f) => conteo[aFecha(f).getDay()]++);
      resumen = `Cerca de ${porSemana} por semana, sobre todo los ${DIAS[conteo.indexOf(Math.max(...conteo))]}.`;
    }

    const portada = crear('button', { type: 'button', class: 'habito__portada', 'aria-label': `Editar ${h.nombre}`, onclick: () => editar(h) });
    portada.style.background = color(h.color);

    return crear('article', { class: 'tarjeta habito' },
      portada,
      crear('div', { class: 'habito__cuerpo' },
        crear('strong', {}, h.nombre),
        crear('small', { class: 'habito__frecuencia' }, h.frecuencia),
        h.motivo && crear('p', { class: 'texto-suave' }, h.motivo),
        crear('div', { class: 'habito__meses' }, meses.map((m) => {
          const relleno = crear('i');
          relleno.style.height = `${m.proporcion * 100}%`;
          relleno.style.background = color(h.color);
          return crear('div', { title: `${m.fechas.length} días` },
            crear('span', {}, relleno),
            crear('small', {}, formatear(m.inicio, { month: 'short' })));
        })),
        crear('p', { class: 'texto-suave' }, resumen)));
  }

  function dibujar() {
    if (!activa) return;
    const tabla = $('[data-tabla]');
    const posicion = tabla.querySelector('.matriz') ? tabla.scrollLeft : null;
    const enfocada = document.activeElement?.dataset?.clave;

    dibujarTabla();
    $('[data-tarjetas]').replaceChildren(...habitos.map(tarjeta));

    // En pantallas angostas arranca mostrando los días más recientes.
    tabla.scrollLeft = posicion ?? tabla.scrollWidth;
    if (enfocada) tabla.querySelector(`[data-clave="${enfocada}"]`)?.focus({ preventScroll: true });
  }

  $('[data-nuevo]').addEventListener('click', () => editar());
  contenedor.querySelectorAll('[data-mover]').forEach((boton) =>
    boton.addEventListener('click', () => {
      const nuevo = sumarDias(fin, Number(boton.dataset.mover));
      fin = nuevo > hoy() ? hoy() : nuevo;
      dibujar();
    }));
  $('[data-hoy]').addEventListener('click', () => { fin = hoy(); dibujar(); });

  cargar();
  return () => { activa = false; };
}
