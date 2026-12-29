// Estado de las tareas compartido por Home y Planificación (una sola fuente de datos).
import { tareasService } from '../api/tareasService.js';
import { avisar } from './avisos.js';

export function crearControlTareas(alCambiar) {
  let tareas = [];
  let listo = false;
  let cola = Promise.resolve(); // guarda los cambios de a uno y en orden

  async function cargar() {
    try {
      tareas = await tareasService.listar();
      listo = true;
    } catch (error) {
      avisar(error.message);
    }
    alCambiar();
  }

  // Actualiza la pantalla al instante y guarda después. Si falla, vuelve a leer.
  function modificar(id, cambios) {
    tareas = tareas.map((t) => (t.id === id ? { ...t, ...cambios } : t));
    alCambiar();
    cola = cola.then(async () => {
      try {
        await tareasService.actualizar(id, cambios);
      } catch (error) {
        avisar(error.message);
        await cargar();
      }
    });
  }

  return {
    cargar,
    modificar,
    obtener: () => tareas,
    listo: () => listo,

    alternar(tarea) {
      modificar(tarea.id, { estado: tarea.estado === 'Completada' ? 'Pendiente' : 'Completada' });
    },

    // Crear y eliminar esperan la respuesta; si fallan, lanzan el error al formulario.
    async crear(datos) {
      const nueva = await tareasService.crear(datos);
      tareas = [...tareas, nueva];
      alCambiar();
    },

    async eliminar(id) {
      await cola;
      await tareasService.eliminar(id);
      tareas = tareas.filter((t) => t.id !== id);
      alCambiar();
    }
  };
}

export const ordenarPorHora = (lista) =>
  [...lista].sort((a, b) =>
    (a.fecha + (a.horaInicio || '99:99')).localeCompare(b.fecha + (b.horaInicio || '99:99')));
