/* ==========================================================================
   PIEZAS DE LA PLANTILLA «NOCHE» (se carga después de movimiento.js).
     .hero__marca       el nombre se ajusta para ocupar todo el ancho
     [data-columna]     fotos de la portada: cada columna sube a su velocidad
     [data-servicios]   en ordenador, una foto sigue al ratón por los servicios
                        (la de la categoría [data-flota]); en móvil se ve la miniatura
     [data-citas]       una reseña cada vez, con botones 01 02 03…
   Sin JavaScript: las reseñas se ven todas en lista y las miniaturas en su sitio.
   ========================================================================== */
(function () {
  'use strict';
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hayGsap = !!(window.gsap && window.ScrollTrigger);
  var lista = function (nodos) { return Array.prototype.slice.call(nodos); };

  /* ---------- El nombre gigante ocupa todo el ancho, sea cual sea su largo ---------- */
  function ajustarMarca() {
    var marca = document.querySelector('.hero__marca');
    if (!marca) return;
    var BASE = 100, MAXIMO = 420;
    function ajustar() {
      // Se mide el texto a 100 px con el ancho justo de su contenido y se escala al de la página.
      marca.style.fontSize = BASE + 'px';
      marca.style.display = 'inline-block';
      var ancho = marca.getBoundingClientRect().width;
      marca.style.display = '';
      var disponible = marca.parentElement.clientWidth;
      if (ancho > 0) marca.style.fontSize = Math.min(MAXIMO, BASE * disponible / ancho * 0.99) + 'px';
    }
    ajustar();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustar);
    window.addEventListener('resize', ajustar);
  }

  /* ---------- Columnas de la portada a distinta velocidad ---------- */
  function columnas() {
    if (reducido || !hayGsap) return;
    var hero = document.querySelector('[data-hero]');
    var VELOCIDADES = [-70, -150, -40]; // píxeles que sube cada columna al pasar la portada
    lista(document.querySelectorAll('[data-columna]')).forEach(function (img, i) {
      var caja = img.parentElement;
      var scroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to(caja, { y: VELOCIDADES[i % VELOCIDADES.length], ease: 'none', scrollTrigger: scroll });
      gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: scroll });
    });
  }

  /* ---------- Foto que sigue al ratón en los servicios ---------- */
  function fotoFlotante() {
    var seccion = document.querySelector('[data-servicios]');
    var caja = document.querySelector('[data-flota-caja]');
    var puntero = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!seccion || !caja || reducido || !window.gsap || !puntero.matches) return;
    var grupos = lista(seccion.querySelectorAll('[data-flota]'));
    var fotos = grupos.map(function (g) {
      var img = document.createElement('img');
      img.src = g.getAttribute('data-flota');
      img.alt = '';
      img.decoding = 'async';
      caja.appendChild(img);
      return img;
    });
    document.documentElement.classList.add('flota-activa');
    var ancho = function () { return caja.offsetWidth; };
    var alto = function () { return caja.offsetHeight; };
    gsap.set(caja, { x: -9999, y: -9999 });
    var irX = gsap.quickTo(caja, 'x', { duration: 0.55, ease: 'power3.out' });
    var irY = gsap.quickTo(caja, 'y', { duration: 0.55, ease: 'power3.out' });
    var primera = true;
    seccion.addEventListener('pointermove', function (e) {
      var x = e.clientX + 28, y = e.clientY - alto() / 2;
      if (x + ancho() > window.innerWidth - 16) x = e.clientX - ancho() - 28;
      if (primera) { gsap.set(caja, { x: x, y: y }); primera = false; }
      irX(x); irY(y);
    });
    grupos.forEach(function (g, i) {
      g.querySelectorAll('.servicio').forEach(function (fila) {
        fila.addEventListener('pointerenter', function () { fotos.forEach(function (f, j) { f.classList.toggle('activa', j === i); }); });
        fila.addEventListener('pointerleave', function () { fotos[i].classList.remove('activa'); });
      });
    });
    seccion.addEventListener('pointerleave', function () { primera = true; });
  }

  /* ---------- Reseñas: una a una con números ---------- */
  function citas() {
    lista(document.querySelectorAll('[data-citas]')).forEach(function (sec) {
      var caja = sec.querySelector('.citas');
      var items = lista(sec.querySelectorAll('[data-citas-lista] > li'));
      var numeros = sec.querySelector('[data-citas-numeros]');
      if (!caja || !numeros || items.length < 2) return;
      var botones = items.map(function (li, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = (i < 9 ? '0' : '') + (i + 1);
        b.setAttribute('aria-label', 'Reseña ' + (i + 1) + ' de ' + items.length);
        b.addEventListener('click', function () { ir(i); });
        numeros.appendChild(b);
        return b;
      });
      function ir(n) {
        items.forEach(function (li, i) {
          var activa = i === n;
          li.classList.toggle('activa', activa);
          li.setAttribute('aria-hidden', String(!activa));
          botones[i].setAttribute('aria-pressed', String(activa));
        });
      }
      caja.setAttribute('data-listo', '');
      ir(0);
    });
  }

  ajustarMarca();
  columnas();
  fotoFlotante();
  citas();
})();
