# Yukis Kikis · La Doble K

Página de pedidos de **Yukis Kikis** (crepas, waffles, fresas con crema y Yukis en Monterrey) y su **panel de administración**.

Es un sitio estático: HTML, CSS y JavaScript sin paso de compilación. Se publica con GitHub Pages en
<https://jesus0132a.github.io/La-Doble-K/>.

## Estructura

```
.
├── index.html               Página pública (debe quedarse en la raíz para GitHub Pages)
├── panel.html               Solo redirige a admin/ (para accesos directos viejos)
│
├── data/
│   └── puestos.js           Puestos del mercado: días, horarios y ubicación.
│                            Lo usan la página y el panel.
│
├── assets/                  Recursos de la página pública
│   ├── css/styles.css
│   ├── js/app.js            Lógica de la página: menú, armado de pedido, carrito, envío
│   ├── img/
│   │   ├── brand/           Logo, ícono, imagen para compartir (og-image) y foto de respaldo del hero
│   │   ├── menu/            Foto de cada tarjeta del menú (<producto>.webp)
│   │   └── posters/         Fotos del personalizador (<producto>.webp)
│   └── video/               Videos del hero (<nombre>.mp4 y <nombre>-cel.mp4 para celular)
│
└── admin/                   Panel de administración (app instalable / PWA)
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js                Service worker: red primero, caché como respaldo sin conexión
    ├── css/admin.css
    ├── js/
    │   ├── admin.js         Lógica del panel (Firebase: login, pedidos, puestos, precios, stats)
    │   └── catalog.js       Catálogo y reglas de precio que usa el panel
    └── icons/               Íconos de la app del panel
```

### Reglas para que siga ordenado

- **Página pública** → todo en `assets/`, separado por tipo (`css`, `js`, `img`, `video`).
- **Panel** → todo dentro de `admin/`. Nada del panel en la raíz.
- **Datos que comparten página y panel** → `data/`.
- **Nombres de archivo** en minúsculas y con guiones: `menu/crepa.webp`, `video/yuki-cel.mp4`.
  La carpeta ya dice qué es, así que no hace falta repetirlo en el nombre (`menu/crepa.webp`, no `menu/menu-crepa.webp`).
- Las rutas dentro de los `.js` son relativas **a la página HTML que los carga**, no al archivo `.js`.
  Por ejemplo, en `assets/js/app.js` una foto se escribe `./assets/img/menu/crepa.webp`.

## Tareas comunes

| Quiero…                                   | Archivo                                    |
|-------------------------------------------|--------------------------------------------|
| Cambiar puestos, horarios o ubicación     | `data/puestos.js`                          |
| Agregar o cambiar un producto del menú    | `assets/js/app.js` (constante `MENU`) y `admin/js/catalog.js` |
| Cambiar toppings, sabores o precios base  | `assets/js/app.js` **y** `admin/js/catalog.js` (deben coincidir) |
| Cambiar una foto del menú                 | Reemplaza el archivo en `assets/img/menu/` con el mismo nombre |
| Cambiar los videos del inicio             | `assets/video/` (versión normal y `-cel`)  |
| Cambiar colores o estilos de la página    | `assets/css/styles.css`                    |
| Cambiar el panel                          | `admin/`                                   |

### Después de cambiar CSS o JS

Los archivos se cargan con `?v=N` para que los navegadores no usen una copia vieja.
Al cambiar uno, sube ese número en el HTML que lo carga:

- Página: `index.html` → `styles.css?v=`, `puestos.js?v=`, `app.js?v=`
- Panel: `admin/index.html` → `admin.css?v=`, `catalog.js?v=`, `admin.js?v=`, y la constante `CACHE` en `admin/sw.js`

### Imagen al compartir el link

`og:image` en `index.html` usa la dirección completa
(`https://jesus0132a.github.io/La-Doble-K/assets/img/brand/og-image.jpg`) porque WhatsApp y Facebook
no aceptan rutas relativas. Si cambia el dominio, actualízala.

## Pedidos → KikisApp

Los pedidos de la página van a **KikisApp** (Supabase), no a Firebase. `sendOrder()` en
`assets/js/app.js` los manda a la Edge Function `web-order`
(`https://whkbmhxnjhsjqugjcaas.supabase.co/functions/v1/web-order`).

