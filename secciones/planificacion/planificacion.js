import { crear } from '../../js/nucleo/dom.js';
import { hoy, sumarDias, sumarMeses, inicioSemana, formatear } from '../../js/nucleo/fechas.js';
import { crearControlTareas, ordenarPorHora } from '../../js/componentes/controlTareas.js';
import { tarjetaTarea } from '../../js/componentes/tarjetaTarea.js';
import { abrirModalTarea } from '../../js/componentes/modalTarea.js';
import { dibujarListas } from '../../js/componentes/listaTareas.js';
import { calendarioService } from '../../js/api/calendarioService.js';
import { avisar } from '../../js/componentes/avisos.js';
import { rutinasService } from '../../js/api/rutinasService.js';
import { rutinasDelDia } from '../../js/nucleo/periodos.js';

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  const zona = $('[data-zona]');
  let vista = 'week';
  let fechaBase = hoy();
  let eventos = [];
  let rutinas = [];
  let activa = true;

  const control = crearControlTareas(dibujar);
  const delDia = (fecha) => ordenarPorHora(control.obtener().filter((t) => t.fecha === fecha));
  const botonAgregar = (fecha) => crear('button', {
    type: 'button', class: 'boton-agregar',
    onclick: () => abrirModalTarea(control, { fecha })
  }, '+ Agregar');

  /** Tareas y rutinas del día, mezcladas por hora. */
  function itemsDelDia(fecha, dibujarTarea, claseRutina) {
    return [
      ...delDia(fecha).map((t) => ({ hora: t.horaInicio || '99:99', elemento: dibujarTarea(t) })),
      ...rutinasDelDia(rutinas, fecha).map((r) => ({
        hora: r.hora,
        elemento: crear('a', { class: claseRutina, href: '#/rutinas', title: 'Ver rutinas' }, `${r.hora} ${r.nombre} ↻`)
      }))
    ].sort((a, b) => a.hora.localeCompare(b.hora)).map((i) => i.elemento);
  }

  /** Permite soltar una tarea sobre un día (semana y calendario). */
  function zonaDeSoltar(elemento, fecha) {
    elemento.addEventListener('dragover', (e) => {
      e.preventDefault();
      elemento.classList.add('soltar');
    });
    elemento.addEventListener('dragleave', (e) => {
      if (!elemento.contains(e.relatedTarget)) elemento.classList.remove('soltar');
    });
    elemento.addEventListener('drop', (e) => {
      e.preventDefault();
      elemento.classList.remove('soltar');
      const id = e.dataTransfer.getData('text/plain');
      const tarea = control.obtener().find((t) => t.id === id);
      if (!tarea || tarea.fecha === fecha) return;
      control.modificar(id, { fecha });
      avisar(`Movida al ${formatear(fecha, { day: 'numeric', month: 'long' })}`);
    });
    return elemento;
  }

  function vistaSemana() {
    const lunes = inicioSemana(fechaBase);
    return crear('div', { class: 'semana' }, [0, 1, 2, 3, 4, 5, 6].map((n) => {
      const fecha = sumarDias(lunes, n);
      return zonaDeSoltar(crear('section', { class: `semana__dia tarjeta${fecha === hoy() ? ' es-hoy' : ''}` },
        crear('h3', {}, formatear(fecha, { weekday: 'long' }), crear('span', {}, formatear(fecha, { day: 'numeric' }))),
        itemsDelDia(fecha, (t) => tarjetaTarea(control, t, { arrastrable: true }), 'rutina-chip'),
        botonAgregar(fecha)), fecha);
    }));
  }

  function vistaCalendario() {
    const primero = fechaBase.slice(0, 8) + '01';
    const desde = inicioSemana(primero);
    const ultimo = sumarDias(sumarMeses(primero, 1), -1);
    const celdas = [];

    // Semanas completas, de lunes a domingo, hasta cubrir el mes.
    for (let lunes = desde; lunes <= ultimo; lunes = sumarDias(lunes, 7)) {
      for (let n = 0; n < 7; n++) {
        const fecha = sumarDias(lunes, n);
        const clases = ['mes__dia'];
        if (fecha.slice(0, 7) !== primero.slice(0, 7)) clases.push('fuera');
        if (fecha === hoy()) clases.push('es-hoy');

        celdas.push(zonaDeSoltar(crear('div', { class: clases.join(' ') },
          crear('button', {
            type: 'button', class: 'mes__numero',
            'aria-label': `Ver ${formatear(fecha, { day: 'numeric', month: 'long' })}`,
            onclick: () => { fechaBase = fecha; cambiarVista('day'); }
          }, String(Number(fecha.slice(8)))),
          itemsDelDia(fecha, (t) => crear('button', {
            type: 'button', draggable: 'true', title: t.titulo,
            class: `mes__tarea${t.estado === 'Completada' ? ' hecha' : ''}`,
            ondragstart: (e) => e.dataTransfer.setData('text/plain', t.id),
            onclick: () => abrirModalTarea(control, t)
          }, t.titulo), 'mes__tarea rutina-chip'),
          eventos.filter((ev) => ev.fecha === fecha).map((ev) =>
            crear('span', { class: 'mes__tarea mes__evento' }, ev.titulo))), fecha));
      }
    }

    return crear('div', { class: 'mes tarjeta' },
      ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => crear('strong', {}, d)),
      celdas);
  }

  function vistaDia() {
    const tareas = delDia(fechaBase);
    return crear('section', { class: 'dia tarjeta' },
      tareas.length === 0 && crear('p', { class: 'texto-suave' }, 'No hay tareas para este día.'),
      itemsDelDia(fechaBase, (t) => crear('div', {},
        tarjetaTarea(control, t),
        t.descripcion && crear('p', { class: 'dia__descripcion texto-suave' }, t.descripcion)), 'rutina-chip'),
      botonAgregar(fechaBase));
  }

  function textoRango() {
    if (vista === 'calendar') return formatear(fechaBase, { month: 'long', year: 'numeric' });
    if (vista === 'day') return formatear(fechaBase, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const lunes = inicioSemana(fechaBase);
    const corto = { day: 'numeric', month: 'short' };
    return `${formatear(lunes, corto)} – ${formatear(sumarDias(lunes, 6), { ...corto, year: 'numeric' })}`;
  }

  function dibujar() {
    if (!activa) return;
    $('[data-rango]').textContent = textoRango();
    const vistas = { week: vistaSemana, calendar: vistaCalendario, day: vistaDia };
    zona.replaceChildren(vistas[vista]());

    // Las listas laterales muestran el mismo período que la vista.
    const lunes = inicioSemana(fechaBase);
    const periodo = {
      week: (t) => t.fecha >= lunes && t.fecha <= sumarDias(lunes, 6),
      calendar: (t) => t.fecha.slice(0, 7) === fechaBase.slice(0, 7),
      day: (t) => t.fecha === fechaBase
    };
    dibujarListas($('[data-listas]'), control, control.obtener().filter(periodo[vista]), fechaBase);
  }

  async function cargarEventos() {
    const primero = fechaBase.slice(0, 8) + '01';
    eventos = await calendarioService.listarEventos(primero, sumarDias(sumarMeses(primero, 1), -1));
    if (eventos.length) dibujar();
  }

  function cambiarVista(nueva) {
    vista = nueva;
    contenedor.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('activo', b.dataset.vista === vista));
    dibujar();
    if (vista === 'calendar') cargarEventos();
  }

  contenedor.querySelectorAll('[data-vista]').forEach((b) =>
    b.addEventListener('click', () => cambiarVista(b.dataset.vista)));
  contenedor.querySelectorAll('[data-mover]').forEach((b) =>
    b.addEventListener('click', () => {
      const paso = Number(b.dataset.mover);
      if (vista === 'calendar') fechaBase = sumarMeses(fechaBase, paso);
      else fechaBase = sumarDias(fechaBase, vista === 'week' ? paso * 7 : paso);
      cambiarVista(vista);
    }));
  $('[data-hoy]').addEventListener('click', () => { fechaBase = hoy(); cambiarVista(vista); });
  $('[data-nueva]').addEventListener('click', () => abrirModalTarea(control, { fecha: vista === 'day' ? fechaBase : hoy() }));

  $('[data-rango]').textContent = textoRango();
  control.cargar();
  rutinasService.listar()
    .then((datos) => { rutinas = datos.rutinas; if (control.listo()) dibujar(); })
    .catch((error) => avisar(error.message));
  return () => { activa = false; };
}
