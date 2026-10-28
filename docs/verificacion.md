# Estado y verificación

Estado del 28 de octubre de 2026. Complementa las instrucciones de ejecución y configuración del [README](../README.md) y la [entrega con GitHub Actions](ci-cd.md).

## Funcionalidad incorporada

- Home con logo y colores originales, navegación móvil y hero automático cada dos segundos, sin flechas ni pausa. Respeta movimiento reducido y detiene el avance al interactuar.
- «Mi Negocio» y «Crear mi negocio» abren el registro. El navbar público no ofrece inicio de sesión del negocio. «Descarga la app» lleva a la sección móvil. C panel permanece visible en escritorio y dentro del menú desplegable en móvil, con destino `/login`.
- Dos tarjetas: Free primero y Premium después. Premium muestra $39,99 / año, $24,99 / seis meses (Más popular, con estrella SVG) y $4,99 / mes + IVA. «Compara» agrupa las modalidades y mantiene una sola fila Aplicación.
- Google Play abre su catálogo genérico. App Store muestra «Próximamente» sin enlace.
- Contacto tiene cinco campos obligatorios y «Enviar mensaje» abre el correo preparado para revisión y envío desde la aplicación del usuario. No se presenta como un envío confirmado.
- Footer oscuro con enlaces legales, Acerca de, correo y copyright; Contacto permanece en el menú y la sección pública.
- Acceso, recuperación y registro tienen campos de ancho limitado, subtítulos proporcionados, mensajes junto al campo y foco en el primer error. «¿Olvidaste tu contraseña?» está separado del botón de acceso.
- Registro en cuatro etapas: Datos tributarios, Locales y horarios, Información bancaria y Vista previa y envío. Conserva el borrador al retroceder.
- Género limitado a Masculino/Femenino; consentimientos separados y obligatorios. RUC y selfie comparten 288 px de altura y el RUC usa icono de documento.
- Provincia, cantón y parroquia usan selección dependiente y se resuelven a los IDs reales del backend. La procedencia del catálogo se conserva en [geography-source.md](../src/storefront/features/catalogs/geography-source.md).
- Mapa con Leaflet/OpenStreetMap, coordenadas y geolocalización voluntaria. Horarios obligatorios: al menos un grupo abierto, horas completas y cierre posterior a apertura.
- Estados documentales, sesión y pagos dependen del servidor. Se retiraron credenciales, aprobaciones y métricas inventadas. Los estilos del negocio quedan delimitados a `.storefront`; los últimos ajustes de presentación no modifican el panel administrativo.

## Regresiones corregidas

- Pago pendiente recuperado desde `sessionStorage` para el proveedor autenticado; valida la referencia y descarta aprobaciones locales. Solo el servidor confirma el resultado. La recuperación no se extiende a otro navegador ni sobrevive al cierre de esa sesión de almacenamiento.
- Parroquias cargadas por cantón, con equivalencias verificadas para Huaynacápac/Huayna Cápac y Valle/El Valle; opciones sin correspondencia no se ofrecen. Los errores permiten reintentar y las respuestas antiguas no sustituyen la selección actual.
- El arranque espera la recuperación de sesión antes de restringir rutas privadas. Una petición de una aplicación desmontada no cambia la autenticación ni redibuja otra pantalla.
- «Saltar al contenido» queda sobre el navbar al recibir foco.
- Apache prioriza el HTML exportado cuando existe una carpeta con el mismo nombre, como `/dashboard`.

Los escenarios se cubren en [account-flow.test.ts](../tests/storefront/account-flow.test.ts), [registration-service.test.ts](../tests/storefront/registration-service.test.ts), [session-recovery.test.ts](../tests/storefront/session-recovery.test.ts) y [static-routing.test.cjs](../tests/static-routing.test.cjs).

## Validación ejecutada

| Comprobación | Resultado |
| --- | --- |
| `pnpm test` | 81 pruebas aprobadas, 0 fallos. |
| `pnpm lint` | Sin errores; dos advertencias anteriores por imágenes HTML. |
| `pnpm typecheck` | Sin errores. |
| `pnpm build` | Exportación correcta de 21 páginas en una copia aislada. |
| Presentación del registro | Natural, jurídica, locales, banca y revisión a 320, 768 y 1366 px: 15 estados sin desbordamiento horizontal. |
| Adaptación de formularios | Campos de al menos 44 px en escritorio y 48 px en móvil; alturas de etapas alineadas y adjuntos proporcionados. |
| Paquete estático | 94 archivos coincidentes con `out/`, incluido `.htaccess`, sin código fuente, dependencias ni entornos. |
| Revisión con tres agentes | Formularios y contratos, CSS y adaptación, y Git/CI/paquete sin regresiones nuevas detectadas. |

La presentación de las etapas avanzadas se verificó con los mismos componentes y CSS, usando datos locales de prueba. No sustituye la comprobación de mapas, geolocalización, documentos o registro contra servicios reales.

## Pendientes para operar en producción

1. Configurar los IDs reales de planes indicados en el README y recompilar. Sin ellos el cobro permanece deshabilitado; los IDs no se deducen del orden de las migraciones.
2. Definir el hosting y su conexión para desplegar. Actions valida y entrega el paquete, pero no publica en producción. Las reglas de Apache se comprobaron mediante pruebas de contrato, sin Apache real.
3. Proporcionar los enlaces oficiales de las tiendas para descargar Tienda Bolsillo directamente; Google Play usa un destino genérico y App Store sigue anunciado.
4. Completar los contratos de CRM, auditoría y alta/edición de sucursales con documentos. Esas funciones no presentan datos inventados ni altas locales como completadas.
5. El backend no tiene un campo dedicado para horarios. Se guardan en `direcciones.detalles` como JSON versionado `TiendaBolsillo.horarios`; el servidor todavía no aplica esas horas como regla comercial.
6. Validar registro, correo, aprobación y pago con una cuenta y documentos autorizados. No se realizaron envíos de documentos personales, correos, cobros ni despliegues reales durante la revisión.
