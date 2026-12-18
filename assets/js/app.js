/* =========================================================================
   YUKIS KIKIS · app.js
    1) Configuración editable        7) Carrito (editable)
    2) Catálogo y precios            8) Personalizador "Arma tu Antojo"
    3) Utilidades                    9) Enviar pedido: pregunta previa + aviso final
    4) Navegación y UI              10) Horario y estado en vivo
    5) Fotos con respaldos          11) Hero: video aleatorio controlado por scroll
    6) Menú y platillos listos      12) Soporte 3D futuro (Three.js + Draco)
   ========================================================================= */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1 · CONFIGURACIÓN (edita aquí tus datos)
     ------------------------------------------------------------------------ */
  const CONFIG = {
    brand: 'Yukis Kikis',
    whatsapp: '528125815389',            // +52 812 581 5389
    timezone: 'America/Monterrey',
    openMinutes: 18 * 60,                // 6:00 PM
    closeMinutes: 22 * 60 + 30,          // 10:30 PM
    closedDay: 1,                        // 0 = Domingo … 1 = Lunes (día de descanso)
    maps: 'https://maps.app.goo.gl/zuhFiZuH5n8V4cHaA',
    localLabel: 'Nuestro local (Av. de los Astros 1305)',
    /* Formas de pago. La tarjeta se cobra con terminal (en el local/puesto o llevándola a domicilio).
       Para transferencia, llena tus datos; si los dejas vacíos, se los mandas por WhatsApp al cliente. */
    payments: {
      transfer: { bank: '', holder: '', clabe: '' }
    },
    /* Para mostrar el MAPA con la dirección, llena UNA de estas dos:
       address  → la dirección escrita, ej. 'Av. Ejemplo 123, Col. Centro, Monterrey, N.L.'
       mapEmbed → el enlace del iframe de Google Maps (Compartir → Insertar un mapa → copia solo lo que va en src="...") */
    coords: '',        // ← LO MÁS FÁCIL: coordenadas del pin, ej. '25.7500,-100.3900' (en Google Maps: clic derecho sobre el pin → clic en los números para copiarlos)
    address: 'Av. de los Astros 1305, Barrio Santa Isabel, 64102 Monterrey, N.L.',
    mapEmbed: '',
    mapQuery: 'Yukis Kikis, Monterrey, Nuevo León',   // búsqueda que usa el mapa mientras no pongas address o mapEmbed
    /* Envío a domicilio: por ahora NO se ofrece en el carrito; se cotiza y se cobra por separado. */
    social: {
      instagram: 'https://www.instagram.com/kikis.dk',
      facebook: 'https://www.facebook.com/share/1CQ5jbjxVg/?mibextid=wwXIfr'
    },
    heroVideos: [                        // se alternan entre visitas; usa ?video=yuki o ?video=crepa para forzar uno
      { key: 'crepa', src: './assets/video/crepa.mp4', srcMobile: './assets/video/crepa-cel.mp4', poster: '', hint: 'Desliza para girar la crepa' },
      { key: 'yuki', src: './assets/video/yuki.mp4', srcMobile: './assets/video/yuki-cel.mp4', poster: '', hint: 'Desliza para ver tu Yuki' }
    ],
    mobileQuery: '(max-width: 768px)',   // celulares: usan los videos -cel; computadora y tablet grande usan los de siempre
    video: {
      scrub: 0.5,                        // suavizado de GSAP ScrollTrigger (0.5 – 1)
      smoothing: 0.18,                   // suavizado de respaldo si GSAP no cargó
      version: '15',                    // sube este número cuando cambies un video, para que los celulares no usen la copia vieja guardada
      loadTimeout: 9000,                 // ms de espera por video antes de probar el siguiente
      maxRetries: 3                      // reintentos automáticos si el video se pierde
    }
  };

  /* Soporte 3D para el futuro: pon enabled en true cuando tengas tu .glb (con o sin compresión Draco). */
  const FUTURE_3D = {
    enabled: false,
    modelPath: './crepa.glb',
    dracoPath: 'https://www.gstatic.com/draco/versioned/decoders/1.4.1/',
    targetSize: 2.2,
    keyLight: 0xFFC700,
    rimLight: 0xFF65A3
  };

  /* ------------------------------------------------------------------------
     2 · CATÁLOGO Y PRECIOS (todo en MXN, edítalo aquí)
     ------------------------------------------------------------------------ */
  let EXTRA = 10;                        // cada ingrediente extra

  /* Conexión con la app de administración (Firebase). Si falla, la página usa los valores de este archivo. */
  const FB = { project: 'yukis-kikis', key: 'AIzaSyBGKEdHsQ3fJJf_cyt5Nb1aOlniVm_VNGk' };
  const FS_BASE = `https://firestore.googleapis.com/v1/projects/${FB.project}/databases/(default)/documents`;
  /* Los pedidos van a KikisApp (Supabase). Firebase solo se usa para leer precios, avisos y puestos.
     En tu computadora (localhost) se usa el proyecto de DESARROLLO, así las pruebas nunca llegan a producción. */
  const SB_PROJECTS = { prod: 'whkbmhxnjhsjqugjcaas', dev: 'cmmfrwumghavwfafsoxe' };
  /* Desarrollo = la página abierta desde esta PC o desde la red local (LAN): localhost, IPs privadas
     (10.x, 172.16-31.x, 192.168.x) o nombres .local. En GitHub Pages siempre es producción. */
  const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[a-z0-9-]+\.local)$/i.test(location.hostname);
  const SB_ORDER_URL = `https://${IS_LOCAL ? SB_PROJECTS.dev : SB_PROJECTS.prod}.supabase.co/functions/v1/web-order`;
  if (IS_LOCAL) console.info('[Yukis Kikis] Modo desarrollo: los pedidos van al proyecto dev de Supabase.');
  let REMOTE = { notice: null, puestos: {} };
  const PRICE_DEFAULTS = { crepa_base: 80, waffle_base: 80, waffle_tres: 100, extra_topping: 10, crema_fresas_extra: 20,
    fresas_chica: 80, fresas_grande: 100, fresas_jumbo: 180, yuki_chica: 40, yuki_mediana: 50, yuki_grande: 90,
    salada_base: 90, salada_manchego: 90, salada_extra: 15, diablito_extra: 10,
    latte_mediano: 50, frappe_mediano: 70, smoothie_chico: 50, smoothie_grande: 70,
    bebida_coca: 30, bebida_agua: 15, bebida_cafe: 30, chocoflan_base: 90 };   // un precio en 0 = ese producto no aparece   // lattes en 0 = no se muestran hasta que les pongas precio en la app (Productos)

  /* Crepa dulce y waffle llevan los mismos toppings. Untables y toppings cuentan igual. */
  const ING_SWEET = [
    { id: 'nutella', label: 'Nutella', icon: '🍫' },
    { id: 'philadelphia', label: 'Philadelphia', icon: '🧀' },
    { id: 'merm-fresa', label: 'Mermelada de fresa', icon: '🍓' },
    { id: 'merm-zarzamora', label: 'Mermelada de zarzamora', icon: '🫐' },
    { id: 'fresa', label: 'Fresa', icon: '🍓' },
    { id: 'platano', label: 'Plátano', icon: '🍌' },
    { id: 'bombones', label: 'Bombones', icon: '☁️' },
    { id: 'nuez', label: 'Nuez', icon: '🥜' },
    { id: 'cajeta', label: 'Cajeta', icon: '🍯' },
    { id: 'hersheys', label: 'Hersheys', icon: '🍫' },
    { id: 'crema-fresas', label: 'Crema de fresas con crema', icon: '🍓', sub: '+$20' },
    { id: 'almendras', label: 'Almendras', icon: '🌰' },
    { id: 'lechera', label: 'Lechera', icon: '🥛' },
    { id: 'oreo', label: 'Oreo', icon: '🍪' },
    { id: 'chispas', label: 'Chispas de chocolate', icon: '🍫' },
    { id: 'batida', label: 'Crema batida', icon: '🍦' }
  ];
  /* Crepa salada */
  const ING_SALTY = [
    { id: 'manchego', label: 'Queso Manchego', icon: '🧀', group: 'base', sub: 'Con manchego: $90' },
    { id: 'jamon', label: 'Jamón', icon: '🥓', group: 'base' },
    { id: 'philadelphia', label: 'Philadelphia', icon: '🧀', group: 'base' },
    { id: 'chipotle', label: 'Aderezo Chipotle', icon: '🌶️', group: 'sauce', sub: 'Gratis · solo 1' },
    { id: 'habanero', label: 'Aderezo Habanero', icon: '🔥', group: 'sauce', sub: 'Gratis · solo 1' },
    { id: 'jalapeno', label: 'Aderezo Queso Jalapeño', icon: '🫑', group: 'sauce', sub: 'Gratis · solo 1' },
    { id: 'peperoni', label: 'Peperoni', icon: '🍕', group: 'extra', sub: '+$15' },
    { id: 'pina-salada', label: 'Piña', icon: '🍍', group: 'extra', sub: '+$15' },
    { id: 'champinones', label: 'Champiñones', icon: '🍄', group: 'extra', sub: '+$15' }
  ];
  const SALTY_PRICE = { base: 80, withManchego: 90, extra: 15 };   // jamón + philadelphia $80 · con manchego $90 · extras +$15
  let DIABLITO_EXTRA = 10;                                         // sabor extra junto a un Diablito
  let WAFFLE_TRES = 100;                                           // waffle de 3 toppings
  let CREMA_FRESAS_EXTRA = 20;                                     // cargo del topping "crema de fresas con crema"
  const INGREDIENTS = [...ING_SWEET, ...ING_SALTY.filter((s) => !ING_SWEET.some((d) => d.id === s.id))];

  /* Sabores del Yuki (un sabor por cucharón servido) */
  const FLAVORS = [
    { id: 'coco', label: 'Coco', icon: '🥥' },
    { id: 'guayaba', label: 'Guayaba', icon: '🍈' },
    { id: 'pina', label: 'Piña', icon: '🍍' },
    { id: 'mango', label: 'Mango', icon: '🥭' },
    { id: 'tamarindo', label: 'Tamarindo', icon: '🌶️' },
    { id: 'pina-colada', label: 'Piña Colada', icon: '🍹' },
    { id: 'guanabana', label: 'Guanábana', icon: '🍈' },
    { id: 'fresa', label: 'Fresa', icon: '🍓' },
    { id: 'nuez', label: 'Nuez', icon: '🥜' },
    { id: 'kiwi', label: 'Kiwi', icon: '🥝' },
    { id: 'maracuya', label: 'Maracuyá', icon: '🍊' },
    { id: 'diablito', label: 'Diablito', icon: '😈', sub: 'Limón, chamoy y chile en polvo' },
    { id: 'vainilla', label: 'Vainilla', icon: '🍦' },
    { id: 'limon', label: 'Limón', icon: '🍋' },
    { id: 'chicle', label: 'Chicle', icon: '🍬' },
    { id: 'uva', label: 'Uva', icon: '🍇' }
  ];

  /* Tipos de antojo.
     · kind 'ing'     → el precio base incluye N ingredientes; cada extra suma EXTRA (waffle y crepa).
     · kind 'sized'   → igual, pero el tamaño define base e ingredientes incluidos (fresas con crema).
     · kind 'flavors' → el tamaño define el precio y cuántos sabores caben (yuki). */
  const TYPES = {
    crepa: { label: 'Crepa', icon: '🥞', kind: 'ing', base: 80, included: 2, styles: ['dulce', 'salada'], steps: ['type', 'style', 'ing', 'review'] },
    waffle: { label: 'Waffle', icon: '🧇', kind: 'ing', base: 80, included: 2, styles: ['normal', 'chocolate'], steps: ['type', 'style', 'ing', 'review'] },
    fresas: {
      label: 'Fresas con Crema', icon: '🍓', kind: 'sized', steps: ['type', 'size', 'ing', 'review'],
      sizes: [
        { id: 'chica', label: 'Chica', base: 80, included: 1 },
        { id: 'grande', label: 'Grande', base: 100, included: 2 },
        { id: 'jumbo', label: 'Jumbo', base: 180, included: 2 }     // vaso más grande
      ]
    },
    yuki: {
      label: 'Yuki', icon: '🍧', kind: 'flavors', steps: ['type', 'size', 'flavors', 'review'],
      sizes: [
        { id: 'chica', label: 'Chica', price: 40, max: 2 },
        { id: 'mediana', label: 'Mediana', price: 50, max: 3 },
        { id: 'grande', label: 'Grande', price: 90, max: 4 }
      ]
    },
    /* kind 'simple' → se elige sabor/opción (y tamaño si hay más de uno). Precios desde la app (Productos). */
    latte: {
      label: 'Ice Latte', icon: '☕', kind: 'simple', ask: '¿De qué sabor quieres tu Ice Latte?', steps: ['type', 'style', 'review'],
      options: [{ id: 'caramelo', label: 'Caramelo', icon: '🍮' }, { id: 'oreo', label: 'Oreo', icon: '🍪' }, { id: 'fresa', label: 'Fresa', icon: '🍓' }, { id: 'nutella', label: 'Nutella', icon: '🍫' }],
      sizes: [{ id: 'mediano', label: 'Mediano', price: 50 }]
    },
    frappe: {
      label: 'Frappé', icon: '🥤', kind: 'simple', ask: '¿De qué sabor quieres tu Frappé?', steps: ['type', 'style', 'review'],
      options: [{ id: 'oreo', label: 'Oreo', icon: '🍪' }, { id: 'fresas-crema', label: 'Fresas con Crema', icon: '🍓' }, { id: 'capuccino', label: 'Capuccino', icon: '☕' }, { id: 'moka', label: 'Moka', icon: '🍫' }],
      sizes: [{ id: 'mediano', label: 'Mediano', price: 70 }]
    },
    smoothie: {
      label: 'Smoothie', icon: '🥭', kind: 'simple', ask: '¿De qué sabor quieres tu Smoothie?', steps: ['type', 'style', 'size', 'review'],
      options: [{ id: 'mango', label: 'Mango', icon: '🥭' }, { id: 'maracuya', label: 'Maracuyá', icon: '🍊' }, { id: 'kiwi', label: 'Kiwi', icon: '🥝' }],
      sizes: [{ id: 'chico', label: 'Chico', price: 50 }, { id: 'grande', label: 'Grande', price: 70 }]
    },
    chocoflan: { label: 'Chocoflan', icon: '🍮', kind: 'ing', base: 90, included: 2, steps: ['type', 'ing', 'review'] },
    bebida: {
      label: 'Bebidas', icon: '🥤', kind: 'simple', nameOnly: true, ask: '¿Qué bebida quieres?', steps: ['type', 'style', 'review'],
      options: [{ id: 'coca', label: 'Coca-Cola', sub: '600 ml', icon: '🥤', price: 30 }, { id: 'agua', label: 'Agua', sub: '400 ml', icon: '💧', price: 15 }, { id: 'cafe', label: 'Café caliente', sub: '500 ml', icon: '☕', price: 30 }]
    }
  };
  Object.values(TYPES).forEach((t) => { if (t.kind === 'simple') t.styles = t.options.map((o) => o.id); });
  /* ¿Se puede pedir este tipo? (si su precio está en 0, no aparece) */
  const typeOn = (k) => TYPES[k].kind !== 'simple' || minPrice(k) > 0;
  const STEP_LABELS = { type: 'Antojo', style: 'Tipo', size: 'Tamaño', ing: 'Toppings', flavors: 'Sabores', review: 'Pedir' };

  /* Fotos: se prueba cada archivo en orden y se usa el primero que exista. */
  const POSTER = {
    crepa: ['./assets/img/posters/crepa.webp'],
    waffle: ['./assets/img/posters/waffle.webp'],
    fresas: ['./assets/img/posters/fresas.webp']
  };

  /* Tarjetas del MENÚ. chips = lista que se muestra como toppings/sabores (el personalizador tiene todo). */
  const MENU = [
    { id: 'crepa', title: 'Crepa', emoji: '🥞', photos: [{ src: './assets/img/menu/crepa.webp' }],
      quick: { type: 'crepa', style: 'dulce', ingredients: ['nutella', 'fresa'] } },
    { id: 'waffle', title: 'Waffle', emoji: '🧇', photos: [{ src: './assets/img/menu/waffle.webp' }],
      quick: { type: 'waffle', style: 'normal', ingredients: ['nutella', 'fresa'] } },
    { id: 'fresas', title: 'Fresas con Crema', emoji: '🍓', photos: [{ src: './assets/img/menu/fresas.webp' }],
      quick: { type: 'fresas', size: 'chica', ingredients: ['lechera'] } },
    { id: 'yuki', title: 'Yuki', emoji: '🍧', photos: [{ src: './assets/img/menu/yuki.webp' }],
      quick: { type: 'yuki', size: 'chica', flavors: ['limon'] } },
    { id: 'latte', title: 'Ice Lattes', emoji: '☕', sub: 'Caramelo · Oreo · Fresa · Nutella', photos: [{ src: './assets/img/menu/latte.webp' }],
      quick: { type: 'latte' }, cta: 'Elegir sabor' },
    { id: 'frappe', title: 'Frappés', emoji: '🥤', sub: 'Oreo · Fresas con crema · Capuccino · Moka', photos: [{ src: './assets/img/menu/frappe.webp' }],
      quick: { type: 'frappe' }, cta: 'Elegir sabor' },
    { id: 'smoothie', title: 'Smoothies', emoji: '🥭', sub: 'Mango · Maracuyá · Kiwi', photos: [{ src: './assets/img/menu/smoothie.webp' }],
      quick: { type: 'smoothie' }, cta: 'Elegir sabor' },
    { id: 'chocoflan', title: 'Chocoflan', emoji: '🍮', sub: 'Incluye 2 toppings', photos: [{ src: './assets/img/menu/chocoflan.webp' }],
      quick: { type: 'chocoflan', ingredients: ['cajeta', 'nuez'] } },
    { id: 'bebida', title: 'Bebidas', emoji: '🥤', sub: 'Coca-Cola · Agua · Café caliente', photos: [{ src: './assets/img/menu/bebidas.webp' }],
      quick: { type: 'bebida' }, cta: 'Elegir bebida' }
  ];

  /* Platillos YA HECHOS (se muestran con el póster completo, sin recortar, como anuncios).
     Ajusta nombre y contenido para que coincidan con lo que dice cada póster. */
  const PROMOS = [
    { id: 'promo-crepa', name: 'Crepa Classic', emoji: '🥞', photos: POSTER.crepa.map((src) => ({ src })),
      spec: { type: 'crepa', style: 'dulce', ingredients: ['nutella', 'fresa'] } },
    { id: 'promo-waffle', name: 'Waffle de Chocolate', emoji: '🧇', photos: POSTER.waffle.map((src) => ({ src })),
      spec: { type: 'waffle', style: 'chocolate', ingredients: ['nutella', 'fresa', 'lechera'] } },
    { id: 'promo-jumbo', name: 'Fresas Jumbo', emoji: '🍓', photos: POSTER.fresas.map((src) => ({ src })),
      spec: { type: 'fresas', size: 'jumbo', ingredients: ['lechera', 'nuez'] } }
  ];

  /* ------------------------------------------------------------------------
     3 · UTILIDADES
     ------------------------------------------------------------------------ */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const waUrl = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  const byId = (list, id) => list.find((o) => o.id === id);
  const labels = (list, ids) => ids.map((id) => byId(list, id).label);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* sin almacenamiento */ } }
  };

  document.documentElement.classList.add('js');
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2800);
  }

  function wireLinks() {
    $$('[data-wa]').forEach((a) => { a.href = waUrl(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });
    $$('[data-social]').forEach((a) => { a.href = CONFIG.social[a.dataset.social] || '#'; });
    $$('[data-maps]').forEach((a) => { a.href = CONFIG.maps; a.target = '_blank'; a.rel = 'noopener'; });
  }

  const scrollToEl = (sel) => {
    const el = $(sel);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  /* ---- Precios ---- */
  const FRESAS_ING_IDS = ['nutella', 'hersheys', 'lechera', 'cajeta', 'chispas', 'nuez', 'bombones', 'almendras', 'oreo'];   // lo único que llevan las fresas con crema
  const ingList = (spec) => (spec.type === 'crepa' && spec.style === 'salada' ? ING_SALTY
    : spec.type === 'fresas' ? FRESAS_ING_IDS.map((id) => ING_SWEET.find((i) => i.id === id)).filter(Boolean) : ING_SWEET);

  const normalizeSpec = (spec) => {
    const t = TYPES[spec.type];
    const out = { type: spec.type, style: null, size: null, ingredients: [], flavors: [] };
    if (t.styles) out.style = t.styles.includes(spec.style) ? spec.style : t.styles[0];
    if (t.sizes) out.size = byId(t.sizes, spec.size) ? spec.size : t.sizes[0].id;
    if (t.kind === 'ing' || t.kind === 'sized') {
      out.ingredients = ingList(out).map((i) => i.id).filter((id) => (spec.ingredients || []).includes(id));
      if (out.style === 'salada') {                       // los aderezos son gratis, pero solo lleva uno
        const sauces = out.ingredients.filter((id) => byId(ING_SALTY, id).group === 'sauce');
        out.ingredients = out.ingredients.filter((id) => !sauces.includes(id) || id === sauces[0]);
      }
    }
    if (t.kind === 'flavors') {
      const max = byId(t.sizes, out.size).max;
      out.flavors = FLAVORS.map((f) => f.id).filter((id) => (spec.flavors || []).includes(id)).slice(0, max);
    }
    return out;
  };

  /* Devuelve precio, cuántos incluye, extras y mensajes para mostrar */
  function pricing(rawSpec) {
    const spec = normalizeSpec(rawSpec);
    const t = TYPES[spec.type];
    if (t.kind === 'simple') {
      const o = byId(t.options, spec.style), sz = t.sizes ? byId(t.sizes, spec.size) : null;
      const p = sz ? sz.price : (o.price || 0);
      return { price: p, count: 1, max: 1, extras: 0, valid: p > 0, hint: p > 0 ? `${t.label} · ${o.label}${sz ? ` · ${sz.label}` : o.sub ? ` · ${o.sub}` : ''}` : 'Por ahora no disponible', unit: '' };
    }
    if (t.kind === 'flavors') {
      const sz = byId(t.sizes, spec.size);
      const n = spec.flavors.length;
      const extras = spec.flavors.includes('diablito') ? spec.flavors.filter((f) => f !== 'diablito').length : 0;
      return { price: sz.price + extras * DIABLITO_EXTRA, count: n, max: sz.max, extras, valid: n >= 1 && n <= sz.max,
        counter: `${n} de ${sz.max} sabores${extras ? ` · ${extras} sabor${extras > 1 ? 'es' : ''} con Diablito (+${money(extras * DIABLITO_EXTRA)})` : ''}`,
        hint: extras ? `Diablito (limón, chamoy y chile en polvo) + ${extras} sabor${extras > 1 ? 'es' : ''} extra · +${money(DIABLITO_EXTRA)} c/u`
          : `Yuki ${sz.label} · ${n} de ${sz.max} sabores (un sabor por cucharón)`, unit: 'sabores' };
    }
    if (spec.type === 'crepa' && spec.style === 'salada') {
      const ids = spec.ingredients;
      const grp = (g) => ids.filter((id) => byId(ING_SALTY, id).group === g);
      const base = grp('base'), extras = grp('extra'), sauce = grp('sauce');
      const basePrice = ids.includes('manchego') ? SALTY_PRICE.withManchego : SALTY_PRICE.base;
      return { price: basePrice + extras.length * SALTY_PRICE.extra, count: ids.length, max: Infinity, extras: extras.length, valid: base.length >= 1,
        counter: `${base.length} base · ${sauce.length} aderezo (gratis) · ${extras.length} extra${extras.length === 1 ? '' : 's'}${extras.length ? ` (+${money(extras.length * SALTY_PRICE.extra)})` : ''}`,
        hint: base.length ? `${ids.includes('manchego') ? 'Con manchego' : 'Jamón / Philadelphia'} ${money(basePrice)}${extras.length ? ` + ${extras.length} extra${extras.length > 1 ? 's' : ''} (${money(extras.length * SALTY_PRICE.extra)})` : ''} · aderezo gratis (solo 1)`
          : 'Elige jamón, Philadelphia y/o queso manchego', unit: 'toppings' };
    }
    const sz = t.sizes ? byId(t.sizes, spec.size) : t;
    const n = spec.ingredients.length;
    const extras = Math.max(0, n - sz.included);
    let price = sz.base + extras * EXTRA;
    if (spec.type === 'waffle' && n >= 3) price = WAFFLE_TRES + (n - 3) * EXTRA;   // waffle de 3 toppings: precio propio
    const sur = spec.ingredients.includes('crema-fresas') ? CREMA_FRESAS_EXTRA : 0;
    const extraCost = price - sz.base;
    const surTxt = sur ? ` · crema de fresas +${money(sur)}` : '';
    const hint = (spec.type === 'waffle' && n >= 3
      ? `Waffle de 3 toppings ${money(WAFFLE_TRES)}${n > 3 ? ` + ${n - 3} extra${n > 4 ? 's' : ''} (${money((n - 3) * EXTRA)})` : ''}`
      : extras
        ? `${n} toppings · incluye ${sz.included} + ${extras} extra${extras > 1 ? 's' : ''} (${money(extras * EXTRA)})`
        : `${n} de ${sz.included} toppings incluidos · cada extra +${money(EXTRA)}`) + surTxt;
    const counter = `${n} topping${n === 1 ? '' : 's'} · ${extras ? `${extras} extra${extras > 1 ? 's' : ''} (+${money(extraCost)})` : `incluye ${sz.included}`}${surTxt}`;
    return { price: price + sur, count: n, max: Infinity, included: sz.included, extras, valid: n >= 1, hint, counter, unit: 'toppings' };
  }

  const specName = (spec) => {
    const t = TYPES[spec.type];
    if (spec.type === 'crepa') {
      if (spec.style === 'salada') return 'Crepa Salada';
      const ing = spec.ingredients;                      // Crepa Classic = solo Nutella + Fresa; con otros toppings es "Crepa"
      return ing.length === 2 && ing.includes('nutella') && ing.includes('fresa') ? 'Crepa Classic' : 'Crepa';
    }
    if (spec.type === 'waffle') return spec.style === 'chocolate' ? 'Waffle de Chocolate' : 'Waffle';
    if (t.kind === 'simple') {
      const o = byId(t.options, spec.style), sz = t.sizes ? byId(t.sizes, spec.size) : null;
      return t.nameOnly ? `${o.label} ${o.sub || ''}`.trim() : `${t.label} ${o.label}${sz && t.sizes.length > 1 ? ` ${sz.label}` : ''}`;
    }
    const sz = t.sizes ? byId(t.sizes, spec.size) : null;
    return sz ? `${t.label} ${sz.label}` : t.label;
  };
  const specLines = (spec) => {
    const t = TYPES[spec.type];
    if (t.kind === 'simple') { const sz = t.sizes ? byId(t.sizes, spec.size) : null; return [sz ? `Tamaño: ${sz.label}` : 'Bebida']; }
    return t.kind === 'flavors'
      ? [`Sabores: ${labels(FLAVORS, spec.flavors).join(', ')}`]
      : [`Toppings: ${labels(INGREDIENTS, spec.ingredients).join(', ')}`];
  };
  const specId = (spec) => `${spec.type}|${spec.style || ''}|${spec.size || ''}|${spec.ingredients.join(',')}|${spec.flavors.join(',')}`;

  function defaultSpec(type, style) {
    const t = TYPES[type];
    if (t.kind === 'simple') return { type, style: t.styles.includes(style) ? style : t.styles[0], size: t.sizes ? t.sizes[0].id : null, ingredients: [], flavors: [] };
    if (t.kind === 'flavors') return { type, size: t.sizes[0].id, ingredients: [], flavors: ['limon'] };
    if (t.kind === 'sized') return { type, size: t.sizes[0].id, ingredients: ['lechera'], flavors: [] };
    if (t.styles) {
      const st = t.styles.includes(style) ? style : t.styles[0];
      return { type, style: st, ingredients: st === 'salada' ? ['jamon', 'philadelphia'] : ['nutella', 'fresa'], flavors: [] };
    }
    return { type, size: null, ingredients: ['nutella', 'fresa'], flavors: [] };
  }
  const minPrice = (type) => {
    const t = TYPES[type];
    if (t.kind === 'simple') { const ps = (t.sizes || t.options).map((x) => x.price).filter((p) => p > 0); return ps.length ? Math.min(...ps) : 0; }
    return t.sizes ? Math.min(...t.sizes.map((s) => s.base || s.price)) : t.base;
  };
  /* ------------------------------------------------------------------------
     4 · NAVEGACIÓN Y UI
     ------------------------------------------------------------------------ */
  const nav = $('#nav');
  const navLinks = $('#nav-links');
  const burger = $('#burger');

  function setMenu(open) {
    navLinks.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  burger.addEventListener('click', () => setMenu(!navLinks.classList.contains('is-open')));
  navLinks.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav')) setMenu(false); });

  /* Scroll ligero: se guardan las posiciones de las secciones y solo se escribe lo que cambia */
  const progressBar = $('#scroll-progress');
  const spyIds = ['inicio', 'menu', 'personaliza', 'marca', 'horario', 'puestos', 'ubicacion'];
  const spyLinks = $$('[data-spy]');
  let spyTops = [];
  let docMax = 1;
  let lastSpy = '';
  let lastScrolled = null;
  function measure() {
    spyTops = spyIds.map((id) => { const el = document.getElementById(id); return { id, top: el ? el.getBoundingClientRect().top + window.scrollY : Infinity }; });
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  function onScroll() {
    const y = window.scrollY;
    const scrolled = y > 40;
    if (scrolled !== lastScrolled) { nav.classList.toggle('is-scrolled', scrolled); lastScrolled = scrolled; }
    progressBar.style.transform = `scaleX(${clamp(y / docMax, 0, 1)})`;
    const probe = y + window.innerHeight * 0.4;
    let current = 'inicio';
    for (const s of spyTops) if (s.top <= probe) current = s.id;
    if (current !== lastSpy) { lastSpy = current; spyLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.spy === current)); }
  }
  let scrollTick = false;
  window.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { onScroll(); scrollTick = false; });
  }, { passive: true });
  window.addEventListener('resize', () => { measure(); onScroll(); });
  window.addEventListener('load', () => { measure(); onScroll(); });

  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  $('#year').textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------------
     5 · FOTOS CON RESPALDOS
     Cada foto prueba sus archivos en orden. Si ninguno existe, muestra un cuadro con emoji
     (nunca una imagen rota).
     ------------------------------------------------------------------------ */
  function photoHTML(cands, emoji, alt, cls = '') {
    return `<div class="photo ${cls}" data-cands="${esc(JSON.stringify(cands))}" data-emoji="${emoji}">
      <img alt="${esc(alt)}" decoding="async" loading="lazy" />
    </div>`;
  }
  /* Varias fotos que se turnan solas (fundido suave) */
  function galleryHTML(srcs, alt) {
    return `<div class="photo is-loaded photo-gallery">${srcs.map((s, i) =>
      `<img src="${esc(s)}" alt="${i ? '' : esc(alt)}" decoding="async" loading="lazy"${i ? ' aria-hidden="true"' : ' class="is-on"'} />`).join('')}</div>`;
  }
  if (!reducedMotion) {
    setInterval(() => {
      if (document.hidden) return;
      $$('.photo-gallery').forEach((g) => {
        const imgs = $$('img', g);
        const cur = imgs.findIndex((im) => im.classList.contains('is-on'));
        imgs.forEach((im, i) => im.classList.toggle('is-on', i === (cur + 1) % imgs.length));
      });
    }, 3500);
  }
  function wirePhotos(root) {
    $$('.photo[data-cands]', root).forEach((frame) => {
      const img = $('img', frame);
      const cands = JSON.parse(frame.dataset.cands);
      let i = 0;
      const next = () => {
        if (i >= cands.length) { frame.classList.add('is-broken'); img.removeAttribute('src'); return; }
        const c = cands[i++];
        frame.classList.toggle('is-crop', Boolean(c.crop));
        frame.classList.toggle('is-contain', c.fit === 'contain');
        if (c.crop) { frame.style.setProperty('--fx', `${c.crop.x}%`); frame.style.setProperty('--fy', `${c.crop.y}%`); frame.style.setProperty('--z', c.crop.z); }
        img.src = encodeURI(c.src);
      };
      img.addEventListener('load', () => frame.classList.add('is-loaded'));
      img.addEventListener('error', next);
      next();
    });
  }

  /* ------------------------------------------------------------------------
     6 · MENÚ Y PLATILLOS LISTOS
     ------------------------------------------------------------------------ */
  function renderMenu() {
    $('#menu-grid').innerHTML = MENU.filter((m) => typeOn(m.quick.type)).map((m) => {
      const alt = `${m.title} de Yukis Kikis`;
      const photo = m.gallery ? galleryHTML(m.gallery, alt) : photoHTML(m.photos, m.emoji, alt);
      return `<article class="card card-simple">
        <div class="card-media">${photo}</div>
        <div class="card-body">
          <h3>${esc(m.title)}</h3>
          ${m.sub ? `<p class="card-sub">${esc(m.sub)}</p>` : ''}
          <p class="card-from">Desde <b>${money(minPrice(m.quick.type))}</b></p>
          <div class="card-actions"><button type="button" class="btn btn-yellow" data-build="${m.id}">${esc(m.cta || 'Armar el mío')}</button></div>
        </div>
      </article>`;
    }).join('');
    wirePhotos($('#menu-grid'));
  }

  function renderPromos() {
    $('#promo-grid').innerHTML = PROMOS.map((p) => {
      const spec = normalizeSpec(p.spec);
      const pr = pricing(spec);
      return `<article class="promo">
        <div class="promo-media">
          ${photoHTML(p.photos, p.emoji, `Póster de ${p.name}`, 'is-poster')}
        </div>
        <div class="promo-body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(specName(spec))} · ${esc(specLines(spec)[0])}</p>
          <div class="promo-foot">
            <span class="price">${money(pr.price)}<small>MXN</small></span>
            <div class="promo-actions">
              <button type="button" class="btn btn-red" data-promo="${p.id}"><i class="fa-solid fa-cart-plus" aria-hidden="true"></i> Agregar</button>
              <button type="button" class="btn btn-ghost-dark" data-promo-edit="${p.id}">Editar</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join('');
    wirePhotos($('#promo-grid'));
  }
  renderMenu();
  renderPromos();

  if (hasGsap && !reducedMotion) {
    gsap.from('#menu-grid .card', { y: 46, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '#menu-grid', start: 'top 85%', once: true } });
  }
  /* ------------------------------------------------------------------------
     7 · CARRITO (editable)
     ------------------------------------------------------------------------ */
  let cart = [];                                   // [{ id, name, lines[], price, qty, spec }]
  const CART_KEY = 'yukiskikis_cart_v4';
  const NOTES_KEY = 'yukiskikis_notes_v4';

  const cartModal = $('#cart-modal');
  const cartOverlay = $('#cart-overlay');
  const cartList = $('#cart-list');
  const cartEmpty = $('#cart-empty');
  const cartFoot = $('#cart-foot');
  const cartCount = $('#cart-count');
  const cartNotes = $('#cart-notes');
  const cartOpenBtn = $('#cart-open');
  let lastFocus = null;

  function makeItem(rawSpec, qty = 1) {
    const spec = normalizeSpec(rawSpec);
    return { id: specId(spec), name: specName(spec), lines: specLines(spec), price: pricing(spec).price, qty, spec };
  }
  function loadCart() {
    try {
      const saved = JSON.parse(store.get(CART_KEY) || '[]');
      if (Array.isArray(saved)) {
        cart = saved.filter((i) => i && i.spec && TYPES[i.spec.type] && Number.isInteger(i.qty) && i.qty > 0).map((i) => makeItem(i.spec, i.qty));
      }
    } catch (_) { cart = []; }
    cartNotes.value = store.get(NOTES_KEY) || '';
  }
  const saveCart = () => store.set(CART_KEY, JSON.stringify(cart.map((i) => ({ spec: i.spec, qty: i.qty }))));

  const cartUnits = () => cart.reduce((n, i) => n + i.qty, 0);
  const cartSubtotal = () => cart.reduce((n, i) => n + i.price * i.qty, 0);

  /* Los datos de entrega y pago se arman en la sección 10b */
  let orderDetailsFn = () => ({ intro: '', lines: [], closing: '' });

  function orderMessage(code) {
    const lines = cart.map((i) => {
      const unit = i.qty > 1 ? ` (${money(i.price)} c/u)` : '';
      return `• ${i.qty} x ${i.name} — ${money(i.price * i.qty)}${unit}\n${i.lines.map((l) => `   ${l}`).join('\n')}`;
    });
    const notes = cartNotes.value.trim();
    const d = orderDetailsFn();
    return `¡Hola ${CONFIG.brand}! 🧇 ${d.intro}Quiero hacer este pedido${code ? ` (#${code})` : ''}:\n\n${lines.join('\n')}\n\n` +
      `Subtotal: ${money(cartSubtotal())}\n` +
      `*Total: ${money(cartSubtotal())}*\n\n` +
      d.lines.join('\n') +
      (notes ? `\n\nNotas: ${notes}` : '') +
      `\n\n${d.closing}`;
  }

  let onCartRender = () => {};                     // lo asigna la sección 10b (datos de entrega y pago)

  function renderCart() {
    const units = cartUnits();
    cartCount.textContent = String(units);
    cartCount.classList.toggle('is-empty', units === 0);
    cartOpenBtn.setAttribute('aria-label', units ? `Abrir carrito, ${units} artículos` : 'Abrir carrito');

    cartList.innerHTML = cart.map((i) => `
      <li class="cart-item" data-id="${esc(i.id)}">
        <div>
          <h3>${esc(i.name)}</h3>
          ${i.lines.map((l) => `<small>${esc(l)}</small>`).join('')}
          ${i.qty > 1 ? `<small class="unit">${money(i.price)} c/u</small>` : ''}
        </div>
        <span class="line-price">${money(i.price * i.qty)}</span>
        <div class="qty" role="group" aria-label="Cantidad de ${esc(i.name)}">
          <button type="button" data-qty="-1" data-id="${esc(i.id)}" aria-label="Quitar una unidad">−</button>
          <output>${i.qty}</output>
          <button type="button" data-qty="1" data-id="${esc(i.id)}" aria-label="Agregar una unidad">+</button>
        </div>
        <div class="cart-item-actions">
          <button type="button" class="cart-link" data-edit="${esc(i.id)}">✏️ Editar</button>
          <button type="button" class="cart-link cart-remove" data-remove="${esc(i.id)}">Quitar</button>
        </div>
      </li>`).join('');

    const empty = cart.length === 0;
    cartEmpty.hidden = !empty;
    cartFoot.classList.toggle('is-empty', empty);
    $('#cart-clear').hidden = empty;
    $('#cart-subtotal').textContent = money(cartSubtotal());
    $('#cart-total').textContent = money(cartSubtotal());
    $('#cart-wa').disabled = empty;
    onCartRender();
  }

  function addToCart(spec, qty = 1, silent = false) {
    const item = makeItem(spec, qty);
    const found = cart.find((i) => i.id === item.id);
    if (found) found.qty += qty; else cart.push(item);
    saveCart();
    renderCart();
    cartOpenBtn.classList.remove('is-bump');
    void cartOpenBtn.offsetWidth;                  // reinicia la animación
    cartOpenBtn.classList.add('is-bump');
    if (!silent) toast(`🛒 ${item.name} agregado · ${money(item.price)} (${cartUnits()} en tu pedido)`);
  }

  /* Reemplaza un artículo por su versión editada, conservando la cantidad */
  function replaceItem(oldId, spec) {
    const idx = cart.findIndex((i) => i.id === oldId);
    const qty = idx >= 0 ? cart[idx].qty : 1;
    if (idx >= 0) cart.splice(idx, 1);
    const item = makeItem(spec, qty);
    const found = cart.find((i) => i.id === item.id);
    if (found) found.qty += qty; else cart.splice(idx >= 0 ? idx : cart.length, 0, item);
    saveCart();
    renderCart();
  }

  function changeQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((i) => i.id !== id);
    saveCart();
    renderCart();
  }

  function openCart() {
    lastFocus = document.activeElement;
    cartModal.classList.add('is-open');
    cartOverlay.classList.add('is-open');
    cartModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
    const first = $('.cart-close', cartModal);
    if (first) first.focus({ preventScroll: true });
  }
  function closeCart() {
    cartModal.classList.remove('is-open');
    cartOverlay.classList.remove('is-open');
    cartModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  cartNotes.addEventListener('input', () => store.set(NOTES_KEY, cartNotes.value));

  /* ------------------------------------------------------------------------
     8 · PERSONALIZADOR "ARMA TU ANTOJO KIKIS"
     ------------------------------------------------------------------------ */
  const B = { type: 'waffle', style: null, size: null, ingredients: [], flavors: [], step: 0, editing: null };
  const bDots = $('#b-dots');
  const bPanel = $('#b-panel');
  const bPrev = $('#step-prev');
  const bNext = $('#step-next');
  const bAdd = $('#builder-add');
  const bReview = $('#builder-review');

  const bSpec = () => normalizeSpec({ type: B.type, style: B.style, size: B.size, ingredients: B.ingredients, flavors: B.flavors });
  const bSteps = () => TYPES[B.type].steps;

  function setBuilderSpec(spec) {
    const s = normalizeSpec(spec);
    B.type = s.type; B.style = s.style; B.size = s.size; B.ingredients = s.ingredients.slice(); B.flavors = s.flavors.slice();
  }

  function optCard(type, name, id, checked, icon, title, sub) {
    return `<label class="opt">
      <input type="${type}" name="${name}" value="${id}"${checked ? ' checked' : ''} />
      <span class="opt-card"><span class="ico" aria-hidden="true">${icon}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    </label>`;
  }

  function renderDots() {
    const steps = bSteps();
    bDots.innerHTML = steps.map((id, i) => `
      <li><button type="button" class="${i === B.step ? 'is-current' : i < B.step ? 'is-done' : ''}" data-goto="${i}" ${i > B.step + 1 ? 'tabindex="-1"' : ''} aria-label="Paso ${i + 1}: ${STEP_LABELS[id]}">
        <b>${i + 1}</b><span>${STEP_LABELS[id]}</span>
      </button></li>`).join('');
  }

  function renderPanel() {
    const id = bSteps()[B.step];
    const t = TYPES[B.type];
    let html = '';
    if (id === 'type') {
      const types = Object.entries(TYPES).filter(([k]) => typeOn(k));
      html = `<fieldset class="b-step"><legend>¿Qué se te antoja?</legend><div class="opts opts-${types.length > 4 ? 5 : 4}">` +
        types.map(([k, v]) => optCard('radio', 'type', k, B.type === k, v.icon, v.label, `Desde ${money(minPrice(k))}`)).join('') +
        `</div></fieldset>`;
    } else if (id === 'style' && t.kind === 'simple') {
      const one = t.sizes && t.sizes.length === 1 ? `${t.sizes[0].label} · ${money(t.sizes[0].price)}` : '';
      html = `<fieldset class="b-step"><legend>${esc(t.ask)}</legend><div class="opts opts-${t.options.length >= 4 ? 4 : t.options.length}">` +
        t.options.map((o) => optCard('radio', 'style', o.id, B.style === o.id, o.icon, o.label, o.price ? `${o.sub ? o.sub + ' · ' : ''}${money(o.price)}` : one)).join('') +
        `</div></fieldset>`;
    } else if (id === 'style' && B.type === 'waffle') {
      html = `<fieldset class="b-step"><legend>¿Normal o de chocolate?</legend><div class="opts opts-2">` +
        optCard('radio', 'style', 'normal', B.style === 'normal', '🧇', 'Normal', 'Waffle clásico · desde $80') +
        optCard('radio', 'style', 'chocolate', B.style === 'chocolate', '🍫', 'De chocolate', 'Waffle de chocolate · desde $80') +
        `</div></fieldset>`;
    } else if (id === 'style') {
      html = `<fieldset class="b-step"><legend>¿Dulce o salada?</legend><div class="opts opts-2">` +
        optCard('radio', 'style', 'dulce', B.style === 'dulce', '🍫', 'Dulce', `Desde ${money(TYPES.crepa.base)} · Nutella, fresa, cajeta…`) +
        optCard('radio', 'style', 'salada', B.style === 'salada', '🧀', 'Salada', `Desde ${money(SALTY_PRICE.base)} · jamón, queso, peperoni…`) +
        `</div></fieldset>`;
    } else if (id === 'size') {
      html = `<fieldset class="b-step"><legend>Elige el tamaño</legend><div class="opts opts-${t.sizes.length === 2 ? '2' : '3'}">` +
        t.sizes.map((s) => optCard('radio', 'size', s.id, B.size === s.id, ['🥤', '🧋', '🥛'][t.sizes.indexOf(s)] || '🥤',
          `${s.label} · ${money(s.base || s.price)}`,
          t.kind === 'flavors' ? `Hasta ${s.max} sabor${s.max > 1 ? 'es' : ''}` : t.kind === 'simple' ? '' : `Incluye ${s.included} topping${s.included > 1 ? 's' : ''}`)).join('') +
        `</div></fieldset>`;
    } else if (id === 'ing') {
      html = `<fieldset class="b-step"><legend>Escoge tus toppings <small>(untables y toppings cuentan igual)</small></legend>` +
        `<p class="b-counter" id="b-counter"></p><div class="opts opts-5">` +
        ingList(bSpec()).map((o) => optCard('checkbox', 'ing', o.id, B.ingredients.includes(o.id), o.icon, o.label, o.sub || '')).join('') +
        `</div></fieldset>`;
    } else if (id === 'flavors') {
      html = `<fieldset class="b-step"><legend>Elige tus sabores <small>(un sabor por cucharón)</small></legend>` +
        `<p class="b-counter" id="b-counter"></p><div class="opts opts-5">` +
        FLAVORS.map((o) => optCard('checkbox', 'flavor', o.id, B.flavors.includes(o.id), o.icon, o.label, o.sub || '')).join('') +
        `</div></fieldset>`;
    } else {
      const spec = bSpec();
      const pr = pricing(spec);
      html = `<fieldset class="b-step"><legend>Revisa tu antojo</legend>
        <div class="b-summary"><h3>${esc(specName(spec))}</h3>${specLines(spec).map((l) => `<p>${esc(l)}</p>`).join('')}
        <p class="b-summary-price">${money(pr.price)}</p></div>
        <p class="b-tip">Puedes agregarlo a tu pedido, seguir pidiendo otras cosas y editarlo después desde el carrito.</p></fieldset>`;
    }
    bPanel.innerHTML = html;
    refreshBuilder();
  }

  /* Actualiza precio, contador y botones sin volver a dibujar el panel */
  function refreshBuilder() {
    const spec = bSpec();
    const pr = pricing(spec);
    const id = bSteps()[B.step];
    const last = B.step === bSteps().length - 1;
    $('#b-price').textContent = money(pr.price);
    $('#b-price-hint').textContent = pr.hint;
    $('#b-price-label').textContent = specName(spec);

    const counter = $('#b-counter');
    if (counter) {
      counter.textContent = pr.counter ? pr.counter : id === 'flavors'
        ? `${pr.count} de ${pr.max} sabores`
        : `${pr.count} topping${pr.count === 1 ? '' : 's'} · ${pr.extras ? `${pr.extras} extra${pr.extras > 1 ? 's' : ''} (+${money(pr.extras * EXTRA)})` : `incluye ${pr.included}`}`;
    }
    const needs = (id === 'ing' || id === 'flavors') && !pr.valid;
    bPrev.hidden = B.step === 0;
    bNext.hidden = last;
    bNext.disabled = needs;
    bAdd.hidden = !last;
    bReview.hidden = !last;
    $('span', bAdd).textContent = B.editing ? 'Guardar cambios' : 'Agregar y seguir pidiendo';
    $('span', bReview).textContent = B.editing ? 'Guardar y revisar pedido' : 'Agregar y revisar pedido';
    $('#b-editing').hidden = !B.editing;
  }

  function goStep(n, byUser) {
    const steps = bSteps();
    B.step = clamp(n, 0, steps.length - 1);
    renderDots();
    renderPanel();
    if (byUser) {
      const top = $('#builder').getBoundingClientRect().top;
      if (top < 90) window.scrollBy({ top: top - 96, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }

  /* Abre el personalizador (desde el menú, un platillo listo o al editar un artículo del carrito) */
  function openBuilder(spec, opts = {}) {
    setBuilderSpec(spec);
    B.editing = opts.editing || null;
    goStep(opts.step ?? 1, false);
    scrollToEl('#personaliza');
  }
  function resetBuilder() {
    setBuilderSpec(defaultSpec('waffle'));
    B.editing = null;
    goStep(0, false);
  }

  $('#builder').addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'type') {
      setBuilderSpec(defaultSpec(t.value));
      renderDots();
    } else if (t.name === 'style' && TYPES[B.type].kind === 'simple') {
      B.style = t.value;
    } else if (t.name === 'style') {
      B.style = t.value;
      B.ingredients = normalizeSpec({ type: B.type, style: B.style, ingredients: B.ingredients }).ingredients;
      if (!B.ingredients.length) B.ingredients = defaultSpec(B.type, B.style).ingredients;
    } else if (t.name === 'size') {
      B.size = t.value;
      if (TYPES[B.type].kind === 'flavors') B.flavors = B.flavors.slice(0, byId(TYPES[B.type].sizes, B.size).max);
    } else if (t.name === 'ing') {
      if (t.checked && B.type === 'crepa' && B.style === 'salada' && byId(ING_SALTY, t.value).group === 'sauce') {
        $$('input[name="ing"]:checked', bPanel).forEach((i) => { if (i !== t && byId(ING_SALTY, i.value).group === 'sauce') i.checked = false; });
        toast('Los aderezos son gratis, pero lleva solo uno 😉');
      }
      B.ingredients = $$('input[name="ing"]:checked', bPanel).map((i) => i.value);
    } else if (t.name === 'flavor') {
      const max = byId(TYPES[B.type].sizes, B.size).max;
      const picked = $$('input[name="flavor"]:checked', bPanel).map((i) => i.value);
      if (picked.length > max) {
        t.checked = false;
        toast(`Tu Yuki ${byId(TYPES[B.type].sizes, B.size).label} lleva hasta ${max} sabores. ¡Elige un tamaño más grande para más!`);
        return;
      }
      B.flavors = picked;
    }
    refreshBuilder();
  });
  bDots.addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (!b) return;
    const to = Number(b.dataset.goto);
    const id = bSteps()[B.step];
    if (to > B.step && (id === 'ing' || id === 'flavors') && !pricing(bSpec()).valid) { toast('Elige al menos uno para continuar'); return; }
    goStep(to, true);
  });
  bPrev.addEventListener('click', () => goStep(B.step - 1, true));
  bNext.addEventListener('click', () => goStep(B.step + 1, true));

  function commitBuilder(thenReview) {
    const spec = bSpec();
    if (!pricing(spec).valid) { toast('Elige al menos un topping o sabor'); return; }
    const wasEditing = Boolean(B.editing);
    if (wasEditing) replaceItem(B.editing, spec); else addToCart(spec, 1, true);
    resetBuilder();
    if (thenReview) {
      openCart();
    } else {
      toast(wasEditing ? '✅ Cambios guardados en tu pedido' : '🛒 Agregado a tu pedido. ¡Sigue eligiendo!');
      scrollToEl('#menu');
    }
  }
  bAdd.addEventListener('click', () => commitBuilder(false));
  bReview.addEventListener('click', () => commitBuilder(true));
  /* ------------------------------------------------------------------------
     9 · ENVIAR PEDIDO: pregunta previa + aviso final
     ------------------------------------------------------------------------ */
  const askModal = $('#ask-modal');
  const orderModal = $('#order-modal');
  const trackModal = $('#track-modal');
  let orderTimer = 0;
  let modalReturnFocus = null;

  function showModal(el, focusSel) {
    modalReturnFocus = document.activeElement;
    el.hidden = false;
    document.body.classList.add('modal-open');
    $(focusSel, el).focus({ preventScroll: true });
  }
  function hideModal(el) {
    el.hidden = true;
    if (askModal.hidden && orderModal.hidden && (!trackModal || trackModal.hidden)) document.body.classList.remove('modal-open');
    if (modalReturnFocus && modalReturnFocus.focus && document.contains(modalReturnFocus)) modalReturnFocus.focus({ preventScroll: true });
  }

  /* 1) Antes de mandar: ¿quiere añadir otra cosa? */
  function askBeforeSend() {
    if (!cart.length) { toast('Agrega algo a tu pedido primero 🧇'); return; }
    if (!validateOrder()) return;                    // falta nombre, entrega o pago
    $('#ask-summary').textContent = `${cartUnits()} artículo${cartUnits() === 1 ? '' : 's'} · Total ${money(cartSubtotal())} · ${orderDetailsFn().short}`;
    showModal(askModal, '#ask-send');
  }

  /* 2) Envía el pedido directo al panel de Yukis Kikis */
  let sending = false;
  let pendingCode = '';
  let CO_LAST_PLACE = '';
  async function sendOrder() {
    if (sending) return;
    if (cart.some((i) => !pricing(i.spec).valid)) { showCoError('Algún producto de tu pedido no está disponible por ahora. Quítalo para continuar 🙏', '#co-error'); return; }
    sending = true;
    const waBack = $('#co-wa-fallback');
    if (waBack) waBack.hidden = true;
    const btn = $('#cart-wa');
    const label = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Enviando…';
    if (!pendingCode) pendingCode = genOrderCode();
    const code = pendingCode;
    let res = { ok: false };
    try { res = await saveOrderRemote(code); } catch (_) { res = { ok: false }; }
    const ok = res.ok;
    sending = false;
    btn.innerHTML = label;
    btn.disabled = cart.length === 0;
    if (!ok) {
      if (res.newCode) pendingCode = '';   // al reintentar se genera un código nuevo
      showCoError(`No pudimos enviar tu pedido (${res.why || 'error'}). Inténtalo otra vez 🙏, o mándanoslo por WhatsApp con el botón de abajo (ya va escrito).`, '#co-error');
      /* Respaldo: el mismo pedido, ya escrito, por WhatsApp (así nunca se pierde una venta) */
      if (waBack) { waBack.href = waUrl(orderMessage(code)); waBack.hidden = false; }
      return;
    }
    pendingCode = '';
    const sentMode = CO.mode === 'delivery' ? 'delivery' : 'pickup';
    CO_LAST_PLACE = CO.mode === 'pickup' ? placeText() : '';
    cart = [];
    cartNotes.value = '';
    store.set(NOTES_KEY, '');
    resetCheckout();
    saveCart();
    renderCart();
    resetBuilder();
    const oc = $('#order-code');
    const os = $('#order-sub');
    if (os) os.textContent = CO_LAST_PLACE ? `Lo recoges en: ${CO_LAST_PLACE}. Lo confirmamos en unos minutos; si necesitamos algo, te contactamos.` : 'Lo confirmamos en unos minutos; si necesitamos algo, te contactamos.';
    if (oc) oc.textContent = res.label ? `Tu pedido es el ${res.label}` : `Tu código de pedido: #${code}`;
    clearTimeout(orderTimer);
    /* Seguimiento: se guarda el pedido (también al recargar la página) y se abre la barra de progreso */
    if (res.token && trackModal) {
      trackAdd(code, res.token, res.label, sentMode);
      closeCart();
      openTracking(code, true);
      return;
    }
    const trackBtn = $('#order-track');
    if (trackBtn) trackBtn.hidden = true;
    showModal(orderModal, '#order-more');
  }

  /* Un solo listener delegado para todos los botones de la página */
  document.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quick]');
    if (q) { addToCart(MENU.find((m) => m.id === q.dataset.quick).quick); return; }
    const build = e.target.closest('[data-build]');
    if (build) { openBuilder(MENU.find((m) => m.id === build.dataset.build).quick); return; }
    const promo = e.target.closest('[data-promo]');
    if (promo) { addToCart(PROMOS.find((p) => p.id === promo.dataset.promo).spec); return; }
    const pEdit = e.target.closest('[data-promo-edit]');
    if (pEdit) { openBuilder(PROMOS.find((p) => p.id === pEdit.dataset.promoEdit).spec); toast('Personalízalo y agrégalo a tu pedido'); return; }

    const qty = e.target.closest('[data-qty]');
    if (qty) { changeQty(qty.dataset.id, Number(qty.dataset.qty)); return; }
    const rm = e.target.closest('[data-remove]');
    if (rm) { cart = cart.filter((i) => i.id !== rm.dataset.remove); saveCart(); renderCart(); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed) {
      const item = cart.find((i) => i.id === ed.dataset.edit);
      if (item) { closeCart(); openBuilder(item.spec, { editing: item.id, step: 1 }); toast('✏️ Edita tu artículo y guarda los cambios'); }
      return;
    }
    if (e.target.closest('[data-cart-open]')) { openCart(); return; }
    if (e.target.closest('[data-cart-close]')) { closeCart(); return; }
    if (e.target.closest('#cart-clear')) { cart = []; saveCart(); renderCart(); toast('Pedido vacío'); return; }
    if (e.target.closest('#cart-more')) { closeCart(); scrollToEl('#menu'); toast('Elige lo que quieras agregar 🧇'); return; }
    if (e.target.closest('#cart-wa')) { askBeforeSend(); return; }

    if (e.target.closest('[data-ask-close]') || e.target.closest('#ask-back')) { hideModal(askModal); return; }
    if (e.target.closest('#ask-more')) { hideModal(askModal); closeCart(); scrollToEl('#menu'); toast('Elige lo que quieras agregar 🧇'); return; }
    if (e.target.closest('#ask-send')) { hideModal(askModal); sendOrder(); return; }

    if (e.target.closest('#order-track')) { hideModal(orderModal); closeCart(); openTracking(); return; }
    const tPick = e.target.closest('[data-track-pick]');
    if (tPick) { trackSelected = tPick.dataset.trackPick; $('#track-title').textContent = 'Tu pedido'; renderTracking(); return; }
    if (e.target.closest('[data-track-close]')) { hideModal(trackModal); return; }
    const tOpen = e.target.closest('[data-track-open]');
    if (tOpen) { openTracking(tOpen.dataset.trackOpen); return; }
    const tX = e.target.closest('[data-track-x]');
    if (tX) { dismissTrackingPill(tX.dataset.trackX); return; }
    if (e.target.closest('[data-order-close]') || e.target.closest('#order-more')) { hideModal(orderModal); closeCart(); return; }
    if (e.target.closest('#order-reset')) {
      hideModal(orderModal);
      cart = [];
      cartNotes.value = '';
      store.set(NOTES_KEY, '');
      resetCheckout();
      saveCart();
      renderCart();
      resetBuilder();
      closeCart();
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });   // de regreso a #inicio
      toast('¡Gracias! Te esperamos con más antojos 🧇');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!askModal.hidden) hideModal(askModal);
    else if (!orderModal.hidden) hideModal(orderModal);
    else if (trackModal && !trackModal.hidden) hideModal(trackModal);
    else if (cartModal.classList.contains('is-open')) closeCart();
  });

  loadCart();
  renderCart();
  resetBuilder();

  /* ------------------------------------------------------------------------
     10 · HORARIO Y ESTADO EN VIVO (zona horaria de Monterrey)
     ------------------------------------------------------------------------ */
  const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const fmtTime = (min) => {
    const h = Math.floor(min / 60), m = min % 60, h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  };

  function monterreyNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: CONFIG.timezone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
      }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t).value;
      return { day: WEEKDAY_INDEX[get('weekday')], minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
    } catch (_) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function nextOpening(now) {
    for (let off = 0; off <= 7; off++) {
      const day = (now.day + off) % 7;
      if (day === CONFIG.closedDay) continue;
      if (off === 0 && now.minutes >= CONFIG.openMinutes) continue;
      const when = off === 0 ? 'hoy' : off === 1 ? 'mañana' : `el ${DAY_NAMES[day]}`;
      return `${when} a las ${fmtTime(CONFIG.openMinutes)}`;
    }
    return `a las ${fmtTime(CONFIG.openMinutes)}`;
  }

  function updateLiveStatus() {
    const now = monterreyNow();
    const isOpen = now.day !== CONFIG.closedDay && now.minutes >= CONFIG.openMinutes && now.minutes < CONFIG.closeMinutes;
    const state = isOpen ? 'open' : 'closed';
    $('#live-pill').dataset.state = state;
    $('#footer-live').dataset.state = state;
    if (isOpen) {
      const left = CONFIG.closeMinutes - now.minutes;
      $('#live-text').textContent = '¡Abierto ahora!';
      $('#live-sub').textContent = left <= 30 ? `Cerramos pronto, a las ${fmtTime(CONFIG.closeMinutes)}. ¡Haz tu pedido ya!` : `Recibimos pedidos hasta las ${fmtTime(CONFIG.closeMinutes)} · Hora de Monterrey`;
      $('#footer-live-text').textContent = 'Abiertos y recibiendo órdenes';
    } else {
      const nxt = nextOpening(now);
      $('#live-text').textContent = 'Cerrado por ahora';
      $('#live-sub').textContent = `Abrimos ${nxt} · Hora de Monterrey`;
      $('#footer-live-text').textContent = `Cerrados · abrimos ${nxt}`;
    }
    $$('#hours-list li').forEach((li) => li.classList.toggle('is-today', Number(li.dataset.day) === now.day));
  }
  updateLiveStatus();
  setInterval(updateLiveStatus, 60000);

  /* ------------------------------------------------------------------------
     10b · PUESTOS EN EL MERCADO + ENTREGA Y PAGO
     Los puestos se editan en puestos.js (available: false = hoy no estamos).
     ------------------------------------------------------------------------ */
  const PUESTOS = Array.isArray(window.YK_PUESTOS) ? window.YK_PUESTOS : [];
  const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const timeRange = (s) => `${fmtTime(toMin(s.opens))} – ${fmtTime(toMin(s.closes))}`;

  function stallState(s, now) {
    if (s.day !== now.day) return { code: 'other', tone: 'idle', pickup: false, chip: capital(DAY_NAMES[s.day]), text: `Nos vemos el ${DAY_NAMES[s.day]}, de ${timeRange(s)}.` };
    const o = toMin(s.opens), c = toMin(s.closes);
    const ov = REMOTE.puestos[s.id];
    const live = ov && ov.date === monterreyDate() ? ov : null;
    const avail = live && typeof live.available === 'boolean' ? live.available : s.available;
    const note = (live && live.note) || s.note;
    if (live && live.forceOpen && avail !== false) {
      return { code: 'open', tone: 'open', pickup: true, chip: 'Abierto ahora', text: note || '¡Ya estamos instalados y abiertos! Ven por tu antojo.' };
    }
    if (avail === false) {
      return { code: 'weather', tone: 'closed', pickup: false, chip: 'No instalado hoy',
        text: note || 'Hoy no pudimos instalarnos por el clima o un imprevisto. ¡Gracias por tu comprensión, pronto nos vemos! 💙' };
    }
    if (now.minutes >= c) return { code: 'done', tone: 'closed', pickup: false, chip: 'Cerrado por hoy', text: 'Hoy ya cerramos este puesto. ¡Gracias por visitarnos! 💙' };
    if (now.minutes < o) return { code: 'later', tone: 'soon', pickup: true, chip: `Abre a las ${fmtTime(o)}`, text: `Hoy abrimos a las ${fmtTime(o)}. ¡Te esperamos!` };
    return { code: 'open', tone: 'open', pickup: true, chip: 'Abierto ahora', text: '¡Ya estamos instalados y abiertos! Ven por tu antojo.' };
  }

  function localState(now) {
    let open = now.day !== CONFIG.closedDay && now.minutes >= CONFIG.openMinutes && now.minutes < CONFIG.closeMinutes;
    const ov = REMOTE.puestos.local;
    const live = ov && ov.date === monterreyDate() ? ov : null;
    if (live && live.forceOpen) return { open: true, text: 'Abierto ahora', note: live.note || '' };
    if (live && live.available === false) return { open: false, text: 'Cerrado por hoy', note: live.note || '' };
    return { open, text: open ? 'Abierto ahora' : `Cerrado ahora · abrimos ${nextOpening(now)}`, note: live ? live.note || '' : '' };
  }

  function renderPuestos() {
    const grid = $('#puestos-grid');
    if (!grid) return;
    const now = monterreyNow();
    const loc = localState(now);

    /* Aviso de hoy */
    const today = PUESTOS.map((s) => ({ s, st: stallState(s, now) })).filter((x) => x.s.day === now.day);
    const open = today.filter((x) => x.st.code === 'open');
    const later = today.filter((x) => x.st.code === 'later');
    let tone = 'idle', msg;
    if (!today.length) {
      msg = `Hoy no tenemos puesto en el mercado. ${loc.open ? '¡Pero nuestro local sí está abierto!' : 'Revisa nuestro horario para visitarnos en el local.'}`;
    } else if (open.length) {
      tone = 'open';
      msg = `¡Hoy ya estamos instalados y abiertos! Búscanos en: ${open.map((x) => `${x.s.market} (${x.s.name.toLowerCase()})`).join(', ')}.`;
    } else if (later.length) {
      tone = 'soon';
      msg = `Hoy nos instalamos en ${later[0].s.market}. Abrimos a las ${fmtTime(toMin(later[0].s.opens))}. ¡Te esperamos!`;
    } else {
      tone = 'closed';
      msg = 'Por el momento nuestro puesto del mercado no está abierto. ¡Gracias por tu comprensión! Te esperamos en el local o en nuestro próximo puesto.';
    }
    $('#puestos-today').innerHTML = `<p class="today-banner tone-${tone}"><span class="today-dot" aria-hidden="true"></span>${esc(msg)}</p>`;

    /* Tarjetas por día y mercado, empezando por hoy */
    const order = [0, 1, 2, 3, 4, 5, 6].map((k) => (now.day + k) % 7);
    const groups = [];
    order.forEach((d, idx) => {
      const byMarket = new Map();
      PUESTOS.filter((s) => s.day === d).forEach((s) => { if (!byMarket.has(s.market)) byMarket.set(s.market, []); byMarket.get(s.market).push(s); });
      byMarket.forEach((stalls, market) => groups.push({ d, idx, market, stalls }));
    });
    const localCard = `<article class="puesto-card is-today"><header><span class="puesto-day">Hoy · ${capital(DAY_NAMES[now.day])}</span><h3>Nuestro local</h3></header><ul class="puesto-list"><li class="puesto tone-${loc.open ? 'open' : 'closed'}">
          <div class="puesto-top"><b>Av. de los Astros 1305</b><span class="st-chip tone-${loc.open ? 'open' : 'closed'}">${esc(loc.open ? 'Abierto ahora' : loc.text)}</span></div>
          <p class="puesto-line"><i class="fa-regular fa-clock" aria-hidden="true"></i> Martes a domingo · ${esc(fmtTime(CONFIG.openMinutes))} – ${esc(fmtTime(CONFIG.closeMinutes))}</p>
          ${loc.note ? `<p class="puesto-msg">${esc(loc.note)}</p>` : ''}
          <a class="puesto-map" href="${esc(CONFIG.maps)}" target="_blank" rel="noopener">Cómo llegar <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a></li></ul></article>`;
    grid.innerHTML = localCard + groups.map((g) => {
      const label = g.idx === 0 ? `Hoy · ${capital(DAY_NAMES[g.d])}` : g.idx === 1 ? `Mañana · ${capital(DAY_NAMES[g.d])}` : capital(DAY_NAMES[g.d]);
      const items = g.stalls.map((s) => {
        const st = stallState(s, now);
        const showMsg = g.idx === 0 || st.code === 'other';
        return `<li class="puesto tone-${st.tone}">
          <div class="puesto-top"><b>${esc(s.name)}</b><span class="st-chip tone-${st.tone}">${g.idx === 0 ? esc(st.chip) : 'Próximamente'}</span></div>
          <p class="puesto-line"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(s.where)}</p>
          <p class="puesto-line"><i class="fa-regular fa-clock" aria-hidden="true"></i> ${esc(timeRange(s))}</p>
          ${showMsg && g.idx === 0 ? `<p class="puesto-msg">${esc(st.text)}</p>` : ''}
          ${s.maps ? `<a class="puesto-map" href="${esc(s.maps)}" target="_blank" rel="noopener">Cómo llegar <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
        </li>`;
      }).join('');
      return `<article class="puesto-card${g.idx === 0 ? ' is-today' : ''}"><header><span class="puesto-day">${esc(label)}</span><h3>${esc(g.market)}</h3></header><ul class="puesto-list">${items}</ul></article>`;
    }).join('') || '<p class="puestos-empty">Pronto te compartimos dónde encontrarnos. ¡Síguenos en redes!</p>';
  }

  /* ---- Entrega y pago (dentro del carrito) ---- */
  const CO = { mode: '', place: '', pay: '' };
  const NAME_KEY = 'yukiskikis_name_v1';
  const ADDR_KEY = 'yukiskikis_addr_v1';
  const coName = $('#co-name');
  const PHONE_KEY = 'yukiskikis_phone_v1';
  const stub = () => ({ value: '', hidden: false, addEventListener() {} });   // si falta un campo en index.html, la página no se rompe
  const coPhone = $('#co-phone') || stub();
  const AF = { calle: $('#co-calle') || stub(), num: $('#co-num') || stub(), cp: $('#co-cp') || stub(), col: $('#co-col') || stub(), ref: $('#co-ref') || stub() };
  const addrParts = () => ({ calle: AF.calle.value.trim(), numero: AF.num.value.trim(), cp: AF.cp.value.trim(), colonia: AF.col.value.trim(), ref: AF.ref.value.trim() });
  const addrString = () => {
    const a = addrParts();
    return [a.calle && `${a.calle}${a.numero ? ' #' + a.numero : ''}`, a.colonia && `Col. ${a.colonia}`, a.cp && `C.P. ${a.cp}`, a.ref && `Ref: ${a.ref}`].filter(Boolean).join(', ');
  };
  const paintAddrSum = () => { const el = $('#co-addr-sum'); if (!el) return; const t = addrString(); el.hidden = !t; el.textContent = t ? `📍 ${t}` : ''; };
  const PAYS = [{ id: 'cash', label: 'Efectivo', icon: '💵' }, { id: 'card', label: 'Tarjeta', icon: '💳' }, { id: 'transfer', label: 'Transferencia', icon: '🏦' }];
  coName.value = store.get(NAME_KEY) || '';
  coPhone.value = store.get(PHONE_KEY) || '';
  try { const sv = JSON.parse(store.get(ADDR_KEY) || '{}'); AF.calle.value = sv.calle || ''; AF.num.value = sv.numero || ''; AF.cp.value = sv.cp || ''; AF.col.value = sv.colonia || ''; AF.ref.value = sv.ref || ''; } catch (_) { /* ignore */ }
  paintAddrSum();

  function pickupOptions(now) {
    const loc = localState(now);
    const opts = [{ id: 'local', label: CONFIG.localLabel, ok: true, tone: loc.open ? 'open' : 'idle', status: loc.text }];
    PUESTOS.filter((s) => s.day === now.day).forEach((s) => {
      const st = stallState(s, now);
      opts.push({ id: s.id, label: `${s.name} · ${s.market}`, ok: st.pickup, tone: st.tone, status: st.pickup ? st.chip : st.chip });
    });
    return opts;
  }

  const pill = (name, value, checked, icon, label, extra = '') =>
    `<label class="co-pill${extra}"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''} /><span><i aria-hidden="true">${icon}</i>${esc(label)}</span></label>`;

  function payHint() {
    if (!CO.pay) return 'Elige cómo prefieres pagar.';
    const d = CO.mode === 'delivery';
    if (CO.pay === 'cash') return d ? '💵 Pagas en efectivo cuando recibas tu pedido. Si necesitas cambio, avísanos en las notas.' : '💵 Pagas en efectivo al recoger tu pedido.';
    if (CO.pay === 'card') return d ? '💳 Te llevamos la terminal a domicilio para que pagues con tarjeta.' : '💳 Pagas con tarjeta en nuestra terminal al recoger tu pedido.';
    const t = CONFIG.payments.transfer;
    if (t.clabe) {
      return `🏦 <b>Transferencia</b><br>${t.bank ? `Banco: ${esc(t.bank)}<br>` : ''}${t.holder ? `A nombre de: ${esc(t.holder)}<br>` : ''}CLABE: <b>${esc(t.clabe)}</b> ` +
        `<button type="button" class="co-copy" data-copy="${esc(t.clabe)}">Copiar</button><br>Te contactamos para confirmar tu pago.`;
    }
    return '🏦 Te contactamos con los datos de la cuenta para que transfieras y confirmemos tu pedido.';
  }

  function renderCheckout() {
    const box = $('#checkout');
    box.hidden = cart.length === 0;
    if (box.hidden) return;
    const now = monterreyNow();
    const opts = pickupOptions(now);
    let lost = false;
    if (CO.place && !opts.some((o) => o.id === CO.place && o.ok)) { CO.place = ''; lost = true; }

    const ae = document.activeElement;
    const keep = ae && ae.matches && ae.matches('#checkout input[type="radio"]') ? { n: ae.name, v: ae.value } : null;

    $('#co-mode').innerHTML = pill('co-mode', 'pickup', CO.mode === 'pickup', '🛍️', 'Paso por él') + pill('co-mode', 'delivery', CO.mode === 'delivery', '🛵', 'A domicilio');
    $('#co-pickup-wrap').hidden = CO.mode !== 'pickup';
    $('#co-pickup').innerHTML = opts.map((o) =>
      `<label class="co-place tone-${o.tone}${o.ok ? '' : ' is-off'}"><input type="radio" name="co-place" value="${esc(o.id)}"${CO.place === o.id ? ' checked' : ''}${o.ok ? '' : ' disabled'} />` +
      `<span><b>${esc(o.label)}</b><small>${esc(o.status)}</small></span></label>`).join('') +
      (lost ? '<p class="co-lost">El lugar que elegiste ya no está disponible. Elige otro, por favor 🙏</p>' : '') +
      (CO.place && opts.some((o) => o.id === CO.place) ? `<p class="co-place-sum">📍 Tu pedido se prepara en: <b>${esc(opts.find((o) => o.id === CO.place).label)}</b></p>` : '');
    $('#co-address-wrap').hidden = CO.mode !== 'delivery';
    $('#co-pay').innerHTML = PAYS.map((p) => pill('co-pay', p.id, CO.pay === p.id, p.icon, p.label)).join('');
    $('#co-pay-hint').innerHTML = payHint();
    $('#cart-ship').innerHTML = CO.mode === 'delivery'
      ? '<i class="fa-solid fa-motorcycle" aria-hidden="true"></i> A domicilio: <b>el envío se cobra por separado</b>; te confirmamos el costo al contactarte.'
      : '<i class="fa-solid fa-motorcycle" aria-hidden="true"></i> Envío a domicilio: <b>se cobra por separado</b>.';
    if (keep) { const el = $(`#checkout input[name="${keep.n}"][value="${keep.v}"]`); if (el && !el.disabled) el.focus({ preventScroll: true }); }
  }

  function showCoError(msg, sel) {
    const err = $('#co-error');
    err.textContent = msg;
    err.hidden = false;
    const target = $(sel);
    if (target) { target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' }); const f = target.matches('input,textarea') ? target : $('input', target); if (f) f.focus({ preventScroll: true }); }
    return false;
  }
  function validateOrder() {
    $('#co-error').hidden = true;
    if (!coName.value.trim()) return showCoError('Escribe tu nombre para tu pedido 🙂', '#co-name');
    if (!CO.mode) return showCoError('Elige si pasas por tu pedido o lo quieres a domicilio.', '#co-mode');
    if (CO.mode === 'pickup' && !CO.place) return showCoError('Elige dónde vas a recoger tu pedido.', '#co-pickup');
    if (CO.mode === 'delivery') {
      const a = addrParts();
      if (!a.calle) return showCoError('Escribe la calle de entrega.', '#co-calle');
      if (!a.numero) return showCoError('Escribe el número de tu domicilio.', '#co-num');
      if (!/^\d{5}$/.test(a.cp)) return showCoError('Escribe tu código postal (5 números).', '#co-cp');
      if (!a.colonia) return showCoError('Escribe tu colonia.', '#co-col');
    }
    if (!CO.pay) return showCoError('Elige cómo vas a pagar.', '#co-pay');
    const digits = coPhone.value.replace(/\D/g, '');
    if ((CO.mode === 'delivery' || CO.pay === 'transfer') && digits.length < 10) return showCoError('Escribe un teléfono de 10 dígitos para avisarte de tu pedido.', '#co-phone');
    return true;
  }

  const placeText = () => { const o = pickupOptions(monterreyNow()).find((x) => x.id === CO.place); return o ? o.label : ''; };
  orderDetailsFn = () => {
    const name = coName.value.trim();
    const d = CO.mode === 'delivery';
    const payLabel = { cash: d ? 'Efectivo (al recibir)' : 'Efectivo (al recoger)', card: d ? 'Tarjeta (favor de llevar la terminal)' : 'Tarjeta (con terminal al recoger)', transfer: 'Transferencia (mando mi comprobante por aquí)' }[CO.pay] || '';
    const lines = [d ? 'Entrega: A domicilio (el envío se cobra por separado)' : `Entrega: Recoger en ${placeText()}`];
    if (d) lines.push(`Dirección: ${addrString()}`);
    lines.push(`Pago: ${payLabel}`);
    return {
      intro: name ? `Soy ${name}. ` : '',
      lines,
      closing: d ? '¿Me confirman el costo del envío y el tiempo de entrega? ¡Gracias!' : '¿Me confirman a qué hora puedo pasar? ¡Gracias!',
      short: `${d ? 'A domicilio' : `Recoger en ${placeText()}`} · ${{ cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' }[CO.pay] || ''}`
    };
  };

  function resetCheckout() {
    CO.mode = ''; CO.place = ''; CO.pay = '';
    Object.values(AF).forEach((el) => { el.value = ''; });
    store.set(ADDR_KEY, '');
    paintAddrSum();
    $('#co-error').hidden = true;
    renderCheckout();
  }

  $('#checkout').addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'co-mode') { CO.mode = t.value; if (CO.mode === 'delivery') CO.place = ''; }
    else if (t.name === 'co-place') CO.place = t.value;
    else if (t.name === 'co-pay') CO.pay = t.value;
    else return;
    $('#co-error').hidden = true;
    renderCheckout();
  });
  $('#checkout').addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]');
    if (!c) return;
    const v = c.dataset.copy;
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast('CLABE copiada ✅'), () => toast(`CLABE: ${v}`));
  });
  coName.addEventListener('input', () => { store.set(NAME_KEY, coName.value); $('#co-error').hidden = true; });
  Object.values(AF).forEach((el) => el.addEventListener('input', () => { store.set(ADDR_KEY, JSON.stringify(addrParts())); paintAddrSum(); $('#co-error').hidden = true; }));
  coPhone.addEventListener('input', () => { store.set(PHONE_KEY, coPhone.value); $('#co-error').hidden = true; });

  onCartRender = renderCheckout;
  renderPuestos();
  renderCheckout();
  setInterval(() => { renderPuestos(); renderCheckout(); }, 60000);

  /* ------------------------------------------------------------------------
     11 · HERO: VIDEO ALEATORIO A PANTALLA COMPLETA CONTROLADO POR SCROLL
     · Se alternan assets/video/crepa.mp4 y yuki.mp4 (si uno falla, se prueba el otro).
     · El video se descarga completo a memoria (blob): así siempre se puede "saltar" a cualquier
       cuadro y el scroll va fluido, aunque el servidor no soporte rangos de bytes.
     · Si el video se pierde, se reintenta solo (sin tener que recargar la página).
     Consejo de exportación (ffmpeg) para el scrub más fluido, cada cuadro es clave:
       ffmpeg -i entrada.mp4 -an -vf "scale=960:-2,fps=30" -c:v libx264 -crf 28 \
              -g 1 -keyint_min 1 -pix_fmt yuv420p -movflags +faststart assets/video/crepa.mp4
     ------------------------------------------------------------------------ */
  const hero = $('#inicio');
  const heroStage = $('#hero-sticky');
  const video = $('#scroll-video');
  const videoFallback = $('#video-fallback');
  const videoLoading = $('#video-loading');
  const beats = $$('.beat');
  const scrollHint = $('#scroll-hint');
  const meterFill = $('#hero-meter-fill');

  const heroState = {
    progress: 0, target: 0, current: 0, duration: 0, ready: false, failed: false, visible: true,
    beat: -1, raf: 0, gsapDriven: false, order: [], index: 0, token: 0, retries: 0, objectUrl: null
  };

  function applyHeroProgress(p) {
    heroState.progress = clamp(p, 0, 1);
    heroState.target = heroState.progress * heroState.duration;
    const idx = Math.min(beats.length - 1, Math.floor(heroState.progress * beats.length));
    if (idx !== heroState.beat) {
      heroState.beat = idx;
      beats.forEach((b, i) => b.classList.toggle('is-on', i === idx));
    }
    meterFill.style.transform = `scaleX(${heroState.progress})`;
    scrollHint.style.opacity = String(clamp(1 - heroState.progress * 6, 0, 1));
    if (heroState.failed || FUTURE_3D.enabled) {
      videoFallback.style.transform = `scale(${1 + heroState.progress * 0.18})`;
    }
  }

  /* Bucle de un solo fotograma por vez: no se pide otro "seek" hasta terminar el anterior */
  function tick() {
    heroState.raf = 0;
    if (!heroState.visible) return;
    if (heroState.ready && !heroState.failed) {
      const k = (heroState.gsapDriven || reducedMotion) ? 1 : CONFIG.video.smoothing;
      heroState.current += (heroState.target - heroState.current) * k;
      if (Math.abs(heroState.target - heroState.current) < 0.002) heroState.current = heroState.target;
      const t = clamp(heroState.current, 0, Math.max(0, heroState.duration - 0.05));
      if (!video.seeking && Math.abs(video.currentTime - t) > 1 / 45) {
        try { video.currentTime = t; } catch (_) { /* aún no se puede buscar */ }
      }
    }
    heroState.raf = requestAnimationFrame(tick);
  }
  const startTick = () => { if (!heroState.raf) heroState.raf = requestAnimationFrame(tick); };

  function useFallback(reason) {
    heroState.failed = true;
    heroState.ready = false;
    heroStage.classList.add('is-fallback');
    videoLoading.classList.add('is-done');
    if (reason) console.info('[Yukis Kikis] Video no disponible, se usa la foto de respaldo →', reason);
    applyHeroProgress(heroState.progress);
  }

  /* Orden de videos: forzado con ?video=, o el que NO se vio la última vez (así aparecen los dos) */
  function chooseVideoOrder() {
    const list = CONFIG.heroVideos;
    const forced = new URLSearchParams(window.location.search).get('video');
    let first = list.find((v) => v.key === forced);
    if (!first) {
      const last = store.get('yk_last_video');
      const pool = list.filter((v) => v.key !== last);
      const from = pool.length ? pool : list;
      first = from[Math.floor(Math.random() * from.length)];
    }
    const ordered = [first, ...list.filter((v) => v !== first)];
    // Celular = pantalla angosta, o el aparato mismo es de pantalla chica (aunque el navegador pida "sitio de escritorio")
    const isMobile = (window.matchMedia && window.matchMedia(CONFIG.mobileQuery).matches) || Math.min(screen.width, screen.height) <= 600;
    if (!isMobile) return ordered;
    // En celular: primero el video -cel; si no existe, se usa el de computadora como respaldo
    return ordered.flatMap((v) => (v.srcMobile ? [{ ...v, src: v.srcMobile }, v] : [v]));
  }

  async function startHeroVideo(i) {
    const v = heroState.order[i];
    if (!v) { useFallback('ningún video disponible'); return; }
    heroState.index = i;
    const hintText = $('span:last-child', scrollHint);
    if (hintText && v.hint) hintText.textContent = v.hint;
    heroState.ready = false;
    heroState.failed = false;
    heroState.duration = 0;
    heroStage.classList.remove('is-fallback');
    videoLoading.classList.remove('is-done');
    const token = ++heroState.token;
    const stale = () => token !== heroState.token;
    const fail = (why) => { if (stale()) return; cleanup(); console.warn(`[Yukis Kikis] No se pudo usar ${v.src}: ${why}`); startHeroVideo(i + 1); };

    if (v.poster) { video.poster = v.poster; videoFallback.src = v.poster; }
    else if (!videoFallback.getAttribute('src')) { videoFallback.src = (CONFIG.heroVideos.find((x) => x.poster) || {}).poster || ''; }

    const url = `${v.src}?v=${CONFIG.video.version}`;
    let src = url;
    try {                                          // descarga completa a memoria (con file:// no se puede y se usa la ruta directa)
      const res = await fetch(url, { cache: 'default' });
      if (stale()) return;
      if (!res.ok) { fail(`HTTP ${res.status}`); return; }
      const blob = await res.blob();
      if (stale()) return;
      if (heroState.objectUrl) URL.revokeObjectURL(heroState.objectUrl);
      heroState.objectUrl = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
      src = heroState.objectUrl;
    } catch (_) { /* se usa la ruta directa */ }
    if (stale()) return;

    const onReady = () => {
      if (stale() || !isFinite(video.duration) || video.duration <= 0) return;
      cleanup();
      heroState.duration = video.duration;
      heroState.ready = true;
      heroState.retries = 0;
      videoLoading.classList.add('is-done');
      store.set('yk_last_video', v.key);
      heroStage.dataset.video = v.key;
      video.pause();
      heroState.target = heroState.progress * heroState.duration;
      heroState.current = heroState.target;
      try { video.currentTime = heroState.target; } catch (_) { /* aún no se puede buscar */ }
      if (hasGsap) ScrollTrigger.refresh();
    };
    const onError = () => fail('error de reproducción');
    const timer = setTimeout(() => fail('tiempo de espera agotado'), CONFIG.video.loadTimeout);
    function cleanup() {
      clearTimeout(timer);
      ['loadedmetadata', 'loadeddata', 'canplay'].forEach((ev) => video.removeEventListener(ev, onReady));
      video.removeEventListener('error', onError);
    }
    ['loadedmetadata', 'loadeddata', 'canplay'].forEach((ev) => video.addEventListener(ev, onReady));
    video.addEventListener('error', onError);
    video.src = src;
    video.load();
    if (video.readyState >= 1) onReady();

    // Los navegadores móviles solo permiten buscar cuadros tras "reproducir" una vez
    const pr = video.play();
    if (pr && pr.then) pr.then(() => video.pause()).catch(() => {});
  }

  /* Si el video se pierde (error tardío, pestaña dormida, regreso con "atrás"), se reintenta solo */
  function recoverVideo(reason) {
    if (FUTURE_3D.enabled) return;
    if (heroState.ready && !video.error) { try { video.currentTime = heroState.current; } catch (_) { /* nada */ } return; }
    if (heroState.retries >= CONFIG.video.maxRetries) return;
    heroState.retries += 1;
    console.info(`[Yukis Kikis] Reintentando video (${reason}) #${heroState.retries}`);
    startHeroVideo(0);
  }
  video.addEventListener('error', () => { if (heroState.ready) { heroState.ready = false; recoverVideo('error tardío'); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recoverVideo('pestaña activa'); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) recoverVideo('pageshow'); });
  window.addEventListener('online', () => recoverVideo('conexión'));

  function heroScrollProgress() {
    const total = hero.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-hero.getBoundingClientRect().top / total, 0, 1) : 0;
  }

  function initHeroScroll() {
    if (hasGsap) {
      heroState.gsapDriven = true;
      const proxy = { p: 0 };
      gsap.to(proxy, {                             // el scroll mueve el progreso 0 → 1 (con suavizado "scrub")
        p: 1, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: CONFIG.video.scrub },
        onUpdate: () => applyHeroProgress(proxy.p)
      });
      if (!reducedMotion) {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.hero-kicker', { y: 20, opacity: 0, duration: 0.6 })
          .from('.hero-beats', { y: 34, opacity: 0, duration: 0.8 }, '-=0.35')
          .from('.hero-actions', { y: 24, opacity: 0, duration: 0.6 }, '-=0.5')
          .from('.scroll-hint', { y: 16, opacity: 0, duration: 0.5 }, '-=0.2');
      }
    } else {
      window.addEventListener('scroll', () => applyHeroProgress(heroScrollProgress()), { passive: true });
      window.addEventListener('resize', () => applyHeroProgress(heroScrollProgress()));
      applyHeroProgress(heroScrollProgress());
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { heroState.visible = en.isIntersecting; if (heroState.visible) startTick(); }, { threshold: 0 }).observe(hero);
    }
    startTick();
  }

  initHeroScroll();
  if (FUTURE_3D.enabled) {
    videoLoading.classList.add('is-done');
  } else {
    heroState.order = chooseVideoOrder();
    startHeroVideo(0);
  }

  /* ------------------------------------------------------------------------
     12 · SOPORTE 3D FUTURO (Three.js r128 + GLTFLoader + DRACOLoader)
     Actívalo con FUTURE_3D.enabled = true y coloca tu archivo .glb en la carpeta.
     ------------------------------------------------------------------------ */
  function initFuture3D() {
    if (!FUTURE_3D.enabled) return;
    if (!window.THREE || !THREE.GLTFLoader || !THREE.DRACOLoader) {
      console.warn('[Yukis Kikis] Three.js, GLTFLoader o DRACOLoader no cargaron; se mantiene el video.');
      FUTURE_3D.enabled = false;
      heroState.order = chooseVideoOrder();
      startHeroVideo(0);
      return;
    }
    const canvas = $('#webgl-3d');
    canvas.hidden = false;
    heroStage.insertBefore(canvas, $('.hero-scrim'));
    heroStage.classList.add('is-fallback');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0.8, 5);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffe3ee, 1.1));
    const key = new THREE.DirectionalLight(FUTURE_3D.keyLight, 1.6); key.position.set(3, 4, 3); scene.add(key);
    const rim = new THREE.PointLight(FUTURE_3D.rimLight, 1.4, 20); rim.position.set(-3, 1.5, -2); scene.add(rim);

    const draco = new THREE.DRACOLoader();            // decodificadores oficiales de Google (wasm con respaldo JS)
    draco.setDecoderPath(FUTURE_3D.dracoPath);
    const loader = new THREE.GLTFLoader();
    loader.setDRACOLoader(draco);

    const pivot = new THREE.Group();
    scene.add(pivot);
    loader.load(FUTURE_3D.modelPath, (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = FUTURE_3D.targetSize / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      model.position.sub(center.multiplyScalar(scale));
      pivot.add(model);
      heroStage.classList.remove('is-fallback');
      videoFallback.style.display = 'none';
      video.style.display = 'none';
    }, undefined, (err) => {
      console.warn('[Yukis Kikis] No se pudo cargar el modelo 3D; se muestra la foto.', err);
      canvas.hidden = true;
    });

    function resize() {
      const w = heroStage.clientWidth, h = heroStage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    let spin = 0;
    (function loop() {
      requestAnimationFrame(loop);
      const p = heroScrollProgress();
      if (p >= 1 || (p <= 0 && window.scrollY > window.innerHeight)) return;   // fuera del hero no se dibuja
      spin += (p * Math.PI * 2 + 0.4 - spin) * 0.08;
      pivot.rotation.y = spin;
      pivot.rotation.x = Math.sin(p * Math.PI) * 0.25;
      camera.position.z = 5 - p * 1.2;
      renderer.render(scene, camera);
    })();
  }
  initFuture3D();


  /* ------------------------------------------------------------------------
     Conexión con Firebase (solo lectura de config y creación de pedidos, vía REST)
     ------------------------------------------------------------------------ */
  function monterreyDate() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: CONFIG.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (_) { return new Date().toISOString().slice(0, 10); }
  }
  function fsDecode(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('nullValue' in v) return null;
    if ('mapValue' in v) { const o = {}; Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = fsDecode(x); }); return o; }
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsDecode);
    return null;
  }

  let lastMenuSig = Object.keys(TYPES).map(minPrice).join(',');
  function applyPrices(p) {
    const g = (k) => { const n = Number(p && p[k]); return Number.isFinite(n) && n >= 0 && n <= 9999 ? n : PRICE_DEFAULTS[k]; };
    TYPES.crepa.base = g('crepa_base');
    TYPES.waffle.base = g('waffle_base');
    EXTRA = g('extra_topping');
    DIABLITO_EXTRA = g('diablito_extra');
    SALTY_PRICE.base = g('salada_base');
    SALTY_PRICE.withManchego = g('salada_manchego');
    SALTY_PRICE.extra = g('salada_extra');
    TYPES.fresas.sizes.forEach((z) => { z.base = g('fresas_' + z.id); });
    TYPES.yuki.sizes.forEach((z) => { z.price = g('yuki_' + z.id); });
    WAFFLE_TRES = g('waffle_tres');
    CREMA_FRESAS_EXTRA = g('crema_fresas_extra');
    TYPES.chocoflan.base = g('chocoflan_base');
    TYPES.latte.sizes[0].price = g('latte_mediano');
    TYPES.frappe.sizes[0].price = g('frappe_mediano');
    TYPES.smoothie.sizes.forEach((z) => { z.price = g('smoothie_' + z.id); });
    TYPES.bebida.options.forEach((o) => { o.price = g('bebida_' + o.id); });
    byId(ING_SWEET, 'crema-fresas').sub = `+${money(CREMA_FRESAS_EXTRA)}`;
    ING_SALTY.forEach((i) => {
      if (i.id === 'manchego') i.sub = `Con manchego: ${money(SALTY_PRICE.withManchego)}`;
      if (['peperoni', 'pina-salada', 'champinones'].includes(i.id)) i.sub = `+${money(SALTY_PRICE.extra)}`;
    });
    cart = cart.map((i) => makeItem(i.spec, i.qty)).filter((i) => pricing(i.spec).valid);   // nada con precio $0 llega al pedido
    renderCart();
    renderPromos();
    const menuSig = Object.keys(TYPES).map(minPrice).join(',');
    if (menuSig !== lastMenuSig) { lastMenuSig = menuSig; renderMenu(); }
    try { renderPanel(); } catch (_) { /* ignore */ }
  }

  function showNotice(n) {
    const el = $('#site-notice');
    if (!el) return;
    const on = n && n.active && String(n.text || '').trim();
    el.hidden = !on;
    if (on) el.textContent = String(n.text).trim().slice(0, 240);
  }

  let lastRemote = '';
  function loadRemote() {
    fetch(`${FS_BASE}/config/site?key=${FB.key}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc) => {
        if (!doc || !doc.fields) return;
        const cfg = fsDecode({ mapValue: { fields: doc.fields } }) || {};
        const sig = JSON.stringify(cfg) + monterreyDate();
        if (sig === lastRemote) return;
        lastRemote = sig;
        REMOTE.notice = cfg.notice || null;
        REMOTE.puestos = cfg.puestos && typeof cfg.puestos === 'object' ? cfg.puestos : {};
        showNotice(REMOTE.notice);
        applyPrices(cfg.prices || {});
        renderPuestos();
        renderCheckout();
      })
      .catch(() => { /* sin conexión: se queda con lo que ya hay */ });
  }

  function genOrderCode() {
    const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let c = 'YK';
    for (let i = 0; i < 4; i++) c += a[Math.floor(Math.random() * a.length)];
    return c;
  }

  function saveOrderRemote(code) {
    const delivery = CO.mode === 'delivery';
    /* Solo datos del cliente y del carrito: el estado, el origen y la fecha los decide el servidor. */
    const o = {
      code,
      name: coName.value.trim().slice(0, 60),
      phone: coPhone.value.trim().slice(0, 20),
      mode: delivery ? 'delivery' : 'pickup',
      placeId: delivery ? '' : CO.place,
      place: delivery ? '' : placeText().slice(0, 120),
      address: delivery ? addrString().slice(0, 300) : '',
      addr: delivery ? addrParts() : {},
      pay: CO.pay || '',
      items: cart.map((i) => ({ name: i.name, qty: i.qty, price: i.price, lines: i.lines.slice(0, 30) })),
      total: cartSubtotal(),
      notes: cartNotes.value.trim().slice(0, 500)
    };
    /* El pedido va a KikisApp (Supabase) por la función web-order. Llega como "por confirmar";
       el servidor le asigna su número del día (W-X), que es el que ve el cliente. */
    const ctrl = 'AbortController' in window ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 25000);
    return (async () => {
      try {
        const r = await fetch(SB_ORDER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(o),
          signal: ctrl ? ctrl.signal : undefined
        });
        let j = null;
        try { j = await r.json(); } catch (_) { /* respuesta sin JSON */ }
        if (r.ok && j && j.ok) {
          /* token secreto para consultar el estado del pedido (si el servidor no lo manda, no hay seguimiento) */
          const token = typeof j.token === 'string' && /^[A-Za-z0-9-]{8,100}$/.test(j.token) ? j.token : '';
          /* número del día que ve el cliente (W-1, W-2, …) */
          const label = typeof j.label === 'string' && /^W-\d{1,5}$/.test(j.label) ? j.label : '';
          return { ok: true, token, label };
        }
        return {
          ok: false,
          why: (j && j.error) ? String(j.error).slice(0, 140) : `error ${r.status}`,
          newCode: r.status === 409 && !!(j && j.retryWithNewCode)   // el código ya lo usó otro pedido
        };
      } catch (e) { return { ok: false, why: e && e.name === 'AbortError' ? 'tiempo agotado' : 'sin conexión' }; } finally { clearTimeout(timer); }
    })();
  }

  /* ------------------------------------------------------------------------
     SEGUIMIENTO DEL PEDIDO
     · Al enviar, el servidor da un token secreto; se guarda {code, token} en este navegador (máx. 5, 24 h).
     · Cada 15 s (30 s con la pestaña oculta) se pregunta el estado a la función web-order-status.
     · Sigue hasta 5 pedidos a la vez: una burbuja por pedido, el más nuevo arriba.
     · Cuando uno pasa a "listo" suena un timbre, vibra (en celular) y se abre el seguimiento.
     · Etapas: recibido → confirmado → preparando → listo → entregado (o rechazado).
       En etapa final (entregado o rechazado) deja de consultar.
     ------------------------------------------------------------------------ */
  const SB_STATUS_URL = `https://${IS_LOCAL ? SB_PROJECTS.dev : SB_PROJECTS.prod}.supabase.co/functions/v1/web-order-status`;
  const TRACK_KEY = 'yukiskikis_tracking_v1';
  const TRACK_MAX = 5;
  const TRACK_TTL = 24 * 60 * 60 * 1000;
  const TRACK_EVERY = 15000;
  const TRACK_EVERY_HIDDEN = 30000;   // con la pestaña oculta: más lento
  const TRACK_STAGES = ['recibido', 'confirmado', 'preparando', 'listo', 'entregado', 'rechazado'];
  const TRACK_FINAL = ['entregado', 'rechazado'];
  const TRACK_STEP = { recibido: 1, confirmado: 2, preparando: 3, listo: 4, entregado: 4, rechazado: 1 };
  const TRACK_STEP_NAMES = ['Recibido', 'Confirmado', 'Preparando', '¡Listo!'];

  /* Lista guardada, ya limpia: válidos, de menos de 24 h, el más reciente primero, máx. 5 */
  function trackLoad(now = Date.now()) {
    let list = [];
    try { list = JSON.parse(store.get(TRACK_KEY) || '[]'); } catch (_) { list = []; }
    if (!Array.isArray(list)) list = [];
    return list
      .filter((t) => t && /^YK[A-Z0-9]{4}$/.test(t.code) && typeof t.token === 'string' && t.token
        && Number.isFinite(t.savedAt) && now - t.savedAt >= 0 && now - t.savedAt < TRACK_TTL)
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(0, TRACK_MAX);
  }
  function trackSave(list) { store.set(TRACK_KEY, JSON.stringify(list.slice(0, TRACK_MAX))); }
  function trackAdd(code, token, label, mode) {
    const list = trackLoad().filter((t) => t.code !== code);
    const status = label ? { stage: 'recibido', label, itemsReady: 0, itemsTotal: 0, mode: mode === 'delivery' ? 'delivery' : 'pickup', checkedAt: 0 } : null;
    list.unshift({ code, token, savedAt: Date.now(), status, dismissed: false });
    trackSave(list);
    trackStart(true);
  }
  function trackPatch(code, patch) { trackSave(trackLoad().map((t) => (t.code === code ? Object.assign({}, t, patch) : t))); }
  function trackRemove(code) { trackSave(trackLoad().filter((t) => t.code !== code)); }
  const trackCurrent = () => trackLoad()[0] || null;

  /* Solo se aceptan valores conocidos del servidor (nunca se pinta HTML con ellos) */
  function trackClean(j) {
    const stage = TRACK_STAGES.includes(j && j.stage) ? j.stage : 'recibido';
    const label = typeof j.label === 'string' && /^W-\d{1,5}$/.test(j.label) ? j.label : null;
    const total = Math.max(0, Math.min(99, parseInt(j.itemsTotal, 10) || 0));
    const ready = Math.max(0, Math.min(total, parseInt(j.itemsReady, 10) || 0));
    /* motivo del rechazo: texto plano (se pinta con textContent), solo si fue rechazado */
    const reason = stage === 'rechazado' && typeof j.reason === 'string' ? j.reason.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 300) : '';
    return { stage, label, reason, itemsReady: ready, itemsTotal: total, mode: j.mode === 'delivery' ? 'delivery' : 'pickup', checkedAt: Date.now() };
  }

  /* Texto amable por etapa */
  function trackText(t) {
    const s = t.status;
    if (!s) return { msg: 'Recibimos tu pedido. En un momento lo confirmamos.', short: 'Pedido recibido' };
    const num = s.label ? `${s.label} ` : '';
    const recibido = { msg: 'Recibimos tu pedido. En un momento lo confirmamos.', short: `${num}· Recibido` };
    switch (s.stage) {
      case 'confirmado': return { msg: `¡Confirmado! Tu pedido ${num}está en la fila.`, short: `${num}· Confirmado` };
      case 'preparando': return {
        msg: s.itemsTotal ? `Preparando tu pedido (${s.itemsReady} de ${s.itemsTotal} listos) 👩‍🍳` : 'Estamos preparando tu pedido 👩‍🍳',
        short: `${num}· Preparando${s.itemsTotal ? ` ${s.itemsReady}/${s.itemsTotal}` : ''}` };
      case 'listo': return s.mode === 'delivery'
        ? { msg: '¡Listo! Tu pedido va en camino 🛵', short: `${num}· ¡Va en camino!` }
        : { msg: '¡Listo! Ya puedes pasar por él 🎉', short: `${num}· ¡Listo, pasa por él!` };
      case 'entregado': return { msg: '¡Pedido entregado! Gracias por tu compra, que lo disfrutes 🧇', short: `${num}· Entregado ✓` };
      case 'rechazado': return {
        msg: s.reason ? 'No pudimos tomar tu pedido 😔. Si tienes dudas, escríbenos por WhatsApp.' : 'No pudimos tomar tu pedido 😔. Escríbenos por WhatsApp y lo resolvemos.',
        short: `${num}· No aceptado` };
      default: return recibido;
    }
  }

  /* Pedido que se ve en la ventana de seguimiento (por código); si no hay, el más reciente */
  let trackSelected = '';
  const trackFind = (code) => trackLoad().find((t) => t.code === code) || null;
  const trackShown = () => trackFind(trackSelected) || trackCurrent();
  const trackName = (t) => (t.status && t.status.label ? t.status.label : `#${t.code}`);
  const trackStageOf = (t) => (t.status ? t.status.stage : 'recibido');

  function renderTracking() {
    const list = trackLoad();
    renderTrackPills(list);
    if (!trackModal) return;
    const t = trackShown();
    if (!t) { if (!trackModal.hidden) hideModal(trackModal); return; }
    renderTrackModal(t, list);
  }

  /* Burbujas fijas abajo a la izquierda: el pedido más nuevo arriba (máx. 5). Se arman con
     textContent, nunca con HTML del servidor. */
  function renderTrackPills(list) {
    const box = $('#track-pills');
    if (!box) return;
    const visible = list.filter((t) => !t.dismissed);
    const before = new Set(Array.from(box.querySelectorAll('[data-track-open]'), (b) => b.dataset.trackOpen));
    box.hidden = !visible.length;
    box.replaceChildren(...visible.map((t) => {
      const stage = trackStageOf(t);
      const pill = document.createElement('div');
      pill.className = 'track-pill';
      if (!before.has(t.code)) pill.classList.add('is-new');   // solo la nueva se anima al aparecer
      pill.classList.toggle('is-ready', stage === 'listo' || stage === 'entregado');
      pill.classList.toggle('is-rejected', stage === 'rechazado');
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'track-pill-open';
      open.dataset.trackOpen = t.code;
      open.setAttribute('aria-label', `Ver el estado del pedido ${trackName(t)}`);
      const dot = document.createElement('span');
      dot.className = 'track-pill-dot';
      dot.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'track-pill-text';
      text.textContent = `🧾 ${t.status && t.status.label ? '' : `#${t.code} `}${trackText(t).short}`.replace(/\s+/g, ' ').replace(/^🧾 · /, '🧾 ').trim();
      open.append(dot, text);
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'track-pill-x';
      x.dataset.trackX = t.code;
      x.setAttribute('aria-label', `Ocultar el pedido ${trackName(t)}`);
      x.textContent = '✕';
      pill.append(open, x);
      return pill;
    }));
  }

  function renderTrackModal(t, list) {
    const stage = trackStageOf(t);
    const step = TRACK_STEP[stage] || 1;
    const rejected = stage === 'rechazado';
    const ready = stage === 'listo' || stage === 'entregado';
    const txt = trackText(t);

    /* Botones para cambiar entre pedidos (solo si hay más de uno) */
    const sw = $('#track-switch');
    if (sw) {
      sw.hidden = list.length < 2;
      sw.replaceChildren(...(list.length < 2 ? [] : list.map((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'track-switch-btn';
        b.dataset.trackPick = o.code;
        const st = trackStageOf(o);
        b.classList.toggle('is-ready', st === 'listo' || st === 'entregado');
        b.classList.toggle('is-rejected', st === 'rechazado');
        b.setAttribute('aria-pressed', String(o.code === t.code));
        b.textContent = trackName(o);
        return b;
      })));
    }

    const bar = $('#track-bar');
    bar.classList.toggle('is-ready', ready);
    bar.classList.toggle('is-rejected', rejected);
    bar.setAttribute('aria-valuenow', String(step));
    bar.setAttribute('aria-valuetext', rejected ? 'Pedido no aceptado' : `Paso ${step} de 4: ${TRACK_STEP_NAMES[step - 1]}`);
    $('#track-fill').style.width = rejected ? '0%' : `${((step - 1) / 3) * 100}%`;
    $$('.track-steps li', bar).forEach((li) => {
      const n = Number(li.dataset.step);
      li.classList.toggle('is-done', !rejected && (n < step || stage === 'entregado'));
      li.classList.toggle('is-current', !rejected && stage !== 'entregado' && n === step);
    });
    const num = $('#track-num');
    num.hidden = !(t.status && t.status.label);
    num.textContent = t.status && t.status.label ? t.status.label : '';
    const codeEl = $('#track-code');
    codeEl.hidden = !!(t.status && t.status.label);   // con número W-X ya no hace falta el código interno
    codeEl.textContent = `Código: #${t.code}`;
    $('#track-msg').textContent = txt.msg;
    const reasonEl = $('#track-reason');
    if (reasonEl) {
      const reason = rejected && t.status && t.status.reason ? t.status.reason : '';
      reasonEl.hidden = !reason;
      $('#track-reason-text').textContent = reason;
    }
    $('#track-meta').textContent = t.status && t.status.checkedAt > 0
      ? `Actualizado a las ${new Date(t.status.checkedAt).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}`
      : 'Consultando…';
    const wa = $('#track-wa');
    wa.hidden = !rejected;
    if (rejected) wa.href = waUrl(`¡Hola Yukis Kikis! Mi pedido ${t.status && t.status.label ? t.status.label : ''} (#${t.code}) aparece como no aceptado. ¿Me ayudan?`.replace('  ', ' '));
  }

  /* Consulta al servidor. 404 = ya no existe o el token no coincide → se deja de seguir. */
  let trackTimer = 0;
  let trackBusy = false;
  async function trackFetch(t) {
    const ctrl = 'AbortController' in window ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 10000);
    try {
      const r = await fetch(SB_STATUS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: t.code, token: t.token }),
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (r.status === 404) return { gone: true };
      if (!r.ok) return { retry: true };
      const j = await r.json();
      return j && j.ok ? { status: trackClean(j) } : { retry: true };
    } catch (_) { return { retry: true }; } finally { clearTimeout(timer); }
  }

  /* Consulta todos los pedidos en curso (uno por uno, máx. 5).
     force: consulta también los que ya terminaron (al abrir el seguimiento, recargar o volver a la
     pestaña). Así un rechazo que se guardó sin motivo se actualiza en cuanto el servidor lo mande. */
  const trackIsFinal = (t) => !!(t.status && TRACK_FINAL.includes(t.status.stage));
  async function trackTick(force) {
    clearTimeout(trackTimer);
    if (trackBusy) return;
    const pending = trackLoad().filter((t) => !trackIsFinal(t)
      || (force === true && !(t.status.stage === 'rechazado' && t.status.reason)));
    trackBusy = true;
    let readyCode = '';
    try {
      for (const t of pending) {
        /* También con la pestaña oculta (más lento), para avisar cuando el pedido esté listo */
        const res = await trackFetch(t);
        if (res.gone) { trackRemove(t.code); continue; }
        if (!res.status) continue;
        const fresh = trackFind(t.code);
        if (!fresh) continue;                                  // lo quitaron mientras se consultaba
        const becameReady = res.status.stage === 'listo' && !fresh.readyNotified;
        trackPatch(t.code, becameReady ? { status: res.status, readyNotified: true, dismissed: false } : { status: res.status });
        if (becameReady && !readyCode) readyCode = t.code;
      }
    } finally { trackBusy = false; }
    if (readyCode) trackNotifyReady(readyCode);
    renderTracking();
    if (trackLoad().some((t) => !trackIsFinal(t))) {
      trackTimer = setTimeout(trackTick, document.hidden ? TRACK_EVERY_HIDDEN : TRACK_EVERY);
    }
  }

  /* ---- Aviso de "pedido listo": timbre (Web Audio, sin archivos), vibración y título de la pestaña ----
     Los navegadores solo dejan sonar audio después de que la persona tocó la página: el audio se
     "desbloquea" con el primer toque o tecla (al enviar el pedido ya pasó). */
  let trackAudio = null;
  function trackAudioUnlock() {
    if (!trackCurrent() && !cart.length) return;           // solo quien tiene pedido o carrito
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!trackAudio) trackAudio = new AC();
      if (trackAudio.state === 'suspended') trackAudio.resume().catch(() => {});
    } catch (_) { trackAudio = null; }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, trackAudioUnlock, { passive: true }));

  function trackPlayChime() {
    const ctx = trackAudio;
    if (!ctx || ctx.state !== 'running') return false;
    const start = ctx.currentTime + 0.05;
    /* Do-Mi-Sol-Do, dos veces: alegre y fácil de reconocer */
    const notes = [523.25, 659.25, 783.99, 1046.5];
    [0, 0.9].forEach((offset) => {
      notes.forEach((freq, i) => {
        const t0 = start + offset + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.5);
      });
    });
    return true;
  }

  const TRACK_PAGE_TITLE = document.title;
  function trackNotifyReady(code) {
    trackPlayChime();
    if (navigator.vibrate) { try { navigator.vibrate([250, 120, 250, 120, 400]); } catch (_) { /* sin vibración */ } }
    const t = trackFind(code);
    if (document.hidden) document.title = `🎉 ¡Tu pedido${t && t.status && t.status.label ? ` ${t.status.label}` : ''} está listo!`;
    /* Abre el seguimiento de ese pedido si no hay otra ventana abierta */
    if (trackModal && askModal.hidden && orderModal.hidden) {
      trackSelected = code;
      $('#track-title').textContent = 'Tu pedido';
      renderTracking();
      if (trackModal.hidden) showModal(trackModal, '#track-ok');
    }
  }
  function trackStart(now) {
    clearTimeout(trackTimer);
    renderTracking();
    if (now) trackTick(true); else trackTimer = setTimeout(() => trackTick(true), 300);
  }
  function openTracking(code, justSent) {
    const t = (code && trackFind(code)) || trackCurrent();
    if (!t || !trackModal) return;
    trackSelected = t.code;
    $('#track-title').textContent = justSent === true ? '¡Recibimos tu pedido! 🧇' : 'Tu pedido';
    trackPatch(t.code, { dismissed: false });
    renderTracking();
    if (trackModal.hidden) showModal(trackModal, '#track-ok');
    trackTick(true);
  }
  function dismissTrackingPill(code) {
    if (code) trackPatch(code, { dismissed: true });
    renderTracking();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;                 // sigue consultando, más lento (ver trackTick)
    if (document.title !== TRACK_PAGE_TITLE) document.title = TRACK_PAGE_TITLE;
    trackTick(true);
  });
  trackStart(false);

  loadRemote();
  setInterval(loadRemote, 300000);   // cada 5 min (y al volver a la pestaña): 5 veces menos lecturas de Firebase
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadRemote(); });

  /* ------------------------------------------------------------------------
     Arranque
     ------------------------------------------------------------------------ */
  function renderMap() {
    const coords = CONFIG.coords.replace(/\s+/g, '');
    const q = coords || CONFIG.address || CONFIG.mapQuery;
    const src = CONFIG.mapEmbed || (q ? `https://www.google.com/maps?q=${encodeURIComponent(q)}${coords ? '&z=17' : ''}&output=embed&hl=es` : '');
    if (!src) return;
    const frame = $('#map-frame');
    $('.map-link', frame).remove();
    frame.classList.remove('map-card');
    frame.insertAdjacentHTML('afterbegin', `<iframe title="Mapa de Yukis Kikis en Monterrey" src="${esc(src)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>` +
      `<a class="map-open btn btn-yellow" href="${esc(CONFIG.maps)}" target="_blank" rel="noopener"><i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i> Abrir en Google Maps</a>`);
    if (CONFIG.address) { const p = $('#loc-address'); $('span', p).textContent = CONFIG.address; p.hidden = false; }
  }
  renderMap();
  wireLinks();
  measure();
  onScroll();
  if (hasGsap) window.addEventListener('load', () => ScrollTrigger.refresh());
})();
