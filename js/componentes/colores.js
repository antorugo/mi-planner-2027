// Los 6 colores que reemplazan a las imágenes. Para cambiarlos, editá solo acá.
import { crear } from '../nucleo/dom.js';

export const COLORES = {
  rosa: '#d98c9a',
  terracota: '#c4735a',
  arena: '#d6a45c',
  salvia: '#8faa86',
  lavanda: '#9a8fc0',
  chocolate: '#795548'
};

export const color = (nombre) => COLORES[nombre] || COLORES.rosa;

export function selectorColor(elegido = 'rosa') {
  return crear('fieldset', { class: 'colores' },
    crear('legend', {}, 'Color'),
    Object.entries(COLORES).map(([nombre, valor]) => {
      const radio = crear('input', {
        type: 'radio', name: 'color', value: nombre, 'aria-label': nombre,
        checked: nombre === elegido
      });
      radio.style.background = valor;
      return radio;
    }));
}
