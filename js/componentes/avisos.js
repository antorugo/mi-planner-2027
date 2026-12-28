import { crear } from '../nucleo/dom.js';

export function avisar(mensaje) {
  const aviso = crear('div', { class: 'aviso' }, mensaje);
  document.getElementById('avisos').append(aviso);
  setTimeout(() => aviso.remove(), 3500);
}
