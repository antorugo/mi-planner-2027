import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, sumarMeses, inicioSemana, formatear } from '../../js/nucleo/fechas.js';
import { periodoDe, esDiaria, creadaEl } from '../../js/nucleo/periodos.js';
import { rutinasService } from '../../js/api/rutinasService.js';
import { avisar } from '../../js/componentes/avisos.js';
import { abrirModalRutina } from './modalRutina.js';

const COLUMNAS = [
  ['manana', 'Cada mañana'], ['noche', 'Cada noche'],
  ['semanal', 'Cada semana'], ['mensual', 'Cada mes']
];

// Fuera de montar(): así los guardados terminan aunque cambies de sección.
let cola = Promise.resolve();

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  let rutinas = [];
  let marcas = [];
  let semana = inicioSemana(hoy());
  let diaDibujado = hoy();
  let activa = true;

  async function cargar() {
    try {
      await cola;
      ({ rutinas, marcas } = await rutinasService.listar());
      dibujar();
    } catch (error) {
      avisar(error.message);
    }
  }

  const estaMarcado = (r, paso, periodo) =>
    marcas.some((m) => m.rutinaId === r.id && m.pasoId === paso.id && m.periodo === periodo);
  const hechos = (r, periodo) => r.pasos.filter((p) => estaMarcado(r, p, periodo)).length;
  const completa = (r, periodo) => hechos(r, periodo) === r.pasos.length;

  function alternar(rutina, paso) {
    const fecha = hoy();
    const periodo = periodoDe(rutina, fecha);
    const marca = { rutinaId: rutina.id, pasoId: paso.id, periodo, fecha };
    const marcado = !estaMarcado(rutina, paso, periodo);

    marcas = marcado
      ? [...marcas, marca]
      : marcas.filter((m) => !(m.rutinaId === rutina.id && m.pasoId === paso.id && m.periodo === periodo));
    dibujar();

    cola = cola.then(() => rutinasService.marcar({ ...marca, marcado })).catch((error) => {
      avisar(error.message);
      setTimeout(() => activa && cargar());
    });
  }

  const editar = (rutina) => abrirModalRutina(rutina, {
    guardar: async (datos) => {
      await rutinasService.guardar(datos);
      await cargar();
    },
    eliminar: async (id) => {
      await cola;
      await rutinasService.eliminar(id);
      await cargar();
    }
  });

  function tarjeta(r) {
    const periodo = periodoDe(r, hoy());
    const cantidad = hechos(r, periodo);
    const detalle = r.frecuencia === 'semanal'
      ? formatear(sumarDias('2027-01-03', Number(r.dia)), { weekday: 'short' }) // 3/1/2027 fue domingo
      : r.frecuencia === 'mensual' ? `día ${r.dia}` : r.hora;

    return crear('section', { class: 'tarjeta rutina' },
      crear('button', { type: 'button', class: 'rutina__titulo', title: 'Editar rutina', onclick: () => editar(r) },
        crear('strong', {}, r.nombre),
        crear('span', { class: 'texto-suave' }, detalle),
        crear('small', {}, `${cantidad} de ${r.pasos.length}`),
        crear('progress', { max: r.pasos.length, value: cantidad })),
      r.pasos.map((paso) => {
        const marcado = estaMarcado(r, paso, periodo);
        return crear('button', {
          type: 'button', class: `lista__item rutina__paso${marcado ? ' lista__item--hecho' : ''}`,
          'aria-pressed': String(marcado), onclick: () => alternar(r, paso)
        },
          crear('span', { class: `casilla${marcado ? ' casilla--marcada' : ''}` }),
          crear('span', { class: 'lista__nombre' }, paso.texto));
      }));
  }

  /** Pasos diarios hechos y totales de una fecha. */
  function totalDelDia(fecha) {
    const delDia = rutinas.filter((r) => esDiaria(r) && creadaEl(r) <= fecha);
    return {
      hechos: delDia.reduce((suma, r) => suma + hechos(r, fecha), 0),
      total: delDia.reduce((suma, r) => suma + r.pasos.length, 0)
    };
  }

  /** "X de N": periodos completos entre los últimos N. */
  function constancia(frecuencia, cantidad) {
    const lista = rutinas.filter((r) => r.frecuencia === frecuencia);
    let completos = 0;
    for (let i = 0; i < cantidad; i++) {
      const fecha = frecuencia === 'semanal' ? sumarDias(hoy(), -7 * i) : sumarMeses(hoy(), -i);
      if (lista.length && lista.every((r) => completa(r, periodoDe(r, fecha)))) completos++;
    }
    return `${completos} de ${cantidad}`;
  }

  function dibujarResumen() {
    const dias = [0, 1, 2, 3, 4, 5, 6].map((n) => {
      const fecha = sumarDias(semana, n);
      return { fecha, ...totalDelDia(fecha) };
    });
    const mejor = dias.reduce((a, b) => (b.hechos > a.hechos ? b : a));
    const completos = dias.filter((d) => d.total && d.hechos === d.total).length;
    const dato = (titulo, valor, detalle) => crear('div', { class: 'tarjeta' },
      crear('h3', {}, titulo), crear('strong', {}, valor), ' ', crear('span', { class: 'texto-suave' }, detalle));

    $('[data-datos]').replaceChildren(
      dato('Mejor día', mejor.hechos ? formatear(mejor.fecha, { weekday: 'short' }) : '—',
        mejor.hechos ? `${mejor.hechos} de ${mejor.total} pasos` : 'sin marcas'),
      dato('Todo hecho', String(completos), 'días completos'),
      dato('Semanales', constancia('semanal', 8), 'semanas recientes'),
      dato('Mensuales', constancia('mensual', 3), 'meses recientes'));

    $('[data-rango]').textContent =
      `${formatear(semana, { day: 'numeric', month: 'short' })} – ${formatear(sumarDias(semana, 6), { day: 'numeric', month: 'short' })}`;

    $('[data-grafico]').replaceChildren(...dias.map((d) => {
      const barra = crear('div', { class: 'grafico__barra' }, crear('div'));
      barra.firstChild.style.height = `${d.total ? (d.hechos / d.total) * 100 : 0}%`;
      return crear('div', { class: 'grafico__dia' },
        crear('small', {}, d.total && d.fecha <= hoy() ? `${d.hechos}/${d.total}` : '\u00a0'),
        barra,
        crear('small', {}, formatear(d.fecha, { weekday: 'short' })));
    }));

    $('[data-registro]').replaceChildren(...rutinas.filter(esDiaria).map((r) =>
      crear('div', {},
        crear('h3', {}, r.nombre),
        crear('div', { class: 'registro__dias' }, dias.map((d) => {
          const aplica = d.fecha >= creadaEl(r) && d.fecha <= hoy();
          const clase = !aplica ? '' : completa(r, d.fecha) ? 'todo' : hechos(r, d.fecha) ? 'parte' : '';
          return crear('span', { class: clase },
            formatear(d.fecha, { weekday: 'narrow' }),
            crear('small', {}, aplica ? `${hechos(r, d.fecha)}/${r.pasos.length}` : '–'));
        })))));
  }

  function dibujar() {
    if (!activa) return;
    diaDibujado = hoy();
    $('[data-columnas]').replaceChildren(...COLUMNAS.map(([frecuencia, titulo]) => {
      const lista = rutinas.filter((r) => r.frecuencia === frecuencia)
        .sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
      return crear('div', { class: 'rutinas__columna' },
        crear('h3', {}, titulo),
        lista.map(tarjeta),
        crear('button', { type: 'button', class: 'boton-agregar', onclick: () => editar({ frecuencia }) }, '+ Agregar'));
    }));
    $('[data-resumen]').hidden = rutinas.length === 0;
    dibujarResumen();
  }

  $('[data-nueva]').addEventListener('click', () => editar({}));
  contenedor.querySelectorAll('[data-mover]').forEach((boton) =>
    boton.addEventListener('click', () => {
      semana = sumarDias(semana, Number(boton.dataset.mover));
      dibujar();
    }));

  // Si la app queda abierta y cambia el día, las listas se limpian solas.
  const reloj = setInterval(() => {
    if (hoy() === diaDibujado) return;
    semana = inicioSemana(hoy());
    dibujar();
  }, 30000);

  cargar();
  return () => { activa = false; clearInterval(reloj); };
}
