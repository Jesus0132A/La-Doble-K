/* Catálogo y reglas de precio de Yukis Kikis para el panel (mismas reglas que la página).
   Si cambias toppings/sabores/reglas en app.js, cámbialos también aquí. */
(function () {
  const ING_SWEET = [
    ['nutella', 'Nutella', '🍫'], ['philadelphia', 'Philadelphia', '🧀'], ['merm-fresa', 'Mermelada de fresa', '🍓'], ['merm-zarzamora', 'Mermelada de zarzamora', '🫐'],
    ['fresa', 'Fresa', '🍓'], ['platano', 'Plátano', '🍌'], ['bombones', 'Bombones', '☁️'], ['nuez', 'Nuez', '🥜'], ['cajeta', 'Cajeta', '🍯'], ['hersheys', 'Hersheys', '🍫'],
    ['crema-fresas', 'Crema de fresas con crema (+$20)', '🍓'], ['almendras', 'Almendras', '🌰'], ['lechera', 'Lechera', '🥛'], ['oreo', 'Oreo', '🍪'],
    ['chispas', 'Chispas de chocolate', '🍫'], ['batida', 'Crema batida', '🍦']
  ].map(([id, label, icon]) => ({ id, label, icon }));
  const ING_SALTY = [
    ['manchego', 'Queso Manchego', '🧀', 'base'], ['jamon', 'Jamón', '🥓', 'base'], ['philadelphia', 'Philadelphia', '🧀', 'base'],
    ['chipotle', 'Aderezo Chipotle', '🌶️', 'sauce'], ['habanero', 'Aderezo Habanero', '🔥', 'sauce'], ['jalapeno', 'Aderezo Queso Jalapeño', '🫑', 'sauce'],
    ['peperoni', 'Peperoni', '🍕', 'extra'], ['pina-salada', 'Piña', '🍍', 'extra'], ['champinones', 'Champiñones', '🍄', 'extra']
  ].map(([id, label, icon, group]) => ({ id, label, icon, group }));
  const FLAVORS = [
    ['coco', 'Coco', '🥥'], ['guayaba', 'Guayaba', '🍈'], ['pina', 'Piña', '🍍'], ['mango', 'Mango', '🥭'], ['tamarindo', 'Tamarindo', '🌶️'],
    ['pina-colada', 'Piña Colada', '🍹'], ['guanabana', 'Guanábana', '🍈'], ['fresa', 'Fresa', '🍓'], ['vainilla', 'Vainilla', '🍦'], ['chicle', 'Chicle', '🍬'],
    ['limon', 'Limón', '🍋'], ['nuez', 'Nuez', '🥜'], ['kiwi', 'Kiwi', '🥝'], ['maracuya', 'Maracuyá', '🍊'], ['diablito', 'Diablito', '😈'], ['uva', 'Uva', '🍇']
  ].map(([id, label, icon]) => ({ id, label, icon }));

  /* kind 'simple' = se elige sabor/opción (y tamaño si hay más de uno). key = prefijo del precio en Productos. */
  const TYPES = {
    crepa: { label: 'Crepa', icon: '🥞', kind: 'ing', styles: [['dulce', 'Dulce'], ['salada', 'Salada']] },
    waffle: { label: 'Waffle', icon: '🧇', kind: 'ing', styles: [['normal', 'Normal'], ['chocolate', 'De chocolate']] },
    fresas: { label: 'Fresas con Crema', icon: '🍓', kind: 'sized', sizes: [['chica', 'Chica'], ['grande', 'Grande'], ['jumbo', 'Jumbo']] },
    yuki: { label: 'Yuki', icon: '🍧', kind: 'flavors', sizes: [['chica', 'Chica'], ['mediana', 'Mediana'], ['grande', 'Grande']] },
    latte: { label: 'Ice Latte', icon: '☕', kind: 'simple', key: 'latte', styles: [['caramelo', 'Caramelo'], ['oreo', 'Oreo'], ['fresa', 'Fresa'], ['nutella', 'Nutella']], sizes: [['mediano', 'Mediano']] },
    frappe: { label: 'Frappé', icon: '🥤', kind: 'simple', key: 'frappe', styles: [['oreo', 'Oreo'], ['fresas-crema', 'Fresas con Crema'], ['capuccino', 'Capuccino'], ['moka', 'Moka']], sizes: [['mediano', 'Mediano']] },
    smoothie: { label: 'Smoothie', icon: '🥭', kind: 'simple', key: 'smoothie', styles: [['mango', 'Mango'], ['maracuya', 'Maracuyá'], ['kiwi', 'Kiwi']], sizes: [['chico', 'Chico'], ['grande', 'Grande']] },
    chocoflan: { label: 'Chocoflan', icon: '🍮', kind: 'ing' },
    bebida: { label: 'Bebida', icon: '🥤', kind: 'simple', key: 'bebida', byOption: true, nameOnly: true, styles: [['coca', 'Coca-Cola 600 ml'], ['agua', 'Agua 400 ml'], ['cafe', 'Café caliente 500 ml']] }
  };
  const FRESAS_INCLUDED = { chica: 1, grande: 2, jumbo: 2 };
  const YUKI_MAX = { chica: 2, mediana: 3, grande: 4 };

  const byId = (arr, id) => arr.find((x) => x.id === id);
  const pair = (arr, id) => (arr || []).find((s) => s[0] === id);
  const labels = (arr, ids) => ids.map((id) => (byId(arr, id) || { label: id }).label);
  const FRESAS_ING_IDS = ['nutella', 'hersheys', 'lechera', 'cajeta', 'chispas', 'nuez', 'bombones', 'almendras', 'oreo'];   // lo único que llevan las fresas con crema
  const ingList = (spec) => (spec.type === 'crepa' && spec.style === 'salada' ? ING_SALTY
    : spec.type === 'fresas' ? FRESAS_ING_IDS.map((id) => ING_SWEET.find((i) => i.id === id)).filter(Boolean) : ING_SWEET);
  const money = (n) => '$' + (Math.round(n * 100) / 100);
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };

  function normalizeSpec(raw) {
    const t = TYPES[raw.type];
    const out = { type: raw.type, style: null, size: null, ingredients: [], flavors: [] };
    if (t.styles) out.style = t.styles.some((s) => s[0] === raw.style) ? raw.style : t.styles[0][0];
    if (t.sizes) out.size = t.sizes.some((s) => s[0] === raw.size) ? raw.size : t.sizes[0][0];
    if (t.kind === 'ing' || t.kind === 'sized') {
      out.ingredients = ingList(out).map((i) => i.id).filter((id) => (raw.ingredients || []).includes(id));
      if (out.style === 'salada') {
        const sauces = out.ingredients.filter((id) => byId(ING_SALTY, id).group === 'sauce');
        out.ingredients = out.ingredients.filter((id) => !sauces.includes(id) || id === sauces[0]);
      }
    }
    if (t.kind === 'flavors') out.flavors = FLAVORS.map((f) => f.id).filter((id) => (raw.flavors || []).includes(id)).slice(0, YUKI_MAX[out.size]);
    return out;
  }

  /* P = mapa de precios (crepa_base, extra_topping, …) */
  function pricing(rawSpec, P) {
    const spec = normalizeSpec(rawSpec);
    const t = TYPES[spec.type];
    if (t.kind === 'simple') {
      const p = num(P[`${t.key}_${t.byOption ? spec.style : spec.size}`], 0);
      return { price: p, valid: true, hint: p ? specName(spec) : 'Sin precio: ponlo en Productos (o escríbelo aquí abajo)' };
    }
    if (spec.type === 'yuki') {
      const max = YUKI_MAX[spec.size], n = spec.flavors.length;
      const extras = spec.flavors.includes('diablito') ? spec.flavors.filter((f) => f !== 'diablito').length : 0;
      return { price: P['yuki_' + spec.size] + extras * P.diablito_extra, valid: n >= 1 && n <= max, hint: `${n} de ${max} sabores${extras ? ` · ${extras} con Diablito (+${money(extras * P.diablito_extra)})` : ''}` };
    }
    if (spec.type === 'crepa' && spec.style === 'salada') {
      const ids = spec.ingredients;
      const grp = (g) => ids.filter((id) => byId(ING_SALTY, id).group === g);
      const base = grp('base'), extras = grp('extra');
      const basePrice = ids.includes('manchego') ? P.salada_manchego : P.salada_base;
      return { price: basePrice + extras.length * P.salada_extra, valid: base.length >= 1, hint: base.length ? `Base ${money(basePrice)}${extras.length ? ` + ${extras.length} extra(s) ${money(extras.length * P.salada_extra)}` : ''} · aderezo gratis (solo 1)` : 'Elige jamón, Philadelphia y/o manchego' };
    }
    const base = spec.type === 'crepa' ? P.crepa_base : spec.type === 'waffle' ? P.waffle_base : spec.type === 'chocoflan' ? num(P.chocoflan_base, 90) : P['fresas_' + spec.size];
    const included = spec.type === 'fresas' ? FRESAS_INCLUDED[spec.size] : 2;
    const n = spec.ingredients.length, extras = Math.max(0, n - included);
    const extraP = num(P.extra_topping, 10);
    let price = base + extras * extraP;
    if (spec.type === 'waffle' && n >= 3) price = num(P.waffle_tres, 100) + (n - 3) * extraP;   // waffle de 3 toppings tiene su propio precio
    const sur = spec.ingredients.includes('crema-fresas') ? num(P.crema_fresas_extra, 20) : 0;
    return { price: price + sur, valid: n >= 1, hint: `${n} topping(s) · incluye ${included}${extras ? ` + ${extras} extra(s)` : ''}${sur ? ` · crema de fresas +${money(sur)}` : ''}` };
  }

  function specName(spec) {
    const t = TYPES[spec.type];
    if (spec.type === 'crepa') {
      if (spec.style === 'salada') return 'Crepa Salada';
      const ing = spec.ingredients;
      return ing.length === 2 && ing.includes('nutella') && ing.includes('fresa') ? 'Crepa Classic' : 'Crepa';
    }
    if (spec.type === 'waffle') return spec.style === 'chocolate' ? 'Waffle de Chocolate' : 'Waffle';
    if (t.kind === 'simple') {
      const o = (pair(t.styles, spec.style) || ['', ''])[1];
      if (t.nameOnly) return o;
      const sz = pair(t.sizes, spec.size);
      return `${t.label} ${o}${sz && t.sizes.length > 1 ? ' ' + sz[1] : ''}`;
    }
    if (!t.sizes) return t.label;
    const sz = pair(t.sizes, spec.size);
    return `${t.label} ${sz ? sz[1] : ''}`.trim();
  }
  function specLines(spec) {
    const t = TYPES[spec.type];
    if (t.kind === 'simple') { const sz = pair(t.sizes, spec.size); return sz ? [`Tamaño: ${sz[1]}`] : ['Bebida']; }
    return spec.type === 'yuki' ? [`Sabores: ${labels(FLAVORS, spec.flavors).join(', ')}`] : [`Toppings: ${labels(ING_SWEET.concat(ING_SALTY.filter((s) => !ING_SWEET.some((d) => d.id === s.id))), spec.ingredients).join(', ')}`];
  }
  function defaultSpec(type) {
    const t = TYPES[type];
    if (t.kind === 'simple') return { type, style: t.styles[0][0], size: t.sizes ? t.sizes[0][0] : null, ingredients: [], flavors: [] };
    if (type === 'yuki') return { type, size: 'chica', ingredients: [], flavors: ['limon'] };
    if (type === 'fresas') return { type, size: 'chica', ingredients: ['lechera'], flavors: [] };
    return { type, style: t.styles ? t.styles[0][0] : null, ingredients: ['nutella', 'fresa'], flavors: [] };
  }

  window.YK_CAT = { ING_SWEET, ING_SALTY, FLAVORS, TYPES, normalizeSpec, pricing, specName, specLines, defaultSpec, ingList };
})();
