# Mi Planner 2027

## 1. Crear la planilla
1. Entrá a https://sheets.google.com y creá una hoja de cálculo en blanco llamada **Mi Planner 2027**.
2. No hace falta crear pestañas ni columnas: lo hace el script.

## 2. Cargar el código de Apps Script
1. En la planilla: **Extensiones → Apps Script**.
2. Creá cuatro archivos de secuencia de comandos (botón **+**) llamados `Config`, `Code`, `Auth` y `Tasks`.
3. Copiá en cada uno el contenido del archivo con el mismo nombre de la carpeta `apps-script/`, reemplazando lo que haya. Guardá.
4. Arriba, elegí la función **configurarHojas** y tocá **Ejecutar**.
5. Google pide permisos la primera vez. Si aparece "Google no verificó esta aplicación", es porque el script es tuyo y no está publicado: **Configuración avanzada → Ir a (nombre del proyecto)**.
6. Volvé a la planilla: tienen que estar las pestañas `Usuarios` y `Tareas` con sus encabezados.

## 3. Publicar como aplicación web
1. **Implementar → Nueva implementación**.
2. Tipo (engranaje): **Aplicación web**.
3. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
4. Implementar y copiar la URL que termina en `/exec`.
5. Abrí esa URL en el navegador. Tiene que responder `API de Mi Planner funcionando`.

## 4. Conectar el frontend
Pegá la URL en `js/config.js`:

```js
export const CONFIG = {
  URL_API: 'https://script.google.com/macros/s/XXXXX/exec'
};
```

## 5. Abrir la app
No funciona con doble clic en `index.html`: los módulos de JavaScript necesitan un servidor.

- En VS Code: instalá la extensión **Live Server**, clic derecho en `index.html` → **Open with Live Server**.
- O en una terminal, dentro de la carpeta: `python -m http.server 5500` y entrá a http://localhost:5500.

Para publicarla, sirve GitHub Pages.

## Cuando cambies un archivo .gs
Guardar no alcanza: **Implementar → Administrar implementaciones → lápiz → Versión: Nueva versión → Implementar**. La URL se mantiene.

## Agregar una sección (ejemplo: Notas)
1. Creá `secciones/notas/notas.html`, `notas.js` y `notas.css`.
   El JS exporta `montar(contenedor)` y puede devolver una función de limpieza.
2. En `js/rutas.js`, agregá `lista: true` a la línea de Notas.
3. Si guarda datos:
   - `js/api/notasService.js` (copiá la forma de `tareasService.js`).
   - `apps-script/Config.gs`: agregá la hoja en `HOJAS` y ejecutá `configurarHojas`.
   - `apps-script/Notes.gs`: las funciones.
   - `apps-script/Code.gs`: registrá las acciones.

## Datos de una tarea
`id, usuarioId, titulo, descripcion, fecha (AAAA-MM-DD), horaInicio, horaFin, prioridad, categoria, estado, fechaCreacion`

Estos nombres sirven igual para Express con MongoDB o Firebase. Para migrar, el punto de cambio es `js/api/`.

## Límites de esta versión
- **Seguridad:** las contraseñas quedan visibles en la planilla y la API no usa tokens. Quien tenga la URL y el ID de un usuario puede leer y modificar sus tareas. No uses una contraseña que tengas en otro lado, no compartas la planilla y no guardes datos sensibles. Antes de sumar Dinero o abrirla a otras personas, conviene agregar autenticación.
- **Hábitos:** cada uno es una tarea de un día; no se repite solo. La repetición queda para la sección Hábitos.
- **Celular:** arrastrar puede no responder con el dedo. Tocá la tarea y cambiale la fecha.
- **Google Calendar:** todavía no está conectado. El punto de entrada es `js/api/calendarioService.js`.
- **Velocidad:** Apps Script puede tardar unos segundos en responder.
