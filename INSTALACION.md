# Instalación en un equipo nuevo

## Opción recomendada (rápida)

1. Copia la carpeta `Plantillas-MJML` al nuevo equipo.
2. Instala Node.js 18 o superior: https://nodejs.org/
3. Ejecuta `instalar-app.bat` con doble clic.
4. Cuando termine, abre la app con `iniciar-ui.bat` (o desde el acceso directo).
5. Entra en `http://localhost:3000` si no se abre automáticamente.

## Opción manual

En una terminal dentro de la carpeta del proyecto:

```bash
npm install
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## Qué se guarda localmente

- `data/drafts/`: borradores.
- `data/uploads/`: imágenes subidas.
- `data/smtp-config.json`: configuración SMTP por defecto.

## Configurar otro correo para SMTP

1. Abre la app y entra en `Configuración > Mail`.
2. Rellena:
   - `Servidor SMTP` (ejemplo Gmail: `smtp.gmail.com`, Outlook: `smtp.office365.com`)
   - `Puerto` (habitual: `587`)
   - `TLS directo (465)`:
     - normalmente **desactivado** en puerto `587`
     - activado solo si usas SSL directo con puerto `465`
   - `Usuario SMTP`: la cuenta desde la que envías
   - `Contraseña / App password`: contraseña SMTP o contraseña de aplicación
   - `From`: remitente (normalmente la misma cuenta SMTP)
   - `To`: destinatario de pruebas
   - `Asunto`: opcional
3. Pulsa `Guardar SMTP`.
4. Pulsa `Enviar prueba ahora` para validar.

## Recomendaciones por proveedor

- Gmail:
  - Activa verificación en 2 pasos.
  - Crea contraseña de aplicación.
  - Usa `smtp.gmail.com`, puerto `587`, TLS directo desactivado.
- Outlook / Microsoft 365:
  - Usa `smtp.office365.com`, puerto `587`, TLS directo desactivado.
  - Verifica que SMTP AUTH esté habilitado en la cuenta.

## Errores frecuentes

- `535 Authentication failed`: usuario/clave incorrectos o falta contraseña de aplicación.
- `Connection timeout`: red, proxy o firewall bloqueando salida SMTP.
- `Sender address rejected`: `From` no coincide con la cuenta autenticada.
