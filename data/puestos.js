/* =========================================================================
   YUKIS KIKIS · puestos.js  —  AQUÍ SE EDITAN LOS PUESTOS DEL MERCADO
   (es el único archivo que necesitas tocar para avisar si hoy estamos o no)

   Cada puesto tiene:
     id         → nombre interno único (sin espacios)
     day        → día de la semana: 0 Domingo · 1 Lunes · 2 Martes · 3 Miércoles · 4 Jueves · 5 Viernes · 6 Sábado
     market     → nombre del mercado o zona (agrupa los puestos del mismo lugar)
     name       → cómo se llama este puesto ("Carrito 1", "Carrito 2"…)
     short      → nombre corto que se ve en el panel y en los filtros
     where      → a la altura de qué calle/lugar está, para que el cliente lo encuentre
     opens      → hora de apertura, formato 24 h  ('18:00' = 6:00 PM)
     closes     → hora de cierre, formato 24 h    ('22:30' = 10:30 PM)
     maps       → (opcional) enlace de Google Maps de ese puesto
     available  → true = hoy sí nos instalamos · false = hoy NO (clima u otro imprevisto)
     note       → (opcional) mensaje propio para ese puesto, por ejemplo: 'Hoy no pudimos instalarnos por la lluvia'

   CÓMO AVISAR QUE HOY NO ESTAMOS EN UN PUESTO:
     cambia  available: true  →  available: false  de ese puesto, guarda y sube el archivo a GitHub.
     (cuando vuelvas a instalarte, regrésalo a true).

   Para agregar un puesto, copia un bloque { … }, pégalo y cambia sus datos.
   ========================================================================= */
window.YK_PUESTOS = [
  {
    id: 'lun-plutarco', day: 1,
    market: 'Mercado de la Plutarco',
    name: 'Puesto del Mercado de la Plutarco', short: 'Plutarco',
    where: 'Mercado de la Plutarco, Fundadores del Ejido 5140',
    opens: '18:00', closes: '22:30', maps: 'https://maps.app.goo.gl/LASV5XzWLUZjXdfh7',
    available: true, note: ''
  },
  {
    id: 'jue-san-carlos', day: 4,
    market: 'San Carlos',
    name: 'Puesto de San Carlos', short: 'San Carlos',
    where: 'San Carlos, cerca de Cam. de la Pradera, Barrio San Carlos, 64102 Monterrey, N.L.',
    opens: '18:00', closes: '22:30', maps: 'https://maps.app.goo.gl/ph34PG3ZhLJonqma7',
    available: true, note: ''
  },
  {
    id: 'vie-solidaridad', day: 5,
    market: 'Solidaridad',
    name: 'Puesto de Solidaridad', short: 'Solidaridad',
    where: 'Solidaridad, Orto 522-508, Barrio La Moderna, 64102 Monterrey, N.L.',
    opens: '18:00', closes: '22:30', maps: 'https://maps.app.goo.gl/EonHQhvsKJAAzELf9',
    available: true, note: ''
  },
  {
    id: 'sab-astros-arriba', day: 6,
    market: 'Av. de los Astros',
    name: 'Carrito 1', short: 'Carrito 1',
    where: 'Av. de los Astros 1207-1223, Barrio Santa Isabel, 64102 Monterrey, N.L. (parte de arriba, muy cerca de nuestro local)',
    opens: '18:00', closes: '22:30', maps: 'https://maps.app.goo.gl/72SbyoafHYyVFLhG9',
    available: true, note: ''
  },
  {
    id: 'sab-astros-abajo', day: 6,
    market: 'Av. de los Astros',
    name: 'Carrito 2', short: 'Carrito 2',
    where: 'Av. de los Astros 1207-1223, Barrio Santa Isabel, 64102 Monterrey, N.L. (parte de abajo, muy cerca de nuestro local)',
    opens: '18:00', closes: '22:30', maps: 'https://maps.app.goo.gl/72SbyoafHYyVFLhG9',
    available: true, note: ''
  },
  {
    id: 'dom-penitenciaria', day: 0,
    market: 'Penitenciaría',
    name: 'Puesto de la Penitenciaría', short: 'Penitenciaría',
    where: 'Mercado de la Penitenciaría, por PLUSWAY, Río Potomac 164 A, Central, 64190 Monterrey, N.L.',
    opens: '09:00', closes: '15:00', maps: 'https://maps.app.goo.gl/Kz38Y4LE1EfYgPZj9',
    available: true, note: ''
  }
  /* Ejemplo para agregar otro (quita los símbolos de comentario y cambia los datos):
  ,{
    id: 'mie-mercado', day: 3,
    market: 'Nombre del mercado',
    name: 'Puesto del miércoles',
    where: 'A la altura de …',
    opens: '16:00', closes: '21:00', maps: '',
    available: true, note: ''
  }
  */
];
