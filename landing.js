const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Barra superior clara y botón fijo en móvil cuando la portada sale de pantalla.
// El botón fijo se esconde en el cierre, que ya tiene el suyo.
let enCierre = false, fuera = false;
const pintar = () => { $('#nav').classList.toggle('clara', fuera); $('#barra').classList.toggle('sale', fuera && !enCierre); };
new IntersectionObserver(([e]) => { fuera = !e.isIntersecting; pintar(); }, { rootMargin: '-130px 0px 0px' }).observe($('#inicio'));
new IntersectionObserver(([e]) => { enCierre = e.isIntersecting; pintar(); }, { threshold: .25 }).observe($('.cierre'));

$$('#menu a').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover()));

// Aparición al bajar
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8%' });
$$('.ver').forEach(e => io.observe(e));

// Avisos de la portada: entra uno, los demás suben, el tercero se va
const avisos = $$('#avisos li');
let turno = 2;
const siguiente = () => {
  if (document.hidden || fuera || document.documentElement.classList.contains('quieta')) return;
  turno = (turno + 1) % avisos.length;
  avisos.forEach((li, i) => { const pos = (turno - i + avisos.length) % avisos.length; if (pos < 4) li.dataset.pos = pos; else delete li.dataset.pos; });
};
if (!quieto) setInterval(siguiente, 3400);
$('#pausa').addEventListener('click', e => {
  const p = document.documentElement.classList.toggle('quieta');
  e.currentTarget.textContent = p ? 'Reanudar animación' : 'Pausar animación';
});

// Laptop de la portada: llegan mensajes y se responden solos, un contacto tras otro
const charlas = [
  ['María', 'Hola, ¿qué precio tiene el sofá gris?', '¡Hola, María! Cuesta $480. ¿Te lo enviamos?', 'Sí, por favor', 'Listo. ¿A qué ciudad?'],
  ['Jorge', '¿Abren los sábados?', 'Sí, de 9:00 a 18:00. ¿Te agendo una visita?', 'Dale, a las 11', 'Agendado. Te esperamos el sábado.'],
  ['Lucía', '¿Me mandan el catálogo?', 'Claro, Lucía. Aquí lo tienes.', 'Quiero hablar con alguien', 'Te paso con Ana, de ventas.'],
];
const contactos = $$('#pantalla .p-lista li'), chat = $('.p-chat');
const burbuja = (texto, clase) => { const p = document.createElement('p'); p.className = clase; p.append(texto); chat.append(p); return p; };
// Espera ms, sin contar el tiempo en pausa ni con la portada fuera de vista
const espera = async ms => { while (ms > 0) { await new Promise(r => setTimeout(r, 100)); if (!document.hidden && !fuera && !document.documentElement.classList.contains('quieta')) ms -= 100; } };
const conversar = async () => {
  await espera(3000);
  for (let i = 0; ; i = (i + 1) % charlas.length) {
    const [nombre, ...mensajes] = charlas[i];
    contactos.forEach((li, k) => { li.classList.toggle('activa', k === i); li.classList.toggle('nuevo', k === (i + 1) % charlas.length); });
    $('.p-cabeza b').textContent = nombre; chat.replaceChildren();
    for (const [k, texto] of mensajes.entries()) {
      if (k % 2) {
        const e = burbuja('', 'yo escribe entra'); e.append(...[1, 2, 3].map(() => document.createElement('s')));
        await espera(1300); e.remove(); burbuja(texto, 'yo'); await espera(1700);
      } else { await espera(500); burbuja(texto, 'entra'); await espera(900); }
    }
    await espera(1800);
  }
};
if (!quieto) conversar();

// Demo: tomar el control del chat y devolverlo a la IA
$('#tomar').addEventListener('click', e => {
  const mia = $('#control').classList.toggle('mia');
  $('#control-texto').textContent = mia ? 'Tienes el control. La IA está en pausa en este chat' : 'El asistente de IA está respondiendo automáticamente';
  e.currentTarget.textContent = mia ? 'Devolver a la IA' : 'Tomar el control';
  $('#redactar').textContent = mia ? 'Escribe un mensaje a María' : 'El asistente escribe por ti';
  $('#asignada').textContent = mia ? 'Ti' : 'Asistente de IA';
});

// Flujo: tocar un botón del menú responde en el chat
$$('#flujo button').forEach(b => b.addEventListener('click', () => {
  const chat = $('#flujo .chat');
  chat.querySelectorAll('.r').forEach(n => n.remove());
  $$('#flujo button').forEach(o => o.setAttribute('aria-pressed', o === b));
  for (const [clase, texto] of [['b r', b.textContent], ['b yo r', b.dataset.r]]) { const p = document.createElement('p'); p.className = clase; p.textContent = texto; chat.append(p); }
}));

// Sopa de letras: las palabras se marcan en orden según el avance del scroll
const letras = $('#letras'), marcas = [...letras.querySelectorAll('mark')];
const marcar = () => {
  const r = letras.getBoundingClientRect(), avance = quieto ? 1 : (innerHeight * .82 - r.top) / (r.height * .95);
  marcas.forEach((m, i) => m.classList.toggle('si', avance > (i + .6) / marcas.length));
};
addEventListener('scroll', marcar, { passive: true }); addEventListener('resize', marcar); marcar();
