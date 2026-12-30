/**
 * REGISTRO DE SECCIONES — el menú y el router salen de acá.
 *
 * Para agregar o activar una sección (ejemplo: "notas"):
 *   1. HTML:  secciones/notas/notas.html
 *   2. JS:    secciones/notas/notas.js   ->  export function montar(contenedor) { ... }
 *   3. CSS:   secciones/notas/notas.css
 *   4. Acá:   agregá  lista: true  a su línea (o creá una línea nueva: opción del menú + ruta).
 *   5. Datos: servicio en js/api/, y en apps-script/ la hoja (Config.gs) y sus acciones (Code.gs).
 * El icono se define en js/componentes/iconos.js.
 */
export const CATEGORIAS_MENU = [
  { titulo: 'Inicio', secciones: [
    { id: 'home', nombre: 'Home', icono: 'home', lista: true }
  ] },
  { titulo: 'Productividad', secciones: [
    { id: 'planificacion', nombre: 'Planificación', icono: 'planificacion', lista: true },
    { id: 'rutinas', nombre: 'Rutinas', icono: 'rutinas', lista: true },
    { id: 'habitos', nombre: 'Hábitos', icono: 'habitos' , lista: true},
    { id: 'proyectos', nombre: 'Proyectos', icono: 'proyectos', lista: true },
    { id: 'notas', nombre: 'Notas', icono: 'notas', lista: true }
  ] },
  { titulo: 'Visión', secciones: [
    { id: 'vision', nombre: 'Visión anual', icono: 'vision' },
    { id: 'metas', nombre: 'Metas', icono: 'metas' }
  ] },
  { titulo: 'Estilo de vida', secciones: [
    { id: 'dinero', nombre: 'Dinero', icono: 'dinero' },
    { id: 'viajes', nombre: 'Viajes', icono: 'viajes' },
    { id: 'hogar', nombre: 'Tareas del hogar', icono: 'hogar', lista: true }
  ] }
];

export const RUTA_INICIAL = 'home';
