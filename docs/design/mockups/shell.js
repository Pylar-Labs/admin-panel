// Marco común de las maquetas (menú, cabecera, barra y selector de estado). No es código de la aplicación.
const P = {
  negocio: '<path d="M5 21V4h10v17M15 9h4v12M3 21h18M8 8h4M8 12h4M8 16h4"/>',
  imagenes: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="m4 18 5-5 3 3 4-4 4 4"/>',
  servicios: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
  catalogo: '<path d="M5 8h14l1 13H4zM8.5 8a3.5 3.5 0 0 1 7 0"/>',
  testimonios: '<path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>',
  redes: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  publicar: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  cuenta: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  tema: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>', editar: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  alerta: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', giro: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
}
const ic = (n, s = 18, c = '') => `<svg class="${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`
document.querySelectorAll('[data-ic]').forEach((e) => e.insertAdjacentHTML('afterbegin', ic(e.dataset.ic, 18, e.dataset.c || '')))

const NAV = [['negocio', 'Mi negocio', '../directions/a.html'], ['imagenes', 'Imágenes', 'imagenes.html'], ['servicios', 'Servicios'], ['catalogo', 'Catálogo', 'catalogo.html'], ['testimonios', 'Testimonios'], ['redes', 'Redes sociales'], ['cuenta', 'Mi cuenta'], ['publicar', 'Publicar', 'publicar.html']]
const { active, states } = document.body.dataset
const links = NAV.map(([k, l, h]) => `<a href="${h || '#'}"${k === active ? ' aria-current="page"' : ''}${k === 'publicar' ? ' data-pub' : ''}>${ic(k)}${l}${k === 'publicar' ? '<span class="dot"></span>' : ''}</a>`).join('')
const main = document.querySelector('main')
const app = document.createElement('div')
app.className = 'app'
app.innerHTML = `<aside class="side"><div class="brand">Pylar Labs</div><nav aria-label="Secciones">${links}</nav></aside><div class="col"><header><button class="btn ghost icon only-m" id="open" aria-label="Abrir menú">${ic('menu', 20)}</button><strong>Panadería La Espiga</strong><span id="pill"></span><button class="btn ghost icon" id="theme" aria-label="Cambiar tema">${ic('tema')}</button><button class="btn ghost wide">Salir</button></header></div>`
document.body.prepend(app)
app.querySelector('.col').append(main)
const bar = document.querySelector('.bar')
if (bar) app.querySelector('.col').append(bar)
document.body.insertAdjacentHTML('beforeend', `<dialog class="menu" id="menu" aria-label="Menú"><div class="brand">Pylar Labs<button class="btn ghost icon" aria-label="Cerrar menú" data-close>${ic('x')}</button></div><nav aria-label="Secciones">${links}</nav></dialog>`)
main.querySelector('.wrap').insertAdjacentHTML('afterbegin', `<label class="demo">Estado de la maqueta <select id="state">${states.split(',').map((s, i) => `<option value="${i}">${s}</option>`).join('')}</select></label>`)

const $ = (id) => document.getElementById(id)
const PILL = { sin: ['warn', '<span class="wide">Cambios sin publicar</span><span class="only-s">Sin publicar</span>'], dia: ['ok', `${ic('ok', 14)}Al día`], pub: ['', `${ic('giro', 14, 'spin')}Publicando`], mal: ['err', 'No se publicó'] }
function setState(i) {
  document.querySelectorAll('[data-s]').forEach((e) => { e.hidden = !e.dataset.s.split(' ').includes(String(i)) })
  const k = (document.body.dataset.pills || '').split(',')[i] || 'sin'
  $('pill').className = `pill ${PILL[k][0]}`
  $('pill').innerHTML = PILL[k][1]
  document.querySelectorAll('.dot').forEach((d) => { d.hidden = k === 'dia' })
  $('state').value = i
}
$('state').onchange = (e) => setState(e.target.value)
$('theme').onclick = () => document.documentElement.classList.toggle('dark')
$('open').onclick = () => $('menu').showModal()
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]')
  if (open) $(open.dataset.open).showModal()
  if (e.target.closest('[data-close]') || e.target.tagName === 'DIALOG') e.target.closest('dialog').close()
  const go = e.target.closest('[data-go]')
  if (go) setState(go.dataset.go)
  if (e.target.closest('a[href="#"]')) e.preventDefault()
})
setState(+location.hash.slice(1) || 0)