1. La función valida el pedido y lo guarda como **por confirmar**, con su número web del día
   (**W-1, W-2, …**).
2. En KikisApp aparece en la pestaña **Web → Pedidos web por confirmar**.
3. Al aceptarlo entra a la lista por preparar, con el mismo número.

Al cliente se le muestra su número W-X y se abre la barra de progreso del pedido. El código
`#YKxxxx` solo se usa internamente (evita duplicados si la página reintenta el envío).

Si el envío falla, la página ofrece mandar el mismo pedido por WhatsApp, ya escrito.

**Seguimiento del pedido:**
- Al enviarlo, el servidor devuelve un token secreto. El navegador guarda `{código, token}` en
  `localStorage` (`yukiskikis_tracking_v1`): máximo 5 pedidos, durante 24 h.
- Al enviar el pedido se abre la barra de progreso. Después, una burbuja por pedido (abajo a la
  izquierda, la del más nuevo arriba; hasta 5) abre el seguimiento de ese pedido, y dentro hay
  botones para cambiar entre pedidos. Cada burbuja se puede ocultar con ✕. Muestra el avance (Recibido → Confirmado → Preparando → ¡Listo! → Entregado), el
  número `W-X` y, si se rechazó, el motivo que escribió KikisApp.
- La página consulta la función `web-order-status` cada 15 s (cada 30 s con la pestaña oculta).
  Deja de consultar cuando el pedido se entrega o se rechaza.
- Cuando el pedido pasa a **listo**, suena un timbre (generado con Web Audio, sin archivo), el
  celular vibra, se abre el seguimiento y, si la pestaña está oculta, su título cambia a
  "🎉 ¡Tu pedido está listo!". Suena una sola vez por pedido. Los navegadores solo permiten el
  sonido si la persona tocó la página en esa visita; al enviar el pedido eso ya pasó.

**Pruebas:** abierta desde `localhost`, la página manda los pedidos al proyecto de
**desarrollo** de Supabase (`cmmfrwumghavwfafsoxe`), nunca a producción. Así puedes probar
sin ensuciar las ventas reales.

Firebase se sigue usando para lo que la página **lee**: precios, avisos y puestos (`config/site`).

## Seguridad

La página ya no escribe en Firebase: solo lee `config/site`. Las reglas en `firebase/`
cierran todo lo demás a quien no sea administrador:

| Archivo                         | Qué protege                                         |
|---------------------------------|-----------------------------------------------------|
| `firebase/firestore.rules`      | Configuración, pedidos viejos, stats y privado      |
| `firebase/database.rules.json`  | Realtime Database (no se usa: cerrada)              |
| `firebase/storage.rules`        | Storage (no se usa: cerrado)                        |

**Publicarlas** (sin instalar nada): Firebase Console → Firestore Database → Rules → pega el
contenido de `firestore.rules` → *Publish*. Igual con Realtime Database → Rules y Storage → Rules.
Antes, cambia `PEGA_AQUI_TU_UID` por el UID de cada cuenta del panel (Authentication → Users).

Con Firebase CLI: `npx firebase-tools deploy --only firestore:rules,database,storage --project yukis-kikis`

Configuración que **no** vive en el repo y hay que mantener en la consola:

- Authentication → Settings → User actions: **desactivar "Enable create (sign-up)"**, para que nadie
  pueda crearse una cuenta con la API key pública.
- Google Cloud Console → APIs & Services → Credentials → la API key: restringir a
  *HTTP referrers* `https://jesus0132a.github.io/*` (y `http://localhost:*` para pruebas) y solo a
  las APIs Cloud Firestore e Identity Toolkit.

Los límites contra pedidos falsos viven en la Edge Function `web-order` del repo de KikisApp:
valida campos, limita pedidos seguidos por teléfono y admite Cloudflare Turnstile como opción.

La `apiKey` de Firebase que aparece en el código **no es un secreto**: identifica el proyecto.
Lo que protege los datos son las reglas y lo anterior. Nunca subas al repo contraseñas,
cuentas de servicio (`serviceAccount*.json`) ni archivos `.env`.

## Probar en tu computadora

Los videos y el service worker no funcionan abriendo el archivo con doble clic. Usa un servidor local desde la raíz:

```bash
npx serve .
# o
python -m http.server 8080
```

Página: <http://localhost:8080/> · Panel: <http://localhost:8080/admin/>
