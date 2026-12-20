/* ==========================================================================
   PLANTILLA «CARTEL» — movimiento propio. Va después de js/movimiento.js,
   que ya ha puesto Lenis en el ticker de GSAP: aquí no hay otro bucle.
     .hero__linea > span   cada línea del titular sube desde su máscara
     [data-sello]          el sello de Google entra girando
     [data-trabajo]        en escritorio, la tira de fotos se fija y avanza
                           de lado con el scroll; en móvil o con «reducir
                           movimiento» se queda como fila deslizable con el dedo
   Si GSAP no carga, el CSS deja todo visible y la tira se desliza a mano.
   ========================================================================== */
(function () {
  'use strict';
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducido || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var ESCRITORIO = '(min-width: 768px)';
  // La cabecera es fija arriba: la tira se queda clavada justo debajo de ella.
  function cabecera() { var c = document.querySelector('[data-cabecera]'); return c ? c.offsetHeight : 0; }

  /* ---------- Titular y sello ---------- */
  function portada() {
    var lineas = gsap.utils.toArray('.hero__linea > span');
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (lineas.length) tl.fromTo(lineas, { yPercent: 105, y: 0 }, { yPercent: 0, duration: 1.15, stagger: 0.12 }, 0.15);
    var sello = document.querySelector('[data-sello]');
    if (sello) tl.from(sello, { scale: 0.4, rotation: -100, autoAlpha: 0, duration: 1.1, ease: 'back.out(1.7)' }, 0.95);
  }

  /* ---------- La tira del trabajo ---------- */
  function tira() {
    var seccion = document.querySelector('[data-trabajo]');
    if (!seccion) return;
    var marco = seccion.querySelector('[data-trabajo-marco]');
    var pista = seccion.querySelector('[data-trabajo-pista]');
    if (!marco || !pista) return;
    var mm = gsap.matchMedia();
    mm.add(ESCRITORIO, function () {
      seccion.classList.add('trabajo--fijada');
      var recorrido = function () { return Math.max(0, pista.scrollWidth - document.documentElement.clientWidth); };
      gsap.to(pista, {
        x: function () { return -recorrido(); },
        ease: 'none',
        scrollTrigger: {
          trigger: marco,
          pin: true,
          start: function () { return 'top ' + cabecera(); },
          end: function () { return '+=' + recorrido(); },
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1
        }
      });
      return function () { seccion.classList.remove('trabajo--fijada'); };
    });
  }

  tira();
  // Arranca a la vez que la entrada de movimiento.js (que espera a las fuentes).
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(portada);
  else portada();
  // Las fotos de la tira no tienen alto fijo hasta que cargan: recalcula al final.
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
