/* ==========================================================================
   PIEZAS COMUNES de las plantillas «salón», «club» y «clínica».
   Se activan con atributos en el HTML (si no están, no hacen nada):
     [data-comparar]   antes / después que se arrastra; dentro, un <input type="range">
                       para teclado y lector de pantalla
     [data-galeria]    botones [data-filtro="cat"] que filtran los [data-cat]
     [data-ampliar]    enlace a la foto grande: se abre en el visor <dialog data-visor>
     [data-mapa="url"] el mapa de Google solo se carga al pulsar su botón
     [data-desliza]    fila horizontal [data-pista] con flechas [data-desliza-ant/-sig]
   Sin JavaScript todo sigue funcionando: las fotos se abren como enlace normal,
   el comparador se queda al 50 % y el mapa ofrece el enlace «Cómo llegar».
   ========================================================================== */
(function () {
  'use strict';
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lista = function (nodos) { return Array.prototype.slice.call(nodos); };
  var pararScroll = function (parar) { if (window.__lenis) parar ? window.__lenis.stop() : window.__lenis.start(); };

  /* ---------- Antes / después ---------- */
  function comparador(caja) {
    var rango = caja.querySelector('input[type="range"]');
    if (!rango) return;
    var tocado = false, arrastrando = false;
    function poner(v) {
      v = Math.max(0, Math.min(100, v));
      caja.style.setProperty('--corte', v + '%');
      rango.value = String(Math.round(v));
    }
    function desde(e) {
      var r = caja.getBoundingClientRect();
      poner(((e.clientX - r.left) / r.width) * 100);
    }
    rango.addEventListener('input', function () { tocado = true; poner(Number(rango.value)); });
    caja.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      tocado = arrastrando = true;
      caja.setPointerCapture(e.pointerId);
      desde(e);
    });
    caja.addEventListener('pointermove', function (e) { if (arrastrando) desde(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) { caja.addEventListener(t, function () { arrastrando = false; }); });
    poner(50);

    // Pista: al aparecer, la línea se mueve un poco para que se entienda que se arrastra.
    if (reducido || !window.gsap || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      obs.disconnect();
      var estado = { v: 50 };
      gsap.to(estado, { v: 32, duration: 0.9, delay: 0.4, ease: 'power2.inOut', yoyo: true, repeat: 1,
        onUpdate: function () { if (!tocado) poner(estado.v); } });
    }, { threshold: 0.6 });
    obs.observe(caja);
  }

  /* ---------- Galería con filtros ---------- */
  function galeria(g) {
    var filtros = lista(g.querySelectorAll('[data-filtro]'));
    var piezas = lista(g.querySelectorAll('[data-cat]'));
    filtros.forEach(function (b) {
      b.addEventListener('click', function () {
        var cat = b.getAttribute('data-filtro');
        filtros.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        var visibles = [];
        piezas.forEach(function (p) {
          var ver = cat === 'todo' || p.getAttribute('data-cat') === cat;
          p.hidden = !ver;
          if (ver) visibles.push(p);
        });
        if (!reducido && window.gsap) gsap.fromTo(visibles, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  }

  /* ---------- Visor de fotos (dialog nativo: Esc cierra y el foco vuelve solo) ---------- */
  function visor() {
    var d = document.querySelector('[data-visor]');
    if (!d || typeof d.showModal !== 'function') return;
    var img = d.querySelector('img');
    var pie = d.querySelector('[data-visor-pie]');
    var cuenta = d.querySelector('[data-visor-cuenta]');
    var fotos = [], i = 0;
    function mostrar(n) {
      i = (n + fotos.length) % fotos.length;
      var a = fotos[i], mini = a.querySelector('img');
      img.classList.add('cargando'); // la foto anterior no se queda a la vista mientras llega la nueva
      img.onload = img.onerror = function () { img.classList.remove('cargando'); };
      img.src = a.getAttribute('href');
      img.alt = mini ? mini.alt : '';
      if (pie) pie.textContent = a.getAttribute('data-ampliar') || (mini ? mini.alt : '');
      if (cuenta) cuenta.textContent = (i + 1) + ' / ' + fotos.length;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-ampliar]');
      if (!a) return;
      e.preventDefault();
      var grupo = a.closest('[data-galeria]') || document;
      fotos = lista(grupo.querySelectorAll('[data-ampliar]')).filter(function (x) { return !x.closest('[hidden]'); });
      mostrar(fotos.indexOf(a));
      d.showModal();
      pararScroll(true);
    });
    d.addEventListener('close', function () { if (!document.documentElement.classList.contains('menu-abierto')) pararScroll(false); img.removeAttribute('src'); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') mostrar(i + 1);
      if (e.key === 'ArrowLeft') mostrar(i - 1);
    });
    var boton = function (sel, fn) { var b = d.querySelector(sel); if (b) b.addEventListener('click', fn); };
    boton('[data-visor-cerrar]', function () { d.close(); });
    boton('[data-visor-sig]', function () { mostrar(i + 1); });
    boton('[data-visor-ant]', function () { mostrar(i - 1); });
  }

  /* ---------- Mapa bajo demanda: Google no entra hasta que la persona lo pide ---------- */
  function mapa(caja) {
    var b = caja.querySelector('button');
    if (!b) return;
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = caja.getAttribute('data-mapa');
      f.title = b.getAttribute('data-titulo') || 'Mapa';
      f.loading = 'lazy';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.setAttribute('allowfullscreen', '');
      caja.classList.add('mapa--cargado');
      caja.replaceChildren(f);
      f.focus(); // el botón desaparece: el foco pasa al mapa en vez de perderse
    });
  }

  /* ---------- Fila horizontal con flechas ---------- */
  function fila(f) {
    var pista = f.querySelector('[data-pista]');
    var ant = f.querySelector('[data-desliza-ant]');
    var sig = f.querySelector('[data-desliza-sig]');
    if (!pista || !ant || !sig) return;
    function paso() {
      var primero = pista.firstElementChild;
      var hueco = parseFloat(getComputedStyle(pista).columnGap) || 0;
      return primero ? primero.getBoundingClientRect().width + hueco : pista.clientWidth * 0.8;
    }
    function mover(dir) { pista.scrollBy({ left: dir * paso(), behavior: reducido ? 'auto' : 'smooth' }); }
    function estado() {
      var max = pista.scrollWidth - pista.clientWidth - 2;
      ant.disabled = pista.scrollLeft <= 2;
      sig.disabled = pista.scrollLeft >= max;
      f.classList.toggle('desliza--quieta', max <= 0);
    }
    ant.addEventListener('click', function () { mover(-1); });
    sig.addEventListener('click', function () { mover(1); });
    pista.addEventListener('scroll', estado, { passive: true });
    window.addEventListener('resize', estado);
    estado();
  }

  lista(document.querySelectorAll('[data-comparar]')).forEach(comparador);
  lista(document.querySelectorAll('[data-galeria]')).forEach(galeria);
  lista(document.querySelectorAll('[data-mapa]')).forEach(mapa);
  lista(document.querySelectorAll('[data-desliza]')).forEach(fila);
  visor();
})();
