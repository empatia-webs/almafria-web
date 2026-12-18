import { datos } from './datos.js';

const $ = s => document.querySelector(s), crear = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const { sabores } = datos, local = datos.locales[0], N = sabores.length;
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mini = s => { const i = crear('i', { className: 'mini' }); i.style.setProperty('--piel', `url(img/${s.id}.jpg)`); return i; };
const wa = t => `https://wa.me/${datos.whatsapp}?text=${encodeURIComponent(t)}`;

// ---------- carga ----------
// El porcentaje es real: sube cuando termina de llegar cada pieza. Solo suavizo el salto entre una y otra.
const carga = (() => {
  const raiz = document.documentElement, caja = $('#carga');
  if (!raiz.classList.contains('cargando')) return { a() { }, fin() { } };
  let meta = .04, va = 0, antes = performance.now(), repetida = false, hecho = false;
  try { repetida = sessionStorage.getItem('almafria-vista'); sessionStorage.setItem('almafria-vista', '1'); } catch { }
  const minimo = quieto ? .2 : repetida ? .7 : 1.9, carrito = $('#carga-carrito'), piso = $('#piso');
  const paso = t => {
    const dt = Math.min(.25, (t - antes) / 1000); antes = t; // en equipos lentos no alarga la espera
    va = Math.min(meta, va + Math.min((meta - va) * Math.min(1, dt * 7) + dt * .05, dt / minimo));
    const n = Math.round(va * 100); $('#carga-n').textContent = n; caja.setAttribute('aria-valuenow', n);
    const cw = carrito.clientWidth, x = va < .92 ? -cw * .4 + va / .92 * (innerWidth - cw * .6) : innerWidth - cw + (va - .92) / .08 * cw * 1.05; // espera en la orilla y sale al completar
    piso.style.transform = `scaleX(${clamp((x + cw * .56) / innerWidth)})`;
    carrito.style.transform = `translateX(${quieto ? (innerWidth - cw) / 2 : x}px)`;
    if (!quieto) { carrito.style.setProperty('--g', `${x / (cw * .213) * 57.3}deg`); carrito.style.setProperty('--b', `${Math.sin(t * .021) * 5 - 3}px`); }
    if (va >= .999 && !hecho) { hecho = true; piso.style.transform = ''; piso.style.transform = 'scaleX(1)'; caja.classList.add('sale'); raiz.classList.remove('cargando'); setTimeout(() => caja.remove(), 1000); return; }
    if (raiz.classList.contains('cargando')) requestAnimationFrame(paso); else caja.remove();
  };
  requestAnimationFrame(paso);
  return { a: v => { meta = Math.max(meta, v); }, fin: () => { meta = 1; } };
})();

