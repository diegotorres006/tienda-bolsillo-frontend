# CI y entrega para GitHub

Repositorio: https://github.com/Pasante1177/tiendabolsillo-frontend.

El workflow `.github/workflows/ci-cd.yml` se ejecuta en cada push a `main`, pull request hacia `main` y ejecución manual desde Actions. Usa Node.js 24 y la versión de pnpm fijada en `package.json` (12.10.1), con instalación mediante `--frozen-lockfile`.

Cada ejecución debe aprobar lint, pruebas, TypeScript y compilación. Al finalizar guarda `tienda-bolsillo-web.zip` como artefacto durante 14 días. El ZIP contiene el contenido de `out/`, listo para la raíz del hosting estático; no incluye código fuente, dependencias ni archivos de entorno.

Al subir una etiqueta `v*`, el mismo proceso valida y compila esa versión y publica el ZIP en GitHub Releases. La entrega solo ocurre si todas las comprobaciones pasan. Las acciones se fijan a commits verificados; la compilación solo dispone de lectura del repositorio y el permiso de publicación se limita al job de Releases.

## Variables de Actions

En Settings → Secrets and variables → Actions → Variables se pueden configurar:

| Variable                        | Valor                                         |
| ------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_API_URL`           | Por defecto `https://api.tiendabolsillo.com`. |
| `NEXT_PUBLIC_PLAN_ANUAL_ID`     | ID real del plan anual del backend.           |
| `NEXT_PUBLIC_PLAN_SEMESTRAL_ID` | ID real del plan semestral del backend.       |
| `NEXT_PUBLIC_PLAN_MENSUAL_ID`   | ID real del plan mensual del backend.         |

Estos valores son públicos y se integran al compilar. No deben contener claves privadas. Si faltan IDs, el pago permanece deshabilitado, como en el frontend actual.

## Entrega de una versión

Tras guardar los cambios en `main`, crear y subir una etiqueta, por ejemplo:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

GitHub compilará la etiqueta y añadirá el ZIP a Releases. Para comprobar una rama sin publicar versión basta con abrir un pull request o ejecutar el workflow manualmente.

## Despliegue al hosting

La entrega del paquete está configurada. La publicación en cPanel, Vercel u otro servidor requiere confirmar el destino y su conexión; este workflow no reemplaza el sitio publicado. El frontend usa rutas desde la raíz y debe alojarse en un dominio raíz. En un hosting estático deben resolverse `/login`, `/terminos` y las demás rutas mediante sus archivos HTML exportados; no se debe redirigir cada ruta a `index.html`.

No se ha creado ninguna etiqueta de versión ni se ha ejecutado un despliegue de producción al preparar esta configuración.

Referencias oficiales: [GitHub Actions para Node.js](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs), [pnpm/action-setup](https://github.com/pnpm/action-setup), [artefactos](https://github.com/actions/upload-artifact) y [GitHub CLI releases](https://cli.github.com/manual/gh_release_create).
