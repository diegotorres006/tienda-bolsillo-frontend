# Tienda Bolsillo

Next.js 14, React y TypeScript. La portada y el registro Mi Negocio están integrados en esta aplicación; `/login` y `/dashboard` conservan la consola administrativa con los permisos de su backend.

## Ejecutar

Node.js 24 y pnpm 12:

```powershell
pnpm install --frozen-lockfile
pnpm dev --port 3000
```

Abrir `http://localhost:3000`. Ese origen está autorizado por el CORS del backend; el puerto 3100 no lo está. Para la entrega estática, ejecutar `pnpm build`; los archivos se generan en `out/`.

```powershell
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

## Configurar

Copiar `.env.example` a `.env.local` y usar el mismo backend que la aplicación móvil. `NEXT_PUBLIC_API_URL` apunta por defecto a `https://api.tiendabolsillo.com`.

La contratación requiere los IDs reales de Premium anual, semestral y mensual. El backend inspeccionado crea esos IDs mediante `SERIAL`; no es seguro deducirlos del orden de inserción. No expone una ruta pública de planes. Configurar `NEXT_PUBLIC_PLAN_ANUAL_ID`, `NEXT_PUBLIC_PLAN_SEMESTRAL_ID` y `NEXT_PUBLIC_PLAN_MENSUAL_ID` con los valores de su base de datos y volver a compilar. Mientras falten, la web muestra los precios y mantiene deshabilitado el pago.

## Registro y sesión

El formulario conserva un borrador en memoria. Al completar negocio, documentos, ubicación, horarios y banca, solicita el código con `/api/auth/request-verification`. El código hexadecimal del backend se envía con los archivos originales a `/api/auth/verify-and-register`. Solo una respuesta real de registro y de login abre la sesión. No se guardan contraseñas en el almacenamiento del navegador.

El login del negocio usa `origen: pago_web` y claves de sesión distintas de la consola administrativa. Los estados documentales y de suscripción se consultan en el servidor. Los pagos se crean y verifican con `/api/pagos/checkout` y `/api/pagos/verify`; el navegador no aprueba documentos ni activa planes por su cuenta.

Los borradores sin enviar se pierden al recargar. Los documentos de una corrección deben adjuntarse de nuevo; los archivos no se reconstruyen a partir de su nombre.

## CI y entrega

GitHub Actions valida lint, pruebas, tipos y compilación en `main` y pull requests. Guarda la web compilada como ZIP y publica ese paquete en Releases al subir una etiqueta `v*`. Configuración y variables en [docs/ci-cd.md](docs/ci-cd.md). El despliegue al hosting requiere definir su destino.

## Código

- `src/storefront`: portada, controladores, formularios, catálogos y conexión del negocio.
- `src/app/(landing-page)`: entrada y documentos públicos.
- `src/app/(consola-administrativa)`: consola administrativa.
- `scripts/postcss-storefront.cjs`: limita los estilos del negocio a `.storefront`.
- `public/storefront`: logo del catálogo, fuentes locales y sus licencias.
- `tests/storefront`: pruebas actuales de la aplicación y sus contratos HTTP.

Los escenarios, usuarios de ejemplo, aprobaciones locales y widgets con cifras inventadas se retiraron. Las pruebas antiguas del HTML autónomo y su servidor fueron sustituidas por las de Next.js y los contratos reales; el repositorio original se conserva intacto.

Estado actual, comprobaciones y pendientes en [docs/verificacion.md](docs/verificacion.md).
