// Todo lo que cambia en la web vive aquí: contacto, local y sabores.
export const datos = {
  marca: 'Alma Fría',
  whatsapp: '51993767478',
  whatsappVisible: '993 767 478',
  instagram: 'https://www.instagram.com/almafriapaleteria',
  locales: [
    {
      nombre: 'Miraflores',
      direccion: 'Calle Esperanza 313, Miraflores',
      apertura: '2026-12-19T11:00:00-05:00',
      horario: '' // Por confirmar. Ejemplo: 'Todos los días, de 11 a. m. a 9 p. m.'
    }
  ],
  // Instagram. Con 'conexion' vacía se ven estas publicaciones de prueba.
  // Al conectar la cuenta, la web lee de ahí la misma lista y se actualiza sola.
  usuarioInstagram: 'almafriapaleteria',
  conexion: '',
  publicaciones: [
    { url: 'https://www.instagram.com/almafriapaleteria/p/Dg0ZxsfkSLf/',    imagen: 'img/ig-1.jpg', fecha: '2026-12-11', texto: 'Disfruta de nuestros helados artesanales' },
    { url: 'https://www.instagram.com/almafriapaleteria/reel/Dgi5LhitOZs/', imagen: 'img/ig-2.jpg', fecha: '2026-12-04', texto: '¿Ya probaste nuestros helados artesanales?', video: true, foco: '50% 62%' },
    { url: 'https://www.instagram.com/almafriapaleteria/p/DgXnz9fEfI5/',    imagen: 'img/ig-3.jpg', fecha: '2026-11-30', texto: '¿Helado o paleta?' },
    { url: 'https://www.instagram.com/almafriapaleteria/reel/Dfukzq1xRjp/', imagen: 'img/ig-4.jpg', fecha: '2026-11-14', texto: 'Si el día es caluroso, Alma Fría lo resuelve', video: true, sabor: 'galleta', foco: '50% 45%' },
    { url: 'https://www.instagram.com/almafriapaleteria/p/Dfm-EJoFOG4/',    imagen: 'img/ig-5.jpg', fecha: '2026-11-11', texto: 'Disfrutemos del sol y el calor junto con las paletas de Alma Fría', sabor: 'tricolor' },
    { url: 'https://www.instagram.com/almafriapaleteria/reel/DfKoBEkxnn5/', imagen: 'img/ig-6.jpg', fecha: '2026-10-31', texto: '¡Nuestro nuevo sabor es una locura!', video: true, sabor: 'mango', foco: '50% 55%' }
  ],
  // Club de clientes. Con 'destino' vacío el registro sale por WhatsApp.
  club: { destino: '' },
  // precio: número en soles. Con null la web no muestra precio.
  // Para sumar un sabor, agrega una línea y sus imágenes en /img.
  sabores: [
    { id: 'mango',    nombre: 'Mango y kiwi',     texto: 'Una rodaja entera, justo donde vas a morder.', fondo: '#F5A300', tinta: '#4A1608', precio: null, trozos: 'mango' },
    { id: 'roja',     nombre: 'Roja con kiwi',      texto: 'Escarcha por fuera, kiwi por dentro.',   fondo: '#C9152B', tinta: '#FFEFE6', precio: null, trozos: 'kiwi' },
    { id: 'tricolor', nombre: 'Tres pisos',         texto: 'Tú decides por cuál color empiezas.',          fondo: '#F04C9B', tinta: '#4D0A2B', precio: null, trozos: 'colores' },
    { id: 'galleta',  nombre: 'Con galleta',        texto: 'Trae una galleta escondida.',          fondo: '#F0B3A6', tinta: '#4A1608', precio: null, trozos: 'galleta' },
    { id: 'choco',    nombre: 'Baño de chocolate',  texto: 'Primero cruje. Después se derrite.',                   fondo: '#3A150B', tinta: '#FFE3D3', precio: null, trozos: 'choco' }
  ]
};
