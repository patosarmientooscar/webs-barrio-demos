/* ==========================================================================
   MOVIMIENTO COMÚN de las landings — GSAP + ScrollTrigger + SplitText + Lenis.
   Se controla con atributos en el HTML:
     data-intro            → entra en la carga del hero (en orden)
     data-hero-foto        → la foto del hero hace un zoom lento de salida
     data-lineas           → título que sube línea a línea al entrar en pantalla
     data-foto             → foto que se descubre con una cortina (clip-path)
     data-parallax="10"    → la foto se desplaza ese % al hacer scroll
     data-escalonado       → sus hijos directos entran uno detrás de otro
     data-horario='{...}'  → pinta "Abierto ahora / Cerrado" (hora de Madrid)
   Sin GSAP o con "reducir movimiento", todo se ve quieto y completo.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Menú móvil ---------- */
  function menuMovil() {
    var boton = document.querySelector('[data-menu-boton]');
    var menu = document.querySelector('[data-menu]');
    if (!boton || !menu) return;
    function poner(abierto) {
      boton.setAttribute('aria-expanded', String(abierto));
      menu.classList.toggle('abierto', abierto);
      document.documentElement.classList.toggle('menu-abierto', abierto);
      if (window.__lenis) abierto ? window.__lenis.stop() : window.__lenis.start();
    }
    boton.addEventListener('click', function () { poner(boton.getAttribute('aria-expanded') !== 'true'); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { poner(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') poner(false); });
  }

  /* ---------- Estado abierto / cerrado ---------- */
  function estadoHorario() {
    if (!window.HORARIO) return;
    document.querySelectorAll('[data-horario]').forEach(function (nodo) {
      var horario;
      try { horario = JSON.parse(nodo.getAttribute('data-horario')); } catch (err) { return; }
      function pintar() {
        var s = window.HORARIO.estado(horario);
        nodo.classList.toggle('esta-abierto', s.abierto);
        nodo.textContent = s.texto + (s.detalle ? ' — ' + s.detalle : '');
      }
      pintar();
      setInterval(pintar, 60000);
    });
  }

  /* ---------- WhatsApp flotante: se esconde con el hero a la vista ---------- */
  function flotante() {
    var f = document.querySelector('[data-flotante]');
    var hero = document.querySelector('[data-hero]');
    if (!f || !hero || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (en) {
      f.classList.toggle('oculto', en[0].isIntersecting);
    }, { threshold: 0.25 }).observe(hero);
  }

  /* ---------- Cabecera que cambia al bajar ---------- */
  function cabecera() {
    var c = document.querySelector('[data-cabecera]');
    if (!c) return;
    var marcar = function () { c.classList.toggle('con-scroll', window.scrollY > 40); };
    marcar();
    window.addEventListener('scroll', marcar, { passive: true });
  }

  /* ---------- Carrusel del hero (fundido entre diapositivas) ----------
     [data-carrusel] > [data-diapo]..., botones [data-anterior] [data-siguiente],
     puntos en [data-puntos]. Avanza solo cada 6 s; se para al pasar el ratón,
     al enfocar con teclado o en cuanto la persona lo toca. */
  function carrusel(reducido) {
    document.querySelectorAll('[data-carrusel]').forEach(function (c) {
      var diapos = Array.prototype.slice.call(c.querySelectorAll('[data-diapo]'));
      if (diapos.length < 2) return;
      var puntos = c.querySelector('[data-puntos]');
      var actual = 0, reloj = null, tocado = false;
      var botonesPunto = diapos.map(function (d, i) {
        if (!puntos) return null;
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Ver diapositiva ' + (i + 1) + ' de ' + diapos.length);
        b.addEventListener('click', function () { tocado = true; parar(); ir(i); });
        puntos.appendChild(b);
        return b;
      });
      function ir(n) {
        actual = (n + diapos.length) % diapos.length;
        diapos.forEach(function (d, i) {
          var activa = i === actual;
          d.classList.toggle('activa', activa);
          d.setAttribute('aria-hidden', String(!activa));
          d.querySelectorAll('a,button').forEach(function (el) { el.tabIndex = activa ? 0 : -1; });
          if (botonesPunto[i]) botonesPunto[i].setAttribute('aria-current', String(activa));
        });
      }
      function parar() { clearInterval(reloj); reloj = null; }
      function seguir() { if (!reducido && !tocado && !reloj) reloj = setInterval(function () { ir(actual + 1); }, 6000); }
      var ant = c.querySelector('[data-anterior]'), sig = c.querySelector('[data-siguiente]');
      if (ant) ant.addEventListener('click', function () { tocado = true; parar(); ir(actual - 1); });
      if (sig) sig.addEventListener('click', function () { tocado = true; parar(); ir(actual + 1); });
      c.addEventListener('mouseenter', parar);
      c.addEventListener('mouseleave', seguir);
      c.addEventListener('focusin', parar);
      document.addEventListener('visibilitychange', function () { document.hidden ? parar() : seguir(); });
      ir(0);
      seguir();
    });
  }

  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  menuMovil();
  estadoHorario();
  flotante();
  cabecera();
  carrusel(reducido);

  if (reducido || !window.gsap || !window.ScrollTrigger) { document.documentElement.classList.remove('mov'); return; }
  document.documentElement.classList.add('con-movimiento');
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  var EASE = 'expo.out';

  /* ---------- Lenis en el ticker de GSAP ---------- */
  if (window.Lenis) {
    var lenis = new Lenis({ duration: 1.15, anchors: { offset: -70 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ---------- Entrada del hero ---------- */
  function intro() {
    var tl = gsap.timeline({ defaults: { ease: EASE } });
    var foto = document.querySelector('[data-hero-foto]');
    if (foto) tl.from(foto, { scale: 1.18, duration: 2.4 }, 0);
    // El CSS (.mov [data-intro]) los deja en opacidad 0 hasta este momento: sin parpadeo.
    gsap.utils.toArray('[data-intro]').forEach(function (el, i) {
      if (el.hasAttribute('data-lineas') && window.SplitText) {
        gsap.set(el, { opacity: 1 });
        var s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'linea' });
        tl.from(s.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.25 + i * 0.08);
      } else {
        tl.fromTo(el, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 0.35 + i * 0.1);
      }
    });
  }

  /* ---------- Títulos línea a línea ---------- */
  function titulos() {
    if (!window.SplitText) return;
    gsap.utils.toArray('[data-lineas]:not([data-intro])').forEach(function (el) {
      var s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'linea' });
      gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
  }

  /* ---------- Fotos que se descubren ---------- */
  function fotos() {
    gsap.utils.toArray('[data-foto]').forEach(function (caja) {
      var img = caja.querySelector('img');
      var tl = gsap.timeline({ scrollTrigger: { trigger: caja, start: 'top 85%', once: true } });
      tl.from(caja, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut', clearProps: 'clipPath' });
      if (img) tl.from(img, { scale: 1.25, duration: 1.8, ease: EASE }, 0);
    });
  }

  /* ---------- Parallax suave ---------- */
  function parallax() {
    gsap.utils.toArray('[data-parallax]').forEach(function (img) {
      var cantidad = Number(img.getAttribute('data-parallax')) || 10;
      gsap.fromTo(img, { yPercent: -cantidad / 2 }, { yPercent: cantidad / 2, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------- Listas y tarjetas en cascada ---------- */
  function escalonados() {
    gsap.utils.toArray('[data-escalonado]').forEach(function (grupo) {
      gsap.from(grupo.children, { y: 40, autoAlpha: 0, duration: 1, ease: EASE, stagger: 0.12,
        scrollTrigger: { trigger: grupo, start: 'top 85%', once: true } });
    });
  }

  function arrancar() {
    intro();
    titulos();
    fotos();
    parallax();
    escalonados();
    ScrollTrigger.refresh();
  }

  // SplitText necesita las fuentes cargadas para cortar bien las líneas.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(arrancar);
  else arrancar();
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
