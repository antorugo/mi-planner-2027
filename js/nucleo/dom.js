/**
 * Crea elementos sin usar innerHTML con datos del usuario (evita inyección de HTML).
 * crear('button', { class: 'boton', onclick: fn }, 'Texto', otroElemento)
 */
export function crear(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);

  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    if (clave.startsWith('on')) elemento.addEventListener(clave.slice(2), valor);
    else elemento.setAttribute(clave, valor === true ? '' : valor);
  }

  elemento.append(...hijos.flat().filter((h) => h !== null && h !== undefined && h !== false));
  return elemento;
}
