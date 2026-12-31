# Pixel Meta (Facebook) — DogWeb

## Estado
- **Pixel ID:** `1186727650437133`
- **Estado:** instalado en toda la web (49 páginas HTML) y verificado con Test Events.
- **Commit:** `6d3bf80` — `analytics: instala Meta Pixel 1186727650437133 en toda la web (CSP+snippet)`
- **Fecha instalación:** 2026-12-31

## Qué se instaló
- Snippet base de Meta Pixel en `<head>` de todas las `*.html` (raíz, `blog/`, `herramientas/`).
- `<noscript>` fallback (imagen `facebook.com/tr`).
- Ajuste de CSP por página:
  - `script-src` + `https://connect.facebook.net`
  - `connect-src` + `https://www.facebook.com https://connect.facebook.net`
- `index.html` mantiene Trusted Types (`require-trusted-types-for 'script'`; policy `default` con `createScriptURL`) — compatible con el snippet.

## Cobertura
- 1 pixel para **todo el sitio** (no un pixel por página). Segmentación por URL + nombre de evento + parámetros.
- `PageView` se dispara en cada carga de página (automático).

## Mapa de eventos (implementados en código)
| Evento | Tipo | Dónde | Parámetros |
|---|---|---|---|
| `PageView` | estándar (Meta) | todas las páginas (base snippet) | automáticos |
| `ViewContent` | estándar (fbq) | `herramientas/index.html` (hub) y `assets/tool-page.js` (páginas de herramienta) | `content_type`, `tool_id`, `tool_name`, `page`/`content_name` |
| `select_tool` | custom (`trackCustom`) | hub `/herramientas/` al clic/cambio de tab | `tool_id`, `tool_name`, `source` |
| `tool_click` | mapeado a ViewContent/custom | hub `/herramientas/` | `tool_id`, `tool_name`, `source` |
| `tool_start` | custom | inicio de diagnóstico (foco/submit) | `tool_id`, `tool_name` |
| `tool_completed` | mapeado a Lead/custom | resultado mostrado | `tool_id`, `tool_name`, `result_score`, `result_label` |
| `tool_cta_whatsapp` | mapeado a Contact/custom | clic CTA WhatsApp desde herramienta | `tool_id`, `tool_name` |
| `Lead` | estándar (fbq) | `index.html` (flujos existentes) | según implementación existente |
| `SubscribedButtonClick` | automático (Meta) | botones detectados por Meta | automático |

> Nota: los eventos custom se envían por `dataLayer` + `gtag` + `fbq` (si existen). Ver `assets/tools-data.js` (`track()`), `assets/tool-page.js`, `herramientas/index.html`.

## Pipeline de verificación (repetible)

### A. Verificación rápida en navegador (antes de Meta)
1. Abrir `https://dogweb.lat/?v=1` (hard refresh Ctrl+F5).
2. DevTools → Network: confirmar `fbevents.js` = 200 y `facebook.com/tr?id=1186727650437133&ev=PageView...` = 200.
3. DevTools → Console: `typeof fbq` debe devolver `"function"`.
4. (Opcional) Extensión **Meta Pixel Helper**: debe mostrar pixel `1186727650437133` y `PageView`.

### B. Prueba en Meta (Test Events)
1. Events Manager → Orígenes de datos → Pixel `1186727650437133` → **Probar eventos**.
2. Usar el código de prueba activo (ej. `TEST16723` del 2026-12-31).
3. Abrir:
   - `https://dogweb.lat/?test_event_code=TEST16723` (PageView)
   - `https://dogweb.lat/herramientas/?tool=fuga&test_event_code=TEST16723` (ViewContent + interacción)
4. En la herramienta, completar los 4 campos y pulsar **Ver mi diagnóstico** → debe llegar `tool_start` y `tool_completed` (y `Lead` según mapeo).
5. Confirmar en Test Events que aparecen como **Procesado**.

### C. Prueba manual por consola
En `https://dogweb.lat`:
```js
fbq('trackCustom','test_manual',{origen:'consola'})
```
Debe aparecer en Test Events.

## Resultado de validación (2026-12-31)
- Test Events recibió (Procesado): `PageView`, `ViewContent` (Ver contenido), `tool_start`, `Lead` (Cliente potencial), `SubscribedButtonClick` (automático).
- El error `GraphMethodException ... Object with ID 'TEST16723' ... code 100 subcode 33` es ruido de UI/API (trata el test_event_code como objeto Graph). No indica fallo del pixel; ignorar si los eventos llegan como “Procesado”.

## Troubleshooting
- **Sigue saliendo “Copiar el código” / “Configurar eventos” deshabilitado:** Meta aún no detectó el pixel o el script fue bloqueado. Confirmar paso A (Network 200). Desactivar bloqueador. Esperar unos minutos tras el primer PageView. No es necesario usar “Configurar eventos” si los eventos se envían por código.
- **No carga `fbevents.js`:** revisar bloqueador/adblock, CSP (debe permitir connect.facebook.net), y despliegue (Ctrl+F5 / `?v=1`).
- **Eventos no llegan:** verificar que la petición `.../tr?...ev=...` responda 200 en Network. Si responde 200 pero no aparece en Test Events, revisar que el `test_event_code` esté vigente.
- **Duplicados:** mismo pixel en toda la web es correcto (un PageView por carga). No instalar el snippet dos veces en la misma página.

## Operación futura
- Al crear una nueva página HTML: incluir el snippet base + CSP con dominios Meta (usar cualquier página existente como plantilla).
- Al agregar un nuevo evento de conversión: emitir por `fbq`/`dataLayer` con nombre y `tool_id`/`page` claro; probar con `test_event_code`.
- **CAPI (opcional, complemento):** para sitio estático no hay backend; CAPI solo si se envía desde servidor (Cloudflare Worker / n8n / backend). Si se agrega, deduplicar con `event_name` + `event_id`.

## No tocar
- No cambiar el Pixel ID sin actualizar este doc y todas las páginas.
- No eliminar dominios Meta de la CSP mientras el pixel esté activo.
- Mantener `sw.js` y rutas intactas (no relacionado, pero regla del repo).