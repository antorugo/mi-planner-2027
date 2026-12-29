import { crear } from '../../js/nucleo/dom.js';
import { crearNotasService } from '../../js/api/notasService.js';
import { avisar } from '../../js/componentes/avisos.js';

// Fuera de montar(): los guardados terminan aunque cambies de sección.
let cola = Promise.resolve();
let sinGuardar = 0;
window.addEventListener('beforeunload', (e) => sinGuardar && e.preventDefault());

const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function montar(contenedor) {
  const $ = (s) => contenedor.querySelector(s);
  const servicio = crearNotasService();
  const pendientes = new Map(); // id -> { cambios, reloj }
  let notas = [];
  let actual = null;
  let activa = true;

  // Si ya cambiaste de sección, no hay pantalla que actualizar.
  const estado = (texto) => { if (activa) $('[data-estado]').textContent = texto; };

  /** Junta los cambios y los envía 1 segundo después de dejar de escribir. */
  function cambiar(cambios, espera = 1000) {
    Object.assign(actual, cambios, { fechaEdicion: new Date().toISOString() });
    let p = pendientes.get(actual.id);
    if (!p) {
      p = { cambios: {} };
      pendientes.set(actual.id, p);
      sinGuardar++;
    }
    Object.assign(p.cambios, cambios);
    clearTimeout(p.reloj);
    const id = actual.id;
    p.reloj = setTimeout(() => guardar(id), espera);
    estado('Guardando…');
    dibujarLista();
  }

  function guardar(id) {
    const p = pendientes.get(id);
    if (!p) return;
    clearTimeout(p.reloj);
    pendientes.delete(id);

    cola = cola.then(() => servicio.actualizar(id, p.cambios)).then(() => {
      sinGuardar--;
      if (actual?.id === id && !pendientes.has(id)) estado('Guardado');
    }).catch((error) => {
      // Se conservan los cambios para reintentar junto con los próximos.
      const nuevos = pendientes.get(id);
      if (nuevos) {
        nuevos.cambios = { ...p.cambios, ...nuevos.cambios };
        sinGuardar--;
      } else {
        pendientes.set(id, { cambios: p.cambios, reloj: setTimeout(() => guardar(id), 10000) });
      }
      estado('No se pudo guardar. Reintentando…');
      avisar(error.message);
    });
  }

  function dibujarLista() {
    if (!activa) return;
    const buscado = normalizar($('[data-buscar]').value.trim());
    const visibles = notas
      .filter((n) => normalizar([n.titulo, n.contenido, ...n.etiquetas].join(' ')).includes(buscado))
      .sort((a, b) => (b.fijada - a.fijada) || b.fechaEdicion.localeCompare(a.fechaEdicion));

    $('[data-lista]').replaceChildren(...(visibles.length
      ? visibles.map((n) => crear('button', {
        type: 'button', class: `nota${n === actual ? ' activo' : ''}`, onclick: () => abrir(n)
      },
        crear('strong', {}, n.fijada && '● ', n.titulo || 'Sin título'),
        crear('span', { class: 'texto-suave' }, n.contenido.split('\n')[0]),
        crear('span', {}, n.etiquetas.map((e) => crear('small', { class: 'etiqueta' }, e)))))
      : [crear('p', { class: 'texto-suave' }, buscado ? 'Sin resultados.' : 'Todavía no hay notas.')]));
  }

  function dibujarDetalles() {
    $('[data-fijar]').textContent = actual.fijada ? '● Fijada' : 'Fijar';
    $('[data-etiquetas]').replaceChildren(...actual.etiquetas.map((etiqueta) =>
      crear('button', {
        type: 'button', class: 'etiqueta', 'aria-label': `Quitar etiqueta ${etiqueta}`,
        onclick: () => {
          cambiar({ etiquetas: actual.etiquetas.filter((e) => e !== etiqueta) });
          dibujarDetalles();
        }
      }, `${etiqueta} ×`)));
  }

  function abrir(nota) {
    if (actual) guardar(actual.id);
    actual = nota;
    $('[data-editor]').hidden = !nota;
    $('[data-vacio]').hidden = Boolean(nota);
    if (nota) {
      $('[data-titulo]').value = nota.titulo;
      $('[data-contenido]').value = nota.contenido;
      $('[data-nueva-etiqueta]').value = '';
      const fecha = new Date(nota.fechaEdicion).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' });
      estado(`Se guarda mientras escribís · Editada el ${fecha}`);
      dibujarDetalles();
    }
    dibujarLista();
  }

  $('[data-buscar]').addEventListener('input', dibujarLista);
  $('[data-titulo]').addEventListener('input', (e) => cambiar({ titulo: e.target.value }));
  $('[data-contenido]').addEventListener('input', (e) => cambiar({ contenido: e.target.value }));
  $('[data-fijar]').addEventListener('click', () => {
    cambiar({ fijada: !actual.fijada }, 0);
    dibujarDetalles();
  });
  $('[data-nueva-etiqueta]').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const etiqueta = e.target.value.trim().toLowerCase();
    if (etiqueta && !actual.etiquetas.includes(etiqueta)) {
      cambiar({ etiquetas: [...actual.etiquetas, etiqueta] }, 0);
      dibujarDetalles();
    }
    e.target.value = '';
  });

  $('[data-nueva]').addEventListener('click', async (e) => {
    const boton = e.currentTarget;
    boton.disabled = true;
    try {
      const nota = await servicio.crear();
      if (!activa) return;
      notas.push(nota);
      $('[data-buscar]').value = '';
      abrir(nota);
      $('[data-titulo]').focus();
    } catch (error) {
      avisar(error.message);
    } finally {
      boton.disabled = false;
    }
  });

  $('[data-eliminar]').addEventListener('click', async () => {
    const nota = actual;
    if (!confirm('¿Eliminar esta nota?')) return;
    const p = pendientes.get(nota.id);
    if (p) {
      clearTimeout(p.reloj);
      pendientes.delete(nota.id);
      sinGuardar--;
    }
    try {
      await cola;
      await servicio.eliminar(nota.id);
      notas = notas.filter((n) => n !== nota);
      if (!activa) return;
      if (actual === nota) {
        actual = null;
        abrir(null);
      } else dibujarLista();
    } catch (error) {
      avisar(error.message);
    }
  });

  // Hasta que lleguen las notas no se puede crear: evita pisar la lista.
  $('[data-nueva]').disabled = true;
  cola.then(() => servicio.listar()).then((datos) => {
    notas = datos;
    $('[data-nueva]').disabled = false;
    dibujarLista();
  }).catch((error) => avisar(error.message));

  return () => {
    [...pendientes.keys()].forEach(guardar);
    activa = false;
  };
}