// ---------- pedido ----------
const CLAVE = 'almafria-pedido';
let pedido = {};
try { pedido = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { }
const filas = {};
function cambiar(id, d) { pedido[id] = clamp((pedido[id] || 0) + d, 0, 99); try { localStorage.setItem(CLAVE, JSON.stringify(pedido)); } catch { } verPedido(); }
function verPedido() {
  const van = sabores.filter(s => pedido[s.id] > 0), total = van.reduce((a, s) => a + pedido[s.id], 0);
  for (const s of sabores) { const n = pedido[s.id] || 0; filas[s.id].out.value = n; filas[s.id].menos.disabled = !n; filas[s.id].mas.disabled = n >= 99; filas[s.id].btn.textContent = n ? `Llevas ${n}. Sumar otra` : 'Quiero esta'; }
  $('#cuenta').hidden = !total; $('#cuenta').textContent = total;
  const precio = van.length && van.every(s => s.precio != null) ? van.reduce((a, s) => a + s.precio * pedido[s.id], 0) : null;
  $('#resumen').textContent = total ? `${total} ${total === 1 ? 'paleta' : 'paletas'} en tu pedido${precio != null ? `, S/ ${precio.toFixed(2)}` : ''}` : 'Todavía no eliges ninguna.';
  $('#enviar').href = wa(total ? `Hola, ${datos.marca}. Quiero pedir:\n${van.map(s => `• ${pedido[s.id]} x ${s.nombre}`).join('\n')}\n\n¿Me confirman el precio y cómo las recibo?` : `Hola, ${datos.marca}. Quiero hacer un pedido. ¿Me pasan la carta?`);
}
sabores.forEach(s => {
  const menos = crear('button', { type: 'button', textContent: '−', ariaLabel: `Quitar una: ${s.nombre}`, onclick: () => cambiar(s.id, -1) });
  const mas = crear('button', { type: 'button', textContent: '+', ariaLabel: `Sumar una: ${s.nombre}`, onclick: () => cambiar(s.id, 1) });
  const out = crear('output', { value: '0' });
  const h = crear('h3', { textContent: s.nombre }); if (s.precio != null) h.append(crear('small', { textContent: `S/ ${s.precio.toFixed(2)}` }));
  $('#lista').append(crear('li', {}, mini(s), h, crear('div', { className: 'cant' }, menos, out, mas)));
  filas[s.id] = { menos, mas, out, btn: crear('button', { type: 'button', className: 'boton', onclick: () => cambiar(s.id, 1) }) };
});

// ---------- pasos del recorrido ----------
const pasos = [...document.querySelectorAll('.paso')].map(e => ({ e, p: +e.dataset.p })), chapas = [], fondos = [];
sabores.forEach((s, i) => {
  const f = crear('i'); f.style.background = `radial-gradient(120% 80% at 50% 45%,color-mix(in srgb,${s.fondo} 84%,#fff) 0,${s.fondo} 55%,color-mix(in srgb,${s.fondo} 86%,#000) 100%)`; $('#fondos').append(f); fondos.push(f);
  const n = crear('div', { className: 'paso nombre' }, crear('h2', { className: 'gigante', textContent: s.nombre })); $('#titulos').append(n);
  const d = crear('div', { className: 'paso detalle' }, crear('p', { textContent: s.texto }), filas[s.id].btn); d.style.setProperty('--fondo', s.fondo); $('#frente').append(d);
  pasos.push({ e: n, p: i + 1 }, { e: d, p: i + 1 });
  const b = crear('button', { type: 'button', ariaLabel: s.nombre, onclick: () => scrollTo({ top: inicio() + (i + 1) * tramo() }) }, mini(s)); $('#chapas').append(b); chapas.push(b);
});
verPedido();

const viaje = $('.viaje'), escena = $('#escena');
const tramo = () => (viaje.offsetHeight - escena.offsetHeight) / N, inicio = () => viaje.offsetTop;
const fotoFija = location.hash === '#foto';
let p = 0, visible = true, tres = null;
function leer() {
  const crudo = clamp((scrollY - inicio()) / tramo(), 0, N), k = Math.floor(crudo);
  p = k + suave(.14, .86, crudo - k); // cada sabor descansa un momento
  visible = scrollY < inicio() + viaje.offsetHeight;
  fondos.forEach((f, i) => { f.style.clipPath = `inset(${(1 - clamp((p - i - .12) / .76)) * 100}% 0 0 0)`; });
  for (const q of pasos) { const d = p - q.p, a = 1 - suave(.16, .40, Math.abs(d)); q.e.style.visibility = a > .01 ? 'visible' : 'hidden'; q.e.style.opacity = a; q.e.style.transform = quieto ? '' : `translateY(${-d * 34}vh)`; }
  const cerca = Math.round(p), fuera = scrollY > inicio() + viaje.offsetHeight - 60;
  const tinta = cerca ? sabores[cerca - 1].tinta : '#FFF1E9';
  escena.style.setProperty('--tinta', tinta);
  const arriba = Math.floor(p + .13); let t = arriba ? sabores[arriba - 1].tinta : '#FFF1E9'; // la barra cambia cuando el color llega arriba
  if (fuera) { const y = 36, en = [['.fotos', '#FFF1E9'], ['.local', '#9E2A12'], ['.insta', '#4A1608'], ['.pedido', '#C23A1E'], ['.club', '#FFF1E9'], ['footer', '#FFF1E9']].find(([q]) => { const r = $(q).getBoundingClientRect(); return r.top <= y && r.bottom > y; }); t = en ? en[1] : '#FFF1E9'; }
  $('.barra').classList.toggle('clara', fuera && t === '#C23A1E');
  $('.barra').style.setProperty('--tinta', t);
  $('.logo').style.opacity = fuera && scrollY + 80 > $('.pedido').offsetTop && scrollY < $('footer').offsetTop ? 0 : 1;
  $('#chapas').classList.toggle('ver', p > .6);
  chapas.forEach((b, i) => b.setAttribute('aria-current', cerca === i + 1));
  const r = $('.pista').getBoundingClientRect(), cx = clamp(1 - (r.top + r.height * .3) / innerHeight, 0, 1.15) * (innerWidth - 60) - 90;
  $('#carrito-local').style.setProperty('--x', `${cx}px`); $('#carrito-local').style.setProperty('--g', `${quieto ? 0 : cx / 42.6 * 57.3}deg`);
  tres?.[fotoFija ? 'saltar' : 'avance'](p);
}
addEventListener('scroll', leer, { passive: true }); addEventListener('resize', leer);

// ---------- local ----------
const abre = new Date(local.apertura), ya = Date.now() > +abre;
const fecha = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Lima' }).format(abre).replace(',', '');
$('#t-local').textContent = ya ? `Ya estamos en ${local.nombre}.` : `Abrimos en ${local.nombre}.`;
$('#cuando').textContent = ya ? (local.horario || 'Escríbenos y te contamos el horario de hoy.') : `${fecha[0].toUpperCase() + fecha.slice(1)}, desde las 11\u00a0a.\u00a0m.`;
$('#donde').textContent = local.direccion;
$('#aviso').textContent = ya ? `Ya estamos en ${local.direccion}` : `${fecha[0].toUpperCase() + fecha.slice(1)} abrimos en Miraflores`;
$('#mapa').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${local.direccion}, Lima`)}`; $('#mapa').target = '_blank'; $('#mapa').rel = 'noopener';
$('#ig').href = datos.instagram; $('#wa').href = wa(`Hola, ${datos.marca}.`); $('#wa').textContent = `WhatsApp ${datos.whatsappVisible}`;

// ---------- Instagram ----------
const dia = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
function verPublicaciones(lista) {
  $('#posts').replaceChildren(...lista.slice(0, 6).map(q => {
    const enlace = /^https:\/\/(www\.)?instagram\.com\//.test(q.url) ? q.url : datos.instagram;
    const texto = String(q.texto || '').split('\n')[0].trim().slice(0, 90), s = sabores.find(x => x.id === q.sabor); // solo la primera línea: sin direcciones ni hashtags
    const img = crear('img', { src: q.imagen, alt: texto || 'Publicación de Instagram', loading: 'lazy', width: 576, height: 768 }); if (q.foco) img.style.objectPosition = q.foco;
    const a = crear('a', { className: 'post', href: enlace, target: '_blank', rel: 'noopener' }, img);
    if (q.video) a.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 10 10" aria-label="Video"><path d="M1.5 0v10L10 5z"/></svg>');
    const boton = s ? crear('button', { type: 'button', className: 'boton lleno', textContent: 'Quiero esta', onclick: e => { cambiar(s.id, 1); e.target.textContent = `Sumada: ${s.nombre}`; } })
      : crear('a', { className: 'boton', href: enlace, target: '_blank', rel: 'noopener', textContent: 'Ver publicación' });
    return crear('li', {}, a, crear('time', { dateTime: q.fecha, textContent: dia.format(new Date(q.fecha)) }), crear('h3', { textContent: texto }), boton);
  }));
}
verPublicaciones(datos.publicaciones);
$('#seguir').href = datos.instagram; $('#seguir').textContent = `Seguir a @${datos.usuarioInstagram}`;
if (datos.conexion) fetch(datos.conexion).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(l => { if (Array.isArray(l) && l.length) { verPublicaciones(l); $('#nota-insta').remove(); } }).catch(e => console.warn('Instagram no respondió; quedan las guardadas', e));

// ---------- club ----------
const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
for (let i = 1; i <= 31; i++) $('#c-dia').append(crear('option', { value: i, textContent: i }));
meses.forEach((m, i) => $('#c-mes').append(crear('option', { value: i + 1, textContent: m[0].toUpperCase() + m.slice(1) })));
sabores.forEach(s => $('#c-favo').append(crear('label', { title: s.nombre }, crear('input', { type: 'radio', name: 'favorita', value: s.id, ariaLabel: s.nombre, onchange: () => { $('#favo-n').textContent = s.nombre; } }), mini(s))));
$('.favo').append(crear('p', { id: 'favo-n' }));
const marcar = (campo, error, mal) => { $(error).hidden = !mal; $(campo).setAttribute('aria-invalid', mal); if (mal) $(campo).setAttribute('aria-describedby', error.slice(1)); return mal; };
const celular = () => $('#c-cel').value.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '');
$('#ficha').addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = { nombre: $('#c-nombre').value.trim(), celular: celular(), dia: $('#c-dia').value, mes: $('#c-mes').value, favorita: $('#ficha').elements.favorita.value };
  const mal = [marcar('#c-nombre', '#e-nombre', !f.nombre) && '#c-nombre', marcar('#c-cel', '#e-cel', !/^9\d{8}$/.test(f.celular)) && '#c-cel', marcar('#c-acepto', '#e-acepto', !$('#c-acepto').checked) && '#c-acepto'].find(Boolean);
  if (mal) return $(mal).focus();
  const cumple = f.dia && f.mes ? `${f.dia} de ${meses[f.mes - 1]}` : '', fav = sabores.find(s => s.id === f.favorita)?.nombre;
  let guardado = false;
  if (datos.club.destino) try { guardado = (await fetch(datos.club.destino, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, acepta: true }) })).ok; } catch { }
  $('#listo-t').textContent = guardado ? `¡Ya estás, ${f.nombre}!` : `Falta un toque, ${f.nombre}`;
  $('#listo-p').textContent = guardado ? 'Te escribimos por WhatsApp cuando salga un sabor nuevo.' : 'Tu mensaje ya está escrito. Envíalo por WhatsApp y quedas en la lista.';
  $('#listo-wa').hidden = guardado;
  $('#listo-wa').href = wa([`Hola, ${datos.marca}. Quiero unirme al club.`, `Nombre: ${f.nombre}`, `WhatsApp: ${f.celular}`, cumple && `Cumpleaños: ${cumple}`, fav && `Mi favorita: ${fav}`, 'Acepto que guarden estos datos para escribirme.'].filter(Boolean).join('\n'));
  $('#ficha').hidden = true; $('#listo').hidden = false; $('#listo').focus();
});
$('#corregir').onclick = () => { $('#listo').hidden = true; $('#ficha').hidden = false; $('#c-nombre').focus(); };

