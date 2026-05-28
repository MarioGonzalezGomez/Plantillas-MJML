# Constructor de boletines MJML

Aplicación web sencilla para usuarios no técnicos que permite:

- Editar cabecera, fecha y pie.
- Añadir tantos bloques informativos como se necesiten.
- Configurar cada bloque con:
  - título + texto,
  - destacado opcional (lateral o debajo),
  - imagen opcional (dentro o fuera del destacado).
- Subir imágenes desde selector de archivos (sin pegar URL manual).
- Ver una vista previa del resultado.
- Exportar HTML final.
- Enviar prueba por SMTP directamente desde la UI.
- Guardar y cargar borradores locales.
- Reiniciar formulario con `Nuevo boletín`.

## Requisitos

- Node.js 18 o superior.

## Puesta en marcha

```bash
npm install
npm run dev
```

Abrir en navegador:

```text
http://localhost:3000
```

## Inicio sencillo (doble clic)

- `instalar-app.bat`
  - Comprueba Node.js (18+).
  - Instala dependencias.
  - Puede crear acceso directo.
  - Puede abrir la aplicación al terminar.

- `iniciar-ui.bat`
  - Comprueba Node.js.
  - Instala dependencias si faltan.
  - Inicia el servidor.
  - Abre automáticamente `http://localhost:3000` en el navegador.

- `detener-ui.bat`
  - Cierra la ventana del servidor iniciada con el lanzador.

## Estructura

- `server.js`: servidor Express + APIs de preview/export/upload.
- `data/drafts/`: borradores en JSON (se crea automáticamente).
- `data/uploads/`: imágenes subidas desde la UI (se crea automáticamente).
- `data/smtp-config.json`: configuración SMTP por defecto (se crea automáticamente).
- `src/mjml-template.js`: plantilla MJML base y renderizado de bloques.
- `public/index.html`: interfaz del editor.
- `public/app.js`: lógica del formulario y vista previa.
- `public/styles.css`: estilos de la interfaz.

## Menú superior

- `Archivo`: nuevo boletín, guardar/cargar/duplicar/eliminar borrador, exportar HTML y enviar por correo.
- `Edición`: añadir bloque, actualizar vista previa y recargar borradores.
- `Configuración`: datos SMTP de correo.
- `Ayuda`: guía rápida de uso y FAQ SMTP.

## Envío SMTP

- Configura host, puerto, seguridad, usuario/contraseña, origen y destino.
- Pulsa `Guardar SMTP` para dejar estos valores por defecto.
- Pulsa `Enviar prueba ahora` (o `Archivo > Enviar por correo`) para enviar el boletín actual.
- Origen y destino quedan guardados hasta que los edites.

## Borradores

- Guardar: escribe un nombre y pulsa `Guardar borrador`.
- Cargar: selecciona un borrador de la lista y pulsa `Cargar borrador`.
- Duplicar: selecciona un borrador, pulsa `Duplicar borrador` y asigna un nombre nuevo.
- Eliminar: selecciona un borrador y pulsa `Eliminar borrador` (con confirmación).
- Los borradores se guardan como `.json` en `data/drafts`.

## Próximos pasos recomendados

1. Control de permisos (solo usuarios internos).

## Instalación en otro equipo

Consulta la guía completa en [`INSTALACION.md`](./INSTALACION.md).
