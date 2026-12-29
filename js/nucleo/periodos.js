// Reglas de repetición de las rutinas.
import { aTexto, aFecha, inicioSemana } from './fechas.js';

export const esDiaria = (r) => r.frecuencia === 'manana' || r.frecuencia === 'noche';

/** Clave del periodo al que pertenece una marca. Cambia = lista limpia. */
export function periodoDe(rutina, fecha) {
  if (rutina.frecuencia === 'semanal') return inicioSemana(fecha);
  if (rutina.frecuencia === 'mensual') return fecha.slice(0, 7);
  return fecha;
}

export const creadaEl = (r) => aTexto(new Date(r.fechaCreacion));

/** Rutinas con hora que caen en esa fecha (para el calendario). */
export function rutinasDelDia(rutinas, fecha) {
  const f = aFecha(fecha);
  const ultimoDelMes = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();

  return rutinas.filter((r) => {
    if (!r.hora || fecha < creadaEl(r)) return false;
    if (r.frecuencia === 'semanal') return f.getDay() === Number(r.dia);
    // Si el mes no tiene ese día (ej. 31), cae el último.
    if (r.frecuencia === 'mensual') return f.getDate() === Math.min(Number(r.dia), ultimoDelMes);
    return true;
  });
}