leer();

// ---------- 3D ----------
(async () => {
  try {
    const { crearPaleta } = await import('./paleta3d.js'); carga.a(.34);
    tres = await crearPaleta($('#lienzo'), sabores, { quieto, alAvanzar: v => carga.a(.34 + v * .56) });
  } catch (e) { console.warn('Sin 3D', e); $('#espera').hidden = false; carga.fin(); return; }
  tres.saltar(p); window.__tres = tres;
  const ciclo = t => { if (visible && !document.hidden) tres.pintar(t); requestAnimationFrame(ciclo); };
  if (!fotoFija) requestAnimationFrame(ciclo);
  $('#lienzo').classList.add('listo'); tres.pintar(); carga.fin();
  const l = $('#lienzo'); let x0 = null, v = 0, t0 = 0;
  l.addEventListener('pointerdown', e => { x0 = e.clientX; v = 0; t0 = e.timeStamp; l.setPointerCapture(e.pointerId); });
  l.addEventListener('pointermove', e => { if (x0 == null) return; const d = (e.clientX - x0) * .012, dt = Math.max(8, e.timeStamp - t0) / 1000; v = v * .5 + d / dt * .5; x0 = e.clientX; t0 = e.timeStamp; tres.girar(d); });
  const fin = () => { if (x0 != null) tres.soltar(v); x0 = null; }; l.addEventListener('pointerup', fin); l.addEventListener('pointercancel', fin);
})();
