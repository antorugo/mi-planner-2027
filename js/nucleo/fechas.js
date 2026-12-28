// Las fechas viajan como texto 'AAAA-MM-DD' y siempre en hora local.
const dos = (n) => String(n).padStart(2, '0');

export const aTexto = (f) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;

export function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export const hoy = () => aTexto(new Date());

export function sumarDias(texto, cantidad) {
  const f = aFecha(texto);
  f.setDate(f.getDate() + cantidad);
  return aTexto(f);
}

export function sumarMeses(texto, cantidad) {
  const f = aFecha(texto);
  return aTexto(new Date(f.getFullYear(), f.getMonth() + cantidad, 1));
}

/** Lunes de la semana que contiene la fecha. */
export function inicioSemana(texto) {
  return sumarDias(texto, -((aFecha(texto).getDay() + 6) % 7));
}

export const formatear = (texto, opciones) => aFecha(texto).toLocaleDateString('es-AR', opciones);
